// 守护田园 in depth in the browser (1.21.0), with touch input as on an iPad, on the 240-minute bot save
// with the valley opened and a layout already standing (and tests/fixtures/my-ipad.txt checked to load
// first when present):
//  1. the new cards (cat, bee hive, net trap, wind chime); a net trap ghost is red beside a path and green
//     on it, and ✓ lays it there
//  2. tapping a bee hive shows its level and the honey in the supply shed; 升级 takes it to level 2,
//     撤销 takes that back, 升级 again
//  3. 自动来波 on: the button counts down and the next wave comes by itself: a big wave (wave 9: mice,
//     moles, crows and rabbits, 47) with puffs, at a smooth frame rate
//  4. levels and the switch survive a reload; no console errors
// SHOTS=dir saves the pictures for the pull request.
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, assert, errors, tap, shot, until, wait, state, closePanel, dbg, walk } from './driver.mjs'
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
try {
  if (fs.existsSync('tests/fixtures/my-ipad.txt')) {
    await load(code(base('my-ipad.txt')))
    console.log('PASS my-ipad.txt loads in the browser')
  }
  // The save: the valley open, a light layout near the way in (so plenty of pests stay on screen), a
  // bee hive by the middle path, the supply shed stocked, wave 9 next.
  const s = base('v9-bot240.txt')
  for (const r of [6, GUARD]) if (!s.open.includes('r' + r)) s.open.push('r' + r)
  s.region = GUARD
  s.player = { ...G.regions[GUARD].arrive }
  s.cash = 1e6
  const m = new G.Market(s)
  const spot = (k, x, p) => {
    const pt = D.PATHS[p].reduce((best, q) => (Math.abs(q.x - x) < Math.abs(best.x - x) ? q : best))
    for (const dx of [0, 1, -1, 2, -2])
      for (const dy of [0, -1, 1, -2, 2, -3, 3]) if (!m.guardCan(k, Math.round(x) + dx, Math.floor(pt.y) + dy, 0)) return [Math.round(x) + dx, Math.floor(pt.y) + dy]
    throw Error('no room for ' + k)
  }
  for (const p of [0, 1, 2]) {
    m.guardBuild('scarecrow', ...spot('scarecrow', 16, p), 0)
    m.guardBuild('cat', ...spot('cat', 20, p), 0)
    m.guardBuild('sprinkler', ...spot('sprinkler', 18, p), 0)
    m.guardBuild('chime', ...spot('chime', 22, p), 0)
  }
  const hivePos = spot('hive', 10, 1)
  m.guardBuild('hive', ...hivePos, 0)
  m.sta('g.shed').i = m.sta('g.shed').i.map(() => 20)
  s.guard.wave = 9
  const lv0 = s.guard.d.length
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
  assert(await page.locator('#autowave').isVisible(), 'the 自动来波 switch shows')
  assert.equal(wave(await state()).d, lv0, 'the layout loaded')
  // 1. The new cards; a net trap on the path.
  await tap('#build')
  await until((x) => x.build === 'browse', 3000)
  for (const k of ['cat', 'hive', 'net', 'chime']) assert(await page.locator('#bk-' + k).isVisible(), 'the ' + k + ' card shows')
  await tap('#bk-net')
  await until((x) => x.ghost.startsWith('net'), 3000)
  const beside = spot('scarecrow', 8, 0)
  await ghostTo(...beside)
  assert(!ghost(await state()).ok, 'a net trap beside the path is red')
  await shot('depth-1-net-beside')
  const onPath = spot('net', 8, 0)
  await ghostTo(...onPath)
  assert(ghost(await state()).ok, 'on the path it is green')
  await shot('depth-2-net-on-path')
  await tap('#bok')
  await until((x) => wave(x).n === 1, 3000)
  await tap('#bcancel')
  console.log('PASS the new cards; a net trap is red beside a path, green on it, laid with ✓')
  // 2. Upgrade the hive. (A cat ghost put on the hive's cell tells where it is on screen.)
  await tap('#bk-cat')
  await until((x) => x.ghost.startsWith('cat'), 3000)
  await ghostTo(hivePos[0], hivePos[1] - 2)
  const [mx, my] = (await state()).middle.split(',').map(Number)
  const [, ch] = await cellPx()
  await tap('#bcancel')
  await page.touchscreen.tap(mx, my + 2 * ch)
  await until((x) => x.build === 'edit', 3000)
  const label = await page.locator('#bup').textContent()
  assert(label.includes('2级') && label.includes('蜂蜜'), 'the upgrade button names level 2 and honey: ' + label)
  const info = await page.locator('#binfo').textContent()
  assert(info.includes('蜂箱') && info.includes('1级'), 'the info line shows the hive and its level: ' + info)
  await shot('depth-3-hive-selected')
  const u0 = wave(await state()).u
  await tap('#bup')
  await until((x) => wave(x).u === u0 + 1, 3000)
  await wait(250)
  await shot('depth-4-hive-upgraded')
  await tap('#bundo')
  await until((x) => wave(x).u === u0 && x.build === 'browse', 3000)
  // (撤销 puts the bar back to the cards: select the hive again.)
  await page.touchscreen.tap(mx, my + 2 * ch)
  await until((x) => x.build === 'edit', 3000)
  await tap('#bup')
  await until((x) => wave(x).u === u0 + 1, 3000)
  console.log('PASS 升级 takes the hive to level 2 with honey from the shed; 撤销 takes it back')
  // 1.22.1: the bar itself has 升级守卫, which picks a defense that can level up, with no map tap.
  await tap('#bcancel')
  await until((x) => x.build === 'browse', 3000)
  const ups = await page.locator('#bups').textContent()
  assert(ups.includes('升级守卫'), 'the bar shows 升级守卫: ' + ups)
  await tap('#bups')
  await until((x) => x.build === 'edit', 3000)
  const lab = await page.locator('#bup').textContent()
  assert(lab.includes('级'), 'a defense is picked and its upgrade button shows: ' + lab)
  await shot('depth-3b-upgrade-entry')
  await tap('#bcancel')
  await until((x) => x.build === 'browse', 3000)
  console.log('PASS 升级守卫 in the bar picks a defense and shows its upgrade button (' + lab.trim() + ')')
  await tap('#bdone')
  await until((x) => x.build === '', 3000)
  // 3. 自动来波. (A few steps east first, so the cats and wind chimes are in the picture too.)
  await walk(13, 13.9, true)
  await dbg()
  await tap('#showfps')
  await closePanel()
  await tap('#autowave')
  await until((x) => wave(x).a === 1, 3000)
  const txt = await page.locator('#nextwave').textContent()
  assert(txt.includes('秒后来'), 'the button counts down: ' + txt)
  await shot('depth-5-auto-countdown')
  await until((x) => wave(x).on === 1, 20000)
  console.log('PASS 自动来波: the button counts down and wave 9 comes by itself')
  const fps = []
  let most = 0,
    pic = false
  for (let k = 0; k < 120; k++) {
    await wait(500)
    const st = await state()
    const w = wave(st)
    if (k % 2) fps.push(+st.fps)
    most = Math.max(most, w.p)
    if (!pic && w.p >= 16 && w.s >= 12) {
      await shot('depth-6-big-wave')
      pic = true
    }
    if (w.on === 0) break
  }
  const end = wave(await state())
  const avg = fps.reduce((a, b) => a + b, 0) / Math.max(1, fps.length)
  console.log('wave 9: ' + end.s + ' frightened off, ' + end.l + ' got through, up to ' + most + ' on the map · fps ' + fps.join(' ') + ' avg ' + avg.toFixed(1))
  assert.equal(end.on, 0, 'the wave ended')
  assert(end.s >= 30, 'most were frightened off')
  assert(avg >= 40, 'frame rate during a big wave: ' + avg)
  if (!pic) await shot('depth-6-big-wave')
  await wait(300)
  await shot('depth-7-after')
  console.log('PASS a big wave of mice, moles, crows and rabbits at ' + avg.toFixed(1) + ' fps')
  // 4. Reload.
  const before = wave(await state())
  await page.reload()
  await until((x) => x.region === String(GUARD), 15000)
  await wait(600)
  const back = wave(await state())
  assert(back.u === before.u && back.a === 1 && back.n === 1, 'levels, the net trap and 自动来波 survive a reload: ' + JSON.stringify(back))
  console.log('PASS levels, the net trap and 自动来波 survive a reload')
  console.log('errors:', errors)
  assert.deepEqual(errors, [], 'no console errors')
  console.log('PASS 守护田园 in depth in the browser')
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()).slice(0, 1500))
  await shot('depth-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
