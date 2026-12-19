// 守护田园, the cozy defense scene (1.20.0). Pests come down three winding paths toward a golden pumpkin
// field; defenses beside the paths frighten them, and a frightened pest turns tail with a puff and a
// squeak and drops coins. A pest that reaches the field takes a pumpkin and goes. Nothing is ever lost but
// pumpkins. Pure rules and data here; the wave runs in game.ts, drawing in scene.ts and art.ts, placing
// defenses in buildmode.ts (the same build mode as the town).
import { type Point, ECON } from './data'

export const GUARD = 9
export const GCOLS = 74
export const GROW0 = 4
export const GROW1 = 14
export const FIELD_X = 58 // the field starts here (cells east of it are the field and the storehouse)
// The three paths, from the west edge to the field: the woods (top), the hills, under the fence (bottom).
export const PATHS: Point[][] = [
  [{ x: 0.5, y: 4.6 }, { x: 12, y: 5.0 }, { x: 20, y: 7.4 }, { x: 31, y: 6.0 }, { x: 43, y: 5.2 }, { x: 52, y: 6.6 }, { x: 58.5, y: 7.2 }],
  [{ x: 0.5, y: 9.2 }, { x: 11, y: 8.4 }, { x: 22, y: 10.6 }, { x: 34, y: 9.0 }, { x: 46, y: 10.4 }, { x: 58.5, y: 9.4 }],
  [{ x: 0.5, y: 12.4 }, { x: 13, y: 12.8 }, { x: 25, y: 11.8 }, { x: 37, y: 13.0 }, { x: 49, y: 12.0 }, { x: 58.5, y: 11.4 }],
]
const seg = (pts: Point[]) => pts.slice(1).map((q, k) => [pts[k], q] as [Point, Point])
const len = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
export const pathLength = (pts: Point[]) => seg(pts).reduce((a, [p, q]) => a + len(p, q), 0)
// The point `d` tiles along a path.
export function along(pts: Point[], d: number): Point {
  for (const [p, q] of seg(pts)) {
    const l = len(p, q)
    if (d <= l) return { x: p.x + ((q.x - p.x) * d) / l, y: p.y + ((q.y - p.y) * d) / l }
    d -= l
  }
  return { ...pts[pts.length - 1] }
}
// Distance from point c to a path.
export function toPath(pts: Point[], c: Point) {
  let best = 1e9
  for (const [p, q] of seg(pts)) {
    const dx = q.x - p.x,
      dy = q.y - p.y,
      l2 = dx * dx + dy * dy
    const u = Math.max(0, Math.min(1, ((c.x - p.x) * dx + (c.y - p.y) * dy) / l2))
    best = Math.min(best, Math.hypot(c.x - (p.x + dx * u), c.y - (p.y + dy * u)))
  }
  return best
}
export const gcell = (x: number, y: number) => y * GCOLS + x
// Cells the paths run over (nothing may stand on them).
export const pathCells = new Set<number>()
for (let y = GROW0; y < GROW1; y++)
  for (let x = 0; x < GCOLS; x++) if (PATHS.some((p) => toPath(p, { x: x + 0.5, y: y + 0.5 }) < 0.85)) pathCells.add(gcell(x, y))
export type PestKind = 'rabbit' | 'crow' | 'mouse' | 'mole'
// (1.21.0: field mice come in little swarms; moles dig along under the path, where only a cat or a net
// trap can get at them.)
export type PestDef = { k: PestKind; key: string; speed: number; fright: number; coin: number; fly: boolean; under: boolean }
export const pestDefs: Record<PestKind, PestDef> = {
  rabbit: { k: 'rabbit', key: 'pest.rabbit', speed: 1.45, fright: 10, coin: 6, fly: false, under: false },
  crow: { k: 'crow', key: 'pest.crow', speed: 2.2, fright: 6, coin: 5, fly: true, under: false },
  mouse: { k: 'mouse', key: 'pest.mouse', speed: 1.9, fright: 3, coin: 2, fly: false, under: false },
  mole: { k: 'mole', key: 'pest.mole', speed: 1.0, fright: 12, coin: 10, fly: false, under: true },
}
export type GuardDef = {
  k: string
  key: string
  w: number
  h: number
  cost: number
  lv: number
  turn: boolean
  range: number // tiles from the middle of the defense
  power: number // fright a second
  slow: number // how much it slows the pests in reach (0 none)
  hits: PestKind[] // the pests it frightens
  chase: boolean // a watchdog or a cat: runs at one pest instead of frightening all in reach
  speed: number // (a chaser) tiles a second
  onPath: boolean // a net trap: goes on a path, not beside it (1.21.0)
  catches: number // (a net trap) how many it catches before it needs resetting
  up: [number, number] // (1.21.0) the good each upgrade wants (item, or −1 for coins only) and how many for level 2 (twice that for 3)
}
const def = (k: string, w: number, h: number, cost: number, extra: Partial<GuardDef>): GuardDef => ({
  k,
  key: 'gd.' + k,
  w,
  h,
  cost: Math.round((cost * ECON) / 10) * 10,
  lv: 1,
  turn: false,
  range: 2.5,
  power: 0,
  slow: 0,
  hits: ['rabbit', 'crow', 'mouse'],
  chase: false,
  speed: 0,
  onPath: false,
  catches: 0,
  up: [-1, 0],
  ...extra,
})
// Goods the upgrades want, shipped in by boat to the valley's supply shed (1.21.0).
export const SCARF = 44,
  HONEY = 22,
  GRILLED = 29,
  DRIEDFISH = 34,
  YARN = 43,
  CUP = 54
export const guardDefs: GuardDef[] = [
  def('scarecrow', 1, 1, 300, { range: 2.8, power: 5, up: [SCARF, 2] }),
  def('sprinkler', 1, 1, 450, { range: 2.4, power: 1.6, slow: 0.45 }),
  def('dog', 2, 2, 1200, { range: 4.8, power: 14, chase: true, speed: 4.6, hits: ['rabbit', 'crow'], up: [GRILLED, 3] }),
  // 1.21.0.
  def('cat', 1, 1, 900, { range: 4.2, power: 16, chase: true, speed: 5.2, hits: ['mouse', 'mole', 'rabbit'], up: [DRIEDFISH, 3] }),
  def('hive', 1, 1, 700, { range: 3.0, power: 4, hits: ['rabbit', 'crow', 'mouse'], up: [HONEY, 3] }),
  def('net', 1, 1, 400, { range: 0.95, onPath: true, catches: 3, hits: ['rabbit', 'mouse', 'mole'], up: [YARN, 2] }),
  def('chime', 1, 1, 500, { range: 3.4, slow: 0.35, hits: ['rabbit', 'crow', 'mouse', 'mole'], up: [CUP, 2] }),
]
// Each level: reach ×1, ×1.15, ×1.3; fright ×1, ×1.6, ×2.3; slowing +0, +0.08, +0.16; a net catches 3, 5, 8.
export const MAXLV = 3
export const reachOf = (d: GuardDef, lv: number) => (d.onPath ? d.range : d.range * [1, 1, 1.15, 1.3][lv])
export const powerOf = (d: GuardDef, lv: number) => d.power * [1, 1, 1.6, 2.3][lv]
export const slowOf = (d: GuardDef, lv: number) => (d.slow ? Math.min(0.7, d.slow + [0, 0, 0.08, 0.16][lv]) : 0)
export const catchesOf = (d: GuardDef, lv: number) => [0, 3, 5, 8][lv] * (d.catches ? 1 : 0)
// What going up to level `to` costs: coins (the price again for 2, twice for 3) and goods.
export const upCost = (d: GuardDef, to: number) => ({ cash: d.cost * (to - 1), item: d.up[0], n: d.up[0] < 0 ? 0 : d.up[1] * (to - 1) })
// Coins put into a defense so far (its price and its upgrades), for selling it.
export const spentOn = (d: GuardDef, lv: number) => d.cost + (lv >= 2 ? d.cost : 0) + (lv >= 3 ? 2 * d.cost : 0)
export const guardDef = Object.fromEntries(guardDefs.map((d) => [d.k, d])) as Record<string, GuardDef>
// A placed defense (top-left cell, turn, level) and the scene's saved state.
export type Defense = { i: number; k: string; x: number; y: number; r: number; lv: number }
// A net trap's state while a wave runs: how many it can still catch, and how long until it is reset.
export type NetState = { left: number; reset: number }
export type Guard = {
  d: Defense[]
  next: number
  wave: number // the next wave to come (1 first)
  best: number // the most waves cleared in a row
  cleared: number // waves cleared with nothing lost
  auto: boolean // waves come on their own, every so often, even while the player is elsewhere (1.21.0)
}
export const freshGuard = (): Guard => ({ d: [], next: 1, wave: 1, best: 0, cleared: 0, auto: false })
export const gsize = (d: GuardDef, r: number): [number, number] => (d.turn && r % 2 ? [d.h, d.w] : [d.w, d.h])
export function gcells(b: { k: string; x: number; y: number; r: number }) {
  const [w, h] = gsize(guardDef[b.k], b.r),
    out: number[] = []
  for (let y = b.y; y < b.y + h; y++) for (let x = b.x; x < b.x + w; x++) out.push(gcell(x, y))
  return out
}
export const gmiddle = (b: { k: string; x: number; y: number; r: number }) => {
  const [w, h] = gsize(guardDef[b.k], b.r)
  return { x: b.x + w / 2, y: b.y + h / 2 }
}
// Why a defense cannot go there ('' when it can).
export function gwhy(g: Guard, k: string, x: number, y: number, r: number, ignore = -1): '' | 'bounds' | 'path' | 'offpath' | 'taken' | 'field' {
  const d = guardDef[k]
  if (!d) return 'bounds'
  const [w, h] = gsize(d, r)
  if (x < 2 || y < GROW0 || y + h > GROW1) return 'bounds'
  if (x + w > FIELD_X - 1) return 'field'
  const used = new Set<number>()
  for (const b of g.d) if (b.i !== ignore) for (const c of gcells(b)) used.add(c)
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) {
      const c = gcell(xx, yy)
      // (A net trap is the other way round: it goes on a path.)
      if (d.onPath ? !pathCells.has(c) : pathCells.has(c)) return d.onPath ? 'offpath' : 'path'
      if (used.has(c)) return 'taken'
    }
  return ''
}
// The pests of wave n: more each wave, spread over the three paths. Crows join from wave 2, little
// swarms of three field mice from wave 3, moles from wave 4 (1.21.0).
export function waveOf(n: number) {
  const count = 6 + 3 * n
  const out: { k: PestKind; path: number; at: number }[] = []
  for (let j = 0; j < count; j++) {
    const path = (j * 7 + n) % 3,
      at = j * 0.55 + Math.floor(j / 6) * 1.2
    if (n >= 3 && j % 5 === 1) {
      for (let q = 0; q < 3; q++) out.push({ k: 'mouse', path, at: at + q * 0.22 })
      continue
    }
    const k: PestKind = n >= 4 && j % 7 === 4 ? 'mole' : n >= 2 && j % 3 === 2 ? 'crow' : 'rabbit'
    out.push({ k, path, at })
  }
  return out
}
// A pest in a wave (not saved: a wave the player leaves simply ends).
export type Pest = { id: number; k: PestKind; path: number; d: number; x: number; y: number; f: number; slow: number; st: 'go' | 'flee' | 'away'; vx: number; vy: number; hop: number }
// Where a flying crow heads: straight for the field from where it came in.
export const crowGoal = (path: number): Point => ({ x: FIELD_X + 1.5, y: [6.4, 9.2, 11.8][path] })
