// The town grows (1.19.0), pure simulation on the 240-minute bot save (and tests/fixtures/my-ipad.txt when
// present) with the town opened:
//  1. bigger buildings go up as building sites; the builder makes them go up much faster, and so does the
//     player standing by; a site houses nobody and a shop opens only when it is finished
//  2. decorations make the homes around them happier (closer counts more); happy residents buy more
//  3. a busy town leaves litter on its roads, which makes the homes nearby less happy; the street cleaner
//     sweeps it, and so does the player walking over it
//  4. residents wish for goods the town's shops sell; buying them grants the wish (coins, a glow)
//  5. level 3 needs 40 residents and happiness 55: a crowded but bare, littered town waits; parks get it there
//  6. with its deliverer, shopkeepers, builder and street cleaner hired, the town runs on its own
//  7. happiness, wishes, litter and building sites survive a save and load; a 1.18.0 save (schema 14)
//     loads with everything it built finished
import fs from 'node:fs'
import { G, tick, assert, log } from './sim.mjs'
const { Market, jobById, regions, price } = G
const { TOWN, townDef, cell } = G.T
const saves = ['v9-bot240.txt', 'my-ipad.txt'].filter((f) => fs.existsSync('tests/fixtures/' + f))
const load = (f) => G.decode(fs.readFileSync('tests/fixtures/' + f, 'utf8').trim())
const hire = (s, id) => {
  const j = jobById[id]
  s.hired[id] ||= { lv: [1, 1, 1] }
  s.hands[id] ||= { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
const row = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, k) => cell(x0 + k, y))
// A fresh town on save f: the square open, plenty of coins, the player on the square.
function town(f) {
  const s = load(f)
  if (!s.open.includes('r' + TOWN)) s.open.push('r' + TOWN)
  s.region = TOWN
  s.player = { ...regions[TOWN].arrive }
  s.cash = 2e6
  const m = new Market(s)
  m.townRoad(row(10, 8, 34))
  return { s, m }
}
const finish = (m) => tick(m, 20)
for (const f of saves) {
  // 1. Building sites.
  {
    const time = (setup) => {
      const { s, m } = town(f)
      setup(s, m)
      m.townBuild('apartment', 20, 7, 0) || m.townBuild('cottage', 20, 8, 0)
      s.town.lv = Math.max(s.town.lv, 3)
      const b = s.town.b[s.town.b.length - 1]
      let k = 0
      while (b.p < 1 && k++ < 30 * 60) tick(m, 1 / 30)
      return k / 30
    }
    const alone = time((s) => (s.town.lv = 3)),
      builder = time((s) => {
        s.town.lv = 3
        hire(s, 'z.build')
        // (Starting beside the site, so this measures building, not the walk there.)
        Object.assign(s.hands['z.build'], { x: 21.5, y: 10.5 })
      }),
      near = time((s) => {
        s.town.lv = 3
        s.player = { x: 21.5, y: 10.4 }
      })
    log(f + ': an apartment block goes up in ' + alone.toFixed(1) + ' s alone, ' + builder.toFixed(1) + ' s with the builder, ' + near.toFixed(1) + ' s with the player by it')
    assert(alone >= 11 && alone <= 13, 'alone it takes its time: ' + alone)
    assert(builder < alone / 2.5, 'the builder makes it much faster: ' + builder)
    assert(near < alone / 2.5, 'the player standing by makes it faster: ' + near)
    const { s, m } = town(f)
    m.townBuild('cottage', 10, 8, 0)
    m.townBuild('bakery', 14, 8, 0)
    tick(m, 2)
    assert(s.town.b.every((b) => b.n === 0) && !s.open.includes('z.bakery'), 'a site houses nobody; the shop is not open yet')
    finish(m)
    assert(s.open.includes('z.bakery') && s.town.b[0].n > 0, 'finished: people move in, the shop opens')
    log(f + ': PASS building sites: the builder and the player speed them up; a shop opens when finished')
  }
  // 2. Decorations and happiness.
  {
    const { s, m } = town(f)
    s.town.lv = 3
    m.townBuild('cottage', 10, 8, 0)
    m.townBuild('cottage', 30, 8, 0)
    finish(m)
    const bare = m.homeJoys.get(s.town.b[0].i)
    assert.equal(bare, m.homeJoys.get(s.town.b[1].i), 'two bare cottages are as happy')
    m.townBuild('park', 10, 4, 0)
    for (const x of [12, 13]) m.townBuild('flowerbed', x, 9, 0)
    m.townBuild('fountain', 14, 8, 0)
    finish(m)
    const near = m.homeJoys.get(s.town.b[0].i),
      far = m.homeJoys.get(s.town.b[1].i)
    log(f + ': happiness: bare cottage ' + bare + ', next to a park, a fountain and flower beds ' + near + ', the cottage far from them ' + far)
    assert(near >= bare + 20 && far === bare, 'decorations please the homes near them, not the far ones')
    // Happy residents buy more: the same customers buy more in a happier town.
    m.townBuild('bakery', 20, 8, 0)
    finish(m)
    const basket = (joy) => {
      s.town.joy = joy
      s.guests = []
      let n = 0
      // (400 shoppers each: their baskets are random, so a small sample could land either way.)
      for (let k = 0; k < 400; k++) {
        m.spawnGuest(TOWN, true)
        n += s.guests[s.guests.length - 1].n
        s.guests = []
      }
      return n / 400
    }
    const sad = basket(30),
      glad = basket(90)
    log(f + ': a shopper buys ' + sad.toFixed(1) + ' at happiness 30, ' + glad.toFixed(1) + ' at 90')
    // (By design × 1.5 against × 0.9 of the same basket, about 1.67 times as much.)
    assert(glad > sad * 1.4, 'happy residents buy more')
    log(f + ': PASS decorations make nearby homes happier; happy residents buy more')
  }
  // 3. Litter, the street cleaner, and the player.
  {
    const { s, m } = town(f)
    s.town.lv = 3
    for (const x of [10, 12, 14, 16, 18, 20, 22, 24, 26, 28]) m.townBuild('cottage', x, 8, 0)
    finish(m)
    tick(m, 60)
    const n0 = s.town.litter.length
    assert(n0 >= 2, 'a busy town leaves litter on its roads: ' + n0)
    const messy = Math.min(...s.town.b.map((b) => m.homeJoys.get(b.i)))
    hire(s, 'z.sweep')
    tick(m, 60)
    log(f + ': litter after a minute ' + n0 + ', after a minute with the street cleaner ' + s.town.litter.length + '; least happy home ' + messy + ' → ' + Math.min(...s.town.b.map((b) => m.homeJoys.get(b.i))))
    assert(s.town.litter.length <= 1, 'the cleaner keeps the roads clean: ' + s.town.litter.length)
    // The player sweeps what they walk over.
    delete s.hired['z.sweep']
    delete s.hands['z.sweep']
    s.town.litter = [cell(15, 10)]
    const c0 = s.cash
    s.player = { x: 15.5, y: 10.6 }
    tick(m, 0.2)
    assert(!s.town.litter.length && s.cash > c0, 'the player sweeps it up')
    log(f + ': PASS litter lowers happiness; the street cleaner and the player sweep it')
  }
  // 4. Wishes.
  {
    const { s, m } = town(f)
    for (const x of [10, 12, 14, 16]) m.townBuild('cottage', x, 8, 0)
    m.townBuild('bakery', 20, 8, 0)
    finish(m)
    tick(m, 30)
    assert(s.town.wish.length >= 1, 'residents wish for something: ' + JSON.stringify(s.town.wish))
    const w = s.town.wish[0]
    assert(G.byId['z.bshelf'].items.includes(w.g), 'something the breakfast shop sells')
    // Stock the counter with it and let the keeper sell.
    hire(s, 'z.bkeep')
    const shelf = m.sta('z.bshelf'),
      k = G.byId['z.bshelf'].items.indexOf(w.g)
    const c0 = s.cash,
      done0 = s.town.done
    for (let t = 0; t < 240 && s.town.done === done0; t++) {
      shelf.i[k] = 30
      tick(m, 1)
    }
    assert(s.town.done === done0 + 1 && s.town.boost > 0, 'the wish is granted: ' + JSON.stringify(s.town))
    log(f + ': PASS a wish (' + G.t(G.goods[w.g]) + ' ×' + w.n + ') granted by selling it; reward ' + Math.round(price[w.g] * w.n * 2) + ', coins +' + (s.cash - c0))
  }
  // 5. Level 3 needs residents and happiness.
  {
    const { s, m } = town(f)
    m.townRoad(row(6, 8, 34))
    s.town.lv = 2
    for (const x of [10, 13, 16, 19, 22, 25]) m.townBuild('townhouse', x, 8, 0)
    finish(m)
    s.town.litter = row(10, 9, 30).concat(row(6, 9, 30))
    tick(m, 60)
    const people = G.T.residents(s.town)
    log(f + ': ' + people + ' residents, happiness ' + s.town.joy + ', level ' + s.town.lv)
    assert(people >= 40 && s.town.joy < 55 && s.town.lv === 2, 'crowded but bare and littered: still level 2')
    s.town.litter = []
    for (const x of [10, 14, 18, 22]) m.townBuild('park', x, 3 + 0, 0) || m.townBuild('flowerbed', x, 7, 0)
    for (let x = 9; x < 30; x += 2) m.townBuild('flowerbed', x, 7, 0)
    for (let x = 10; x < 30; x += 2) m.townBuild('bench', x, 11, 0)
    finish(m)
    tick(m, 5)
    log(f + ': with flower beds and benches: happiness ' + s.town.joy + ', level ' + s.town.lv)
    assert(s.town.joy >= 55 && s.town.lv === 3, 'happier: level 3')
    log(f + ': PASS level 3 waits for happiness as well as residents')
  }
  // 6. The town runs on its own with its staff.
  {
    const { s, m } = town(f)
    s.town.lv = 2
    for (const x of [10, 12, 14, 16]) m.townBuild('cottage', x, 8, x % 4)
    for (const x of [18, 21, 24, 27]) m.townBuild('townhouse', x, 11, 0)
    m.townBuild('bakery', 20, 8, 0)
    m.townBuild('florist', 25, 8, 2)
    m.townBuild('fountain', 30, 8, 0)
    m.townBuild('park', 8, 4, 0)
    for (const id of ['z.dock', 'z.bkeep', 'z.fkeep', 'z.build', 'z.sweep', 'v.clerk', 'h.clerk', 'w.clerk']) hire(s, id)
    for (const g of ['h.pot', 'h.pot2']) if (!s.open.includes(g)) s.open.push(g)
    s.region = 0
    s.player = { ...regions[0].arrive }
    const c0 = s.cash,
      done0 = s.town.done
    let sold = 0
    const orig = m.earn.bind(m)
    m.earn = (n, p, r, by) => {
      if (r === TOWN) sold++
      return orig(n, p, r, by)
    }
    tick(m, 15 * 60)
    log(f + ': the town alone for 15 minutes: ' + G.T.residents(s.town) + ' residents, happiness ' + s.town.joy + ', level ' + s.town.lv + ', ' + sold + ' sales, ' + (s.town.done - done0) + ' wishes granted, litter ' + s.town.litter.length + ', automated ' + m.automated(TOWN))
    assert(s.town.b.every((b) => b.p === 1), 'the builder finished every site')
    assert(sold > 60, 'residents keep buying: ' + sold)
    assert(s.town.done > done0, 'wishes get granted')
    assert(s.town.litter.length <= 3, 'the streets stay clean')
    assert(m.automated(TOWN), 'the town counts as running on its own')
    // 7. Save and load.
    const back = G.decode(G.encode(s))
    assert(G.valid(back) && JSON.stringify(back.town) === JSON.stringify(s.town), 'happiness, wishes, litter and sites survive a save and load')
    log(f + ': PASS the town runs on its own with its staff; its state survives a save and load')
  }
}
// A 1.18.0 town (schema 14) migrates: what it built is finished, the rest starts fresh.
{
  const s = load('v9-bot240.txt')
  const old = { ...structuredClone(s), version: 14, town: { b: [{ i: 1, k: 'cottage', x: 10, y: 8, r: 0, n: 3 }], road: [cell(10, 10)], next: 2, lv: 1 } }
  const back = G.migrate(old)
  assert(back && back.version === G.SCHEMA, 'a schema 14 save migrates')
  assert.equal(back.town.b[0].p, 1, 'its buildings are finished')
  assert.equal(back.town.b[0].n, 3, 'and keep their residents')
  assert.deepEqual([back.town.wish, back.town.litter, back.town.done], [[], [], 0])
  log('PASS a 1.18.0 town migrates with everything finished')
}
log('PASS town-grow.mjs')
