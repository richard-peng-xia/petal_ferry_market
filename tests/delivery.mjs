// Deliveries that players reported missing (1.14.2), checked on real saves with no player:
//  1. bread and jam both reach the jam bun table in the windmill village, and buns get made
//  2. cheese reaches the farm shop, and by boat the windmill bakery counter
//  3. the 需要雇佣 line appears above a station whose helper is not hired, names the job and its hire
//     pad, and goes away once the helper is hired; a hired helper who has not come says they are busy
// Runs on the 240-minute 1.9.0 bot save and, when present, on tests/fixtures/my-ipad.txt (the player's
// own save), each loaded through the normal migration chain.
import fs from 'node:fs'
import { G, assert, log } from './sim.mjs'
const { Market, byId, jobById, slots } = G
const saves = ['v9-bot240.txt', 'my-ipad.txt'].filter((f) => fs.existsSync('tests/fixtures/' + f))
if (!saves.includes('my-ipad.txt')) log('(tests/fixtures/my-ipad.txt is not there yet: only the bot save is checked)')
const load = (f) => {
  const s = G.decode(fs.readFileSync('tests/fixtures/' + f, 'utf8').trim())
  assert(s && G.valid(s), f + ' loads')
  return s
}
const hire = (s, id) => {
  const j = jobById[id]
  s.hired[id] ||= { lv: [1, 1, 1] }
  s.hands[id] ||= { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
const fire = (s, id) => {
  delete s.hired[id]
  delete s.hands[id]
}
// Run, counting what is put into chosen stations (by helpers, machines and the free dock hand).
function run(m, seconds, watch) {
  const got = {}
  const ids = new Set(watch)
  m.effect = (kind, pos, g, r) => {
    if (kind !== 'hput') return
    const p = G.stations.find((q) => q.r === r && ids.has(q.id) && Math.abs(q.x - pos.x) < 0.01 && Math.abs(q.y - pos.y) < 0.01)
    if (p) got[p.id + ':' + g] = (got[p.id + ':' + g] || 0) + 1
  }
  for (let i = 0; i < seconds * 30; i++) m.step(1 / 30)
  return got
}
for (const f of saves) {
  // 1. The jam bun table.
  {
    const s = load(f),
      m = new Market(s)
    s.player = { ...G.regions[s.region].arrive }
    if (!m.regionOpen(6)) {
      log('(' + f + ' has not reached the windmill village; jam bun checks skipped)')
    } else {
      if (!s.open.includes('w.jam')) s.open.push('w.jam')
      for (const id of ['w.baker', 'w.dock']) hire(s, id)
      const churn = byId['w.churn'],
        k = slots(churn).indexOf(7)
      let used = 0,
        last = m.sta('w.churn').i[k]
      const got = {}
      for (let t = 0; t < 20; t++) {
        const g = run(m, 60, ['w.churn'])
        for (const [key, n] of Object.entries(g)) got[key] = (got[key] || 0) + n
        const now = m.sta('w.churn').i[k]
        if (now < last) used += last - now
        last = now
      }
      // (Counted minute by minute, so a jar used within the same minute it came still shows as used.)
      used += Math.max(0, (got['w.churn:7'] || 0) - (m.sta('w.churn').i[k] - 0) - used)
      log(f + ': in 20 minutes the jam bun table got bread ×' + (got['w.churn:31'] || 0) + ', jam ×' + (got['w.churn:7'] || 0) + ', made ' + used + ' buns')
      assert((got['w.churn:31'] || 0) > 0, f + ': bread reaches the jam bun table')
      assert((got['w.churn:7'] || 0) > 0, f + ': jam reaches the jam bun table')
      assert(used > 0, f + ': jam buns are made')
    }
  }
  // 2. Cheese, with the estate's pasture and farm shop bought and the milkmaid and village clerk hired.
  {
    const s = load(f),
      m = new Market(s)
    s.player = { ...G.regions[s.region].arrive }
    for (const g of ['v.duck', 'v.berry', 'v.bee', 'v.l1', 'v.cow', 'v.l2', 'v.farm']) if (!s.open.includes(g)) s.open.push(g)
    for (const id of ['v.milk', 'v.clerk']) hire(s, id)
    const windmill = m.regionOpen(6)
    if (windmill) hire(s, 'w.dock')
    const got = run(m, 20 * 60, ['v.fshelf', 'v.ferry', 'w.shelf'])
    log(f + ': in 20 minutes cheese went to the farm shop ×' + (got['v.fshelf:39'] || 0) + ', the village crate ×' + (got['v.ferry:39'] || 0) + (windmill ? ', the windmill bakery counter ×' + (got['w.shelf:39'] || 0) : ' (windmill not open)'))
    assert((got['v.fshelf:39'] || 0) > 0, f + ': cheese reaches the farm shop')
    if (windmill) {
      assert((got['v.ferry:39'] || 0) > 0, f + ': cheese goes into the village crate')
      assert((got['w.shelf:39'] || 0) > 0, f + ': cheese reaches the windmill bakery counter by boat')
    }
  }
  // 3. The 需要雇佣 line: appears without the helper, names the job and pad, goes away after hiring.
  {
    const s = load(f),
      m = new Market(s)
    s.player = { ...G.regions[s.region].arrive }
    for (const g of ['v.duck', 'v.berry', 'v.bee', 'v.l1', 'v.cow', 'v.l2', 'v.farm']) if (!s.open.includes(g)) s.open.push(g)
    fire(s, 'v.milk')
    fire(s, 'v.clerk')
    m.sta('v.cheese').n = 10
    m.sta('v.fshelf').i[byId['v.fshelf'].items.indexOf(39)] = 0
    m.invalidate()
    let w = m.why(byId['v.fshelf'], 39)
    assert(w.kind === 'hire' && w.job.id === 'v.milk', 'farm shop: hire the milkmaid: ' + JSON.stringify({ kind: w.kind, job: w.job?.id }))
    assert.equal(m.needText(byId['v.fshelf'], 39), '缺奶酪 · 需要雇佣：挤奶工')
    assert.equal(m.padOf(w.job).id, 'v.h.milk', 'the line points at the milkmaid hire pad')
    const g0 = G.guide(m)
    s.region = 0
    s.player = { x: 50, y: 10 }
    const g1 = G.guide(m)
    log('  guide in the village: ' + g1.text + ' → ' + g1.id)
    hire(s, 'v.milk')
    m.invalidate()
    run(m, 30, [])
    const after = m.needText(byId['v.fshelf'], 39)
    assert(!after.includes('需要雇佣'), 'the line goes away once the milkmaid is hired: ' + after)
    assert(m.sta('v.fshelf').i[byId['v.fshelf'].items.indexOf(39)] > 0 || after === '', 'cheese on the farm shop counter after hiring')
    void g0
    if (m.regionOpen(6)) {
      // The windmill bakery counter: the cheese is in the village but nobody puts it in the crate.
      fire(s, 'v.clerk')
      m.sta('v.cheese').n = 10
      m.sta('v.ferry').i[byId['v.ferry'].items.indexOf(39)] = 0
      s.boat.cargo = s.boat.cargo.filter((c) => c.g !== 39)
      m.sta('w.land').i[byId['w.land'].items.indexOf(39)] = 0
      m.sta('w.shelf').i[byId['w.shelf'].items.indexOf(39)] = 0
      m.setCfg('v.ferry', {})
      m.invalidate()
      // (Keep the village stocker and milkmaid out of the way: only a clerk takes cheese to the crate.)
      w = m.why(byId['w.shelf'], 39)
      assert(w.kind === 'abroad' && w.job.id === 'v.clerk' && w.r === 0, 'windmill counter: the village needs a shipping clerk: ' + JSON.stringify({ kind: w.kind, job: w.job?.id }))
      assert.equal(m.needText(byId['w.shelf'], 39), '缺奶酪 · 芦苇渡需要雇佣：发货员')
      hire(s, 'v.clerk')
      assert.notEqual(m.why(byId['w.shelf'], 39).kind, 'abroad', 'with the clerk hired the cheese is coming by boat')
      // The jam bun table without the baker; then the baker hired but kept away (busy).
      fire(s, 'w.baker')
      if (!s.open.includes('w.jam')) s.open.push('w.jam')
      m.sta('w.oven').n = 8
      m.sta('w.churn').i[slots(byId['w.churn']).indexOf(31)] = 0
      m.invalidate()
      w = m.why(byId['w.churn'], 31)
      assert(w.kind === 'hire' && w.job.id === 'w.baker', 'jam bun table: hire the baker: ' + JSON.stringify({ kind: w.kind, job: w.job?.id }))
      assert.equal(m.needText(byId['w.churn'], 31), '缺面包 · 需要雇佣：面包师')
      hire(s, 'w.baker')
      assert.equal(m.why(byId['w.churn'], 31).kind, '', 'just hired: no warning yet')
      // Keep the baker at home for half a minute (as if every other job came first): then busy.
      for (let i = 0; i < 30 * 30; i++) {
        m.step(1 / 30)
        Object.assign(s.hands['w.baker'], { x: 30, y: 7, ph: 0, qty: 0 })
        m.sta('w.oven').n = 8
        m.sta('w.churn').i[slots(byId['w.churn']).indexOf(31)] = 0
      }
      w = m.why(byId['w.churn'], 31)
      assert(w.kind === 'busy' && w.job.id === 'w.baker', 'hired but not coming for a while: busy')
      assert(m.needText(byId['w.churn'], 31).startsWith('缺面包 · 面包师') && m.needText(byId['w.churn'], 31).endsWith('在忙'), m.needText(byId['w.churn'], 31))
    }
    log('PASS ' + f + ': 需要雇佣 appears without the helper, points at the hire pad, goes away after hiring; busy when hired but not coming')
  }
}
log('PASS delivery.mjs')
