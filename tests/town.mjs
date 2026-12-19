// The town (1.18.0), pure simulation, on the 240-minute bot save (and tests/fixtures/my-ipad.txt when
// present) with the town opened:
//  1. building: placing (paid, on free cells of the opened area only, never on the square or on another
//     building), moving, turning, removing (80 % back) and undoing each of them; roads in one stroke
//  2. a building works once a road beside it leads to the square; residents move into such homes only,
//     and the town grows a level as it fills
//  3. residents come out of their homes, walk the roads to the shops and buy; the shops are stocked by the
//     boat (the town's dock worker carries from the landing pile)
//  4. the layout, the residents and the shops survive a save and load; a save from before the town loads
//     with an empty town and everything else as it was
import fs from 'node:fs'
import { G, tick, assert, log } from './sim.mjs'
const { Market, byId, jobById, regions } = G
const { TOWN, townDef, cell, COLS } = G.T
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
const row = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, k) => cell(x0 + k, y))
for (const f of saves) {
  const s = load(f)
  assert.deepEqual(s.town.b, [], f + ': the town starts empty')
  const m = new Market(s)
  if (!s.open.includes('r' + TOWN)) s.open.push('r' + TOWN)
  s.region = TOWN
  s.player = { ...regions[TOWN].arrive }
  s.cash = 500000
  // 1. Building.
  {
    const c0 = s.cash
    assert.equal(m.townCan('cottage', 2, 11, 0), 'square', 'not on the square')
    assert.equal(m.townCan('cottage', 40, 6, 0), 'area', 'not past the opened area')
    assert.equal(m.townCan('townhouse', 2, 6, 0), 'level', 'townhouses wait for level 2')
    assert(m.townBuild('cottage', 2, 8, 0), 'a cottage is placed')
    assert.equal(s.cash, c0 - townDef.cottage.cost, 'and paid for')
    assert.equal(m.townCan('cottage', 3, 8, 0), 'taken', 'not on top of another building')
    assert(!m.townBuild('cottage', 3, 9, 0), 'overlap refused')
    const b = s.town.b[0]
    // Move, turn, remove, undo.
    assert(m.townMove(b.i, 4, 8, 0) && b.x === 4, 'moved')
    assert(m.townMove(b.i, 4, 8, 1) && b.r === 1, 'turned')
    assert(m.townUndo() && b.r === 0, 'undo the turn')
    assert(m.townUndo() && b.x === 2, 'undo the move')
    const c1 = s.cash
    assert(m.townRemove(b.i) && !s.town.b.length, 'removed')
    assert.equal(s.cash, c1 + Math.round(townDef.cottage.cost * 0.8), 'with 80 % back')
    assert(m.townUndo() && s.town.b.length === 1 && s.cash === c1, 'undo the removal: back, and paid again')
    assert(m.townUndo() && s.town.b.length === 0 && s.cash === c0, 'undo the placing: gone, fully refunded')
    // Roads in one stroke, undone in one.
    const n = m.townRoad(row(10, 2, 30))
    assert.equal(n, 23, 'a road stroke of 23 cells (the six on the square are skipped)')
    assert(m.townUndo() && s.town.road.length === 0, 'undo the whole stroke')
    log(f + ': PASS place, refuse (square, area, level, overlap), move, turn, remove (80 %), undo each, roads in one stroke')
  }
  // 2. A small town: a road along row 10 (it starts at the square), cottages above it, one cottage with no
  // road, and the two shops below it.
  m.townRoad(row(10, 2, 30))
  // Three cottages and the two shops above the road (a shop serves from its front, so its front faces
  // the road), five cottages below it.
  for (const x of [8, 11, 14]) assert(m.townBuild('cottage', x, 8, x % 3), 'cottage at ' + x + ',8')
  for (const x of [17, 19, 21, 23, 25]) assert(m.townBuild('cottage', x, 11, x % 4), 'cottage at ' + x + ',11')
  assert(m.townBuild('cottage', 30, 5, 0), 'a cottage away from the road')
  assert(m.townBuild('bakery', 18, 8, 0), 'the breakfast shop')
  assert(m.townBuild('florist', 23, 8, 2), 'the florist (mirrored)')
  // (1.19.0: bigger buildings go up as building sites first; the shops open when they are finished.)
  assert(!s.open.includes('z.bakery'), 'a shop still being built is not open yet')
  tick(m, 10)
  assert(s.town.b.every((b) => b.p === 1), 'every site finished')
  assert(s.open.includes('z.bakery') && s.open.includes('z.florist'), 'the shops open')
  const lone = s.town.b.find((b) => b.x === 30)
  assert(!m.townWorks(lone), 'a building with no road does not work')
  assert(s.town.b.filter((b) => b.k === 'cottage' && b.x !== 30).every((b) => m.townWorks(b)), 'the others are joined to the square')
  // The shop's stations stand in its building.
  const bake = byId['z.bshelf'],
    till = byId['z.btill']
  assert(bake.x > 18 && bake.x < 22 && Math.abs(bake.y - 9.62) < 0.01 && till.x > bake.x, 'the breakfast counter and till are in the shop: ' + bake.x + ',' + bake.y)
  assert(byId['z.ftill'].x < byId['z.fshelf'].x, 'the mirrored florist has its till on the left')
  // Residents move in, only into homes with a road.
  tick(m, 45)
  assert.equal(lone.n, 0, 'nobody moves into the house with no road')
  const people = s.town.b.reduce((a, b) => a + b.n, 0)
  assert(people === 24, 'eight cottages fill up: ' + people)
  assert(s.town.lv >= 2, 'the town reached level 2: ' + s.town.lv)
  assert.equal(m.townCan('townhouse', 2, 5, 0), '', 'townhouses now allowed')
  log(f + ': PASS roads join buildings to the square; ' + people + ' residents moved in, none into the house with no road; level ' + s.town.lv)
  // 3. Shopping, with stock from the boat. Hire the shopkeepers, the town's dock worker and the clerks
  // who ship bread, jam, milk, bouquets, flower pots and vases.
  for (const id of ['z.bkeep', 'z.fkeep', 'z.dock', 'v.clerk', 'h.clerk', 'w.clerk']) hire(s, id)
  for (const id of ['h.pot', 'h.pot2']) if (!s.open.includes(id)) s.open.push(id)
  let sold = 0,
    arrived = 0,
    onRoad = 0,
    walking = 0
  const tills = new Set(['z.btill', 'z.ftill'])
  const roads = m.townRoads()
  const orig = m.earn.bind(m)
  m.earn = (n, p, r, by) => {
    if (r === TOWN && tills.has(p.id)) sold++
    return orig(n, p, r, by)
  }
  m.effect = (k, pos, g, r) => {
    if (k === 'hput' && r === TOWN && [byId['z.bshelf'], byId['z.fshelf']].some((p) => Math.abs(p.x - pos.x) < 0.01)) arrived++
  }
  for (let t = 0; t < 10 * 60; t++) {
    tick(m, 1)
    for (const g of s.guests)
      if (g.r === TOWN && g.st === 0) {
        walking++
        if (roads.has(cell(Math.floor(g.x), Math.floor(g.y - 0.1))) || roads.has(cell(Math.floor(g.x), Math.round(g.y - 0.6)))) onRoad++
      }
  }
  log(f + ': in 10 minutes ' + arrived + ' goods reached the town shops, ' + sold + ' sales; walkers on the road ' + onRoad + '/' + walking)
  assert(arrived > 20, 'goods arrive by boat and reach the shops: ' + arrived)
  assert(sold > 30, 'residents buy at the town shops: ' + sold)
  assert(onRoad / walking > 0.7, 'residents walk along the roads: ' + onRoad + '/' + walking)
  log(f + ': PASS residents walk the roads to the shops and buy; the boat stocks the shops')
  // 4. Save and load.
  const keep = JSON.stringify(s.town)
  const back = G.decode(G.encode(s))
  assert(G.valid(back), 'the town saves and loads')
  assert.equal(JSON.stringify(back.town), keep, 'the layout and the residents are as they were')
  const n2 = new Market(back)
  assert(Math.abs(byId['z.bshelf'].x - bake.x) < 1e-9, 'the shop stands where it was after loading')
  assert(n2.townWorks(back.town.b.find((b) => b.k === 'bakery')), 'and still works')
  // A layout that overlaps, or a kind nobody knows, is rejected (the save falls back to a backup).
  const bad = structuredClone(back)
  bad.town.b.push({ ...bad.town.b[0], i: bad.town.next++ })
  assert(!G.valid(bad), 'two buildings on one cell is not a valid save')
  log(f + ': PASS the layout, residents and shops survive a save and load; a broken layout is refused')
}
// A save from before the town (schema 13) migrates with an empty town and the per-scene counters grown.
{
  const s = load('v9-bot90.txt')
  assert.equal(s.version, G.SCHEMA)
  assert.deepEqual(s.town, G.T.freshTown(), 'an older save gets an empty town')
  assert.equal(s.sold.length, regions.length, 'per-scene counters grew')
  log('PASS an older save loads with an empty town')
}
log('PASS town.mjs')
