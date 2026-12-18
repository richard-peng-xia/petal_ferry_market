// Screenshots of multi-destination routing for the pull request: strawberry jam in auto allocation,
// in manual mode with percentage shares, and its info card. SHOTS=dir node tests/shots-routing.mjs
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
try {
  await dbg()
  await tap('#give5k')
  await tap('#give5k')
  await tap('#unlockall')
  await closePanel()
  // Strawberries from the bush, jam from the pot, then down to the crate (around the shelf row).
  await walk(11.5, 8.6)
  await walk(12, 4.0)
  await walk(14.5, 4.0)
  await until((s) => count(s, 2) >= 8, 10000)
  await walk(17, 6.45)
  await until((s) => count(s, 7) >= 4, 30000)
  await walk(11.5, 8.6)
  await walk(11.5, 12.6)
  await walk(8.8, 14.4)
  await until((s) => sta(s, 'v.ferry') && sta(s, 'v.ferry').i[1] >= 3, 10000)
  await wait(300)
  const [tx, ty] = (await state()).tap.split(',').map(Number)
  await page.touchscreen.tap(tx, ty)
  await page.locator('[id="mode-v.ferry-7"]').waitFor({ timeout: 4000 })
  await shot('route-1-auto')
  await page.locator('[id="mode-v.ferry-7"]').tap()
  await page.locator('button[id^="split-v.ferry-7-"]').first().waitFor({ timeout: 3000 })
  const splits = page.locator('button[id^="split-v.ferry-7-"]')
  const n = await splits.count()
  await splits.nth(0).tap()
  await wait(150)
  await page.locator('button[id^="split-v.ferry-7-"]').nth(0).tap() // 2 shares
  await wait(150)
  await page.locator('button[id^="split-v.ferry-7-"]').nth(Math.min(1, n - 1)).tap() // 1 share
  await wait(150)
  await page.locator('button[id^="split-v.ferry-7-"]').nth(Math.min(2, n - 1)).tap() // 1 share
  await wait(250)
  await shot('route-2-manual-percent')
  await page.locator('#detail-7').tap()
  await page.locator('#content h3').first().waitFor({ timeout: 3000 })
  await shot('route-3-card-jam')
  await page.evaluate(() => document.getElementById('content').scrollTo(0, 9999))
  await wait(250)
  await shot('route-4-card-jam-demand')
  await closePanel()
  console.log('errors:', errors)
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('route-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
