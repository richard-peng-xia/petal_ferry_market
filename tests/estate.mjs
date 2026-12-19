// The estate (1.12.0), with no help from the player:
//  1. milk → cheese and ice cream (with honeycomb) at the estate, sold at the farm shop; cheese reaches
//     the bakery and ice cream the night stall by boat
//  2. milk → milk tea at the tea terraces; wool → yarn at the estate → scarves at the market street
//  3. animals wander inside their pens, greet the player, and can be petted once per cooldown
//  4. the new products are sold in one or two places each; the estate's stations exist only once their
//     plots are open; the village map grew without moving the saved player
//  5. a v11 save migrates to v12 with the new field and nothing lost
import { G, tick, assert, log } from './sim.mjs'
const { Market, fresh, byId, jobById, boatPeriod, valid, goods, stations, pens } = G
const hire = (s, id) => {
  const j = jobById[id]
  assert(j, 'job exists ' + id)
  s.hired[id] = { lv: [1, 1, 1] }
  s.hands[id] = { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
const stock = (m, id, g) => m.sta(id).i[G.slots(byId[id]).indexOf(g)]
const away = (s) => (s.player = { x: 20, y: 12 })
// 1 + 2. Every new chain in one automated run.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck', 'v.berry', 'v.bee', 'v.l1', 'v.cow', 'v.l2', 'v.sheep', 'v.farm', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 't.bake', 't.knit', 'c.tea2', 'c.blend', 'c.milk')
  away(s)
  for (const id of ['v.bee', 'v.milk', 'v.shear', 'v.fcash', 'v.clerk', 'w.dock', 'n.dock', 't.dock', 'c.dock', 'c.pick', 'c.roast']) hire(s, id)
  s.boat.lv = 2
  assert(byId['v.fshelf'].items.join() === '38,39,40,43', 'the farm shop sells milk, cheese, ice cream and yarn: ' + byId['v.fshelf'].items)
  const peak = {}
  const note = (k, v) => (peak[k] = Math.max(peak[k] || 0, v))
  // Ice cream needs milk and honeycomb from one milkmaid, so its first crate sails after about three
  // minutes; run long enough for it to reach the night stall.
  for (let i = 0; i < (16 * boatPeriod(2) + 120) * 30; i++) {
    m.step(1 / 30)
    s.guests = []
    note('cheese', m.sta('v.cheese').n + m.sta('v.cheese').p)
    note('icecream', m.sta('v.icecream').n + m.sta('v.icecream').p)
    note('shopMilk', stock(m, 'v.fshelf', 38))
    note('shopCheese', stock(m, 'v.fshelf', 39))
    note('shopIce', stock(m, 'v.fshelf', 40))
    note('shopYarn', stock(m, 'v.fshelf', 43))
    note('bakeryCheese', stock(m, 'w.shelf', 39))
    note('nightIce', stock(m, 'n.shelf', 40))
    note('milktea', m.sta('c.milktea').n + m.sta('c.milktea').p + stock(m, 'c.shelf', 41))
    note('scarf', m.sta('t.knit').n + m.sta('t.knit').p + stock(m, 't.shelf', 44))
  }
  for (const k of Object.keys(peak)) assert(peak[k] > 0, k + ' happened: ' + JSON.stringify(peak))
  assert(valid(s))
  log('PASS estate chains: milk → cheese / ice cream / milk tea, wool → yarn → scarf, farm shop, bakery, night stall ' + JSON.stringify(peak))
}
// 3. Animals.
{
  const s = fresh(),
    m = new Market(s)
  s.open.push('v.duck', 'v.berry', 'v.bee', 'v.l1', 'v.cow', 'v.l2', 'v.sheep')
  away(s)
  const herd = m.animals(0)
  assert.equal(herd.length, 14, 'five ducks, four cows, five sheep: ' + herd.length)
  const start = herd.map((a) => [a.x, a.y])
  const inPen = (a) => {
    const pen = pens.find((p) => p.id === a.pen)
    return a.x >= pen.x0 - 0.05 && a.x <= pen.x1 + 0.05 && a.y >= pen.y0 - 0.05 && a.y <= pen.y1 + 0.05
  }
  const seen = []
  m.effect = (kind, pos, item, r) => seen.push(kind)
  tick(m, 25)
  assert(herd.every(inPen), 'animals stay in their pens')
  assert(herd.some((a, i) => Math.hypot(a.x - start[i][0], a.y - start[i][1]) > 0.5), 'animals wander')
  assert(!seen.includes('react'), 'nobody greets a player who is far away')
  const cow = herd.find((a) => a.kind === 'cow')
  s.player = { x: cow.x + 0.8, y: cow.y + 0.5 }
  tick(m, 1)
  assert(cow.mood > 0 && seen.includes('react'), 'the cow looks up when the player comes close: mood ' + cow.mood)
  const cash = s.cash
  const got = m.pet(cow)
  assert(got > 0 && s.cash === cash + got && s.pet[cow.id] > 0, 'petting pays a small bonus: ' + got)
  assert.equal(m.pet(cow), 0, 'no second bonus right away')
  s.player = { x: 20, y: 12 }
  assert.equal(m.pet(cow), -1, 'too far away to pet')
  assert(valid(s), 'state valid after petting')
  const back = G.decode(G.encode(s))
  assert(back.pet[cow.id] === s.pet[cow.id], 'petting times survive a save')
  log('PASS animals wander inside their pens, greet the player, can be petted once per cooldown')
}
// 4. Product and layout rules.
{
  const s = fresh(),
    m = new Market(s)
  for (const g of [38, 39, 40, 41, 43, 44]) {
    const sold = stations.filter((p) => p.kind === 'shelf' && !p.store && p.items.includes(g))
    assert(sold.length >= 1 && sold.length <= 2, G.t(goods[g]) + ' is sold in one or two places: ' + sold.map((p) => p.id))
  }
  assert(byId['t.knit'].recipe.includes(43) && byId['c.milktea'].recipe.includes(38) && byId['v.icecream'].recipe.includes(21), 'scarves need yarn, milk tea needs milk, ice cream needs honeycomb')
  assert(!m.exists(byId['v.pail']) && !m.exists(byId['v.wool']) && !m.exists(byId['v.fshelf']), 'the estate stations wait for their plots')
  assert(m.exists(byId['v.m1']) && m.exists(byId['v.gate']) && !m.exists(byId['v.barn']), 'the meadow and the dock are there from the start; the barn comes with the first parcel (1.13.0)')
  assert.equal(m.animals(0).length, 0, 'no animals before the duck yard')
  assert(G.regions[0].w >= 76 && byId['v.fshelf'].x > 50, 'the village map grew eastwards')
  log('PASS new products sold in one or two places; estate opens with its plots')
}
// 5. Migration v11 → v12.
{
  const old = fresh()
  old.version = 11
  delete old.pet
  old.cash = 777
  old.open.push('v.duck', 'v.berry')
  old.player = { x: 40, y: 12 }
  old.st['v.shelf'] = { n: 0, p: 0, i: [1, 2, 3, 4], w: 1, t: 0, paid: 0, m: 0 }
  old.cols = { 'v.shelf': [...byId['v.shelf'].items] }
  const s = G.migrate(JSON.parse(JSON.stringify(old)))
  assert(s && s.version === G.SCHEMA && valid(s), 'v11 migrates')
  assert.deepEqual(s.pet, {}, 'petting record starts empty')
  assert.equal(s.cash, 777)
  assert.deepEqual(s.st['v.shelf'].i, [1, 2, 3, 4], 'village shelf stock kept')
  assert.deepEqual(s.player, { x: 40, y: 12 }, 'player position kept (the map only grew)')
  log('PASS v11 → v12 migration')
}
log('PASS estate.mjs')
