// 守护田园 in the browser (1.20.0), with touch input as on an iPad, on the 240-minute bot save with the
// valley opened (and tests/fixtures/my-ipad.txt checked to load first when present):
//  1. the 下一波 button shows in the valley; 建造 opens build mode with the defense cards
//  2. a scarecrow ghost on a path turns red and ✓ refuses it; beside the path it turns green and ✓ builds
//  3. tapping a defense selects it: move (drag, ✓), remove, undo (the prices and the 80 % back are checked
//     in tests/guard.mjs: here other scenes keep earning while it runs)
//  4. a row of defenses by the three paths, then 下一波: the pests come, get frightened off with puffs,
//     the wave is cleared with a fanfare and coins; the frame rate stays smooth during the wave
//  5. the layout and the wave counter survive a reload; no console errors
// SHOTS=dir saves the pictures for the pull request.
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, assert, errors, tap, shot, until, wait, state, closePanel, dbg } from './driver.mjs'
const out = process.env.SHOTS
if (out) fs.mkdirSync(out, { recursive: true })
const D = G.D
const GUARD = D.GUARD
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
const wave = (s) => Object.fromEntries((s.wave || '').split(',').filter(Boolean).map((p) => [p.replace(/[0-9-]+$/, ''), +p.match(/[0-9-]+$/)[0]]))
const ghost = (s) => {
  const [k, x, y, r, ok, n] = s.ghost.split(',')
  return { k, x: +x, y: +y, r: +r, ok: ok === '1', n: +n }
}
const cellPx = async () => (await state()).cell.split(',').map(Number)
const handle = async () => (await state()).handle.split(',').map(Number)
async function ghostTo(x, y) {
  for (let k = 0; k < 3; k++) {
    const g = ghost(await state())
    if (g.x === x && g.y === y) return
    const [cw, ch] = await cellPx()
    const [hx, hy] = await handle()
    await drag(line(hx, hy, hx + (x - g.x) * cw, hy + (y - g.y) * ch, 10))
  }
  const g = ghost(await state())
  assert(g.x === x && g.y === y, 'the ghost went to ' + x + ',' + y + ': ' + JSON.stringify(g))
}
// Cells beside each path (the same rule the game uses), worked out here from the paths themselves.
const empty = { d: [], next: 0, wave: 1, best: 0, cleared: 0, auto: false }
function beside(x, p, k) {
  const pts = D.PATHS[p]
  let y = pts[0].y
  for (let i = 1; i < pts.length; i++)
    if (pts[i].x >= x) {
      const a = pts[i - 1],
        b = pts[i]
      y = a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x)
      break
    }
  for (const dx of [0, 1, 2, -1, -2])
    for (const dy of [-1, 1, -2, 2, -3, 3]) if (D.gwhy(empty, k, x + dx, Math.floor(y) + dy, 0, Infinity, 99) === '') return [x + dx, Math.floor(y) + dy]
  throw new Error('no cell beside path ' + p + ' at ' + x)
}
try {
  if (fs.existsSync('tests/fixtures/my-ipad.txt')) {
    await load(code(base('my-ipad.txt')))
    console.log('PASS my-ipad.txt loads in the browser')
  }
  const s = base('v9-bot240.txt')
  for (const r of [6, GUARD]) if (!s.open.includes('r' + r)) s.open.push('r' + r)
  s.region = GUARD
  s.player = { ...G.regions[GUARD].arrive }
  s.cash = 400000
  await load(code(s))
  await until((x) => x.region === String(GUARD), 8000)
  const skipTo = async (lo, hi) => {
    for (let k = 0; k < 24; k++) {
      const d = +(await state()).day
      if (d >= lo && d <= hi) return
      await dbg()
      await tap('#dbgtime')
    }
  }
  await skipTo(0.05, 0.4)
  // 1. The valley: 下一波 and 建造.
  assert(await page.locator('#nextwave').isVisible(), 'the 下一波 button shows in the valley')
  assert.equal(wave(await state()).w, 1, 'wave 1 is next')
  await shot('guard-0-valley')
  await tap('#build')
  await until((x) => x.build === 'browse', 3000)
  for (const k of ['scarecrow', 'sprinkler', 'dog']) assert(await page.locator('#bk-' + k).isVisible(), 'the ' + k + ' card shows')
  console.log('PASS the valley shows 下一波; build mode has the defense cards')
  // 2. Red on a path, green beside it.
  await tap('#bk-scarecrow')
  await until((x) => x.build === 'place' && x.ghost.startsWith('scarecrow'), 3000)
  const onPath = [...D.pathCells].map((c) => [c % D.GCOLS, Math.floor(c / D.GCOLS)]).find(([x, y]) => x === 8 && y >= 7 && y <= 10)
  await ghostTo(...onPath)
  assert(!ghost(await state()).ok, 'red on the path')
  await shot('guard-1-ghost-on-path')
  await tap('#bok')
  await wait(200)
  assert.equal(wave(await state()).d, 0, '✓ on a path builds nothing')
  const first = beside(6, 0, 'scarecrow')
  await ghostTo(...first)
  assert(ghost(await state()).ok, 'green beside the path')
  await shot('guard-2-ghost-ok')
  await tap('#bok')
  await until((x) => wave(x).d === 1, 3000)
  console.log('PASS red on the path and refused; green beside it, built with ✓')
  // 3. Select, move, remove, undo. (The ghost stayed out a cell further on: its middle tells where the
  // scarecrow is on screen.)
  const [cw] = await cellPx()
  const g1 = ghost(await state())
  const [mx, my] = (await state()).middle.split(',').map(Number)
  const sx = mx - (g1.x - first[0]) * cw,
    sy = my
  await tap('#bcancel')
  await page.touchscreen.tap(sx, sy)
  await until((x) => x.build === 'edit', 3000)
  await shot('guard-3-selected')
  await tap('#bmove')
  await until((x) => x.build === 'place', 3000)
  const moved = beside(7, 0, 'scarecrow')
  await ghostTo(...moved)
  await tap('#bok')
  await wait(300)
  assert.equal(wave(await state()).d, 1, 'moved, not added')
  await page.touchscreen.tap(sx + (moved[0] - first[0]) * cw, sy + (moved[1] - first[1]) * cw)
  await until((x) => x.build === 'edit', 3000)
  await tap('#bdel')
  await until((x) => wave(x).d === 0, 3000)
  await tap('#bundo')
  await until((x) => wave(x).d === 1, 3000)
  console.log('PASS tap selects; move with ✓, remove, undo')
  // 4. A row of defenses near the way in, then the wave.
  const plan = []
  for (const p of [0, 1, 2]) for (const x of [6, 10, 14]) plan.push(['scarecrow', ...beside(x, p, 'scarecrow')])
  for (const p of [0, 1, 2]) plan.push(['sprinkler', ...beside(8, p, 'sprinkler')])
  plan.push(['dog', ...beside(20, 1, 'dog')])
  let kind = ''
  for (const [k, x, y] of plan) {
    if (k === 'scarecrow' && x === moved[0] && y === moved[1]) continue
    if (k !== kind) {
      if (kind) await tap('#bcancel')
      // (1.22.0: the watchdog's spot is east of the view; one finger on the empty map brings it in first.)
      if (k === 'dog') {
        await drag(line(900, 330, 500, 330, 8))
        await wait(300)
      }
      await tap('#bk-' + k)
      await until((st) => st.ghost.startsWith(k), 3000)
      kind = k
    }
    await ghostTo(x, y)
    const n = wave(await state()).d
    await tap('#bok')
    await until((st) => wave(st).d === n + 1, 3000)
  }
  await tap('#bcancel')
  await shot('guard-4-build-mode')
  await tap('#bdone')
  await until((x) => x.build === '', 3000)
  const built = wave(await state()).d
  assert(built >= 12, 'a row of defenses and a watchdog: ' + built)
  console.log('PASS ' + built + ' defenses placed by touch beside the three paths')
  await dbg()
  await tap('#showfps')
  await closePanel()
  const cash0 = +(await state()).cash
  await tap('#nextwave')
  await until((x) => wave(x).on === 1 && wave(x).p > 0, 5000)
  assert((await page.locator('#nextwave').textContent()).includes('第1波'), 'the button shows the wave as it runs')
  const fps = []
  let pic = false
  for (let k = 0; k < 40; k++) {
    await wait(500)
    const st = await state()
    if (k % 2) fps.push(+st.fps)
    if (!pic && wave(st).s >= 2) {
      await shot('guard-5-wave')
      pic = true
    }
    if (wave(st).on === 0) break
  }
  const end = await state()
  const w = wave(end)
  console.log('wave 1: ' + w.s + ' frightened off, ' + w.l + ' got through · coins +' + (+end.cash - cash0) + ' · fps ' + fps.join(' '))
  assert.equal(w.on, 0, 'the wave ended')
  assert.equal(w.w, 2, 'wave 2 is next')
  assert.equal(w.l, 0, 'nothing got through')
  assert.equal(w.c, 1, 'a clean wave')
  assert(+end.cash > cash0, 'coins for the wave')
  await wait(300)
  await shot('guard-6-cleared')
  const avg = fps.reduce((a, b) => a + b, 0) / Math.max(1, fps.length)
  assert(avg >= 40, 'frame rate during the wave: ' + avg)
  console.log('PASS 下一波: the wave came and was frightened off, cleared with coins; ' + avg.toFixed(1) + ' fps')
  if (out) {
    // The far end: the pumpkin field and the storehouse the pests are after (build mode pans there).
    await tap('#build')
    await until((x) => x.build === 'browse', 3000)
    for (let k = 0; k < 4; k++) await drag(line(1000, 300, 200, 300, 10))
    await wait(2500)
    await shot('guard-8-field')
    await tap('#bdone')
    // At dusk: the valley in the evening light, for the picture.
    await skipTo(0.62, 0.8)
    await wait(400)
    await shot('guard-7-dusk')
  }
  // 5. A reload keeps the layout and the wave counter.
  await page.reload()
  await until((x) => x.region === String(GUARD), 15000)
  await wait(600)
  const back = wave(await state())
  assert.equal(back.d, built, 'the layout survives a reload')
  assert.equal(back.w, 2, 'the wave counter survives a reload')
  console.log('PASS the layout and the wave counter survive a reload')
  console.log('errors:', errors)
  assert.deepEqual(errors, [], 'no console errors')
  console.log('PASS 守护田园 in the browser')
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()).slice(0, 1500))
  await shot('guard-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
