// The town (1.18.0, 小镇建造): a scene the player builds. Buildings sit on a soft grid of one-tile cells.
// Roads join them to the town square by the ferry; a building works once a road beside it leads to the
// square. Homes fill with residents, who walk along the roads to the town's shops. A shop is a pair of
// ordinary stations (a counter and a till, with a hire pad for its shopkeeper) that move with their
// building, so the boat, the dock worker, the 需要雇佣 lines and the queues all work as everywhere else.
// Pure rules here; drawing in scene.ts and art.ts, build mode in main.ts.
import { type Point, type Station, byId, ECON } from './data'

export const TOWN = 8
export const COLS = 90 // cells across (one tile each)
export const ROW0 = 4 // first buildable row
export const ROW1 = 13 // rows end here (below are the shore and the pier, with its pads)
// The town square by the ferry: cobbled cells that count as road and are never built over, and the
// main street along the shore to the passenger dock.
export const SQUARE: [number, number][] = []
for (let x = 1; x <= 7; x++) for (let y = 10; y <= 12; y++) SQUARE.push([x, y])
for (let x = 8; x <= 16; x++) SQUARE.push([x, 12])
// How far east the town may build at each level (cells), and the residents each level needs.
export const AREA = [0, 34, 50, 66, 89]
export const LEVELS = [0, 0, 14, 40, 100] // residents needed for levels 1..4
export type TownDef = {
  k: string
  key: string
  w: number
  h: number
  cost: number
  lv: number // town level that unlocks it
  home: number // residents it houses
  shop: string // station group of a shop
  joy: number // happiness it spreads (stage 2)
  turn: boolean // can stand sideways (a shop only mirrors)
}
const def = (k: string, w: number, h: number, cost: number, lv: number, extra: Partial<TownDef> = {}): TownDef => ({
  k,
  key: 'tb.' + k,
  w,
  h,
  cost: Math.round((cost * ECON) / 10) * 10,
  lv,
  home: 0,
  shop: '',
  joy: 0,
  turn: true,
  ...extra,
})
export const townDefs: TownDef[] = [
  def('road', 1, 1, 20, 1, { turn: false }),
  def('cottage', 2, 2, 400, 1, { home: 3 }),
  def('townhouse', 3, 2, 1600, 2, { home: 8 }),
  def('apartment', 3, 3, 4800, 3, { home: 20 }),
  def('bakery', 4, 2, 3000, 1, { shop: 'z.bakery', turn: false }),
  def('florist', 4, 2, 3600, 1, { shop: 'z.florist', turn: false }),
]
export const townDef = Object.fromEntries(townDefs.map((d) => [d.k, d])) as Record<string, TownDef>
export type Building = { i: number; k: string; x: number; y: number; r: number; n: number }
export type Town = { b: Building[]; road: number[]; next: number; lv: number }
export const freshTown = (): Town => ({ b: [], road: [], next: 1, lv: 1 })
export const cell = (x: number, y: number) => y * COLS + x
export const cellXY = (c: number): [number, number] => [c % COLS, Math.floor(c / COLS)]
// Footprint after rotation: odd turns stand sideways (shops only mirror, so they keep their shape).
export const size = (d: TownDef, r: number): [number, number] => (d.turn && r % 2 ? [d.h, d.w] : [d.w, d.h])
export function cellsOf(b: { k: string; x: number; y: number; r: number }) {
  const [w, h] = size(townDef[b.k], b.r),
    out: number[] = []
  for (let y = b.y; y < b.y + h; y++) for (let x = b.x; x < b.x + w; x++) out.push(cell(x, y))
  return out
}
const squareCells = new Set(SQUARE.map(([x, y]) => cell(x, y)))
export const isSquare = (c: number) => squareCells.has(c)
// What stands on every cell: a building's id, -1 road.
export function occupancy(t: Town) {
  const at = new Map<number, number>()
  for (const c of t.road) at.set(c, -1)
  for (const b of t.b) for (const c of cellsOf(b)) at.set(c, b.i)
  return at
}
// Why a building cannot go there ('' when it can): out of the map, past the area the town has opened,
// on the square, on something else, or a kind the town has not unlocked.
export function why(t: Town, k: string, x: number, y: number, r: number, ignore = -1, at = occupancy(t)): '' | 'bounds' | 'area' | 'square' | 'taken' | 'level' {
  const d = townDef[k]
  if (!d) return 'bounds'
  if (d.lv > t.lv) return 'level'
  const [w, h] = size(d, r)
  if (x < 1 || y < ROW0 || y + h > ROW1 || x + w > COLS - 1) return 'bounds'
  if (x + w - 1 > AREA[Math.min(t.lv, AREA.length - 1)]) return 'area'
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) {
      const c = cell(xx, yy)
      if (squareCells.has(c)) return 'square'
      const o = at.get(c)
      if (o !== undefined && o !== ignore) return 'taken'
    }
  return ''
}
// Road cells (and the square) that lead to the square.
export function linkedRoads(t: Town) {
  const road = new Set(t.road)
  const seen = new Set<number>(squareCells)
  const queue = [...squareCells]
  while (queue.length) {
    const c = queue.pop()!
    const [x, y] = cellXY(c)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = cell(x + dx, y + dy)
      if (x + dx < 0 || x + dx >= COLS || seen.has(n) || !road.has(n)) continue
      seen.add(n)
      queue.push(n)
    }
  }
  return seen
}
// A building works when a road beside it (or the square) leads to the square.
export function linked(b: Building, roads: Set<number>) {
  const [w, h] = size(townDef[b.k], b.r)
  for (let x = b.x; x < b.x + w; x++) if (roads.has(cell(x, b.y - 1)) || roads.has(cell(x, b.y + h))) return true
  for (let y = b.y; y < b.y + h; y++) if (roads.has(cell(b.x - 1, y)) || roads.has(cell(b.x + w, y))) return true
  return false
}
// The road cell a building's door opens onto (the nearest linked one beside it), or undefined.
export function doorOf(b: Building, roads: Set<number>): Point | undefined {
  const [w, h] = size(townDef[b.k], b.r)
  const cx = b.x + w / 2,
    cy = b.y + h / 2
  let best: Point | undefined,
    d = 1e9
  const look = (x: number, y: number) => {
    if (!roads.has(cell(x, y))) return
    const e = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) + (y >= b.y + h ? -0.5 : 0)
    if (e < d) [best, d] = [{ x: x + 0.5, y: y + 0.6 }, e]
  }
  for (let x = b.x; x < b.x + w; x++) [look(x, b.y + h), look(x, b.y - 1)]
  for (let y = b.y; y < b.y + h; y++) [look(b.x - 1, y), look(b.x + w, y)]
  return best
}
export const residents = (t: Town) => t.b.reduce((a, b) => a + (townDef[b.k]?.home ? b.n : 0), 0)
export const capacity = (t: Town) => t.b.reduce((a, b) => a + (townDef[b.k]?.home || 0), 0)
export function levelFor(n: number) {
  let lv = 1
  for (let k = 2; k < LEVELS.length; k++) if (n >= LEVELS[k]) lv = k
  return lv
}
// Where a shop's stations stand inside its building: the counter and the till in front, the shopkeeper's
// hire pad at the front corner. Mirrored when the shop is turned round.
export function placeShop(b: Building) {
  const d = townDef[b.k]
  if (!d?.shop) return
  const flip = b.r === 2
  const [shelf, till, pad] = shopIds(d.shop)
  const front = b.y + 1.62
  set(shelf, flip ? b.x + 2.9 : b.x + 1.1, front)
  set(till, flip ? b.x + 1.1 : b.x + 2.9, front)
  set(pad, flip ? b.x + 3.75 : b.x + 0.25, b.y + 2.75)
}
const set = (id: string, x: number, y: number) => {
  const p: Station | undefined = byId[id]
  if (p) [p.x, p.y] = [x, y]
}
// The station ids of a shop group: its counter, its till and its shopkeeper's hire pad.
const parts: Record<string, [string, string, string]> = {
  'z.bakery': ['z.bshelf', 'z.btill', 'z.h.bkeep'],
  'z.florist': ['z.fshelf', 'z.ftill', 'z.h.fkeep'],
}
export const shopIds = (group: string) => parts[group]
// Put every built shop's stations where its building stands; unbuilt shops wait off to the side.
export function applyLayout(t: Town) {
  for (const d of townDefs)
    if (d.shop) {
      const [shelf, till, pad] = shopIds(d.shop)
      set(shelf, 2, 4.6)
      set(till, 4, 4.6)
      set(pad, 6, 4.6)
    }
  for (const b of t.b) placeShop(b)
}
// A walk along the roads from a to b: the cell centres in between, ending at b. Undefined when no road
// route joins them (the caller then walks straight).
export function roadPath(t: Town, roads: Set<number>, a: Point, b: Point): Point[] | undefined {
  const near = (p: Point) => {
    const x = Math.floor(p.x),
      y = Math.floor(p.y - 0.1)
    let best = -1,
      d = 2.6
    for (let yy = y - 2; yy <= y + 2; yy++)
      for (let xx = x - 2; xx <= x + 2; xx++) {
        const c = cell(xx, yy)
        if (!roads.has(c)) continue
        const e = Math.hypot(xx + 0.5 - p.x, yy + 0.6 - p.y)
        if (e < d) [best, d] = [c, e]
      }
    return best
  }
  const s = near(a),
    e = near(b)
  if (s < 0 || e < 0) return
  const prev = new Map<number, number>([[s, -1]])
  const queue = [s]
  for (let k = 0; k < queue.length && !prev.has(e); k++) {
    const c = queue[k]
    const [x, y] = cellXY(c)
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = cell(x + dx, y + dy)
      if (prev.has(n) || !roads.has(n)) continue
      prev.set(n, c)
      queue.push(n)
    }
  }
  if (!prev.has(e)) return
  const out: Point[] = []
  for (let c = e; c >= 0; c = prev.get(c)!) {
    const [x, y] = cellXY(c)
    out.unshift({ x: x + 0.5, y: y + 0.6 })
  }
  out.push(b)
  void t
  return out
}
