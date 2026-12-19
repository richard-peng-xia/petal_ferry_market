// Production smoke test in headless Chromium: the full checklist for the big iteration.
import { page, browser, assert, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
import { readFileSync } from 'node:fs'
// (The export code starts with the current save schema.)
const SCHEMA = +readFileSync('src/save.ts', 'utf8').match(/export const SCHEMA = (\d+)/)[1]
const sta = (s, id) => {
  const m = (' ' + s.st + ' ').match(' ' + id.replace(/\./g, '\\.') + '=([^ ]*)')
  if (!m) return null
  const [n, i, w, t] = m[1].split('|')
  return { n: +n, i: i ? i.split('.').map(Number) : [], w: +w, t: +t }
}
// Items riding a named belt, rail or cable car.
const beltOf = (s, id) => +((s.belt.match(new RegExp('(?:^|,)' + id.replace(/\./g, '\\.') + ':(\\d+)')) || [0, 0])[1])
// Standing on a pad already drains its price, so the tap is only needed if the walk ended early.
async function buyHere(done = () => false) {
  if (done(await state())) return
  await page.locator('#buy').waitFor({ timeout: 2500 }).catch(() => {})
  if (await page.locator('#buy').isVisible()) await tap('#buy')
}
async function sail(r) {
  await tap('#map')
  await tap('#sail' + r)
  await until((s) => s.voyage === '1', 3000)
  await until((s) => s.voyage === '0' && s.region === String(r), 12000)
  await wait(300)
}
try {
  const initial = await state()
  assert.equal(initial.cash, '0')
  assert.equal(initial.music, '0')
  await shot('start')
  // 1. Stacking: flowers pop onto the back one by one, up to the stack limit.
  await walk(4, 9)
  await until((s) => s.bag.split(',').filter((x) => x === '0').length >= 10, 8000)
  assert.equal((await state()).music, '1', 'music starts after the first touch')
  await shot('stack')
  console.log('PASS joystick, sweep harvest fills a stack of 10, music after first tap')
  // Unload at the bench, collect bouquets, stock the shelf, sell, pick up coins.
  await walk(8, 10.2)
  await until((s) => s.bag === '' || !s.bag.includes('0'))
  await until((s) => s.bag.split(',').filter((x) => x === '5').length >= 2, 15000)
  await walk(13, 10.2)
  await until((s) => s.bag === '')
  await walk(17, 10.2)
  await until((s) => +s.orders >= 1, 30000)
  await walk(17.85, 11.75)
  await until((s) => +s.cash >= 12, 8000)
  console.log('PASS bench unload, shelf, register, coin pickup:', (await state()).cash, 'cash')
  // 2. Hire pads: walk on, pay, and the helpers run the village on their own.
  await dbg()
  await tap('#give5k')
  await closePanel()
  for (const [x, y, id] of [
    [19.6, 13.2, 'v.cash'],
    [4, 13.2, 'v.pick'],
    [10.5, 13.2, 'v.stock'],
  ]) {
    await walk(x, y)
    await buyHere((s) => s.hired.includes(id))
    await until((s) => s.hired.includes(id), 6000)
  }
  await shot('hired')
  await walk(24, 12.6)
  const before = +(await state()).orders
  await until((s) => +s.orders >= before + 3, 60000)
  assert(await page.locator('#hint').isVisible())
  console.log('PASS three helpers hired on pads and sold', +(await state()).orders - before, 'orders alone')
  // 3. Crowds: many customers, a visible queue.
  await dbg()
  await tap('#spawn20')
  await closePanel()
  await until((s) => +s.guests >= 20, 5000)
  await until((s) => +s.queue >= 2, 20000)
  await walk(15, 12.6)
  await shot('crowd')
  console.log('PASS crowd of', (await state()).guests, 'customers, queue', (await state()).queue)
  // 4. Conveyor belt: items ride from the flower bed to the bench.
  await dbg()
  await tap('#allmach')
  await closePanel()
  await until((s) => s.mach.includes('v.belt1'), 2000)
  await until((s) => beltOf(s, 'v.belt1') > 0, 8000)
  const wrapBefore = sta(await state(), 'v.wrap')
  await until((s) => {
    const w = sta(s, 'v.wrap')
    return w && (w.i[0] > wrapBefore.i[0] || w.n > wrapBefore.n)
  }, 20000)
  await shot('belt')
  console.log('PASS conveyor carries flowers to the bench')
  // 4b. Delivery boat: egg cartons dropped in the village crate reach the café by boat.
  await dbg()
  await tap('#unlockall')
  await closePanel()
  await walk(8, 6.2)
  await until((s) => s.bag.split(',').filter((x) => x === '6').length >= 1, 25000)
  // Round the wrapping bench (solid at x 7–9, y 8.1–9.7) on the way down to the pier.
  await walk(5.5, 7.6)
  await walk(5.5, 11.0)
  const crate0 = (sta(await state(), 'v.ferry') || { i: [] }).i
  await walk(8.8, 14.4)
  await until((s) => sta(s, 'v.ferry') && sta(s, 'v.ferry').i.some((n, k) => n > (crate0[k] || 0)), 8000)
  await shot('crate')
  const boat0 = await state()
  assert(boat0.boat.split('|')[1] !== undefined, 'boat countdown present ' + boat0.boat)
  // The slot the egg cartons went into; other slots may keep goods whose buyers are already supplied.
  const eggSlot = sta(boat0, 'v.ferry').i.findIndex((n, k) => n > (crate0[k] || 0))
  await until((s) => +s.boat.split('|')[1] < 1.5, 45000)
  await until((s) => sta(s, 'v.ferry').i[eggSlot] === 0, 6000)
  await shot('boatdock')
  console.log('PASS delivery boat loaded the crate; countdown', boat0.boat)
  // 5. Travel: unlock, sail to the hillside with the ferry transition.
  await sail(1)
  await shot('hill')
  console.log('PASS ferry voyage to region 1')
  // 6. Herb loop: pick mint (unless the belt already keeps the rack full), dry it, stock the apothecary, sell.
  if (!(await state()).mach.includes('h.belt1')) {
    await walk(4, 4.4)
    await until((s) => s.bag.includes('12'), 8000)
    await walk(9, 11.0)
    await until((s) => !s.bag.includes('12'), 5000)
  } else await walk(9, 11.0)
  await until((s) => s.bag.includes('15'), 25000)
  // Walk along the lower path so the brewing pot does not take the herbs on the way.
  await walk(9, 12.7)
  await walk(25, 12.7)
  await walk(25, 11.0)
  await until((s) => !s.bag.includes('15'), 5000)
  await dbg()
  await tap('#spawn20')
  await closePanel()
  await walk(29, 11.0)
  await until((s) => +s.sold.split(',')[1] >= 1, 40000)
  await shot('herbs')
  console.log('PASS herb loop: plant, dry, stock, sell')
  // 6b. Shipping staff: hire the village clerk and the inn's dock worker; goods then flow with no help.
  await sail(0)
  await dbg()
  await tap('#give5k')
  await closePanel()
  await walk(5.6, 14.5)
  await buyHere((s) => s.hired.includes('v.clerk'))
  await until((s) => s.hired.includes('v.clerk'), 6000)
  await walk(8.8, 14.4)
  await wait(400)
  // (The clerk works at this crate; if a tap lands on them instead, close and tap again.)
  for (let i = 0; i < 3; i++) {
    const [tx, ty] = (await state()).tap.split(',').map(Number)
    await page.touchscreen.tap(tx, ty)
    if (await page.locator('button[id^="ship-v.ferry-"]').first().waitFor({ timeout: 2500 }).then(() => true, () => false)) break
    await closePanel()
    await wait(600)
  }
  await page.locator('button[id^="ship-v.ferry-"]').first().waitFor({ timeout: 1000 })
  await shot('crate-panel')
  // Strawberry jam (1.11.0): the destination cycles auto → its one buyer, the inn → do not ship → auto.
  const mode = () => page.locator('[id="mode-v.ferry-7"]')
  const auto = await mode().textContent()
  assert(auto.includes('自动'), 'jam ships automatically by default: ' + auto)
  await mode().tap()
  await wait(200)
  const named = await mode().textContent()
  assert(named.includes('湖畔客栈'), 'jam can be pinned to the inn: ' + named)
  await shot('crate-manual')
  // Jam has two buyers (the inn's toast table and the windmill's jam-bun table), then 不发, then auto.
  let held = false
  for (let i = 0; i < 3 && !held; i++) {
    await mode().tap()
    await wait(200)
    held = (await mode().textContent()).includes('不发')
  }
  assert(held, 'jam can be held back')
  await mode().tap()
  await wait(200)
  assert((await mode().textContent()) === auto, 'back to auto')
  await page.locator('#detail-7').tap()
  await page.locator('#content h3').first().waitFor({ timeout: 3000 })
  await shot('itemcard')
  await closePanel()
  console.log('PASS shipping clerk hired; crate panel: limits, destination cycle, item card')
  // Logistics overview and the staff locate button.
  await tap('#map')
  await tap('#logistics')
  await page.locator('svg.logi').waitFor({ timeout: 3000 })
  assert((await page.locator('svg.logi circle.node').count()) === 10, 'ten scenes on the logistics map (1.18.0: the town; 1.20.0: 守护田园)')
  assert((await page.locator('svg.logi circle.dot').count()) >= 1, 'a marker travels along the live route')
  const headings = await page.locator('#content h3').allTextContents()
  assert(headings.some((h) => h.includes('盈余')) && headings.some((h) => h.includes('缺货')), 'shortage and surplus sections: ' + headings.join('|'))
  await shot('logistics')
  await closePanel()
  // Every product is one tap from its info card: here from the stack.
  await tap('#bag')
  if ((await state()).bag) await page.locator('button[id^="detail-"]').first().waitFor({ timeout: 3000 })
  await closePanel()
  await tap('#team')
  await page.locator('[id="find-v.clerk"]').tap()
  await wait(600)
  await shot('locate')
  console.log('PASS logistics screen and staff locate')
  // Settings: movement speed and camera shake options exist and persist.
  await tap('#settings')
  await page.locator('#opt-pace').tap()
  await page.locator('#opt-shake').tap()
  await closePanel()
  await page.reload()
  await until((s) => s.cash !== undefined, 8000)
  await tap('#settings')
  assert((await page.locator('#opt-pace').textContent()) === '快', 'pace option saved')
  assert((await page.locator('#opt-shake').textContent()) === '关', 'shake option saved')
  await page.locator('#opt-pace').tap()
  await page.locator('#opt-pace').tap()
  // The harvest-tool display option cycles through its three states and persists.
  assert((await page.locator('#opt-toolshow').textContent()) === '只在收割时', 'tool display defaults to only while harvesting')
  await page.locator('#opt-toolshow').tap()
  assert((await page.locator('#opt-toolshow').textContent()) === '隐藏', 'tool display: hidden')
  await page.locator('#opt-toolshow').tap()
  assert((await page.locator('#opt-toolshow').textContent()) === '总是显示', 'tool display: always')
  await closePanel()
  await page.reload()
  await until((s) => s.cash !== undefined, 8000)
  await tap('#settings')
  assert((await page.locator('#opt-toolshow').textContent()) === '总是显示', 'tool display option saved')
  await page.locator('#opt-toolshow').tap()
  await page.locator('#opt-toolshow').tap()
  // 1.13.0: day and night, weather and the minimap are on by default; turning the minimap off hides it
  // and the choice survives a reload.
  for (const k of ['daynight', 'weather', 'minimap']) assert((await page.locator('#opt-' + k).textContent()) === '开', k + ' on by default')
  await page.locator('#opt-minimap').tap()
  await closePanel()
  await until((s) => s.minimap === '0', 3000)
  await page.reload()
  await until((s) => s.cash !== undefined, 8000)
  await wait(400)
  assert.equal((await state()).minimap, '0', 'minimap stays off after a reload')
  await tap('#settings')
  await page.locator('#opt-minimap').tap()
  await closePanel()
  await until((s) => s.minimap === '1', 3000)
  // The minimap opens the full map; a point of interest there shows the way.
  await tap('#minimap')
  await page.locator('.fullmap .poi').first().waitFor({ timeout: 4000 })
  // (The point of interest farthest from the player, so the way there is not already walked.)
  const far = await page.evaluate(() => {
    const me = document.querySelector('.fullmap .me').getBoundingClientRect()
    let best = null,
      dist = -1
    for (const b of document.querySelectorAll('.fullmap .poi[id]')) {
      const r = b.getBoundingClientRect(),
        d = Math.hypot(r.left - me.left, r.top - me.top)
      if (d > dist) [best, dist] = [b, d]
    }
    return { id: best.id, names: best.textContent.split(' · ') }
  })
  await page.locator('[id="' + far.id + '"]').tap()
  await until((s) => s.minimap === '1', 2000)
  await wait(300)
  const hint = await page.locator('#hint').textContent()
  assert(far.names.some((n) => hint.includes(n)), 'the hint now shows the way to ' + far.names.join(' · ') + ': ' + hint)
  console.log('PASS movement speed, camera shake, harvest-tool display, day/night, weather and minimap settings persist; minimap → full map → directions')
  // 7. Inn loop: check in, clean the room, restock the towel.
  await sail(2)
  await walk(12, 14.5)
  await buyHere((s) => s.hired.includes('i.dock'))
  await until((s) => s.hired.includes('i.dock'), 6000)
  await walk(20, 12.6)
  const before7 = +(await state()).sold.split(',')[2]
  // Village goods on the café shelf: bouquets, honey, jam or egg boxes (auto routing shares them with other scenes).
  const fromVillage = (s) => sta(s, 'i.cshelf') && [0, 1, 2, 6].some((k) => sta(s, 'i.cshelf').i[k] >= 1)
  await until((s) => fromVillage(s) || ['5', '7', '6', '16'].some((g) => s.held.split(',').includes(g)) || +s.sold.split(',')[2] > before7, 60000)
  console.log('PASS dock worker carried village goods from the landing pile to the café without the player')
  await dbg()
  await tap('#spawn20')
  await closePanel()
  await walk(6, 11.0)
  await until((s) => +s.checkins >= 1, 40000)
  await shot('checkin')
  await until((s) => {
    const r = sta(s, 'i.room1') || sta(s, 'i.room2')
    return r && r.t === 2
  }, 40000)
  const st = await state()
  const dirty = ['i.room1', 'i.room2'].find((id) => sta(st, id)?.t === 2)
  const rx = dirty === 'i.room1' ? 4 : 9
  await walk(rx, 6.1)
  await until((s) => sta(s, dirty).t === 0 && +s.washes >= 1, 15000)
  await shot('cleaned')
  // Toilet paper first: the shared bathroom runs out and the queue backs up until it is restocked.
  await walk(18, 11.0)
  await until((s) => s.bag.includes('20'), 6000)
  const bathBefore = sta(await state(), 'i.bath').n
  await walk(34, 6.1)
  await until((s) => sta(s, 'i.bath').n > bathBefore, 8000)
  // Towels: pick some up at the laundry and bring one to the room.
  await walk(12, 11.0)
  await until((s) => s.bag.includes('19'), 6000)
  await walk(rx, 6.1)
  // The towel rail from "give all machines" may have restocked the room first; either way it has a towel now.
  await until((s) => sta(s, dirty).w === 1, 8000)
  console.log('PASS inn loop: check-in, clean, towel and toilet paper restock')
  // 7b. New scenes: the pier's tide loop by hand, the windmill's wind factor, the tea cable car.
  await sail(5)
  await walk(4, 6.1)
  await until((s) => s.bag.includes('28') || sta(s, 'f.grill').i[0] >= 8, 8000)
  await walk(9, 6.1)
  // The grill hands over grilled fish; with the belt feeding it, a spare raw fish may stay on the stack.
  await until((s) => s.bag.includes('29'), 25000)
  await walk(9, 12.7)
  await walk(16, 12.7)
  await walk(16, 11.0)
  await until((s) => !s.bag.includes('29'), 5000)
  await dbg()
  await tap('#spawn20')
  await closePanel()
  await walk(20, 11.0)
  await until((s) => +s.sold.split(',')[5] >= 1, 40000)
  const net = sta(await state(), 'f.net')
  assert(net && net.n >= 0 && net.n <= 60, 'catch basket state ' + JSON.stringify(net))
  await shot('pier')
  console.log('PASS fishing pier: catch, grill, stall, sale; basket holds', net.n)
  await sail(6)
  await walk(10, 6.1)
  await wait(1500)
  await shot('windmill')
  const millTag = await page.evaluate(() => document.querySelector('#play').dataset.st)
  assert(millTag.includes('w.mill='), 'windmill present')
  console.log('PASS windmill village renders with the wind factor')
  await sail(7)
  // The cable car pulls only while the roasting pan asks for leaves (1.11.0); the lower terrace's belt
  // may have filled it already, so either moving leaves or a stocked pan proves the chain.
  await until((s) => beltOf(s, 'c.cable') > 0 || (sta(s, 'c.roast') && sta(s, 'c.roast').i[0] >= 2), 30000)
  await walk(13, 8)
  await wait(1200)
  await shot('cablecar')
  console.log('PASS tea terraces: cable car carries leaves (or the pan is stocked)')
  // 8. Menus: buying an upgrade keeps the scroll position and updates the row in place.
  await dbg()
  await tap('#give5k')
  await closePanel()
  await tap('#upgrade')
  await page.locator('#tab-staff').tap()
  await page.locator('#tab-all').tap()
  const hup = page.locator('button[id^="hup-"]:not([disabled])').last()
  await hup.scrollIntoViewIfNeeded()
  await wait(150)
  const scrolled = await page.evaluate(() => document.getElementById('content').scrollTop)
  assert(scrolled > 150, 'scrollable upgrade list ' + scrolled)
  const label = await hup.textContent()
  await hup.evaluate((b) => b.click()) // a plain click, so the test itself never scrolls the list
  await wait(250)
  const after = await page.evaluate(() => document.getElementById('content').scrollTop)
  assert(Math.abs(after - scrolled) < 4, 'scroll kept: ' + scrolled + ' → ' + after)
  assert.notEqual(await hup.textContent(), label, 'row updated in place')
  await page.locator('#sortafford').tap()
  await wait(150)
  await shot('upgrades')
  // The harvest tool row previews the next tier; buying one closes the panel with a celebration and
  // points at the nearest field.
  await page.locator('#tab-me').tap()
  await wait(250)
  assert.equal(await page.locator('#content .tools img.tool').count(), 2, 'current and next tool previewed')
  const toolBefore = +(await state()).hired.length // placeholder to keep the state call cheap
  void toolBefore
  await page.locator('#up2').tap()
  await wait(300)
  assert(await page.locator('#shade').isHidden(), 'panel closed after the tool purchase')
  const hintText = await page.locator('#hint').textContent()
  assert(/茶园|花田|麦田|薄荷田|菊花田|桂花林|草莓丛/.test(hintText || ''), 'hint points at a field: ' + hintText)
  await closePanel()
  console.log('PASS upgrade menu keeps scroll, updates in place, tabs and sorting; tool preview and celebration')
  // 9. Persistence: export code uses the new format, a backup file downloads, a file imports.
  await tap('#settings')
  const version = await page.locator('#content p.dim').last().textContent()
  assert(/\d+\.\d+\.\d+/.test(version), 'version shown: ' + version)
  await tap('#backups')
  await tap('#export')
  const code = await page.locator('#code').inputValue()
  assert(new RegExp('^PFM' + SCHEMA + '\\.').test(code), code.slice(0, 8))
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }), tap('#download')])
  assert(/huadu-save-\d+-\d+\.json/.test(download.suggestedFilename()), download.suggestedFilename())
  const saved = await download.path()
  assert(saved, 'download path')
  await closePanel()
  await tap('#settings')
  assert((await page.locator('#content p.dim').first().textContent()).includes('今天'), 'last backup shown as today')
  await tap('#backups')
  await tap('#import')
  await page.locator('#file').setInputFiles(saved)
  await page.locator('#confirm').waitFor({ timeout: 4000 })
  await tap('#confirm')
  await wait(500)
  console.log('PASS export code, backup file download, import from file')
  const beforeReload = await state()
  await page.reload()
  await until((s) => s.region === beforeReload.region && s.hired === beforeReload.hired, 8000)
  console.log('PASS save and reload keep region and staff')
  console.log('errors:', errors)
  assert.deepEqual(errors, [])
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
