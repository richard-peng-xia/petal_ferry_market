import { browser, boot, errors } from './boot.mjs'
import assert from 'node:assert/strict'
const page = await boot()
const wait = (n) => page.waitForTimeout(n)
const state = async () => page.evaluate(() => ({ ...document.querySelector('#play').dataset }))
const shot = async (name) => {
  if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + name + '.png' })
}
const tap = async (s) => {
  await page.locator(s).tap({ timeout: 3000 })
  await wait(110)
}
async function until(test, timeout = 12000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const s = await state()
    if (test(s)) return s
    await wait(60)
  }
  throw Error('Timed out ' + test + '  ' + JSON.stringify(await state()))
}
const cdp = await page.context().newCDPSession(page)
async function drag(type, x = 0, y = 0) {
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touch' + type,
    touchPoints:
      type === 'End' ? [] : [{ x: 302 + x, y: 612 + y, id: 11, force: 1, radiusX: 9, radiusY: 9 }],
  })
}
async function walk(x, y, fast = false) {
  await drag('Start')
  const s0 = await state()
  // Regions are several screens wide: allow time in proportion to the distance.
  const end = Date.now() + 6000 + Math.hypot(x - s0.x, y - s0.y) * 700
  while (Date.now() < end) {
    const s = await state(),
      dx = x - s.x,
      dy = y - s.y,
      d = Math.hypot(dx, dy)
    if (d < (fast ? 0.72 : 0.32)) {
      await drag('End')
      await wait(120)
      return
    }
    const r = Math.min(52, 8 + d * (fast ? 7 : 27))
    await drag('Move', (dx / d) * r, (dy / d) * r)
    await wait(50)
  }
  await drag('End')
  throw Error('Walk stuck ' + x + ',' + y + ' ' + JSON.stringify(await state()))
}
async function dbg() {
  for (let i = 0; i < 5; i++) await page.touchscreen.tap(48, 43)
  await page.locator('#give').waitFor({ timeout: 2000 })
}
// Close the panel if it is still open (some debug actions close it themselves).
async function closePanel() {
  if (await page.locator('#close').isVisible()) await tap('#close')
}
// Where the middle of grid cell (x, y) is on the screen, in CSS pixels (1.22.0, for the road tool's tests).
async function cellAt(x, y) {
  return page.evaluate(([x, y]) => {
    const sc = window.__pfm.scene
    const p = sc.screenOf({ x: x + 0.5, y: y + 0.5 })
    const cv = sc.game.canvas,
      r = cv.getBoundingClientRect()
    return [r.left + (p.x * r.width) / cv.width, r.top + (p.y * r.height) / cv.height]
  }, [x, y])
}
export { page, browser, assert, errors, tap, shot, until, walk, dbg, wait, state, closePanel, cellAt }
