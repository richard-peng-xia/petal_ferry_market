// 1.21.1: buildings must never vanish. Before, a road cell counted as free when placing, so a road could
// be laid twice on a cell and a building could go on a road; the save then failed its check and the game
// fell back to an older save, losing what was built since.
import fs from 'node:fs'
import { G, assert, log } from './sim.mjs'
const { Market, regions } = G
const { TOWN, townDef, cell } = G.T
const s = G.decode(fs.readFileSync('tests/fixtures/v9-bot240.txt', 'utf8').trim())
const m = new Market(s)
s.open.push('r' + TOWN)
s.region = TOWN
s.player = { ...regions[TOWN].arrive }
s.cash = 500000
const row = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, k) => cell(x0 + k, y))
// 1. A road drawn across an existing road only pays for the new cells and never doubles a cell.
assert.equal(m.townRoad(row(9, 4, 12)), 9)
const c0 = s.cash
assert.equal(m.townRoad(row(9, 8, 16)), 4, 'only the 4 new cells are laid')
assert.equal(s.cash, c0 - 4 * townDef.road.cost, 'and only they are paid for')
assert.equal(new Set(s.town.road).size, s.town.road.length, 'no cell has two roads')
assert(G.valid(s), 'still a valid save')
log('PASS a road drawn over a road lays and charges only the new cells')
// 2. A building cannot go on a road, nor be moved onto one; it can still be turned in place.
assert.equal(m.townCan('cottage', 9, 8, 0), 'taken', 'no cottage on the road')
assert(!m.townBuild('cottage', 9, 8, 0), 'refused')
assert(m.townBuild('cottage', 9, 6, 0), 'a cottage off the road')
const b = s.town.b[s.town.b.length - 1]
assert(!m.townMove(b.i, 9, 8, 0), 'cannot be moved onto the road')
assert(m.townMove(b.i, b.x, b.y, b.r), 'stays where it is')
assert(G.valid(s), 'still a valid save')
log('PASS buildings cannot be placed or moved onto roads')
// 3. A save broken by the old bug heals on load and keeps every building.
const broken = structuredClone(s)
broken.town.road.push(broken.town.road[0], broken.town.road[1]) // two cells laid twice
const under = G.T.cellsOf(b)[0]
broken.town.road.push(under) // and a road under the cottage
assert(!G.valid(broken), 'the broken save fails the check as it is')
const before = broken.town.b.length,
  cash = broken.cash
const healed = G.decode(G.encode(broken))
assert(healed && G.valid(healed), 'it loads')
assert.equal(healed.town.b.length, before, 'every building is still there')
assert(!healed.town.road.includes(under), 'the road under the cottage is lifted')
assert.equal(new Set(healed.town.road).size, healed.town.road.length, 'one road per cell')
assert(healed.cash >= cash + townDef.road.cost, 'the lifted road is refunded')
log('PASS a save broken by the old bug loads with all its buildings')
