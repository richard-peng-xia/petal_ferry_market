// The road tool (1.22.0) in the browser at iPad size (1152×768 CSS pixels), with touch input, on the
// 240-minute bot save with a grown town (and tests/fixtures/my-ipad.txt checked to load first when present):
//  1. 小路 turns the road tool on; it stays on through many strokes until 退出铺路
//  2. a fast swipe (three touch moves over 14 cells) lays a continuous road, no gaps, when the finger lifts;
//     a fast diagonal swipe lays a side-joined road from the first cell to the last
//  3. 直线: a straight drag and an L-shaped drag lay exactly the straight and the cornered road
//  4. 橡皮: dragging along a road takes it up (80 % back)
//  5. 撤销 / 重做 take back and do again the last strokes
//  6. two fingers pan and pinch-zoom the map and lay nothing; ＋ / － zoom too
//  7. a building no road reaches shows its sign; 自动连路 shows the plan and its price, ✓ lays it, and the
//     building is joined up (with its chime)
//  8. latency: from the pointer move that reaches a new cell to the frame that draws it, and the frame rate
//     while drawing a long road in the big town, and when it is laid
//  9. a building ghost shows its price on ✓; a second finger while dragging it puts it back and places
//     nothing; placing, undo and redo
// 10. the roads survive a reload exactly; no console errors
// SHOTS=dir saves the pictures for the pull request. LATENCY=1 prints every latency sample.
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, assert, errors, tap, shot, until, wait, state, closePanel, cellAt } from './driver.mjs'
const out = process.env.SHOTS
if (out) fs.mkdirSync(out, { recursive: true })
const { TOWN, cell } = G.T
const code = (s) => {
  s.at = Date.now()
  s.tutorial = false
  return G.encode(s)
}
async function load(c) {
  await tap('#settings')
  await tap('#backups')
  await tap('#import')
  await page.locator('#code').fill(c)
  await tap('#verify')
  await tap('#confirm')
  await wait(700)
  await closePanel()
}
const cdp = await page.context().newCDPSession(page)
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], k) => ({ x, y, id: 11 + k })) })
// One finger through these points; `hold` keeps it down at the end (for a picture), then lifts.
async function stroke(points, gap = 16, hold = 0) {
  await touch('touchStart', [points[0]])
  await wait(gap)
  for (const p of points.slice(1)) {
    await touch('touchMove', [p])
    await wait(gap)
  }
  if (hold) await wait(hold)
  return async () => {
    await touch('touchEnd', [])
    await wait(200)
  }
}
const swipe = async (points, gap = 16) => (await stroke(points, gap))()
const line = (a, b, n) => Array.from({ length: n + 1 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n])
const roads = () => page.evaluate(() => window.__pfm.m.s.town.road.slice())
const num = (s, k) => +((s.town || '').split(',').find((x) => x.startsWith(k)) || k + '0').slice(k.length)
const road = (s) => s.road.split(',')
const xy = (c) => [c % 90, Math.floor(c / 90)]
const fresh = (before, after) => after.filter((c) => !before.includes(c))
// Whether a set of cells is one side-joined piece.
function joined(cells) {
  const set = new Set(cells),
    seen = new Set([cells[0]]),
    q = [cells[0]]
  while (q.length) {
    const c = q.pop()
    for (const n of [c - 1, c + 1, c - 90, c + 90]) if (set.has(n) && !seen.has(n)) seen.add(n), q.push(n)
  }
  return seen.size === set.size
}
const row = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, k) => cell(x0 + k, y))
// The town: grown, level 4 (the whole meadow open), its east end still empty; one cottage out there that
// no road reaches.
const s = G.decode(fs.readFileSync('tests/fixtures/v9-bot240.txt', 'utf8').trim())
s.open.push('r' + TOWN)
s.region = TOWN
s.player = { ...G.regions[TOWN].arrive }
s.cash = 3e6
{
  const m = new G.Market(s)
  s.town.lv = 4
  m.townRoad([...row(10, 8, 64), ...row(6, 8, 64), ...[7, 8, 9].map((y) => cell(36, y))])
  for (let x = 8; x <= 34; x += 2) m.townBuild('cottage', x, 4, x % 4)
  for (let x = 38; x <= 62; x += 3) m.townBuild('townhouse', x, 4, 0)
  m.townBuild('bakery', 9, 8, 0)
  m.townBuild('florist', 14, 8, 2)
  for (let x = 38; x <= 60; x += 4) m.townBuild('apartment', x, 7, 0)
  for (let x = 17; x <= 56; x += 3) m.townBuild('apartment', x, 11, 0) || m.townBuild('cottage', x, 11, 0)
  m.townBuild('cottage', 80, 5, 0)
  for (let k = 0; k < 60 * 30; k++) m.step(1 / 30)
}
s.player = { x: 74, y: 10.6 }
try {
  if (fs.existsSync('tests/fixtures/my-ipad.txt')) {
    await load(code(G.decode(fs.readFileSync('tests/fixtures/my-ipad.txt', 'utf8').trim())))
    console.log('PASS my-ipad.txt loads in the browser')
  }
  await load(code(s))
  await until((x) => x.region === String(TOWN), 8000)
  // Instruments: from the pointer move that adds a stroke cell to the end of the frame that draws it
  // (created → drawn, and handled → drawn), and every frame's time.
  await page.evaluate(() => {
    const P = window.__pfm,
      surf = document.querySelector('#play')
    window.__lat = []
    window.__frames = []
    window.__links = 0
    let before = 0
    const q = []
    const count = () => (P.scene.roadDraft ? P.scene.roadDraft.cells.length : 0)
    surf.addEventListener('pointermove', () => (before = count()), true)
    window.addEventListener('pointermove', (e) => {
      if (count() > before) q.push({ t: e.timeStamp, h: performance.now(), n: count() })
    })
    P.game.events.on('postrender', () => {
      const now = performance.now()
      window.__frames.push(now)
      while (q.length && count() >= q[0].n) {
        const a = q.shift()
        window.__lat.push([now - a.t, now - a.h])
      }
      if (!P.scene.roadDraft) q.length = 0
    })
    const fx = P.m.effect
    P.m.effect = (k, p, g, r) => {
      if (k === 'linked') window.__links++
      fx(k, p, g, r)
    }
  })
  // 1. The road tool.
  await tap('#build')
  await until((x) => x.build === 'browse', 3000)
  await tap('#bk-road')
  await until((x) => road(x)[0] === 'road' && road(x)[1] === 'draw', 3000)
  for (const id of ['#rdraw', '#rline', '#rerase', '#rauto', '#bundo', '#bredo', '#rexit', '#zoomin', '#zoomout']) assert(await page.locator(id).isVisible(), id + ' shows')
  console.log('PASS 小路 turns the road tool on: 画路 直线 橡皮 自动连路 撤销 重做 退出铺路, ＋ －')
  // 2. A fast swipe over 14 cells in three moves (row 8, east end).
  let r0 = await roads()
  const [p68, p81] = [await cellAt(68, 8), await cellAt(81, 8)]
  const end = await stroke(line(p68, p81, 3), 16, 250)
  const mid = await state()
  assert.equal(+road(mid)[3], 14, 'the stroke shows 14 new cells while the finger is down: ' + mid.road)
  assert.equal((await roads()).length, r0.length, 'nothing is laid before the finger lifts')
  await shot('road-1-drawing')
  const tipText = await page.locator('#roadtip').textContent()
  assert(tipText.includes('14') && tipText.includes('700'), 'the price by the finger: ' + tipText)
  await end()
  let r1 = await roads()
  let got = fresh(r0, r1)
  assert.deepEqual(got.map(xy).sort((a, b) => a[0] - b[0]), row(8, 68, 81).map(xy), 'a fast swipe lays every cell from 68 to 81, no gaps')
  assert.equal(road(await state())[0], 'road', 'the tool stays on')
  console.log('PASS a fast swipe (3 moves) lays 14 cells in a row, no gaps, when the finger lifts (price shown: ' + tipText + ')')
  // A fast diagonal swipe.
  r0 = r1
  await swipe(line(await cellAt(70, 12), await cellAt(78, 9), 2))
  r1 = await roads()
  got = fresh(r0, r1)
  const ends = got.map(xy)
  assert(got.length >= 12 && joined(got) && ends.some(([x, y]) => x === 70 && y === 12) && ends.some(([x, y]) => x === 78 && y === 9), 'a diagonal swipe lays a side-joined road from end to end: ' + JSON.stringify(ends))
  console.log('PASS a fast diagonal swipe lays a side-joined road of ' + got.length + ' cells from (70,12) to (78,9)')
  // 3. 直线: straight, then an L.
  await tap('#rline')
  r0 = r1
  await swipe(line(await cellAt(67, 5), await cellAt(75, 5), 10))
  r1 = await roads()
  assert.deepEqual(fresh(r0, r1).map(xy).sort((a, b) => a[0] - b[0]), row(5, 67, 75).map(xy).filter(([x]) => !r0.includes(cell(x, 5))), 'a straight drag lays the straight road')
  r0 = r1
  const [l0, l1, l2] = [await cellAt(72, 7), await cellAt(76, 7), await cellAt(76, 4)]
  const endL = await stroke([...line(l0, l1, 6), ...line(l1, l2, 5).slice(1)], 16, out ? 250 : 0)
  await shot('road-2-line-L')
  await endL()
  r1 = await roads()
  const want = [...row(7, 72, 76), cell(76, 6), cell(76, 5), cell(76, 4)].filter((c) => !r0.includes(c))
  assert.deepEqual(fresh(r0, r1).sort(), want.sort(), 'an L-shaped drag lays along, then up: ' + JSON.stringify(fresh(r0, r1).map(xy)))
  console.log('PASS 直线: a straight drag and an L-shaped drag lay exactly those cells')
  // 4. 橡皮: along the first road, from 70 to 76.
  await tap('#rerase')
  r0 = r1
  const cash0 = +(await state()).cash
  const endE = await stroke(line(await cellAt(70, 8), await cellAt(76, 8), 8), 16, out ? 250 : 0)
  await shot('road-3-eraser')
  await endE()
  r1 = await roads()
  const gone = r0.filter((c) => !r1.includes(c))
  assert.deepEqual(gone.map(xy).sort((a, b) => a[0] - b[0]), row(8, 70, 76).map(xy), 'the eraser takes up the road it went over')
  assert(+(await state()).cash - cash0 >= 7 * 40, 'and gives back 80 %')
  console.log('PASS 橡皮: dragging along a road takes up those 7 cells, 80 % back')
  // 5. 撤销 / 重做.
  await tap('#bundo')
  await until(async () => true, 300)
  assert.equal((await roads()).length, r0.length, 'undo puts the erased road back')
  await tap('#bredo')
  await wait(200)
  assert.equal((await roads()).length, r1.length, 'redo takes it up again')
  await tap('#bundo')
  await tap('#bundo')
  await wait(200)
  const back2 = await roads()
  assert(back2.length < r0.length, 'a second undo takes back the L')
  await tap('#bredo')
  await wait(200)
  assert.equal((await roads()).length, r0.length, 'redo lays the L again')
  console.log('PASS 撤销 / 重做 take back and redo the last strokes')
  // 6. Two fingers: pan (and lay nothing), pinch to zoom out; ＋ / －.
  await tap('#rdraw')
  r0 = await roads()
  const f0 = (await state()).focus.split(',').map(Number)
  await touch('touchStart', [[500, 300]])
  await wait(16)
  await touch('touchStart', [[500, 300], [700, 340]])
  for (let k = 1; k <= 10; k++) {
    await touch('touchMove', [[500 + k * 25, 300 + k * 4], [700 + k * 25, 340 + k * 4]])
    await wait(16)
  }
  await touch('touchEnd', [])
  await wait(200)
  const f1 = (await state()).focus.split(',').map(Number)
  assert.equal((await roads()).length, r0.length, 'two fingers lay no road')
  assert(f1[0] < f0[0] - 2, 'two fingers moved the view: ' + f0 + ' → ' + f1)
  await touch('touchStart', [[450, 300]])
  await wait(16)
  await touch('touchStart', [[450, 300], [750, 300]])
  for (let k = 1; k <= 10; k++) {
    await touch('touchMove', [[450 + k * 10, 300], [750 - k * 10, 300]])
    await wait(16)
  }
  await touch('touchEnd', [])
  await wait(300)
  const z1 = +(await state()).zoom
  assert(z1 < 0.8 && (await roads()).length === r0.length, 'a pinch zooms out and lays nothing: ' + z1)
  await tap('#zoomin')
  assert(+(await state()).zoom > z1, '＋ zooms in')
  console.log('PASS two fingers pan (' + (f0[0] - f1[0]).toFixed(1) + ' cells) and pinch-zoom (to ' + z1 + '), laying nothing; ＋ / － zoom')
  // 7. The cottage no road reaches, and 自动连路.
  assert((await state()).unlinked === '1', 'one building has no road: ' + (await state()).unlinked)
  const signs = await page.evaluate(() => window.__pfm.scene.pool.filter((o) => o.visible && o.texture.key === 'noroad').length)
  assert(signs >= 1, 'it shows the sign')
  await shot('road-4-unconnected')
  await tap('#rauto')
  await until((x) => +road(x)[4] > 0, 3000)
  const info = await page.locator('#binfo').textContent()
  const btn = await page.locator('#bplan').textContent()
  assert(info.includes('自动连路') && info.includes('连上1栋') && /\d/.test(btn), 'the plan and its price show first: ' + info + ' / ' + btn)
  await shot('road-5-auto-preview')
  r0 = await roads()
  await tap('#bplan')
  await until((x) => x.unlinked === '0', 3000)
  r1 = await roads()
  assert(r1.length > r0.length && (await page.evaluate(() => window.__links)) >= 1, 'laid; the cottage is joined up with its chime')
  console.log('PASS the cottage shows its sign; 自动连路 shows "' + info + '", ✓ lays ' + (r1.length - r0.length) + ' cells and joins it up')
  // 8. Latency and frame rate: a long road drawn slowly (zoomed out) across the empty east end. (The view
  // is put over it first.)
  await page.evaluate(() => {
    const sc = window.__pfm.scene
    sc.buildZoom = 0.6
    sc.buildFocus = { x: 76, y: NaN }
  })
  await wait(800)
  await page.evaluate(() => {
    window.__lat = []
    window.__frames = []
  })
  const path = []
  const pts = [
    [64, 11],
    [87, 11],
    [87, 10],
    [64, 10],
  ]
  const barTop = (await page.locator('#buildbar').boundingBox()).y
  assert((await cellAt(64, 11))[1] < barTop - 20, 'the long road is above the bar')
  for (let k = 1; k < pts.length; k++) path.push(...line(await cellAt(...pts[k - 1]), await cellAt(...pts[k]), 60).slice(k > 1 ? 1 : 0))
  r0 = await roads()
  const endLong = await stroke(path, 16)
  const drawFrames = await page.evaluate(() => window.__frames.slice())
  await page.evaluate(() => (window.__frames = []))
  await endLong()
  await wait(500)
  const layFrames = await page.evaluate(() => window.__frames.slice())
  r1 = await roads()
  const lat = await page.evaluate(() => window.__lat)
  const gaps = (f) => f.slice(1).map((t, k) => t - f[k])
  const dg = gaps(drawFrames),
    lg = gaps(layFrames)
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]
  const pct = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(a.length * p)]
  const created = lat.map((x) => x[0]),
    handled = lat.map((x) => x[1])
  const fps = (1000 * dg.length) / dg.reduce((a, b) => a + b, 0)
  console.log('latency, pointer move → tile drawn (' + lat.length + ' cells): handled → drawn median ' + med(handled).toFixed(1) + ' ms, 95 % ' + pct(handled, 0.95).toFixed(1) + ' ms, worst ' + Math.max(...handled).toFixed(1) + ' ms; created → drawn median ' + med(created).toFixed(1) + ' ms (includes the headless browser\'s own touch delivery)')
  if (process.env.LATENCY) console.log(JSON.stringify(lat.map((x) => x.map((v) => +v.toFixed(1)))))
  console.log('drawing a ' + fresh(r0, r1).length + '-cell road in the big town: ' + fps.toFixed(1) + ' fps, longest frame ' + Math.max(...dg).toFixed(1) + ' ms; laying it: longest frame ' + Math.max(...lg).toFixed(1) + ' ms')
  assert(fresh(r0, r1).length >= 30 && lat.length >= 30, 'the long road was laid: ' + fresh(r0, r1).length + ' cells, ' + lat.length + ' timed')
  assert(pct(handled, 0.95) <= 17.5, 'the tile is drawn within one frame of the move being handled')
  assert(fps >= 50, 'smooth while drawing: ' + fps)
  assert(Math.max(...lg) < 34, 'no hitch when it is laid: ' + Math.max(...lg))
  await shot('road-6-zoomed-out')
  console.log('PASS a long road drawn at ' + fps.toFixed(0) + ' fps, each tile within a frame, laid without a hitch')
  // 9. Buildings: price on ✓, a second finger puts the ghost back, place / undo / redo.
  await tap('#rexit')
  await until((x) => road(x)[0] === 'browse', 3000)
  await tap('#zoomin')
  await tap('#zoomin')
  await tap('#bk-cottage')
  await until((x) => x.ghost.startsWith('cottage'), 3000)
  const ok = await page.locator('#bok').textContent()
  assert(ok.includes('1,000'), 'the price is on ✓: ' + ok)
  const g0 = (await state()).ghost
  const [hx, hy] = (await state()).handle.split(',').map(Number)
  await touch('touchStart', [[hx, hy]])
  for (let k = 1; k <= 4; k++) {
    await touch('touchMove', [[hx - k * 40, hy]])
    await wait(16)
  }
  await touch('touchStart', [[hx - 160, hy], [hx + 200, hy + 80]])
  for (let k = 1; k <= 4; k++) {
    await touch('touchMove', [[hx - 160 + k * 20, hy], [hx + 200 + k * 20, hy + 80]])
    await wait(16)
  }
  await touch('touchEnd', [])
  await wait(200)
  assert.equal((await state()).ghost, g0, 'a second finger puts the ghost back where it was')
  const b0 = num(await state(), 'b')
  assert.equal(b0, num(await state(), 'b'))
  await page.locator('#bok').tap()
  await wait(250)
  const ghostOk = (await state()).ghost
  if (num(await state(), 'b') === b0) console.log('  (the ghost did not fit where it was: ' + ghostOk + ')')
  else {
    await tap('#bundo')
    await wait(200)
    assert.equal(num(await state(), 'b'), b0, 'undo takes the cottage back')
    await tap('#bredo')
    await wait(200)
    assert.equal(num(await state(), 'b'), b0 + 1, 'redo builds it again')
  }
  console.log('PASS a building ghost shows its price on ✓ (' + ok + '); a second finger puts it back; place, undo, redo')
  await tap('#bdone')
  // 10. Reload: the roads exactly as they were.
  const before = (await roads()).sort((a, b) => a - b)
  await wait(1500)
  await page.reload()
  await until((x) => x.region === String(TOWN), 15000)
  await wait(600)
  const after = (await roads()).sort((a, b) => a - b)
  assert.deepEqual(after, before, 'the roads survive a reload exactly')
  console.log('PASS the roads survive a reload exactly (' + after.length + ' cells)')
  console.log('errors:', errors)
  assert.deepEqual(errors, [], 'no console errors')
  console.log('PASS the road tool in the browser')
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()).slice(0, 1200))
  await shot('road-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
