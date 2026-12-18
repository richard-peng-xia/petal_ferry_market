// Screenshots for the harvest-tool display: harvesting with every tier (small tool, shown only in the
// field), walking outside a field with the top tier put away, and the setting.
// SHOTS=dir node tests/shots-cart.mjs
import fs from 'node:fs'
import { page, browser, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
const count = (s, g) => s.bag.split(',').filter((x) => x === String(g)).length
try {
  await dbg()
  await tap('#give5k')
  await tap('#give5k')
  await tap('#give5k')
  await closePanel()
  await tap('#upgrade')
  await tap('#tab-me')
  await tap('#up0')
  await closePanel()
  for (let tier = 0; tier < 5; tier++) {
    if (tier > 0) {
      await tap('#upgrade')
      await tap('#tab-me')
      await page.locator('#up2').tap()
      await wait(1600)
    }
    await walk(10.5, 11.3)
    await walk(5, 11.0)
    await walk(2.4, 9.75)
    const sweep = walk(5.6, 9.75)
    await wait(tier >= 3 ? 190 : 450)
    await shot('cart-2-harvest-tier' + tier)
    await sweep
    await walk(8, 11.0)
    await until((s) => count(s, 0) === 0, 40000)
    await walk(13, 10.2)
    await until((s) => s.bag === '', 20000)
    await wait(2500)
  }
  // Top tier, walking on the path outside any field: the cart is put away.
  await walk(16, 12.4)
  await walk(22, 12.4)
  await shot('cart-1-walking-outside')
  // Setting: 显示收割工具, and the "always" state on the path for comparison.
  await tap('#settings')
  await page.locator('#opt-toolshow').scrollIntoViewIfNeeded()
  await shot('cart-3-setting')
  await page.locator('#opt-toolshow').tap()
  await page.locator('#opt-toolshow').tap()
  await closePanel()
  await walk(26, 12.4)
  await shot('cart-4-always-outside')
  console.log('errors:', errors)
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('cart-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
