// New shops (1.15.0), checked on real saves with no player:
//  1. each helper of a shop is named by the 需要雇佣 line above a station of the shop when only they are
//     missing, and that line points at their hire pad
//  2. with all its staff hired (and the clerks who ship its ingredients), the shop runs on its own for
//     15 minutes: its ingredients arrive by boat, every workshop makes its product, customers buy every
//     product, and no station of the shop asks for a helper
//  3. the shop's state (open plots, a half-loaded steamer) survives a save and load
// Runs on the 90- and 240-minute 1.9.0 bot saves and, when present, on tests/fixtures/my-ipad.txt (the
// player's own save), each loaded through the normal migration chain. Shops whose scene a save has not
// reached are skipped for that save.
import fs from 'node:fs'
import { G, assert, log } from './sim.mjs'
const { Market, byId, jobs, stations, shops, regions, slots, importsOf, crateOf, landOf, t } = G
const only = process.argv[2]
const saves = ['v9-bot90.txt', 'v9-bot240.txt', 'my-ipad.txt'].filter((f) => fs.existsSync('tests/fixtures/' + f))
if (!saves.includes('my-ipad.txt')) log('(tests/fixtures/my-ipad.txt is not there yet: only the bot saves are checked)')
const load = (f) => {
  const s = G.decode(fs.readFileSync('tests/fixtures/' + f, 'utf8').trim())
  assert(s && G.valid(s), f + ' loads')
  return s
}
const hire = (s, id) => {
  const j = G.jobById[id]
  s.hired[id] ||= { lv: [1, 1, 1] }
  s.hands[id] ||= { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
const fire = (s, id) => {
  delete s.hired[id]
  delete s.hands[id]
}
const run = (m, seconds, each) => {
  for (let i = 0; i < seconds * 30; i++) {
    m.step(1 / 30)
    each?.()
  }
}
// The shop's plots, groups, stations and helpers.
function parts(shop) {
  const groups = [shop.group, ...shop.more.map((id) => byId[id].opens)]
  const all = stations.filter((p) => groups.includes(p.group) || p.id === shop.plot)
  const ids = new Set(all.map((p) => p.id))
  const staff = jobs.filter((j) => groups.includes(j.need))
  const work = all.filter((p) => p.kind === 'make' || p.kind === 'source')
  const shelves = all.filter((p) => p.kind === 'shelf')
  return { groups, all, ids, staff, work, shelves }
}
// A save with the shop bought, the player parked at the ferry of the first scene, doing nothing.
function setup(f, shop) {
  const s = load(f),
    m = new Market(s)
  if (!m.regionOpen(shop.r)) return null
  const { groups } = parts(shop)
  for (const g of groups) if (!s.open.includes(g)) s.open.push(g)
  s.region = 0
  s.player = { ...regions[0].arrive }
  m.invalidate?.()
  return { s, m }
}
// Everyone who keeps the shop going: its own staff, the dock worker of its scene, and in every open scene
// the clerk who takes its ingredients to the crate.
function crew(m, shop) {
  const { ids, all, staff } = parts(shop)
  const imports = new Set(all.flatMap((p) => (p.kind === 'make' || p.kind === 'shelf' ? importsOf(p) : [])))
  const out = new Set(staff.map((j) => j.id))
  for (const j of jobs) {
    if (!m.regionOpen(j.r) || !m.isOpen(j.need)) continue
    const land = landOf(j.r),
      crate = crateOf(j.r)
    for (const [a, b] of j.routes) {
      if (j.r === shop.r && land && a === land.id && ids.has(b)) out.add(j.id)
      if (j.r !== shop.r && crate && b === crate.id && [...imports].some((g) => m.carries(j, a, b, g))) out.add(j.id)
    }
  }
  return [...out]
}
let shopsChecked = 0
for (const shop of shops) {
  if (only && shop.id !== only) continue
  const name = t(shop.key)
  const { all, staff, work, shelves, ids } = parts(shop)
  // The shop is a station group with its own counter, helpers and machines.
  assert(byId[shop.plot]?.kind === 'plot', name + ': has a plot to buy')
  assert(byId[shop.till]?.kind === 'till' && ids.has(shop.till), name + ': has its own till')
  assert(staff.some((j) => j.kind === 'carry') && staff.some((j) => j.kind === 'attend'), name + ': has carrying staff and a cashier')
  for (const j of staff) assert(stations.some((p) => p.kind === 'hire' && p.job === j.id && ids.has(p.id)), name + ': ' + j.id + ' has a hire pad in the shop')
  assert(all.filter((p) => p.kind === 'build').length >= 2, name + ': has machines to buy')
  // Its products are sold in at most two places.
  for (const sh of shelves)
    for (const g of sh.items) {
      const where = stations.filter((p) => ((p.kind === 'shelf' && !p.store) || p.kind === 'pass') && (p.items?.includes(g) || p.item === g))
      assert(where.length <= 2, name + ': ' + G.goods[g] + ' is sold in ' + where.length + ' places')
    }
  for (const f of saves) {
    if (!setup(f, shop)) {
      log('(' + f + ' has not reached ' + t(regions[shop.r].key) + '; ' + name + ' skipped)')
      continue
    }
    shopsChecked++
    // 1. The hint for each carrying helper: hire everybody else, wait, then look for their name.
    for (const j of staff.filter((j) => j.kind === 'carry')) {
      const { s, m } = setup(f, shop)
      for (const id of crew(m, shop)) if (id !== j.id) hire(s, id)
      fire(s, j.id)
      let seen = null
      for (let k = 0; k < 18 && !seen; k++) {
        run(m, 10)
        for (const p of all)
          for (const g of p.kind === 'make' ? slots(p) : p.kind === 'shelf' ? p.items : []) {
            const w = m.why(p, g)
            if (w.kind === 'hire' && w.job?.id === j.id) seen = { p, g, text: m.needText(p, g) }
          }
      }
      assert(seen, f + ': ' + name + ': with ' + j.id + ' not hired, a station says to hire them')
      assert(seen.text.includes('需要雇佣') && seen.text.includes(t(j.key)), f + ': hint names the job: ' + seen.text)
      assert(m.exists(m.padOf(j)), f + ': the hire pad for ' + j.id + ' is there to walk to')
      log(f + ': ' + name + ': without ' + t(j.who) + ', ' + t(seen.p.key) + ' says "' + seen.text + '"')
    }
    // 2. All staff hired: it runs alone.
    {
      const { s, m } = setup(f, shop)
      const team = crew(m, shop)
      for (const id of team) hire(s, id)
      const cash0 = s.cash
      const arrived = {},
        made = {},
        bought = {},
        last = {}
      let batches = 0,
        biggest = 0,
        glazes = 0,
        glazeCash = 0,
        cleared = 0,
        diners = new Set(),
        customers = new Set()
      m.effect = (kind, pos, g, r) => {
        if (r !== shop.r) return
        if (kind === 'ready' && all.some((q) => q.kind === 'table' && Math.abs(q.x - pos.x) < 0.01 && Math.abs(q.y - pos.y) < 0.01)) cleared++
        if (kind === 'glaze') {
          glazes++
          glazeCash += g
        }
        if (kind === 'batch') {
          batches++
          biggest = Math.max(biggest, g)
        }
        if (kind === 'hput') {
          const p = all.find((q) => Math.abs(q.x - pos.x) < 0.01 && Math.abs(q.y - pos.y) < 0.01 && q.kind !== 'plot')
          if (p && !stations.some((q) => q.r === shop.r && (q.kind === 'make' || q.kind === 'source') && q.item === g)) arrived[g] = (arrived[g] || 0) + 1
        }
      }
      for (const p of [...work, ...shelves]) last[p.id] = p.kind === 'shelf' ? [...m.sta(p.id).i] : m.sta(p.id).n
      run(m, 15 * 60, () => {
        for (const p of work) {
          const n = m.sta(p.id).n
          if (n > last[p.id]) made[p.item] = (made[p.item] || 0) + n - last[p.id]
          last[p.id] = n
        }
        for (const p of shelves) {
          const now = m.sta(p.id).i
          now.forEach((v, k) => {
            if (v < last[p.id][k]) bought[p.items[k]] = (bought[p.items[k]] || 0) + last[p.id][k] - v
          })
          last[p.id] = [...now]
        }
        for (const g of s.guests) if (g.r === shop.r && g.flow === shop.till && g.st >= 2) customers.add(g.id)
        for (const g of s.guests) if (g.r === shop.r && g.room && ids.has(g.room) && byId[g.room].kind === 'table') diners.add(g.id)
      })
      const show = (o) => Object.entries(o).map(([g, n]) => t(G.goods[g]) + '×' + n).join(' ')
      log(f + ': ' + name + ' alone for 15 minutes (hired: ' + team.join(' ') + ')')
      log('  arrived: ' + show(arrived))
      log('  made: ' + show(made) + (batches ? ' · ' + batches + ' batches, biggest ×' + biggest : '') + (glazes ? ' · ' + glazes + ' rare glazes sold for ' + glazeCash : ''))
      log('  bought: ' + show(bought) + ' · ' + customers.size + ' customers at the counter' + (byId[shop.till].dine ? ' · ' + diners.size + ' sat down to eat, ' + cleared + ' tables cleared' : '') + ' · cash +' + (s.cash - cash0))
      const imports = [...new Set(all.flatMap((p) => (p.kind === 'make' ? importsOf(p) : [])))].filter((g) => !stations.some((q) => q.r === shop.r && (q.kind === 'make' || q.kind === 'source') && q.item === g))
      for (const g of imports) assert((arrived[g] || 0) > 0, f + ': ' + name + ': ' + G.goods[g] + ' arrives by boat')
      for (const p of work) assert((made[p.item] || 0) > 0, f + ': ' + name + ': ' + p.id + ' makes ' + G.goods[p.item])
      for (const sh of shelves) for (const g of sh.items) assert((bought[g] || 0) >= 10, f + ': ' + name + ': customers buy ' + G.goods[g] + ' (' + (bought[g] || 0) + ')')
      assert(customers.size >= 30, f + ': ' + name + ': the counter is busy (' + customers.size + ' customers)')
      assert(s.cash > cash0, f + ': ' + name + ': earns money')
      // Eating in: customers sit down at the shop's tables, and the cleaner clears them.
      if (byId[shop.till].dine) assert(diners.size >= 30 && cleared >= 20, f + ': ' + name + ': customers eat in (' + diners.size + ' diners, ' + cleared + ' tables cleared)')
      // The kiln's rare glaze comes at least every seventh firing.
      if (all.some((p) => p.rare)) assert(glazes >= Math.floor(batches / 7) && glazeCash > 0, f + ': ' + name + ': rare glazes come out (' + glazes + ' in ' + batches + ' firings)')
      if (all.some((p) => p.batch)) assert(batches > 0 && biggest >= 8, f + ': ' + name + ': big batches come out (' + batches + ', ×' + biggest + ')')
      for (const p of all)
        for (const g of p.kind === 'make' ? slots(p) : p.kind === 'shelf' ? p.items : []) {
          const w = m.why(p, g)
          assert(!['hire', 'carrier', 'abroad'].includes(w.kind), f + ': ' + name + ': ' + p.id + ' still asks for a helper for ' + G.goods[g] + ': ' + m.needText(p, g))
        }
      // 3. Save and load keep the shop as it is.
      const batch = all.find((p) => p.batch)
      if (batch) m.sta(batch.id).m = 3
      const back = G.decode(G.encode(s))
      assert(back && G.valid(back), f + ': ' + name + ': saves and loads')
      for (const g of parts(shop).groups) assert(back.open.includes(g), f + ': ' + name + ': ' + g + ' stays open')
      for (const id of team) assert(back.hired[id], f + ': ' + name + ': ' + id + ' stays hired')
      if (batch) assert.equal(new Market(back).sta(batch.id).m, 3, f + ': ' + name + ': the half-loaded ' + batch.id + ' keeps its tiers')
    }
  }
}
assert(shopsChecked > 0, 'at least one shop was checked on a save')
log('PASS shops: ' + shopsChecked + ' shop runs')
