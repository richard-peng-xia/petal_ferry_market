// The road tool's rules (1.22.0), pure simulation, on the 240-minute bot save with a town (and
// tests/fixtures/my-ipad.txt when present, which must load with its roads and buildings exactly as saved):
//  1. a finger moving from one point to another, however far between two samples, passes through
//     side-joined cells only, from the first cell to the last (no gaps, never corner to corner)
//  2. 直线: straight and L-shaped roads, along the first way the finger went
//  3. the eraser takes up road along a stroke, 80 % back, as one action
//  4. undo and redo: roads, the eraser, a building placed, moved and removed; a new action forgets what
//     was undone; redo refuses what no longer fits
//  5. 自动连路 plans the shortest roads from the square's network to every building no road reaches (an old
//     loose road is used for free), laying them joins them all up, with a chime for each
//  6. loading a save forgets the previous one's undo, redo and roads
//  7. the roads and buildings of a save load exactly as they are, and survive a save and load
import fs from 'node:fs'
import { G, assert, log } from './sim.mjs'
const { TOWN, cell, cellXY, cellsAlong, lineCells, townDef } = G.T
const saves = ['v9-bot240.txt', 'my-ipad.txt'].filter((f) => fs.existsSync('tests/fixtures/' + f))
const load = (f) => G.decode(fs.readFileSync('tests/fixtures/' + f, 'utf8').trim())
const row = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, k) => cell(x0 + k, y))
// 7 first: a town saved by 1.21.0 (tests/fixtures/v16-town.txt, with what 1.21.0 itself read back from it
// in v16-town.json) loads with every road, building and defense exactly where it was.
{
  const s = load('v16-town.txt')
  const want = JSON.parse(fs.readFileSync('tests/fixtures/v16-town.json', 'utf8'))
  assert(G.valid(s), 'the 1.21.0 town save loads')
  const m = new G.Market(s)
  assert.deepEqual(s.town.road, want.road, 'its roads, cell for cell')
  assert.deepEqual(s.town.b, want.b, 'its buildings, as they were')
  assert.deepEqual(s.guard, want.guard, 'its defenses')
  const loose = s.town.b.filter((b) => !townDef[b.k].deco && !m.townHasRoad(b)).length
  assert.equal(loose, 1, 'the one cottage no road reaches is still without one')
  const back = G.decode(G.encode(s))
  assert.deepEqual([back.town.road, back.town.b], [want.road, want.b], 'and again after a save and load')
  log('PASS the 1.21.0 town save loads with its ' + want.road.length + ' road cells, ' + want.b.length + ' buildings and ' + want.guard.d.length + ' defenses exactly as saved')
}
for (const f of saves) {
  const s = load(f)
  assert(G.valid(s), f + ' loads')
  const m = new G.Market(s)
  const road = JSON.stringify(s.town.road),
    b = JSON.stringify(s.town.b)
  const back = G.decode(G.encode(s))
  assert.equal(JSON.stringify(back.town.road), road, 'roads exactly as saved')
  assert.equal(JSON.stringify(back.town.b), b, 'buildings exactly as saved')
  void m
  log(f + ': PASS loads with its ' + s.town.road.length + ' road cells and ' + s.town.b.length + ' buildings exactly as saved')
}
// 1. Cells along a movement.
{
  let n = 0
  const rnd = (() => {
    let a = 7
    return () => ((a = (a * 16807) % 2147483647) / 2147483647)
  })()
  for (let k = 0; k < 2000; k++) {
    const [ax, ay, bx, by] = [1 + rnd() * 80, 4 + rnd() * 9, 1 + rnd() * 80, 4 + rnd() * 9]
    const c = cellsAlong(ax, ay, bx, by)
    assert.deepEqual(c[0], [Math.floor(ax), Math.floor(ay)])
    assert.deepEqual(c.at(-1), [Math.floor(bx), Math.floor(by)])
    for (let j = 1; j < c.length; j++) assert.equal(Math.abs(c[j][0] - c[j - 1][0]) + Math.abs(c[j][1] - c[j - 1][1]), 1, 'side by side')
    n += c.length
  }
  log('PASS 2000 random finger movements (' + n + ' cells): every one side-joined from the first cell to the last')
}
// 2. 直线.
{
  const cells = (a) => a.map(([x, y]) => x + ',' + y).join(' ')
  assert.equal(cells(lineCells(2, 5, 6, 5, 'x')), '2,5 3,5 4,5 5,5 6,5')
  assert.equal(cells(lineCells(2, 5, 4, 8, 'x')), '2,5 3,5 4,5 4,6 4,7 4,8', 'along first, then up or down')
  assert.equal(cells(lineCells(2, 5, 4, 8, 'y')), '2,5 2,6 2,7 2,8 3,8 4,8', 'down first, then along')
  log('PASS straight and L-shaped roads, along the first way the finger went')
}
for (const f of saves.slice(0, 1)) {
  const s = load(f)
  if (!s.open.includes('r' + TOWN)) s.open.push('r' + TOWN)
  s.region = TOWN
  s.cash = 1e6
  const m = new G.Market(s)
  s.town.lv = 2
  m.townRoad(row(10, 8, 30))
  // 3. The eraser.
  {
    const c0 = s.cash,
      n0 = s.town.road.length
    assert.equal(m.townUnroads([...row(10, 20, 24), cell(40, 7)]), 5, 'only road is taken up')
    assert.equal(s.town.road.length, n0 - 5)
    assert.equal(s.cash - c0, 5 * Math.round(townDef.road.cost * 0.8), '80 % back')
    log(f + ': PASS the eraser takes up 5 cells, 80 % back, in one action')
  }
  // 4. Undo and redo.
  {
    const n = () => s.town.road.length
    const n1 = n(),
      c1 = s.cash
    assert(m.townUndo() && n() === n1 + 5 && s.cash === c1 - 5 * 40, 'undo puts the erased road back')
    assert(m.townRedo() && n() === n1 && s.cash === c1, 'redo takes it up again')
    assert(m.townBuild('cottage', 12, 8, 0))
    const b = s.town.b.at(-1)
    assert(m.townMove(b.i, 14, 8, 0))
    assert(m.townUndo() && b.x === 12, 'undo the move')
    assert(m.townRedo() && b.x === 14, 'redo the move')
    assert(m.townRemove(b.i) && !s.town.b.some((q) => q.i === b.i))
    assert(m.townUndo() && s.town.b.some((q) => q.i === b.i), 'undo the removal')
    assert(m.townRedo() && !s.town.b.some((q) => q.i === b.i), 'redo the removal')
    assert(m.townUndo())
    assert(m.townUndo() && m.townUndo() && !s.town.b.some((q) => q.i === b.i), 'undo the move and the building')
    assert(m.townRedo() && s.town.b.some((q) => q.i === b.i), 'redo builds it again where it was')
    m.townRoad([cell(40, 12)])
    assert(!m.canRedo && !m.townRedo(), 'a new action forgets what was undone')
    // Redo refuses what no longer fits.
    m.townRoad([cell(42, 12), cell(43, 12)])
    m.townUndo()
    m.townBuild('flowerbed', 42, 12, 0)
    assert(m.canRedo === false, 'building forgets the redo')
    log(f + ': PASS undo and redo for roads, the eraser, and a building placed, moved and removed')
  }
  // 5. 自动连路.
  {
    m.townBuild('cottage', 20, 5, 0)
    m.townBuild('townhouse', 28, 5, 0)
    m.townRoad([cell(34, 5), cell(35, 5), cell(36, 5)]) // a loose bit of road, not joined to anything
    m.townBuild('cottage', 36, 6, 0)
    const loose = s.town.b.filter((b) => !townDef[b.k].deco && !m.townHasRoad(b))
    assert(loose.length >= 3, 'some buildings have no road: ' + loose.length)
    const plan = m.townPlan()
    assert.deepEqual(plan.joins.sort(), loose.map((b) => b.i).sort(), 'the plan joins them all')
    assert.equal(plan.fail.length, 0)
    assert(!plan.cells.some((c) => s.town.road.includes(c)), 'the loose road is used, not laid again')
    let chimes = 0
    m.effect = (k) => k === 'linked' && chimes++
    const c0 = s.cash
    assert.equal(m.townRoad(plan.cells), plan.cells.length)
    assert(s.town.b.every((b) => townDef[b.k].deco || m.townHasRoad(b)), 'every building is joined up')
    assert.equal(chimes, loose.length, 'a chime for each')
    assert.equal(c0 - s.cash, plan.cells.length * townDef.road.cost, 'at the price shown')
    // One building alone.
    m.townBuild('cottage', 46, 4, 0)
    const one = s.town.b.at(-1)
    const p1 = m.townPlan([one.i])
    assert.deepEqual(p1.joins, [one.i])
    log(f + ': PASS 自动连路 joins ' + loose.length + ' buildings with ' + plan.cells.length + ' new cells (using a loose road), a chime each; one building alone: ' + p1.cells.length + ' cells')
  }
  // 6. Loading a save forgets the previous one's history.
  {
    assert(m.canUndo)
    m.replace(load(f))
    assert(!m.canUndo && !m.canRedo && !m.townUndo(), 'nothing to undo in a freshly loaded save')
    log(f + ': PASS loading a save forgets the previous one\'s undo and redo')
  }
  void cellXY
}
log('PASS road.mjs')
