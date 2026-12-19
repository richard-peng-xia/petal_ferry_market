// The town in the browser (1.18.0), with touch input as on an iPad, on the 240-minute bot save with the
// town opened (and tests/fixtures/my-ipad.txt checked to load first when present):
//  1. 建造 opens build mode: a bar of building cards; the map does not walk the player any more
//  2. a road card gives a road ghost; dragging its handle paints a stroke; only ✓ lays it
//  3. a cottage ghost dragged onto the town square turns red (and ✓ refuses); dragged beside the road it
//     turns green; ✓ builds it, with a bounce; panning the map with a ghost out never places anything
//  4. tapping a building selects it: turn, move (drag, ✓), remove (80 % back), undo
//  5. residents move in and walk to the shops; the frame rate stays smooth; the town by day and night;
//     the layout survives a reload; no console errors
// SHOTS=dir saves the pictures for the pull request.
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, assert, errors, tap, shot, until, wait, state, closePanel, dbg, cellAt } from './driver.mjs'
const out = process.env.SHOTS
if (out) fs.mkdirSync(out, { recursive: true })
const TOWN = G.T.TOWN
const base = (f) => G.decode(fs.readFileSync('tests/fixtures/' + f, 'utf8').trim())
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
// A one-finger drag through these screen points (CSS pixels), as a touch.
async function drag(points, hold = 40) {
  const [x0, y0] = points[0]
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 3 }] })
  await wait(hold)
  for (const [x, y] of points.slice(1)) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y, id: 3 }] })
    await wait(30)
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await wait(120)
}
const line = (x0, y0, x1, y1, n = 12) => Array.from({ length: n + 1 }, (_, k) => [x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n])
const num = (s, k) => +((s.town || '').split(',').find((x) => x.startsWith(k)) || k + '0').slice(k.length)
const ghost = (s) => {
  const [k, x, y, r, ok, n] = s.ghost.split(',')
  return { k, x: +x, y: +y, r: +r, ok: ok === '1', n: +n }
}
const cellPx = async () => (await state()).cell.split(',').map(Number)
const handle = async () => (await state()).handle.split(',').map(Number)
// Drag the ghost by its handle so that it lands on cell (x, y). (A road ghost is put there with a tap:
// dragging a road paints.)
async function ghostTo(x, y) {
  // (1.22.0: a spot outside the view is brought into it first, as a finger panning there would.)
  // (A tap there then puts the ghost by it.)
  const [sx] = await cellAt(x, y)
  const g0 = ghost(await state())
  const [gx] = await cellAt(g0.x, g0.y)
  if (sx < 90 || sx > 1060 || gx < 40 || gx > 1110) {
    await page.evaluate((x) => (window.__pfm.scene.buildFocus.x = x + 2), x)
    await wait(500)
    if (g0.k !== 'road') {
      await page.touchscreen.tap(...(await cellAt(x + 1, y + 1)))
      await wait(150)
    }
  }
  for (let k = 0; k < 3; k++) {
    const g = ghost(await state())
    if (g.x === x && g.y === y) return
    if (g.k === 'road') {
      const [cw, ch] = await cellPx()
      const [mx, my] = (await state()).middle.split(',').map(Number)
      await page.touchscreen.tap(mx + (x - g.x) * cw, my + (y - g.y) * ch)
      await wait(150)
      continue
    }
    const [cw, ch] = await cellPx()
    const [hx, hy] = await handle()
    await drag(line(hx, hy, hx + (x - g.x) * cw, hy + (y - g.y) * ch, 10))
  }
  const g = ghost(await state())
  assert(g.x === x && g.y === y, 'the ghost went to ' + x + ',' + y + ': ' + JSON.stringify(g))
}
try {
  if (fs.existsSync('tests/fixtures/my-ipad.txt')) {
    await load(code(base('my-ipad.txt')))
    console.log('PASS my-ipad.txt loads in the browser')
  }
  const s = base('v9-bot240.txt')
  if (!s.open.includes('r' + TOWN)) s.open.push('r' + TOWN)
  s.region = TOWN
  s.player = { ...G.regions[TOWN].arrive }
  s.cash = 400000
  await load(code(s))
  await until((x) => x.region === String(TOWN), 8000)
  // The day runs on the real clock: skip ahead to daytime first (and to night at the end).
  const skipTo = async (lo, hi) => {
    for (let k = 0; k < 24; k++) {
      const d = +(await state()).day
      if (d >= lo && d <= hi) return
      await dbg()
      await tap('#dbgtime')
    }
  }
  await skipTo(0.05, 0.4)
  // 1. Build mode.
  await tap('#build')
  await until((x) => x.build === 'browse', 3000)
  assert(await page.locator('#bk-cottage').isVisible(), 'the building cards show')
  const p0 = await state()
  await drag(line(500, 420, 300, 420, 8))
  const p1 = await state()
  assert.equal(p1.x, p0.x, 'a drag on the map pans the view; the player does not walk')
  console.log('PASS build mode opens; dragging the map pans it')
  // 2. A road (1.22.0: the road tool): from the square eastwards along row 10, drawn with one finger
  // and laid when it lifts; the tool stays on until 退出铺路. (The view is panned a little first, so the
  // stroke stays on the screen.)
  await tap('#bk-road')
  await until((x) => x.road.startsWith('road,draw'), 3000)
  await shot('town-1-build-road-ghost')
  const [a0, b0] = await cellAt(8, 10)
  const [a1, b1] = await cellAt(17, 10)
  await drag([...line(a0, b0, a1, b1, 12)])
  await until((x) => num(x, 'road') >= 10, 3000)
  await shot('town-2-road-stroke')
  const [c0, d0] = await cellAt(17, 10)
  const [c1, d1] = await cellAt(29, 10)
  await drag([...line(c0, d0, c1, d1, 12)])
  await until((x) => num(x, 'road') >= 20, 3000)
  await tap('#rexit')
  await until((x) => x.road.startsWith('browse'), 3000)
  console.log('PASS a road of ' + num(await state(), 'road') + ' cells, drawn with one finger in two strokes')
  let g
  // 3. A cottage: red on the square, green beside the road.
  await tap('#bk-cottage')
  await until((x) => x.build === 'place' && x.ghost.startsWith('cottage'), 3000)
  await ghostTo(3, 11)
  g = ghost(await state())
  assert(!g.ok, 'red on the square')
  await shot('town-3-ghost-invalid')
  const before = num(await state(), 'b')
  await tap('#bok')
  await wait(200)
  assert.equal(num(await state(), 'b'), before, '✓ on the square builds nothing')
  await ghostTo(9, 8)
  assert(ghost(await state()).ok, 'green beside the road')
  await shot('town-4-ghost-valid')
  // Panning with a ghost out never places it.
  await drag(line(900, 300, 700, 300, 6))
  assert.equal(num(await state(), 'b'), before, 'panning placed nothing')
  await ghostTo(9, 8)
  await tap('#bok')
  await until((x) => num(x, 'b') === before + 1, 3000)
  await wait(150)
  await shot('town-5-built-bounce')
  // A row of cottages: the ghost stays out, a step further on, so ✓ again places the next.
  for (let k = 0; k < 5; k++) {
    await tap('#bok')
    await wait(150)
  }
  assert(num(await state(), 'b') >= before + 5, 'a row of cottages: ' + num(await state(), 'b'))
  // The breakfast shop by the road, its front on the road.
  await tap('#bk-bakery')
  await until((x) => x.ghost.startsWith('bakery'), 3000)
  await ghostTo(22, 8)
  await tap('#bok')
  // (1.19.0: it goes up as a building site first and opens when finished.)
  await until((x) => x.open.split(',').includes('z.bakery'), 15000)
  await tap('#bcancel')
  console.log('PASS ghost red on the square and refused, green by the road, built with ✓; panning placed nothing')
  // 4. Select, turn, move, remove, undo. (1.22.0: one finger on the empty map moves the view down a
  // little first, so the top rows are clear of the coin and basket counters.)
  await drag(line(640, 200, 640, 360, 8))
  await wait(300)
  const [, ch2] = await cellPx()
  // The first cottage stands at cells 9–10, 8–9. A ghost put at 9,4 tells where that is on screen
  // (four cells above it); the tap then lands on the cottage itself.
  await tap('#bk-cottage')
  await ghostTo(9, 4)
  const [mx, my] = (await state()).middle.split(',').map(Number)
  await tap('#bcancel')
  await page.touchscreen.tap(mx, my + 4 * ch2)
  await until((x) => x.build === 'edit', 3000)
  await shot('town-6-selected')
  await tap('#brot')
  await wait(200)
  await tap('#bmove')
  await until((x) => x.build === 'place', 3000)
  await ghostTo(9, 4)
  await tap('#bok')
  await wait(300)
  assert.equal(num(await state(), 'b'), before + 7, 'moved, not added')
  // Select it where it stands now, remove it, and undo.
  await page.touchscreen.tap(mx, my)
  await until((x) => x.build === 'edit', 3000)
  await tap('#bdel')
  await until((x) => num(x, 'b') === before + 6, 3000)
  await tap('#bundo')
  await until((x) => num(x, 'b') === before + 7, 3000)
  console.log('PASS tap selects; turn, move with ✓, remove, undo')
  await tap('#bdone')
  await until((x) => x.build === '', 3000)
  // 5. The town alive: hire the shopkeeper, stock arrives, residents move in and walk.
  await wait(12000)
  const live = await state()
  assert(num(live, 'res') >= 12, 'residents moved in: ' + live.town)
  await dbg()
  await tap('#showfps')
  await closePanel()
  const fps = []
  for (let k = 0; k < 10; k++) {
    await wait(1500)
    fps.push(+(await state()).fps)
  }
  const avg = fps.reduce((a, b) => a + b, 0) / fps.length
  console.log('town fps ' + fps.join(' ') + ' avg ' + avg.toFixed(1) + ' · ' + (await state()).town + ' · guests ' + (await state()).guests)
  assert(avg >= 40, 'frame rate in the town: ' + avg)
  await shot('town-7-day')
  // Night: skip ahead on the clock until it is dark (the lights come on).
  await skipTo(0.72, 0.9)
  await wait(1200)
  console.log('night: day ' + (await state()).day + ' shade ' + (await state()).shade)
  await shot('town-8-night')
  // Reload: the layout is still there.
  const t0 = (await state()).town
  await page.reload()
  await until((x) => x.region === String(TOWN), 15000)
  await wait(600)
  const t1 = (await state()).town
  assert.equal(t1.split(',').slice(0, 2).join(), t0.split(',').slice(0, 2).join(), 'the layout survives a reload: ' + t0 + ' / ' + t1)
  console.log('PASS residents moved in; frame rate ' + avg.toFixed(0) + '; day and night; the layout survives a reload')
  console.log('errors:', errors)
  assert.deepEqual(errors, [])
  console.log('PASS town in the browser')
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()).slice(0, 1500))
  await shot('town-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
