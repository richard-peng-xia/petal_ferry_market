import { page, browser, assert, errors, tap, shot, wait, state } from './driver.mjs'
import { readFileSync } from 'node:fs'
// (The export code starts with the current save schema.)
const SCHEMA = +readFileSync('src/save.ts', 'utf8').match(/export const SCHEMA = (\d+)/)[1]
try {
  await tap('#sound')
  const label = await page.locator('#sound').getAttribute('aria-label')
  await page.reload()
  await page.waitForTimeout(450)
  assert.equal(await page.locator('#sound').getAttribute('aria-label'), label)
  await tap('#sound')
  await tap('#settings')
  await page.locator('#content .row button').nth(2).tap()
  await tap('#close')
  for (const [width, height] of [
    [1366, 1024],
    [1133, 744],
    [1024, 630],
    [954, 545],
    [1024, 720],
  ]) {
    await page.setViewportSize({ width, height })
    await wait(310)
    await shot('wide' + width + 'x' + height)
    const bad = await page.evaluate(() => {
      const els = ['cash', 'bag', 'hint', 'map', 'settings', 'sound', 'team', 'upgrade'].map((id) =>
        document.getElementById(id),
      )
      return els
        .filter((el) => {
          const a = el.getBoundingClientRect()
          return (
            a.left < 0 ||
            a.right > innerWidth ||
            a.top < 0 ||
            a.bottom > innerHeight ||
            el.scrollWidth > el.clientWidth + 1 ||
            els.some((other) => {
              if (el === other) return false
              const b = other.getBoundingClientRect()
              return (
                Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
                Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)
              )
            })
          )
        })
        .map((a) => a.id)
    })
    assert.deepEqual(bad, [], width + 'x' + height + ' ' + bad)
  }
  await tap('#settings')
  await tap('#backups')
  await tap('#export')
  const code = await page.locator('textarea').inputValue()
  await tap('#close')
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    window.dispatchEvent(new PageTransitionEvent('pageshow'))
  })
  await wait(450)
  assert((await state()).cash === '0')
  assert(new RegExp('^PFM' + SCHEMA + '\\.').test(code), code.slice(0, 8))
  assert.deepEqual(errors, [])
  console.log('PASS mute persistence, enlarged HUD bounds, resizing and resume')
} finally {
  await browser.close()
}
