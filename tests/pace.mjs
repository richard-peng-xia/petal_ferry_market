// Pacing bot: a greedy "human-like" player drives the pure simulation for N minutes
// and prints the unlock timeline plus income per five minutes. Used to tune the economy.
//   node tests/pace.mjs [minutes] [--quiet]
import { build } from 'esbuild'
const [{ text }] = (
  await build({
    stdin: {
      contents:
        "export * from './src/game';export * from './src/data';export * from './src/paths';export * from './src/guide';",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  })
).outputFiles
const G = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
const { Market, fresh, byId, regions, jobs, stations, padCost, path, nextPad, front, prices, distance, statOf, slots } = G
const DT = 1 / 30
// Where the player stands to use a station (inside the 1.24-tile interaction radius).
const reach = (p) => (p.sweep ? { x: p.x, y: p.y - 1.3 } : { x: p.x, y: p.y + 0.9 })
const minutes = +(process.argv[2] || 60)
const quiet = process.argv.includes('--quiet')

export { G }
export class Bot {
  constructor(m) {
    this.m = m
    this.s = m.s
    this.task = null
    this.legs = []
    this.stall = 0
    this.pause = 0
    this.last = { x: 0, y: 0 }
  }
  // Walk toward a point along a BFS path. Returns true once there.
  goto(pt, slack = 0.3) {
    const m = this.m, s = this.s, q = s.player
    if (distance(q, pt) <= slack) {
      m.axis.x = m.axis.y = 0
      return true
    }
    if (!this.legs.length || this.legs.key !== pt.x + ',' + pt.y + ',' + s.region) {
      this.legs = path(q, pt, m.solids(s.region), regions[s.region].w)
      this.legs.key = pt.x + ',' + pt.y + ',' + s.region
      if (!this.legs.length) this.legs.push(pt)
    }
    while (this.legs.length > 1 && distance(q, this.legs[0]) < 0.28) this.legs.shift()
    const n = this.legs[0]
    const d = distance(q, n) || 1
    m.axis.x = (n.x - q.x) / d
    m.axis.y = (n.y - q.y) / d
    if (distance(q, this.last) < 0.01) this.stall += DT
    else this.stall = 0
    this.last = { x: q.x, y: q.y }
    if (this.stall > 1.5) {
      // Nudge around an obstacle and re-plan.
      this.legs = []
      this.stall = 0
      m.axis.x = Math.random() - 0.5
      m.axis.y = Math.random() - 0.5
    }
    return false
  }
  queued(id) {
    return this.s.guests.filter((g) => g.flow === id && (g.st === 3 || g.st === 2)).length
  }
  attended(p) {
    // Someone other than the player is (or will be) serving this counter.
    const m = this.m
    for (const j of jobs) if (j.at === p.id && this.s.hired[j.id]) return true
    for (const k of G.machines) if (k.at === p.id && this.s.mach[k.id] && ['selfpay', 'kiosk', 'washer'].includes(k.kind)) return true
    return false
  }
  decide() {
    const m = this.m, s = this.s, q = s.player
    const act = m.active
    // 1. Carrying something: deliver it.
    if (s.bag.length) {
      let best
      for (const g of new Set(s.bag))
        for (const p of act) {
          if (m.need(p, g) <= 0 && !(g === 18 && p.kind === 'source' && p.water)) continue
          const d = distance(p, q)
          if (!best || d < best.d) best = { d, p, g }
        }
      if (best) return { kind: 'deliver', p: best.p, pt: reach(best.p), item: best.g }
    }
    const stuck = s.bag.length >= m.max - 1
    // 2. Region goal reached and gate affordable: unlock and sail.
    const gate = act.find((p) => p.kind === 'gate' && m.canBuy(p))
    if (gate && s.cash >= padCost(gate) - m.sta(gate.id).paid) return { kind: 'buy', p: gate, pt: { x: gate.x, y: gate.y } }
    // 3. A pad we can (mostly) afford.
    const pad = nextPad(m)
    if (pad && s.cash >= 0.7 * (padCost(pad) - m.sta(pad.id).paid)) return { kind: 'buy', p: pad, pt: { x: pad.x, y: pad.y } }
    // 4. Customers waiting with nobody serving.
    const flows = act.filter((p) => ['till', 'desk', 'pass'].includes(p.kind) && !this.attended(p) && this.queued(p.id) > 0)
    if (flows.length) {
      flows.sort((a, b) => this.queued(b.id) - this.queued(a.id))
      return { kind: 'attend', p: flows[0], pt: reach(flows[0]), t: 0 }
    }
    // 5. Dirty tables/rooms with no cleaner.
    const dirty = act.filter((p) => {
      const st = m.sta(p.id)
      if (!((p.kind === 'table' && st.t === 3) || (p.kind === 'room' && st.t === 2))) return false
      return !jobs.some((j) => j.r === p.r && j.targets.includes(p.kind) && s.hired[j.id])
    })
    if (dirty.length) {
      dirty.sort((a, b) => distance(a, q) - distance(b, q))
      return { kind: 'tend', p: dirty[0], pt: reach(dirty[0]) }
    }
    // 6. Best carry route in this region (skip routes a hired helper already covers unless the target is empty).
    let best
    for (const j of jobs) {
      if (j.r !== s.region) continue
      for (const [a, b] of j.routes) {
        const from = byId[a], to = byId[b]
        if (!m.exists(from) || !m.exists(to)) continue
        const g = m.cargoOf(from)
        const have = m.supply(from), want = m.need(to, g)
        if (!have || !want) continue
        let score = Math.min(have, want, m.max)
        const empty = to.kind === 'shelf' && m.sta(to.id).i[to.items.indexOf(g)] === 0
        if (empty) score += 20
        if (to.kind === 'room' || to.kind === 'bath' || to.kind === 'source') score += 12
        if (s.hired[j.id] && !empty) score -= 25
        score -= distance(q, from) * 0.4
        if (!best || score > best.score) best = { score, from, to, g }
      }
    }
    if (best && !stuck) return { kind: 'fetch', p: best.from, pt: reach(best.from), to: best.to, item: best.g, want: Math.min(m.max - s.bag.length, Math.max(1, m.need(best.to, best.g))) }
    // 7. Player upgrades when nothing else is affordable soon.
    for (const i of [0, 1, 2]) {
      const c = prices[i][s.up[i]]
      if (c && s.cash >= c * 1.3 && (!pad || padCost(pad) > c * 2)) {
        m.upgradePlayer(i)
        return { kind: 'wait', t: 0.3 }
      }
    }
    // 8. Nothing to do: help at the busiest counter, else wait.
    if (stuck) return { kind: 'wait', t: 1.5 }
    const till = act.find((p) => ['till', 'desk', 'pass'].includes(p.kind))
    if (till && !this.attended(till)) return { kind: 'attend', p: till, pt: reach(till), t: 0, idle: true }
    return { kind: 'wait', t: 1 }
  }
  step() {
    const m = this.m, s = this.s
    m.step(DT)
    if (this.pause > 0) {
      this.pause -= DT
      m.axis.x = m.axis.y = 0
      return
    }
    if (!this.task) this.task = this.decide()
    const k = this.task
    k.age = (k.age || 0) + DT
    const done = () => {
      this.task = null
      this.legs = []
      this.pause = 0.4
      m.axis.x = m.axis.y = 0
    }
    if (k.kind === 'wait') {
      if (k.age >= k.t) done()
      return
    }
    if (k.age > 40) return done()
    if (!m.exists(k.p) && k.kind !== 'buy') return done()
    const there = this.goto(k.pt, k.kind === "buy" ? 0.35 : 0.2)
    if (!there) return
    k.stay = (k.stay || 0) + DT
    if (k.kind === 'buy') {
      if (!m.canBuy(k.p)) {
        if (k.p.kind === 'gate' && m.regionOpen(k.p.to)) {
          m.travel(k.p.to)
          this.events.push([m.clock, 'sail to ' + k.p.to])
        }
        return done()
      }
      if (m.buyPad(k.p)) return
      if (s.cash < 1) return done()
      return
    }
    if (k.kind === 'fetch') {
      if (k.start === undefined) k.start = s.bag.length
      if (s.bag.length >= m.max || s.bag.length - k.start >= k.want || m.supply(k.p) <= 0 || k.stay > 6) return done()
      return
    }
    if (k.kind === 'deliver') {
      if (!s.bag.includes(k.item) || m.need(k.p, k.item) <= 0 || k.stay > 6) return done()
      return
    }
    if (k.kind === 'attend') {
      if (this.queued(k.p.id) === 0 && k.stay > (k.idle ? 2 : 0.5)) return done()
      if (k.stay > 30) return done()
      if (this.attended(k.p)) return done()
      if (k.stay > 3 && (nextPad(m) && s.cash >= padCost(nextPad(m)))) return done()
      return
    }
    if (k.kind === 'tend') {
      const st = m.sta(k.p.id)
      if (!((k.p.kind === 'table' && st.t === 3) || (k.p.kind === 'room' && st.t === 2))) return done()
      return
    }
  }
}

export function run(mins, log = () => {}) {
  const s = fresh(), m = new Market(s)
  const bot = new Bot(m)
  bot.events = []
  const seen = new Set()
  m.effect = (kind, pos, item, r) => {
    if (['firsthire', 'firstmachine', 'region', 'auto'].includes(kind)) bot.events.push([m.clock, kind + (kind === 'region' ? ' ' + item : ' r' + r)])
  }
  let spent = 0
  // Count every purchase, whether paid by tap or drained by standing on the pad.
  const origPurchase = m.purchase.bind(m)
  m.purchase = (p) => {
    spent += padCost(p)
    bot.events.push([m.clock, 'buy ' + p.id + ' (' + padCost(p) + ')'])
    return origPurchase(p)
  }
  const origUp = m.upgradePlayer.bind(m)
  m.upgradePlayer = (i) => {
    const before = s.cash
    const ok = origUp(i)
    if (ok) spent += before - s.cash
    return ok
  }
  const rows = []
  let lastCash = 0, lastSpent = 0
  for (let n = 0; n < mins * 60 * 30; n++) {
    bot.step()
    const padsDrained = 0
    if (n % (300 * 30) === 300 * 30 - 1) {
      const income = s.cash - lastCash + (spent - lastSpent)
      rows.push({ min: Math.round((n + 1) / 1800), cash: Math.round(s.cash), income: Math.round(income), region: s.region, hired: Object.keys(s.hired).length, mach: Object.keys(s.mach).length, open: s.open.length, guests: s.guests.length })
      lastCash = s.cash
      lastSpent = spent
    }
    void padsDrained
  }
  return { s, m, bot, rows, events: bot.events, spent }
}

if ((process.argv[1] || "").endsWith('pace.mjs')) {
  const t0 = Date.now()
  const { s, rows, events, spent } = run(minutes)
  console.log('Timeline:')
  for (const [t, e] of events) console.log('  ' + (t / 60).toFixed(1).padStart(5) + ' min  ' + e)
  console.log('Income per 5 min:')
  console.table(rows)
  console.log('final cash', Math.round(s.cash), 'spent', Math.round(spent), 'orders', s.orders, 'checkins', s.checkins, 'served', s.served, 'sim ms', Date.now() - t0)
}
