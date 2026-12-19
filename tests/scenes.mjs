// The bigger scenes (1.14.0), pure simulation:
//  1. every scene grew east of its working core; its passenger dock is on the shore near the core
//  2. from the landing, every dock, chest, resting place, station and pad is reachable on foot (a grid
//     walk around everything solid), and nothing the player buys or uses sits inside a landmark
//  3. the open land has finds, a chest and a resting place, and they pay out
//  4. helpers and customers saved inside something solid step out when the scene is shown
import { G, tick, assert, log } from './sim.mjs'
const { Market, fresh, byId, stations, spots, zones, regions, jobs } = G
const s = fresh(),
  m = new Market(s)
m.unlockAll()
s.cash = 1e7
// 1. Sizes and docks.
for (const reg of regions) {
  // (The town, 1.18.0, and 守护田园, 1.20.0, are all open land: the player builds on it.)
  if (reg.id !== G.T.TOWN && reg.id !== G.D.GUARD) assert(reg.w >= reg.core + 20, reg.key + ' grew: ' + reg.w + ' vs core ' + reg.core)
  const dock = stations.find((p) => p.r === reg.id && (p.kind === 'gate' || p.kind === 'dock'))
  // (The village's dock is just past its meadow, before the first parcel of land.)
  const near = reg.id === 0 ? 38.9 : reg.core + 1
  assert(dock && dock.y > 14 && dock.x <= near, reg.key + ' dock on the shore by the core: ' + JSON.stringify(dock && { x: dock.x, y: dock.y }))
}
log('PASS every scene grew; docks on the shore')
// 2. Reachability on a quarter-tile grid, from the landing.
const step = 0.25
for (const reg of regions) {
  const solid = m.solids(reg.id),
    w = reg.w
  const cols = Math.ceil(w / step),
    rows = Math.ceil(16 / step)
  const key = (c, r) => r * cols + c
  const free = (x, y) => x >= 1.7 && x <= w - 1.7 && y >= 3.35 && y <= 15 && !G.blocked(x, y, solid)
  const seen = new Uint8Array(cols * rows)
  const start = reg.arrive
  assert(free(start.x, start.y), reg.key + ' landing is free')
  const queue = [[Math.round(start.x / step), Math.round(start.y / step)]]
  seen[key(...queue[0])] = 1
  while (queue.length) {
    const [c, r] = queue.pop()
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc,
        nr = r + dr
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows || seen[key(nc, nr)]) continue
      if (!free(nc * step, nr * step)) continue
      seen[key(nc, nr)] = 1
      queue.push([nc, nr])
    }
  }
  // A target counts as reached when a reached cell is within reach of it (the near radius).
  const reached = (p, rad = 1.1) => {
    for (let dy = -rad; dy <= rad; dy += step)
      for (let dx = -rad; dx <= rad; dx += step) {
        const c = Math.round((p.x + dx) / step),
          r = Math.round((p.y + dy) / step)
        if (c >= 0 && r >= 0 && c < cols && r < rows && seen[key(c, r)] && Math.hypot(dx, dy) <= rad) return true
      }
    return false
  }
  const targets = [
    // (A station is used from anywhere within its reach: the game's near(), measured from its spot.)
    ...stations.filter((p) => p.r === reg.id && p.kind !== 'scenery' && m.exists(p)).map((p) => ({ id: p.id, x: p.x, y: p.y, rad: p.sweep ? 2.3 : 1.24 })),
    ...spots.filter((sp) => sp.r === reg.id).map((sp) => ({ id: sp.id, x: sp.x, y: sp.y, rad: 0.85 })),
  ]
  const lost = targets.filter((t) => !reached(t, t.rad))
  assert.deepEqual(lost.map((t) => t.id), [], reg.key + ' unreachable')
  // Nothing that is bought or used stands inside a landmark.
  const land = solid.filter((p) => p.kind === 'scenery')
  const inside = stations.filter((p) => p.r === reg.id && p.kind !== 'scenery' && m.exists(p) && G.blocked(p.x, p.y + 1.35, land))
  assert.deepEqual(inside.map((p) => p.id), [], reg.key + ' stations in front of a landmark')
}
log('PASS every station, pad, dock, chest and resting place is reachable from the landing')
// 3. The open land of every other scene (not the town or 守护田园) has finds, a chest and a resting place that pay.
for (const reg of regions.slice(1).filter((r) => r.id !== G.T.TOWN && r.id !== G.D.GUARD)) {
  const z = zones.filter((z) => z.r === reg.id && z.x0 >= reg.core)
  assert(z.length, reg.key + ' has a find zone in its open land')
  const t = fresh(),
    n = new Market(t)
  t.open.push(...Array.from({ length: regions.length - 1 }, (_, i) => 'r' + (i + 1)))
  t.region = reg.id
  t.player = { ...reg.arrive }
  tick(n, 45)
  assert(n.finds.some((f) => f.x >= reg.core), reg.key + ' finds appear in the open land: ' + n.finds.map((f) => f.kind + '@' + f.x.toFixed(0)))
  const chest = spots.find((sp) => sp.r === reg.id && sp.kind === 'chest'),
    rest = spots.find((sp) => sp.r === reg.id && sp.kind === 'picnic')
  const c0 = t.cash
  t.player = { x: chest.x, y: chest.y }
  tick(n, 0.2)
  assert(t.chests.includes(chest.id) && t.cash > c0, reg.key + ' chest opened')
  t.player = { x: rest.x, y: rest.y }
  n.vel = { x: 0, y: 0 }
  const c1 = t.cash
  tick(n, 3.2)
  assert(t.cash > c1 && t.picnic > 0, reg.key + ' resting place paid')
}
log('PASS the open land of every scene has finds, a chest and a resting place')
// 4. Helpers and customers saved inside something solid step out.
{
  const t = fresh(),
    n = new Market(t)
  t.open.push('r1', 'h.mum')
  t.region = 1
  t.player = { ...regions[1].arrive }
  const j = jobs.find((j) => j.r === 1 && j.id === 'h.herb') || jobs.find((j) => j.r === 1)
  t.hired[j.id] = { lv: [0, 0, 0] }
  t.hands[j.id] = { x: 66, y: 4.5, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
  assert(G.blocked(66, 4.5, n.solids(1)), 'the helper starts inside the rocks')
  tick(n, 0.1)
  assert(!G.blocked(t.hands[j.id].x, t.hands[j.id].y, n.solids(1)), 'the helper stepped out: ' + JSON.stringify(t.hands[j.id]))
  log('PASS helpers saved inside a landmark step out')
}
log('PASS scenes.mjs')
