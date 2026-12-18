// Screenshots of the 1.6.0 shipping chain for the pull request: SHOTS=dir node tests/shots-ship.mjs
import fs from 'node:fs'
import { page, browser, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
const sta = (s, id) => {
  const m = (' ' + s.st + ' ').match(' ' + id.replace(/\./g, '\\.') + '=([^ ]*)')
  if (!m) return null
  const [n, i] = m[1].split('|')
  return { n: +n, i: i ? i.split('.').map(Number) : [] }
}
const count = (s, g) => s.bag.split(',').filter((x) => x === String(g)).length
const boatT = (s) => +s.boat.split('|')[1]
const cargo = (s) => (s.boat.split('|')[2] || '').split('.').filter(Boolean).length
async function sail(r) {
  await tap('#map')
  await tap('#sail' + r)
  await until((s) => s.voyage === '0' && s.region === String(r), 15000)
  await wait(300)
}
try {
  await dbg()
  await tap('#give5k')
  await tap('#give5k')
  await tap('#unlockall')
  await closePanel()
  // A bigger stack, so one trip fills the crate with enough bouquets to watch the whole chain.
  await tap('#upgrade')
  await tap('#tab-me')
  for (let i = 0; i < 3; i++) await tap('#up0')
  await closePanel()
  // Sweep the flower field, wrap the daisies, carry the bouquets to the crate.
  await walk(2.6, 8.9)
  await walk(5.6, 8.9)
  await walk(2.6, 8.3)
  await walk(5.6, 9.3)
  await until((s) => count(s, 0) >= 24, 12000)
  await walk(8, 11.0)
  await until((s) => count(s, 5) >= 12, 45000)
  // Fill the crate just after a call, so the next call (with the bouquets on deck) is easy to catch.
  await until((s) => boatT(s) < 26 && boatT(s) > 14, 35000)
  await walk(8.8, 14.4)
  await until((s) => sta(s, 'v.ferry') && sta(s, 'v.ferry').i.some((n) => n >= 10), 10000)
  await wait(400)
  await shot('ship-1-crate-sign')
  const [tx, ty] = (await state()).tap.split(',').map(Number)
  await page.touchscreen.tap(tx, ty)
  await page.locator('button[id^="ship-v.ferry-"]').first().waitFor({ timeout: 4000 })
  await shot('ship-2-crate-panel')
  // Manual mode for the bouquets: the inn only, so the whole load lands at one pier for the next shots.
  await page.locator('[id="mode-v.ferry-5"]').tap()
  await page.locator('[id="split-v.ferry-5-2"]').waitFor({ timeout: 3000 })
  await page.locator('[id="split-v.ferry-5-2"]').tap()
  await wait(200)
  await shot('ship-2b-crate-manual')
  await closePanel()
  await until((s) => boatT(s) > 27.4 && cargo(s) > 0, 40000)
  await wait(120)
  await shot('ship-3-boat-cargo')
  // Watch from the inn's pier: the boat brings the bouquets on its next call.
  await sail(2)
  await walk(10.5, 12.4)
  await until((s) => sta(s, 'i.land') && sta(s, 'i.land').i.some((n) => n > 0), 70000)
  await wait(150)
  await shot('ship-4-arrived')
  await wait(2600)
  await shot('ship-5-dockhand')
  // The pile keeps goods for a while because the free hand is slow: the gentle hint appears with its arrow.
  await walk(30, 12.4)
  const t0 = Date.now()
  while (Date.now() - t0 < 30000) {
    const txt = (await page.locator('#hint').textContent()) || ''
    if (txt.includes('码头有货待取')) break
    await wait(200)
  }
  await shot('ship-7-waiting-hint')
  console.log('hint:', await page.locator('#hint').textContent())
  // The migration tidy-up panel, from the 1.4.0-shaped fixture.
  const fx = fs.readFileSync('tests/fixtures/v5-stale.txt', 'utf8').trim()
  await tap('#settings')
  await tap('#backups')
  await tap('#import')
  await page.locator('#code').fill(fx)
  await tap('#verify')
  await tap('#confirm')
  await wait(600)
  await page.reload()
  await page.locator('#tidyclose').waitFor({ timeout: 10000 })
  await shot('ship-8-tidy-panel')
  console.log(JSON.stringify(await state()).slice(0, 200))
  console.log('errors:', errors)
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('ship-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
