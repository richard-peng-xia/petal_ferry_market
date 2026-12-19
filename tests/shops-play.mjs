// The new shops in the browser (1.15.0), on the bot saves:
//  1. before it is bought, the world map names the shop as a goal with its price, and the top hint
//     points at its plot once it is the next thing to save up for
//  2. standing on the plot buys it: the shop opens with a banner
//  3. with its staff hired the shop runs with the player standing by: products on the counter, customers
//     queueing, steamer baskets stacking, a smooth frame rate, and no console errors
//  4. the staff overview lists the shop's helpers and what they carry; the map says the shop is open
//  5. without one of its helpers a station shows the 需要雇佣 line
// SHOTS=dir saves the pictures for the pull request.
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, assert, errors, tap, shot, until, walk, wait, state, closePanel, dbg } from './driver.mjs'
const out = process.env.SHOTS
if (out) fs.mkdirSync(out, { recursive: true })
const { shops, byId, jobs, machines, stations, t } = G
const base = (f) => G.decode(fs.readFileSync('tests/fixtures/' + f, 'utf8').trim())
const code = (s) => {
  s.at = Date.now()
  s.tutorial = false
  s.daynight = false
  return G.encode(s)
}
async function load(c) {
  await tap('#settings')
  await tap('#backups')
  await tap('#import')
  await page.locator('#code').fill(c)
  await tap('#verify')
  await tap('#confirm')
  await wait(600)
  await closePanel()
}
const hire = (s, id) => {
  const j = G.jobById[id]
  s.hired[id] ||= { lv: [1, 1, 1] }
  s.hands[id] ||= { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
const needs = (s) => Object.fromEntries((s.needs || '').split('|').filter(Boolean).map((x) => x.split('=')))
const sta = (s, id) => {
  const m = (' ' + s.st + ' ').match(' ' + id.replace(/\./g, '\\.') + '=([^ ]*)')
  if (!m) return null
  const [n, i] = m[1].split('|')
  return { n: +n, i: i ? i.split('.').map(Number) : [] }
}
const only = process.argv[2]
try {
  for (const shop of shops) {
    if (only && shop.id !== only) continue
    const name = t(shop.key)
    const groups = [shop.group, ...shop.more.map((id) => byId[id].opens)]
    const staff = jobs.filter((j) => groups.includes(j.need))
    const plot = byId[shop.plot]
    const till = byId[shop.till]
    // The earliest bot save whose scene is open.
    const f = ['v9-bot90.txt', 'v9-bot240.txt'].find((x) => new G.Market(base(x)).regionOpen(shop.r))
    // 1. A goal: on the map, and in the top hint.
    {
      const s = base(f)
      s.region = shop.r
      s.player = { x: plot.x - 2, y: plot.y + 2.4 }
      s.cash = Math.round(byId[shop.plot].cost * 0.55)
      // Everything cheaper in this scene is bought already, so the shop is next.
      for (const p of stations)
        if (p.r === shop.r && p.kind === 'plot' && !groups.includes(p.opens) && p.id !== shop.plot && !shop.more.includes(p.id) && !s.open.includes(p.opens)) s.open.push(p.opens)
      for (const j of jobs) if (j.r === shop.r && !groups.includes(j.need)) hire(s, j.id)
      for (const mc of machines) if (mc.r === shop.r && !stations.some((p) => p.machine === mc.id && groups.includes(p.group))) s.mach[mc.id] ||= { lv: 0, items: [], t: 0 }
      // A calm moment: every counter is stocked and the clerks ship (a shortage hint comes first).
      for (const j of jobs) if (j.id.endsWith('.clerk') && new G.Market(s).regionOpen(j.r)) hire(s, j.id)
      for (const p of stations)
        if (s.st[p.id] && p.kind === 'shelf') s.st[p.id].i = p.items.map(() => p.cap)
        else if (s.st[p.id] && p.kind === 'pass') s.st[p.id].n = p.cap
      await load(code(s))
      await until((x) => x.region === String(shop.r), 8000)
      await wait(1500)
      const hint = await page.locator('#hint').textContent()
      console.log('top hint:', hint)
      assert(hint.includes(name), 'the top hint points at ' + name + ': ' + hint)
      await shot('shop-' + shop.id + '-1-goal')
      await tap('#map')
      await wait(400)
      const map = await page.locator('#content').textContent()
      assert(map.includes(t('map.shop.goal', { name, n: '' }).replace(/（.*$/, '')), 'the map names the shop as a goal')
      await shot('shop-' + shop.id + '-2-map-goal')
      await closePanel()
      // 2. Buy it by standing on the plot.
      await page.evaluate(() => 0)
      const s2 = { ...s, cash: plot.cost + 2000 }
      await load(code(s2))
      await until((x) => x.region === String(shop.r), 8000)
      await walk(plot.x, plot.y)
      await page.locator('#buy').waitFor({ timeout: 2500 }).catch(() => {})
      if (await page.locator('#buy').isVisible()) await tap('#buy')
      const open = await until((x) => x.open.split(',').includes(shop.group), 15000)
      assert(open.banner.includes(name), 'the opening banner names the shop: ' + open.banner)
      await walk(plot.x, plot.y + 2.6)
      await wait(700)
      await shot('shop-' + shop.id + '-3-opened')
      console.log('PASS ' + name + ' is a goal on the map and in the hint, and opens with "' + open.banner + '"')
    }
    // 3. Running with its staff, the player standing by.
    {
      const s = base(f)
      for (const g of groups) if (!s.open.includes(g)) s.open.push(g)
      for (const j of staff) hire(s, j.id)
      // The clerks who ship its ingredients.
      for (const j of jobs) if (j.id.endsWith('.clerk') && new G.Market(s).regionOpen(j.r)) hire(s, j.id)
      for (const p of stations) if (p.kind === 'build' && groups.includes(p.group)) s.mach[p.machine] ||= { lv: 0, items: [], t: 0 }
      s.region = shop.r
      s.player = { x: till.x + 3.2, y: till.y + 2.6 }
      // It has been open a few minutes already (run in the pure simulation, then imported).
      {
        const sim = new G.Market(s)
        for (let i = 0; i < 4 * 60 * 30; i++) sim.step(1 / 30)
        // Stand in the middle of the shop, in front of the counter row.
        const row = stations.filter((p) => groups.includes(p.group) && p.kind !== 'build' && p.kind !== 'hire')
        s.player = { x: row.reduce((a, p) => a + p.x, 0) / row.length, y: till.y + 2.6 }
      }
      await load(code(s))
      await dbg()
      await tap('#showfps')
      await closePanel()
      await until((x) => x.region === String(shop.r), 8000)
      const fps = []
      // (Within 40 s: after 45 s without a touch the game drops to 30 frames a second to save battery.)
      const end = Date.now() + 38000
      let best = null
      while (Date.now() < end) {
        // (The counter is looked at every half second: customers empty it fast.)
        for (let k = 0; k < 5; k++) {
          await wait(500)
          const x = await state()
          const sold = sta(x, byId[shop.till].use)
          if (sold && sold.i.filter((v) => v > 0).length >= 2 && !best) best = x
        }
        fps.push(+(await state()).fps)
      }
      const x = await state()
      const queue = +(x.guests || 0)
      await shot('shop-' + shop.id + '-4-busy')
      const avg = fps.reduce((a, b) => a + b, 0) / fps.length
      console.log(name + ': fps ' + fps.join(' ') + ' avg ' + avg.toFixed(1) + ' · guests in scene ' + queue + ' · counter ' + JSON.stringify(sta(x, byId[shop.till].use)))
      assert(avg >= 40, 'frame rate in the shop: ' + avg)
      assert(best, 'the counter fills with products')
      // Its helpers, and what they carry.
      await tap('#team')
      await page.locator('.row small.carries').first().waitFor({ timeout: 4000 })
      const lines = await page.locator('.row small.carries').allTextContents()
      for (const j of staff.filter((j) => j.kind === 'carry')) {
        const from = t(byId[j.routes[0][0]].key)
        assert(lines.some((l) => l.includes(from + '→')), j.id + ' is listed with what they carry')
      }
      await page.locator('[id="find-' + staff[0].id + '"]').scrollIntoViewIfNeeded()
      await wait(200)
      await shot('shop-' + shop.id + '-5-staff')
      await closePanel()
      await tap('#map')
      await wait(400)
      const map = await page.locator('#content').textContent()
      assert(map.includes(t('map.shop.open', { name })), 'the map says the shop is open')
      await shot('shop-' + shop.id + '-6-map-open')
      await closePanel()
      console.log('PASS ' + name + ' runs with its staff: frame rate ' + avg.toFixed(0) + ', on the map as open, staff listed')
    }
    // 5. Without one helper: the 需要雇佣 line.
    {
      const j = staff.filter((j) => j.kind === 'carry').at(-1)
      const s = base(f)
      for (const g of groups) if (!s.open.includes(g)) s.open.push(g)
      for (const k of staff) if (k.id !== j.id) hire(s, k.id)
      for (const k of jobs) if (k.id.endsWith('.clerk') && new G.Market(s).regionOpen(k.r)) hire(s, k.id)
      s.region = shop.r
      {
        const sim = new G.Market(s)
        for (let i = 0; i < 3 * 60 * 30; i++) sim.step(1 / 30)
      }
      s.player = { x: till.x + 3.2, y: till.y + 2.6 }
      await load(code(s))
      const want = t('ui.need.hire', { item: '', job: t(j.key) }).replace(/^缺\s*·?\s*/, '')
      const got = await until((x) => Object.values(needs(x)).some((l) => l.includes('需要雇佣：' + t(j.key))), 60000)
      const line = Object.entries(needs(got)).find(([, l]) => l.includes('需要雇佣：' + t(j.key)))
      console.log(name + ': without ' + j.id + ', ' + line[0] + ' says "' + line[1] + '"' + (want ? '' : ''))
      await wait(500)
      await shot('shop-' + shop.id + '-7-need-' + j.id)
      console.log('PASS ' + name + ': the 需要雇佣 line names ' + t(j.key))
    }
  }
  console.log('errors:', errors)
  assert.deepEqual(errors, [])
  console.log('PASS shops in the browser')
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()).slice(0, 2000))
  await shot('shops-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
