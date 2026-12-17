import { type Point, type Station, distance, HEIGHT } from './data'

// Rectangle tests use the same floor footprint as the movement controller.
export function blocked(x: number, y: number, solid: Station[], margin = 0) {
  for (const p of solid)
    if (Math.abs(x - p.x) < 1.08 + margin && y > p.y - 2.08 - margin && y < p.y - 0.47 + margin) return true
  return false
}
function clear(a: Point, b: Point, solid: Station[]) {
  const n = Math.ceil(distance(a, b) * 5)
  for (let j = 1; j < n; j++)
    if (blocked(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n, solid, 0.055)) return false
  return true
}
export const minX = 1.7,
  minY = 3.35,
  maxY = HEIGHT - 3
// Half-tile navigation grid. Build a short route only when a leg changes.
// The waypoints are disposable so a saved mid-delivery helper can always replan.
export function path(start: Point, end: Point, solid: Station[], w: number): Point[] {
  if (clear(start, end, solid)) return [end]
  const stride = w * 2 + 4,
    size = stride * (HEIGHT * 2 + 4)
  const id = (p: Point) => Math.round(p.y * 2) * stride + Math.round(p.x * 2)
  const point = (i: number) => ({ x: (i % stride) * 0.5, y: Math.floor(i / stride) * 0.5 })
  const parent = new Int32Array(size).fill(-1),
    q = [id(start)],
    dest = id(end)
  if (q[0] < 0 || q[0] >= size || dest < 0 || dest >= size) return [end]
  parent[q[0]] = 0
  for (let j = 0; j < q.length && parent[dest] < 0; j++) {
    const at = q[j]
    for (const d of [-stride, stride, -1, 1]) {
      const n = at + d
      if (n < 0 || n >= size || parent[n] !== -1) continue
      const { x, y } = point(n)
      if (x < minX || y < minY || y > maxY || x > w - minX || blocked(x, y, solid, 0.07)) continue
      parent[n] = at
      q.push(n)
    }
  }
  if (parent[dest] < 0) return [end]
  const route: Point[] = [end]
  for (let n = parent[dest]; n > 0; n = parent[n]) route.push(point(n))
  route.reverse()
  let a = start
  const out: Point[] = []
  for (let j = 0; j < route.length; ) {
    let k = route.length - 1
    while (k > j && !clear(a, route[k], solid)) k--
    a = route[k]
    out.push(a)
    j = k + 1
  }
  return out
}
