// The shipping chain end to end, with no help from the player: goods in a crate → the boat comes on
// schedule → loads → sails → unloads at the destination dock → carried to the counter that needs them.
// Checked while the player stands in the source scene, in the destination scene, with a save whose
// shelves were saved by an older build (short slot arrays), with goods nobody can use, and offline.
import { G, tick, assert, log } from './sim.mjs'
const { Market, fresh, byId, crateOf, landOf, boatPeriod, valid } = G
const run = (m, seconds, each = () => {}) => {
  for (let i = 0; i < seconds * 30; i++) {
    m.step(1 / 30)
    m.s.guests = []
    each()
  }
}
const stock = (m, id, g) => {
  const p = byId[id]
  return m.sta(id).i[G.slots(p).indexOf(g)]
}
const landed = (m, r, g) => (m.landing(r).find(([x]) => x === g) || [g, 0])[1]
function world(region) {
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck', 'v.berry', 'v.bee', 'r1', 'r2', 'i.cafe')
  s.region = region
  s.player = { x: 24, y: 12.6 }
  return { s, m }
}
// 1. Source scene: jam and honey in the village crate reach the apothecary and café shelves by themselves.
for (const [region, where] of [
  [0, 'source scene'],
  [1, 'destination scene (hillside)'],
  [2, 'destination scene (inn)'],
]) {
  const { s, m } = world(region)
  const crate = crateOf(0)
  m.sta('v.ferry').i[crate.items.indexOf(22)] = 6
  m.sta('v.ferry').i[crate.items.indexOf(7)] = 6
  let came = 0,
    sailed = false,
    prev = s.boat.t
  run(m, 3 * boatPeriod(0) + 10, () => {
    if (s.boat.t > prev) came++ // the countdown wrapped: the boat called
    prev = s.boat.t
    if (s.boat.cargo.length) sailed = true
  })
  assert(came >= 3, where + ': the boat came on schedule (' + came + ' calls)')
  assert(sailed, where + ': cargo was on the boat at some point')
  assert.equal(m.sta('v.ferry').i.reduce((a, b) => a + b, 0), 0, where + ': the crate was emptied')
  const honeyOnShelf = stock(m, 'h.shelf', 22),
    jamAtToast = stock(m, 'i.toast', 7)
  assert(honeyOnShelf >= 6, where + ': honey reached the apothecary counter: ' + honeyOnShelf + ' (landing ' + landed(m, 1, 22) + ')')
  assert(jamAtToast >= 6, where + ': jam reached the toast table as an ingredient: ' + jamAtToast + ' inn landing ' + landed(m, 2, 7))
  assert(valid(s), where + ': state valid')
  log('PASS boat chain in the', where + ': crate → boat → landing → counter, nobody hired')
}
// 2. An older save: shelf, crate and landing arrays shorter than today's item lists. Before 1.6.0 this
// made the boat skip the crate forever and swallow deliveries; now it is repaired on the fly.
{
  const { s, m } = world(2)
  s.st['v.shelf'] = { n: 0, p: 0, i: [0, 0, 0, 0], w: 1, t: 0, paid: 0, m: 0 }
  s.st['i.cshelf'] = { n: 0, p: 0, i: [0, 0, 0], w: 1, t: 0, paid: 0, m: 0 }
  s.st['i.land'] = { n: 0, p: 0, i: [0, 0, 0], w: 1, t: 0, paid: 0, m: 0 }
  s.st['h.shelf'] = { n: 0, p: 0, i: [0, 0, 0, 0], w: 1, t: 0, paid: 0, m: 0 }
  const crate = crateOf(0)
  const jamSlot = crate.items.indexOf(7)
  const short = crate.items.map((g, k) => (k === jamSlot ? 5 : 0)).slice(0, jamSlot + 1)
  s.st['v.ferry'] = { n: 0, p: 0, i: short, w: 1, t: 0, paid: 0, m: 0 } // 5 jam in a crate saved with fewer slots
  run(m, 3 * boatPeriod(0) + 10)
  const jam = stock(m, 'i.toast', 7)
  assert(jam >= 5, 'jam from the short crate reached the toast table: ' + jam)
  assert(m.sta('i.cshelf').i.length === byId['i.cshelf'].items.length, 'café shelf slots repaired')
  assert(m.sta('v.ferry').i.every((n) => Number.isFinite(n)), 'no NaN in the crate')
  assert(valid(s), 'state valid after repair')
  log('PASS older save with short slot arrays ships and delivers after repair')
}
// 3. Nothing is sent where it is not used: with the café closed, egg cartons have no destination, the
// crate refuses them, and the boat leaves honey for the apothecary only.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck', 'v.berry', 'v.bee', 'r1', 'r2')
  s.region = 0
  assert.deepEqual(m.destinations(6, 0), [], 'egg cartons have no open destination')
  assert(m.destinations(22, 0).length === 1 && m.destinations(22, 0)[0].r === 1, 'honey goes to the hillside only')
  // The player cannot drop egg cartons in the crate.
  s.bag = [6, 6, 22]
  s.player = { x: byId['v.ferry'].x, y: byId['v.ferry'].y + 1.1 }
  tick(m, 1.5)
  assert.equal(stock(m, 'v.ferry', 6), 0, 'crate refused egg cartons')
  assert.equal(stock(m, 'v.ferry', 22), 1, 'crate took the honey')
  assert(s.bag.includes(6), 'egg cartons stayed on the stack')
  // Goods already in the crate with no destination stay put, and the boat does not take them.
  s.player = { x: 24, y: 12.6 }
  m.sta('v.ferry').i[crateOf(0).items.indexOf(6)] = 4
  run(m, 2 * boatPeriod(0) + 3)
  assert.equal(stock(m, 'v.ferry', 6), 4, 'egg cartons not shipped: ' + stock(m, 'v.ferry', 6))
  assert.equal(landed(m, 2, 6), 0, 'nothing landed at the inn')
  assert(m.crateWait[0] > 2, 'the crate reports goods waiting with nowhere to go')
  // The stock limit: with the apothecary full of honey, no more honey is loaded.
  m.sta('h.shelf').i[byId['h.shelf'].items.indexOf(22)] = 40
  m.sta('v.ferry').i[crateOf(0).items.indexOf(22)] = 10
  m.invalidate()
  assert.deepEqual(m.destinations(22, 0), [], 'full counter means no destination')
  assert(!m.nextLoad(0).some(([g]) => g === 22), 'honey is not loaded while the counter is full')
  log('PASS nothing ships without an open taker; stock limits stop loading')
}
// 4. The landing pile is only stocked up to what counters can absorb (per-destination stock limit).
{
  const { s, m } = world(0)
  m.sta('v.ferry').i[crateOf(0).items.indexOf(22)] = 40
  const d = m.destinations(22, 0)
  // (A counter keeps half a shelf by default; the room is what it still asks for.)
  assert(d.length === 1 && d[0].room === m.defaultTarget(byId['h.shelf'], 22), 'room equals what the apothecary counter asks for: ' + JSON.stringify(d))
  // Ask for a full shelf (40): with 30 there and 6 on the pile, 4 more may sail.
  m.setCfg('h.shelf', { target: { 22: 40 } })
  m.sta('h.shelf').i[byId['h.shelf'].items.indexOf(22)] = 30
  m.sta('h.land').i[landOf(1).items.indexOf(22)] = 6
  m.invalidate()
  assert.equal(m.destinations(22, 0)[0].room, 4, 'room = counter room 10 − 6 already on the pile')
  // Below the default target nothing more is asked for: the request is what the counter is short of.
  m.setCfg('h.shelf', { target: {} })
  m.invalidate()
  assert.equal(m.destinations(22, 0).length, 0, 'a counter above its target asks for nothing')
  log('PASS per-destination stock limit')
}
// 5. Offline: the chain runs between boats while the game is closed, dock hand included.
{
  const { s, m } = world(0)
  m.sta('v.ferry').i[crateOf(0).items.indexOf(22)] = 12
  s.at -= 10 * 60e3
  G.settle(s)
  const honey = stock(m, 'h.shelf', 22) + landed(m, 1, 22) + s.boat.cargo.filter((c) => c.g === 22).length
  assert(honey >= 12, 'offline honey moved: ' + honey)
  assert(stock(m, 'h.shelf', 22) >= 8, 'the free dock hand put honey on the shelf while away: ' + stock(m, 'h.shelf', 22))
  log('PASS offline shipping with the free dock hand')
}
// 6. The waiting warning: goods that sit on a landing pile with nobody carrying them trigger the hint.
{
  const { s, m } = world(1)
  s.hired['h.dock'] = { lv: [0, 0, 0] }
  s.hands['h.dock'] = { x: 0, y: 0, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
  // Park the dock worker far away and freeze them so the pile really waits.
  m.sta('h.land').i[landOf(1).items.indexOf(22)] = 5
  const before = m.landWait[1]
  for (let i = 0; i < 25 * 30; i++) {
    m.step(1 / 30)
    s.guests = []
    s.hands['h.dock'].x = 40
    s.hands['h.dock'].ph = 0
    s.hands['h.dock'].qty = 0
    m.sta('h.land').i[landOf(1).items.indexOf(22)] = 5
  }
  assert(m.landWait[1] > 20 && m.landWait[1] > before, 'landing wait timer runs: ' + m.landWait[1])
  const hint = G.guide(m)
  assert(hint.id === 'h.land' && hint.text.includes('码头有货待取'), 'hint points at the landing pile: ' + hint.text)
  log('PASS 码头有货待取 warning after goods wait at the dock')
}
log('PASS boat.mjs')
