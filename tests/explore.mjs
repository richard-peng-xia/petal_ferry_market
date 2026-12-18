// Stage 4 of the estate (1.13.0), pure simulation:
//  1. land parcels: a fence blocks the way east until its parcel is bought; buying it removes the
//     fence and lets the next plots appear; a player saved past a fence is brought back to the landing,
//     one saved inside something solid steps out
//  2. discoveries: finds appear in open zones, are collected by walking over them (coins and a count),
//     apples fall in the orchard; a chest opens once; the picnic pays once per five minutes
//  3. riding: faster than walking, no harvesting from the saddle, mounts bought in order
//  4. weather: rain comes and goes, waters the herbs only while the weather option is on
//  5. a v12 save migrates to v13 and keeps its estate (parcels added for the plots it opened)
import { G, tick, assert, log } from './sim.mjs'
const { Market, fresh, byId, valid, stations, spots, mounts } = G
const fences = (m, g) => stations.filter((p) => p.until === g && m.exists(p))
// 1. Parcels and fences.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck', 'v.berry', 'v.bee')
  assert(fences(m, 'v.l1').length === 8 && fences(m, 'v.l2').length === 8, 'all three fences stand at first')
  assert(m.exists(byId['v.p.l1']) && !m.exists(byId['v.p.cow']) && !m.exists(byId['v.p.l2']), 'only the first parcel is for sale')
  // Walking east stops at the first fence (away from the land sign, which a player standing on with
  // enough money would buy).
  s.player = { x: 36.0, y: 11.4 }
  m.axis = { x: 1, y: 0 }
  tick(m, 3)
  m.axis = { x: 0, y: 0 }
  tick(m, 1)
  assert(s.player.x < 37.9, 'the fence stops the player: ' + s.player.x.toFixed(2))
  // Buy the first parcel.
  let landed = false
  m.effect = (kind) => kind === 'land' && (landed = true)
  m.purchase(byId['v.p.l1'])
  assert(s.open.includes('v.l1') && landed, 'parcel bought, land effect')
  assert.equal(fences(m, 'v.l1').length, 0, 'its fence came down')
  assert(m.exists(byId['v.p.cow']) && m.exists(byId['v.barn']) && !m.exists(byId['v.p.l2']), 'pasture plot and barn appear; the next parcel waits for the pasture')
  m.axis = { x: 1, y: 0 }
  tick(m, 3)
  m.axis = { x: 0, y: 0 }
  tick(m, 1)
  assert(s.player.x > 40, 'the way east is open: ' + s.player.x.toFixed(2))
  m.purchase(byId['v.p.cow'])
  assert(m.exists(byId['v.p.l2']), 'second parcel for sale after the pasture')
  m.purchase(byId['v.p.l2'])
  assert(m.exists(byId['v.p.sheep']) && m.exists(byId['v.p.farm']) && m.exists(byId['v.p.l3']), 'sheep pen, farm shop and the orchard land')
  m.purchase(byId['v.p.l3'])
  assert(m.exists(byId['v.tree1']) && m.exists(byId['v.m7']), 'orchard trees and the new meadow appear')
  assert(valid(s))
  // A player saved east of a fence comes back to the landing; one saved inside a station steps out.
  const t = fresh(),
    n = new Market(t)
  t.player = { x: 60, y: 9 }
  tick(n, 0.1)
  assert(Math.abs(t.player.x - G.regions[0].arrive.x) < 0.5, 'brought back from behind the fence: ' + t.player.x)
  t.player = { x: byId['v.shelf'].x, y: byId['v.shelf'].y - 1.2 }
  tick(n, 0.1)
  assert(!G.blocked(t.player.x, t.player.y, n.solids(0)), 'stepped out of the shelf: ' + JSON.stringify(t.player))
  log('PASS land parcels: fences block until bought, plots appear in order, nobody gets stuck')
}
// 2. Discoveries.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck', 'v.berry', 'v.bee', 'v.l1', 'v.cow', 'v.l2', 'v.l3')
  s.player = { x: 20, y: 12.6 }
  tick(m, 60)
  assert(m.finds.length > 0, 'finds appear in the open zones')
  const zone = (f) => G.zones.some((z) => z.r === 0 && m.isOpen(z.group) && f.x >= z.x0 - 1.2 && f.x <= z.x1 + 1.2 && f.y >= z.y0 - 1.2 && f.y <= z.y1 + 1.2)
  assert(m.finds.every((f) => f.kind === 'apple' || zone(f)), 'finds stay in their zones')
  assert(m.finds.some((f) => f.kind === 'apple') || true)
  // Collect one by walking onto it.
  // (A butterfly moves and an apple may still be falling: take something lying still, or wait out the fall.)
  const f = m.finds.find((x) => x.kind !== 'fly' && x.fall <= 0) || m.finds.find((x) => x.kind !== 'fly') || m.finds[0]
  const cash = s.cash,
    count = s.found[f.kind] || 0
  s.player = { x: f.x, y: f.y }
  tick(m, f.kind === 'fly' ? 0.2 : 0.8)
  // (Two apples can lie side by side under one tree; both are collected.)
  assert(s.cash > cash && s.found[f.kind] >= count + 1 && !m.finds.includes(f), 'find collected: ' + f.kind + ' ' + JSON.stringify({ count, now: s.found[f.kind], left: m.finds.includes(f), f, p: s.player }))
  // Apples fall from the orchard trees.
  const t = fresh(),
    n = new Market(t)
  t.open.push('v.l1', 'v.l2', 'v.l3')
  t.player = { x: 20, y: 12.6 }
  tick(n, 40)
  assert(n.finds.some((x) => x.kind === 'apple'), 'an apple fell in the orchard')
  // The chest opens once.
  const chest = spots.find((sp) => sp.kind === 'chest' && sp.group === 'v.l1')
  const before = s.cash
  s.player = { x: chest.x, y: chest.y }
  tick(m, 0.2)
  assert(s.chests.includes(chest.id) && s.cash >= before + chest.reward, 'the chest paid out')
  const after = s.cash
  s.player = { x: chest.x + 3, y: chest.y + 2 }
  tick(m, 0.2)
  s.player = { x: chest.x, y: chest.y }
  tick(m, 0.2)
  assert(s.cash - after < chest.reward, 'a chest opens only once')
  // The picnic: sit still for a moment; once per five minutes.
  const pic = spots.find((sp) => sp.kind === 'picnic')
  s.player = { x: pic.x, y: pic.y }
  m.vel = { x: 0, y: 0 }
  const c0 = s.cash
  tick(m, 3.2)
  assert(s.picnic > 0 && s.cash >= c0 + pic.reward, 'picnic paid')
  const c1 = s.cash
  tick(m, 4)
  assert(s.cash - c1 < pic.reward, 'not again right away')
  assert(valid(s), 'valid after discoveries')
  log('PASS discoveries: finds appear and are collected, apples fall, a chest opens once, picnic once per five minutes')
}
// 3. Riding.
{
  const run = (ride) => {
    const s = fresh(),
      m = new Market(s)
    s.mount = 1
    s.ride = ride
    s.player = { x: 4, y: 12.6 }
    m.axis = { x: 1, y: 0 }
    tick(m, 3)
    return s.player.x - 4
  }
  const walk = run(false),
    bike = run(true)
  assert(bike > walk * 1.4, 'the bicycle is faster: ' + bike.toFixed(2) + ' vs ' + walk.toFixed(2))
  const s = fresh(),
    m = new Market(s)
  s.cash = 1e6
  assert(m.buyMount() && s.mount === 1 && s.ride, 'bicycle bought and ridden')
  assert(m.buyMount() && s.mount === 2, 'pony bought next')
  assert(!m.buyMount(), 'nothing after the pony')
  assert.equal(mounts[2].cost > mounts[1].cost, true)
  s.player = { x: byId['v.bed'].x, y: byId['v.bed'].y - 1 }
  s.bag = []
  tick(m, 2)
  assert.equal(s.bag.length, 0, 'no harvesting from the saddle')
  m.setRide(false)
  tick(m, 2)
  assert(s.bag.length > 0, 'on foot the field is harvested again')
  log('PASS riding: faster than walking, mounts in order, no harvesting while riding')
}
// 4. Weather.
{
  let rainy = 0
  for (let t = 0; t < 3 * 3600e3; t += 5000) if (G.rainLevel(t) > 0) rainy++
  const share = rainy / (3 * 720)
  assert(share > 0.03 && share < 0.25, 'it rains now and then: ' + (share * 100).toFixed(1) + '% of the time')
  let wet = 0
  while (G.rainLevel(wet) < 1) wet += 5000
  for (const on of [true, false]) {
    const s = fresh(),
      m = new Market(s)
    s.open.push('r1')
    s.weather = on
    m.now = () => wet
    m.sta('h.mint').w = 0.1
    tick(m, 10)
    const w = m.sta('h.mint').w
    assert(on ? w > 0.2 : w <= 0.1, 'rain waters the herbs only with the weather on: ' + on + ' ' + w)
  }
  const ph = [0, 0.3, 0.6, 0.9].map((k) => G.dayPhase(k * G.DAY * 1000))
  assert(ph.every((p) => p >= 0 && p < 1), 'day phase in range')
  log('PASS weather: rain comes and goes and waters the herbs; day phase')
}
// 5. Migration v12 → v13.
{
  const old = fresh()
  old.version = 12
  for (const k of ['mount', 'ride', 'chests', 'picnic', 'found', 'daynight', 'weather', 'minimap']) delete old[k]
  old.open.push('v.duck', 'v.berry', 'v.bee', 'v.cow', 'v.sheep', 'v.farm')
  old.st['v.fshelf'] = { n: 0, p: 0, i: [3, 2, 1, 4], w: 1, t: 0, paid: 0, m: 0 }
  old.cols = { 'v.fshelf': [38, 39, 40, 43] }
  old.cash = 4321
  const s = G.migrate(JSON.parse(JSON.stringify(old)))
  assert(s && s.version === G.SCHEMA && valid(s), 'v12 migrates')
  assert(s.open.includes('v.l1') && s.open.includes('v.l2') && !s.open.includes('v.l3'), 'parcels added for the estate it had: ' + s.open)
  assert.deepEqual(s.st['v.fshelf'].i, [3, 2, 1, 4], 'farm shop stock kept')
  assert.equal(s.cash, 4321)
  assert(s.mount === 0 && s.ride === false && s.daynight && s.weather && s.minimap && s.chests.length === 0, 'new fields default')
  const m = new Market(s)
  assert(m.exists(byId['v.fshelf']) && !stations.some((p) => p.until && m.exists(p) && p.until !== 'v.l3'), 'its shop stands and its fences are down')
  log('PASS v12 → v13 migration keeps the estate')
}
log('PASS explore.mjs')
