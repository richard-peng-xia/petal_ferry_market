// The growing town in the browser (1.19.0), on the 240-minute bot save with a big town grown in the pure
// simulation first (two long roads, every kind of home, all four shops, decorations, every town worker):
//  1. the big, busy town keeps a smooth frame rate; the residents' wishes show on the board by the square
//  2. build mode shows each home's happiness; a park's ghost shows how far its happiness reaches
//  3. a placed park goes up as a building site, with the builder working on it, and pops when finished
//  4. day and night (windows and street lamps aglow); no console errors
// SHOTS=dir saves the pictures for the pull request.
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, assert, errors, tap, shot, until, wait, state, closePanel, dbg, walk } from './driver.mjs'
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
const row = (y, x0, x1) => Array.from({ length: x1 - x0 + 1 }, (_, k) => cell(x0 + k, y))
const num = (s, k) => +((s.town || '').split(',').find((x) => x.startsWith(k)) || k + '0').slice(k.length)
const hire = (s, id) => {
  const j = G.jobById[id]
  s.hired[id] ||= { lv: [1, 1, 1] }
  s.hands[id] ||= { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
// Walk east along the main road (row 10) to x.
const walkTo = async (x) => walk(x, 10.6, true)
// A big town, grown for a few minutes in the simulation.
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
  m.townBuild('homeware', 19, 8, 0)
  m.townBuild('sweets', 24, 8, 2)
  for (let x = 29; x <= 34; x++) m.townBuild('flowerbed', x, 9, 0)
  m.townBuild('fountain', 29, 7, 0)
  m.townBuild('bandstand', 32, 7, 0)
  for (let x = 38; x <= 60; x += 4) m.townBuild('apartment', x, 7, 0)
  for (let x = 17; x <= 56; x += 3) m.townBuild('apartment', x, 11 - 0, 0) || m.townBuild('cottage', x, 11, 0)
  for (let x = 9; x <= 64; x += 4) m.townBuild('lamp', x, 11, 0) || m.townBuild('bench', x, 9, 0)
  for (const id of ['z.dock', 'z.bkeep', 'z.fkeep', 'z.hkeep', 'z.skeep', 'z.build', 'z.sweep', 'v.clerk', 'h.clerk', 'w.clerk', 'i.clerk', 'n.clerk', 'c.clerk', 't.clerk']) hire(s, id)
  for (const g of ['h.pot', 'h.pot2']) if (!s.open.includes(g)) s.open.push(g)
  for (let k = 0; k < 4 * 60 * 30; k++) m.step(1 / 30)
  console.log('grown: ' + s.town.b.length + ' buildings, ' + G.T.residents(s.town) + ' residents, happiness ' + s.town.joy + ', level ' + s.town.lv + ', wishes ' + s.town.wish.length)
}
s.player = { x: 22, y: 10.6 }
try {
  await load(code(s))
  await until((x) => x.region === String(TOWN), 8000)
  const skipTo = async (lo, hi) => {
    for (let k = 0; k < 24; k++) {
      const d = +(await state()).day
      if (d >= lo && d <= hi) return
      await dbg()
      await tap('#dbgtime')
    }
  }
  await skipTo(0.05, 0.4)
  await dbg()
  await tap('#showfps')
  await closePanel()
  // 1. Frame rate in the big town (residents walking everywhere).
  const fps = []
  for (let k = 0; k < 12; k++) {
    await wait(1500)
    fps.push(+(await state()).fps)
  }
  const avg = fps.reduce((a, b) => a + b, 0) / fps.length
  const st = await state()
  console.log('big town fps ' + fps.join(' ') + ' avg ' + avg.toFixed(1) + ' · ' + st.town + ' · guests ' + st.guests)
  assert(avg >= 40, 'frame rate in the big town: ' + avg)
  await shot('grow-1-big-town-day')
  // The wishes board by the square.
  await walkTo(9)
  await wait(800)
  await shot('grow-1b-wishes')
  // 2. Build mode: happiness on the homes; a park's reach.
  await tap('#build')
  await until((x) => x.build === 'browse', 3000)
  await wait(300)
  await shot('grow-2-build-happiness')
  // Over to the free land at the east end, where the park goes.
  await tap('#bdone')
  await walkTo(64)
  await tap('#build')
  await until((x) => x.build === 'browse', 3000)
  await tap('#bk-park')
  await until((x) => x.ghost.startsWith('park'), 3000)
  const [cw, ch] = (await state()).cell.split(',').map(Number)
  const [mx, my] = (await state()).middle.split(',').map(Number)
  const g0 = (await state()).ghost.split(',').map(Number)
  // A tap puts the ghost there: its middle on cell 67.5, 8.5 (cells 66–68, rows 7–9).
  await page.touchscreen.tap(mx + (67.5 - (g0[1] + 1.5)) * cw, my + (8.5 - (g0[2] + 1.5)) * ch)
  await wait(300)
  console.log('park ghost: ' + (await state()).ghost)
  assert((await state()).ghost.split(',')[4] === '1', 'the park fits there')
  await shot('grow-3-park-reach')
  const before = num(await state(), 'b')
  await tap('#bok')
  await until((x) => num(x, 'b') === before + 1, 3000)
  await tap('#bcancel')
  await wait(1200)
  await shot('grow-4-building-site')
  console.log('PASS build mode shows happiness and the park\'s reach; the park goes up as a site')
  await tap('#bdone')
  await wait(4000)
  // 4. Night.
  await skipTo(0.72, 0.9)
  await wait(1200)
  await shot('grow-5-night')
  console.log('errors:', errors)
  assert.deepEqual(errors, [])
  console.log('PASS the growing town in the browser')
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()).slice(0, 1500))
  await shot('grow-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
