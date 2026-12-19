import assert from 'node:assert/strict'
import { build } from 'esbuild'
const [{ text }] = (
  await build({
    stdin: {
      contents: "export * from './src/game';export * from './src/save';export * from './src/data';export * from './src/guide';export { blocked } from './src/paths';export * as T from './src/town';export * as D from './src/guard';",
      resolveDir: process.cwd(),
    },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  })
).outputFiles
const G = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
const { Market, fresh, byId, price, regions } = G
const tick = (m, seconds) => {
  for (let n = 0; n < seconds * 30; n++) m.step(1 / 30)
}
const at = (m, id, dx = 0, dy = 1.1) => {
  const p = byId[id]
  // Walkable fields are harvested from inside; other stations from their front.
  m.s.player = p.sweep ? { x: p.x + dx, y: p.y - 1.3 } : { x: p.x + dx, y: p.y + dy }
  tick(m, 0.3)
}
const log = (...a) => console.log(...a)
export { G, tick, at, assert, log }
if (process.argv[1].endsWith('sim.mjs')) {
  // 1. Stacking: a sweep through the flower field fills the stack, then it unloads at the bench.
  {
    const s = fresh(), m = new Market(s)
    const bed = m.sta('v.bed')
    assert.equal(bed.n, 40, 'field starts full')
    m.s.player = { x: 2.6, y: 8.9 }
    m.axis = { x: 1, y: 0 } // sweep across the field
    tick(m, 0.9)
    m.axis = { x: 0, y: 0 }
    tick(m, 0.3)
    assert.equal(s.bag.length, m.max, 'stack filled by sweeping: ' + s.bag.length)
    assert(bed.n < 40, 'plants were cut: ' + bed.n)
    assert(m.streak >= 5, 'pickup streak ' + m.streak)
    tick(m, 6)
    assert(bed.n > m.max - 40 + 5, 'field regrows: ' + bed.n)
    at(m, 'v.wrap')
    tick(m, 1)
    assert.equal(s.bag.length, 0)
    m.s.player = { x: 20, y: 12 }
    tick(m, 8)
    assert.equal(m.sta('v.wrap').n, 5, 'five bouquets from ten flowers')
    at(m, 'v.wrap')
    tick(m, 0.5)
    assert.deepEqual(s.bag, [5, 5, 5, 5, 5])
    at(m, 'v.shelf')
    tick(m, 0.5)
    assert.equal(m.sta('v.shelf').i[0], 5)
    tick(m, 6)
    assert(s.guests.length > 0, 'guests spawned')
    at(m, 'v.till')
    tick(m, 40)
    assert(s.orders >= 1, 'sold ' + s.orders)
    assert(s.drops.length >= 1 || s.cash > 0, 'drops or cash')
    m.s.player = { x: byId['v.till'].x + 0.9, y: byId['v.till'].y + 1.6 }
    tick(m, 1)
    assert(s.cash >= 12, 'collected ' + s.cash)
    // Movement is gentle: most of the top speed (2.6 tiles/s) within a third of a second, full speed by
    // three quarters, and a glide to a stop over the same time.
    m.axis = { x: 1, y: 0 }
    tick(m, 0.3)
    assert(m.vel.x > 2.0 && m.vel.x < 2.5, 'accelerated gently to ' + m.vel.x)
    tick(m, 0.5)
    assert(m.vel.x > 2.55 && m.vel.x <= 2.6, 'reached top speed ' + m.vel.x)
    m.axis = { x: 0, y: 0 }
    tick(m, 0.4)
    assert(m.vel.x < 0.3 && m.vel.x > 0.02, 'stopped smoothly to ' + m.vel.x)
    log('PASS stacking, shelf, queue, register, coins', s.cash, 'cash', s.guests.length, 'guests')
  }
  // 1b. Delivery boat: goods in the village crate reach the apothecary and the café on the next trip.
  {
    const s = fresh(), m = new Market(s)
    s.open.push('v.duck', 'v.berry', 'v.bee', 'r1', 'r2', 'i.cafe')
    const crate = G.crateOf(0)
    assert(crate.items.includes(22) && crate.items.includes(6), 'village crate accepts honey and egg cartons ' + crate.items)
    m.sta('v.ferry').i[crate.items.indexOf(22)] = 5
    m.sta('v.ferry').i[crate.items.indexOf(6)] = 3
    s.player = { x: 24, y: 12.6 }
    s.guests = []
    let arrived = false
    const landed = (r, g) => (m.landing(r).find(([x]) => x === g) || [g, 0])[1]
    // The boat loads on one call and unloads on the next, so goods ride it visibly for a whole period.
    // The free dock hand then carries arrivals on, so count the landing pile and the counters together.
    const hillHoney0 = () => landed(1, 22) + m.sta('h.shelf').i[byId['h.shelf'].items.indexOf(22)]
    const innBouquets = () => landed(2, 6) + m.sta('i.cshelf').i[byId['i.cshelf'].items.indexOf(6)]
    let afloat = false
    for (let i = 0; i < 75 * 30 && !arrived; i++) {
      m.step(1 / 30)
      s.guests = []
      if (s.boat.cargo.length) afloat = true
      arrived = hillHoney0() === 5 && innBouquets() === 3
    }
    assert(afloat, 'cargo rode the boat between two calls')
    assert(arrived, 'boat delivered to the landing piles: hill ' + JSON.stringify(m.landing(1)) + ' inn ' + JSON.stringify(m.landing(2)))
    assert.equal(m.sta('v.ferry').i.reduce((a, b) => a + b, 0), 0, 'crate emptied: ' + m.sta('v.ferry').i)
    // 1.15.0: only once the hill brews tea (the chrysanthemum field) is it reported missing from there.
    assert(!m.missing(byId['i.cshelf']).some(([g]) => g === 16), 'tea is not reported missing while nothing makes it')
    s.open.push('h.mum')
    m.invalidate()
    assert(m.missing(byId['i.cshelf']).some(([g, r]) => g === 16 && r === 1), 'café reports missing tea from the hillside')
    s.open.splice(s.open.indexOf('h.mum'), 1)
    m.invalidate()
    // The player can carry arrivals from the landing pile to the counter too.
    s.region = 2
    m.sta('i.land').i[G.landOf(2).items.indexOf(6)] = 3
    at(m, 'i.land', 0, 0.3)
    tick(m, 1)
    assert(s.bag.includes(6), 'player picked egg cartons off the landing pile: ' + s.bag)
    at(m, 'i.cshelf')
    tick(m, 1)
    assert(m.sta('i.cshelf').i[byId['i.cshelf'].items.indexOf(6)] >= 1, 'egg cartons reached the café shelf')
    // Offline: a full crate is delivered while the game was closed, and the free dock hand puts it on the shelf.
    const hillHoney = () => landed(1, 22) + m.sta('h.shelf').i[byId['h.shelf'].items.indexOf(22)] + s.boat.cargo.filter((c) => c.g === 22).length
    const hadHoney = hillHoney()
    // (The apothecary keeps half a shelf by default; ask for a full one so all 8 jars are wanted.)
    m.setCfg('h.shelf', { target: { 22: 40 } })
    m.sta('v.ferry').i[crate.items.indexOf(22)] = 8
    s.at -= 3600e3
    G.settle(s)
    assert(hillHoney() >= hadHoney + 8, 'offline trips moved the honey: ' + hillHoney() + ' vs ' + hadHoney)
    log('PASS delivery boat: crate → boat → landing piles → counter, offline trips')
  }
  // 1c. Shipping staff: a clerk fills the village crate, a dock worker empties the inn's landing pile.
  {
    const s = fresh(), m = new Market(s)
    s.open.push('v.duck', 'v.berry', 'v.bee', 'r1', 'r2', 'i.cafe')
    for (const id of ['v.clerk', 'i.dock']) {
      const j = G.jobById[id]
      assert(j, 'job exists ' + id)
      s.hired[id] = { lv: [0, 0, 0] }
      s.hands[id] = { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
    }
    m.sta('v.jar').n = 6
    m.sta('v.pack').n = 6
    s.player = { x: 24, y: 12.6 }
    let crateFilled = false, landed = false, cafe = false
    for (let i = 0; i < 120 * 30 && !cafe; i++) {
      m.step(1 / 30)
      s.guests = []
      const cs = m.sta('v.ferry')
      if (cs.i.some((n) => n > 0)) crateFilled = true
      if (m.landing(2).length) landed = true
      if (m.sta('i.cshelf').i[byId['i.cshelf'].items.indexOf(6)] > 0) cafe = true
    }
    assert(crateFilled, 'clerk filled the crate')
    assert(landed, 'boat unloaded onto the landing pile')
    assert(cafe, 'dock worker carried goods to the café: ' + m.sta('i.cshelf').i + ' hill ' + m.sta('h.shelf').i)
    // Crate choices: switching honey off keeps it out of the next load; a limit caps it; manual splits route it.
    m.sta('v.ferry').i[G.crateOf(0).items.indexOf(22)] = 12
    m.setRule('v.ferry', 22, { limit: 0 })
    assert(!m.nextLoad(0).some(([g]) => g === 22), 'honey excluded from the next load')
    m.setRule('v.ferry', 22, { limit: 5 })
    assert(m.nextLoad(0).some(([g, n]) => g === 22 && n === 5), 'honey limited to 5 per boat')
    m.setRule('v.ferry', 22, { limit: -1, mode: 'auto' })
    const auto = m.nextLoad(0).filter(([g]) => g === 22)
    assert(auto.length >= 1 && auto[0][2] >= 0, 'auto mode picks a destination scene: ' + JSON.stringify(auto))
    // Strawberry jam is an ingredient for the inn's toast table (and the windmill's jam buns when open):
    // the crate ships it there only, and a manual choice can pin one destination.
    m.sta('v.ferry').i[G.crateOf(0).items.indexOf(7)] = 12
    assert(!G.byId['h.shelf'].items.includes(7) && !G.byId['n.shelf'].items.includes(7), 'jam is no longer resold at the apothecary or the night stall')
    m.setRule('v.ferry', 7, { mode: 'manual', split: { 2: 1 } })
    const only = m.nextLoad(0).filter(([g]) => g === 7)
    assert(only.length && only.every(([, , to]) => to === 2), 'manual choice sends jam to the inn only: ' + JSON.stringify(only))
    m.setRule('v.ferry', 7, { limit: -1, mode: 'auto', split: {} })
    m.setRule('v.ferry', 22, { limit: -1, mode: 'auto', split: {} })
    assert(!s.ship['v.ferry'], 'default rules are not stored')
    const autoJam = m.nextLoad(0).filter(([g]) => g === 7)
    assert(autoJam.length >= 1, 'auto mode routes jam somewhere: ' + JSON.stringify(autoJam))
    // With 12 jars and several open scenes that want jam, auto mode shares them rather than sending all to one place.
    const openDests = m.destinations(7, 0).length
    assert(openDests < 2 || autoJam.length >= 2, 'auto mode shares jam between scenes: ' + JSON.stringify(autoJam) + ' of ' + openDests)
    // The load is what the destinations ask for (the toast table keeps six jars by default), never more.
    const asked = m.shipRoom(7, 0)
    assert(autoJam.reduce((a, [, n]) => a + n, 0) === Math.min(12, asked), 'auto mode ships what is asked for: ' + JSON.stringify(autoJam) + ' asked ' + asked)
    // 1.11.0: shops with a theme. Every product is sold in one or two places; every shelf lists 2–5.
    // (守护田园's supply shed, 1.21.0, sells nothing: it is not a shop.)
    for (const p of G.stations) if (p.kind === 'shelf' && !p.store) assert(p.items.length >= 2 && p.items.length <= 5, p.id + ' sells 2–5 products: ' + p.items)
    for (let g = 0; g < G.goods.length; g++) {
      const sold = G.stations.filter((p) => (p.kind === 'shelf' && !p.store && p.items.includes(g)) || (p.kind === 'pass' && p.item === g))
      assert(sold.length <= 2, G.t(G.goods[g]) + ' is sold in at most two places: ' + sold.map((p) => p.id))
    }
    assert(G.shipTargets(25, 4).every((q) => q.r === 3), 'lanterns only travel to the market street')
    assert(!G.crateOf(7).items.includes(33), 'roasted tea stays on the terraces')
    // Offline: with staff hired, crates fill and landings empty between boats.
    m.sta('v.pack').n = 8
    s.boat.cargo = []
    s.at -= 3600e3
    G.settle(s)
    assert(m.sta('v.pack').n < 8, 'clerk loaded the crate while away: ' + m.sta('v.pack').n)
    log('PASS shipping staff: clerk → crate → boat → landing → dock worker → café; limits; offline logistics')
  }
  // 2. Hire pads drain cash while standing, then helpers work.
  {
    const s = fresh(), m = new Market(s)
    s.cash = 500 * G.ECON
    s.firstStock = true
    s.orders = 5
    at(m, 'v.h.pick', 0, 0)
    tick(m, 4)
    assert(s.hired['v.pick'], 'picker hired')
    at(m, 'v.h.stock', 0, 0)
    tick(m, 4)
    at(m, 'v.h.cash', 0, 0)
    tick(m, 4)
    assert(s.hired['v.stock'] && s.hired['v.cash'], 'all three hired')
    m.s.player = { x: 24, y: 12.6 }
    tick(m, 90)
    assert(s.orders > 8, 'helpers ran the market: ' + s.orders)
    assert(s.cash > (500 - 60 - 90 - 130) * G.ECON + 40, 'cash grew ' + s.cash)
    log('PASS hire pads and automated village', s.orders, 'orders', s.cash, 'cash')
  }
  // 3. Belt: moves flowers from the bed to the bench.
  {
    const s = fresh(), m = new Market(s)
    s.mach['v.belt1'] = { lv: 0, items: [], t: 0 }
    m.s.player = { x: 24, y: 12.6 }
    tick(m, 15)
    const w = m.sta('v.wrap')
    assert(w.n + w.i[0] > 0 || w.p > 0, 'belt fed the bench')
    log('PASS conveyor feeds bench', w)
  }
  // 4. Herb loop: water, dry, brew, sell.
  {
    const s = fresh(), m = new Market(s)
    s.open.push('r1', 'h.mum')
    s.region = 1
    m.sta('h.mint').w = 0
    at(m, 'h.well')
    assert(s.bag.includes(18) && s.bag.length <= 3, 'water buckets ' + s.bag)
    at(m, 'h.mint')
    tick(m, 1)
    assert(m.sta('h.mint').w >= 0.5, 'watered')
    assert(s.bag.length === m.max && !s.bag.includes(18), 'mint picked ' + s.bag)
    at(m, 'h.rack')
    tick(m, 1)
    m.s.player = { x: 24, y: 12.6 }
    tick(m, 10)
    at(m, 'h.rack')
    tick(m, 1)
    assert(s.bag.includes(15), 'dried mint')
    at(m, 'h.mum')
    tick(m, 1)
    at(m, 'h.pot')
    tick(m, 1)
    m.s.player = { x: 24, y: 12.6 }
    tick(m, 12)
    at(m, 'h.pot')
    tick(m, 1)
    assert(s.bag.includes(16), 'tea ' + s.bag)
    at(m, 'h.shelf')
    tick(m, 1)
    at(m, 'h.till')
    tick(m, 50)
    assert(s.sold[1] > 0, 'tea sold')
    log('PASS herb loop', s.sold[1], 'sold')
  }
  // 5. Inn loop: check in, stay, clean, towel, paper.
  {
    const s = fresh(), m = new Market(s)
    s.open.push('r1', 'r2')
    s.region = 2
    at(m, 'i.desk')
    tick(m, 40)
    assert(s.checkins >= 1, 'checked in ' + s.checkins)
    tick(m, 30)
    const dirty = ['i.room1', 'i.room2'].filter((id) => m.sta(id).t === 2)
    assert(dirty.length >= 1, 'a room is dirty')
    at(m, dirty[0])
    tick(m, 3)
    assert.equal(m.sta(dirty[0]).t, 0, 'cleaned')
    at(m, 'i.laundry')
    tick(m, 1)
    assert(s.bag.includes(19), 'towels ' + s.bag)
    at(m, dirty[0])
    tick(m, 0.5)
    assert.equal(m.sta(dirty[0]).w, 1, 'towel placed')
    at(m, 'i.paper')
    tick(m, 1)
    at(m, 'i.bath')
    tick(m, 1)
    assert(m.sta('i.bath').n > 4, 'paper restocked')
    log('PASS inn loop', s.checkins, 'check-ins', s.cash, 'cash')
  }
  // 6. Fully staffed world for 30 minutes stays valid and earns.
  {
    const s = fresh(), m = new Market(s)
    m.unlockAll()
    m.giveMachines()
    for (const j of G.jobs) {
      s.hired[j.id] = { lv: [1, 1, 1] }
      s.hands[j.id] = { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
    }
    s.firstStock = true
    const t0 = performance.now()
    for (let sec = 0; sec < 1800; sec++) {
      tick(m, 1)
      if (sec % 300 === 0) assert(G.valid(s), 'invalid snapshot at ' + sec)
    }
    const ms = performance.now() - t0
    assert.deepEqual(G.decode(G.encode(s)), s)
    log('PASS 30 simulated minutes, all regions automated:', s.orders, 'orders', s.cash, 'cash', s.guests.length, 'guests', Math.round(ms), 'ms')
    assert(s.cash > 3000 * G.ECON, 'earned')
  }
}
