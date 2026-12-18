// Fully automated chains with no player help (1.11.0 pull logistics):
//  1. eggs → packing bench → clerk → boat → inn landing → café counter
//  2. strawberries → jam pot → boat → bakery (jam bun) and café (jam toast), bread from the windmill too
//  3. a conveyor with an item filter carries nothing it is told not to
//  4. the inn's sorting conveyor sends bread and jam to the toast table and eggs to the café counter
//  5. a helper assigned to one product carries only that product
//  6. a counter that stops accepting a product never receives it; a target stock caps restocking
//  7. the warning explains an unfillable request
import { G, tick, assert, log } from './sim.mjs'
const { Market, fresh, byId, jobById, crateOf, landOf, boatPeriod, valid } = G
const run = (m, seconds) => {
  for (let i = 0; i < seconds * 30; i++) {
    m.step(1 / 30)
    m.s.guests = []
  }
}
const hire = (s, id) => {
  const j = jobById[id]
  s.hired[id] = { lv: [1, 1, 1] }
  s.hands[id] = { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
const stock = (m, id, g) => m.sta(id).i[G.slots(byId[id]).indexOf(g)]
const away = (s) => (s.player = { x: 38, y: 16 })
// 1. Eggs to the café.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck', 'r1', 'r2', 'i.cafe')
  away(s)
  for (const id of ['v.egg', 'v.clerk', 'i.dock']) hire(s, id)
  assert(crateOf(0).items.includes(6) && landOf(2).items.includes(6) && byId['i.cshelf'].items.includes(6), 'eggs are a village export and a café product')
  run(m, 4 * boatPeriod(0) + 20)
  assert(stock(m, 'i.cshelf', 6) > 0, 'egg cartons reached the café counter: ' + stock(m, 'i.cshelf', 6))
  assert(valid(s))
  log('PASS chain: eggs → packing → clerk → boat → landing → dock worker → café')
}
// 2. Jam to the bakery and the café, bread from the windmill to the café: both combination recipes run.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck', 'v.berry', 'r1', 'r2', 'i.cafe', 'r3', 'r4', 'r5', 'r6', 'w.jam')
  away(s)
  for (const id of ['v.berry', 'v.clerk', 'i.dock', 'w.farm', 'w.baker', 'w.clerk', 'w.dock']) hire(s, id)
  s.boat.lv = 2
  // Both tables empty again as soon as their product is carried off, so watch the whole run.
  let buns = 0,
    toasts = 0
  for (let i = 0; i < (6 * boatPeriod(2) + 60) * 30; i++) {
    m.step(1 / 30)
    s.guests = []
    const bun = m.sta('w.churn'),
      toast = m.sta('i.toast')
    buns = Math.max(buns, bun.n + bun.p)
    toasts = Math.max(toasts, toast.n + toast.p, stock(m, 'i.cshelf', 37))
  }
  assert(buns > 0, 'jam bun table got bread and jam: ' + JSON.stringify(m.sta('w.churn')))
  assert(toasts > 0, 'jam toast was made at the inn: ' + JSON.stringify(m.sta('i.toast')) + ' café ' + stock(m, 'i.cshelf', 37))
  assert.equal(stock(m, 'f.shelf', 7), undefined, 'the seafood stall no longer lists jam')
  log('PASS chain: strawberries → jam → boat → jam bun (windmill) and jam toast (café), bread shipped as an ingredient')
}
// 3. Conveyor filter.
{
  const s = fresh(),
    m = new Market(s)
  s.mach['v.belt1'] = { lv: 0, items: [], t: 0 }
  away(s)
  m.setBeltCfg('v.belt1', { items: [] })
  run(m, 15)
  const w = m.sta('v.wrap')
  assert.equal(w.i[0] + w.n, 0, 'filtered belt carried nothing: ' + JSON.stringify(w))
  assert.equal(s.mach['v.belt1'].items.length, 0, 'nothing on the track')
  m.setBeltCfg('v.belt1', { items: [0] })
  run(m, 15)
  assert(m.sta('v.wrap').i[0] + m.sta('v.wrap').n + m.sta('v.wrap').p > 0, 'belt carries daisies again')
  log('PASS conveyor item filter')
}
// 4. Sorting conveyor at the inn.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('r1', 'r2', 'i.cafe')
  away(s)
  s.region = 2
  s.mach['i.sorter'] = { lv: 0, items: [], t: 0 }
  const land = landOf(2)
  m.sta(land.id).i[land.items.indexOf(31)] = 6
  m.sta(land.id).i[land.items.indexOf(7)] = 6
  m.sta(land.id).i[land.items.indexOf(6)] = 6
  m.invalidate()
  run(m, 60)
  const toast = m.sta('i.toast')
  assert(toast.i[0] + toast.i[1] + toast.n * 2 + (toast.p > 0 ? 2 : 0) >= 10, 'bread and jam went down the toast spur: ' + JSON.stringify(toast))
  assert(stock(m, 'i.cshelf', 6) >= 5, 'eggs went down the café spur: ' + stock(m, 'i.cshelf', 6))
  assert.equal(stock(m, 'i.cshelf', 7) ?? 0, 0, 'no jam on the café counter (it does not sell jam)')
  assert(m.landing(2).every(([, n]) => n === 0), 'the pile is empty: ' + JSON.stringify(m.landing(2)))
  log('PASS sorting conveyor: two products to two spurs, nothing misrouted')
}
// 5. Staff assigned to one product.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck')
  away(s)
  hire(s, 'v.stock')
  m.setStaffCfg('v.stock', { items: [6] })
  m.sta('v.wrap').n = 10
  m.sta('v.pack').n = 10
  run(m, 40)
  assert(stock(m, 'v.shelf', 6) > 0, 'eggs were stocked: ' + stock(m, 'v.shelf', 6))
  assert.equal(stock(m, 'v.shelf', 5), 0, 'bouquets were left alone')
  assert.equal(m.sta('v.wrap').n, 10, 'bouquets still on the bench')
  m.setStaffCfg('v.stock', { items: [] })
  run(m, 40)
  assert(stock(m, 'v.shelf', 5) > 0, 'with the filter cleared bouquets are stocked too')
  log('PASS staff assigned to one product')
}
// 6. Counter accept and target.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck')
  away(s)
  hire(s, 'v.stock')
  m.sta('v.wrap').n = 30
  m.sta('v.pack').n = 30
  m.setCfg('v.shelf', { accept: [5], target: { 5: 10 } })
  run(m, 60)
  assert.equal(stock(m, 'v.shelf', 6), 0, 'egg cartons not accepted: ' + stock(m, 'v.shelf', 6))
  assert(stock(m, 'v.shelf', 5) > 0 && stock(m, 'v.shelf', 5) <= 10, 'bouquets restocked up to the target: ' + stock(m, 'v.shelf', 5))
  assert(!m.requests(0).some((q) => q.p.id === 'v.shelf' && q.g === 6), 'no request for a product the counter does not accept')
  log('PASS counter accept list and target stock')
}
// 7. Warnings.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('r1', 'r2', 'i.cafe')
  s.region = 2
  assert.equal(m.blocker(byId['i.toast'], 31), 'ingredient', 'bread is not made anywhere open yet: ' + m.blocker(byId['i.toast'], 31))
  s.open.push('r3', 'r4', 'r5', 'r6')
  m.invalidate()
  assert.equal(m.blocker(byId['i.toast'], 31), 'boat', 'bread is made abroad and has not arrived: ' + m.blocker(byId['i.toast'], 31))
  const land = landOf(2)
  m.sta(land.id).i[land.items.indexOf(31)] = 3
  // (1.14.2: landed with nobody hired to carry it names the job to hire, the inn's dock worker.)
  assert.equal(m.blocker(byId['i.toast'], 31), 'hire', 'bread landed but nobody carries it: ' + m.blocker(byId['i.toast'], 31))
  assert.equal(m.why(byId['i.toast'], 31).job.id, 'i.dock', 'hire the dock worker')
  assert.equal(m.needText(byId['i.toast'], 31), '缺面包 · 需要雇佣：码头搬运工', m.needText(byId['i.toast'], 31))
  hire(s, 'i.dock')
  assert.equal(m.blocker(byId['i.toast'], 31), '', 'with a dock worker the request can be filled')
  log('PASS warnings explain why a request cannot be filled')
}
log('PASS auto.mjs')
