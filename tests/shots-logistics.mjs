// Screenshots of the product routing features for the pull request: 发往 signs at a station, a source
// and the landing pile, a product info card, and the logistics screen with live routes.
// SHOTS=dir node tests/shots-logistics.mjs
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
  // Signs by the field and the wrapping bench.
  await walk(5.5, 11.0)
  await wait(400)
  await shot('logi-1-signs-field-bench')
  // Fill the crate with bouquets so the logistics map has a live route.
  await tap('#upgrade')
  await tap('#tab-me')
  await tap('#up0')
  await closePanel()
  await walk(2.4, 9.75)
  await walk(5.6, 9.75)
  await walk(8, 11.0)
  await until((s) => count(s, 5) >= 6, 45000)
  await until((s) => boatT(s) < 26 && boatT(s) > 12, 35000)
  await walk(8.8, 14.4)
  await until((s) => sta(s, 'v.ferry') && sta(s, 'v.ferry').i.some((n) => n >= 5), 10000)
  await wait(300)
  await shot('logi-2-sign-crate')
  // Product info card for strawberry jam, from the crate panel.
  const [tx, ty] = (await state()).tap.split(',').map(Number)
  await page.touchscreen.tap(tx, ty)
  await page.locator('#detail-7').waitFor({ timeout: 4000 })
  await page.locator('#detail-7').tap()
  await page.locator('#content h3').first().waitFor({ timeout: 3000 })
  await shot('logi-3-item-card-jam')
  await closePanel()
  // Let the boat load (a live route), then open the logistics screen from the map.
  await until((s) => boatT(s) > 27.4, 40000)
  await wait(1500)
  await tap('#map')
  await tap('#logistics')
  await page.locator('svg.logi').waitFor({ timeout: 3000 })
  await wait(600)
  await shot('logi-4-logistics')
  await page.evaluate(() => document.getElementById('content').scrollTo(0, 9999))
  await wait(300)
  await shot('logi-5-logistics-lists')
  await closePanel()
  // The landing-pile sign at the inn, and the inventory's detail buttons.
  await sail(2)
  await walk(10.5, 12.4)
  await wait(300)
  await shot('logi-6-sign-landing')
  await walk(18, 11.0)
  await until((s) => s.bag.includes('20'), 6000)
  await tap('#bag')
  await page.locator('#detail-20').waitFor({ timeout: 3000 })
  await shot('logi-7-inventory-detail')
  await closePanel()
  console.log('errors:', errors)
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('logi-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
