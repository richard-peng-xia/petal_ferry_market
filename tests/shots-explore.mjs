// Screenshots of the estate, part 2 (1.13.0): the fenced, overgrown land before it is bought and the
// same view after, the minimap and the full map, riding the bicycle and the pony, discoveries (a
// wildflower or butterfly, a hidden chest, the picnic), rain at dusk, and night.
// SHOTS=dir node tests/shots-explore.mjs
import fs from 'node:fs'
import { page, browser, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
const finds = (s) =>
  (s.finds || '')
    .split(' ')
    .filter(Boolean)
    .map((e) => {
      const [kind, sc, w] = e.split(':')
      const [x, y] = w.split(',').map(Number)
      return { kind, x, y }
    })
// Five quick taps on the coin counter open the debug panel; under heavy rendering a round of taps can
// be too slow, so try again.
async function open() {
  for (let i = 0; i < 3; i++) {
    try {
      await dbg()
      return
    } catch {
      await closePanel()
      await wait(500)
    }
  }
  await dbg()
}
async function debug(id) {
  await open()
  await tap('#' + id)
  await closePanel()
  await wait(300)
}
try {
  // 1. Before: the first parcel is still fenced off and overgrown.
  await debug('give5k')
  await walk(36.2, 11.4)
  await wait(500)
  await shot('explore-1-land-before')
  // 2. After: buy everything; the fences come down and the estate is painted in.
  await open()
  await tap('#give5k')
  await tap('#give5k')
  await tap('#give5k')
  await tap('#give5k')
  await tap('#unlockall')
  await closePanel()
  await wait(1200)
  await walk(41, 10.6)
  await wait(500)
  await shot('explore-2-land-after')
  // 3. The minimap in the corner, and the full map with its points of interest.
  await until((s) => s.minimap === '1', 4000)
  await tap('#minimap')
  await page.locator('.fullmap .poi').first().waitFor({ timeout: 4000 })
  await wait(300)
  await shot('explore-3-fullmap')
  await page.locator('[id="poi-v.fshelf"]').tap()
  await wait(400)
  await shot('explore-4-minimap-pinned')
  // 4. A bicycle, then a pony, from 升级.
  await tap('#upgrade')
  await page.locator('#upmount').waitFor({ timeout: 4000 })
  await page.locator('#upmount').scrollIntoViewIfNeeded()
  await page.locator('#upmount').tap()
  await until((s) => s.mount === '1' && s.ride === '1', 4000)
  await closePanel()
  await walk(52, 10.4, true)
  await wait(200)
  await shot('explore-5-bicycle')
  await tap('#upgrade')
  await page.locator('#upmount').scrollIntoViewIfNeeded()
  await page.locator('#upmount').tap()
  await until((s) => s.mount === '2', 4000)
  await closePanel()
  await walk(62, 10.6, true)
  await wait(200)
  await shot('explore-6-pony')
  await tap('#ride')
  await until((s) => s.ride === '0', 3000)
  // 5. Discoveries: the chest by the barn, then whatever is growing or fluttering in the meadow.
  await walk(41.2, 4.8)
  await wait(300)
  await shot('explore-7-chest-found')
  await walk(40.1, 4.2)
  await until((s) => s.chests.includes('v.chest1'), 4000)
  await wait(250)
  await shot('explore-8-chest-open')
  await walk(32, 10.6)
  await until((s) => finds(s).some((f) => f.x > 27 && f.x < 37 && (f.kind === 'wild' || f.kind === 'fly')), 60000).catch(() => {})
  const f = finds(await state()).find((f) => f.x > 27 && f.x < 37 && (f.kind === 'wild' || f.kind === 'fly'))
  if (f) await walk(Math.max(29, f.x - 1.6), Math.min(14.8, f.y + 0.4))
  await wait(300)
  await shot('explore-9-meadow-find')
  // 6. The picnic spot in the orchard.
  await tap('#ride')
  await walk(73.4, 12.8, true)
  await tap('#ride')
  await until((s) => s.ride === '0', 3000)
  await walk(73.4, 12.8)
  await wait(3200)
  await shot('explore-10-picnic')
  // 7. Rain at dusk, then night. The day runs on the real clock; skip a minute (a sixteenth of a day) at
  // a time until the light is right (dusk 0.56–0.68, night 0.7–0.92).
  const skipTo = async (lo, hi) => {
    for (let i = 0; i < 20; i++) {
      const d = +(await state()).day
      if (d >= lo && d <= hi) return
      await debug('dbgtime')
    }
  }
  await walk(46.5, 10.4)
  await skipTo(0.56, 0.68)
  await debug('dbgrain')
  await wait(800)
  console.log('dusk', (await state()).day, (await state()).shade)
  await shot('explore-11-rain-dusk')
  await debug('dbgrain')
  await skipTo(0.7, 0.92)
  await wait(800)
  console.log('night', (await state()).day, (await state()).shade)
  await shot('explore-12-night')
  console.log('errors:', errors)
  if (errors.length) process.exitCode = 1
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('explore-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
