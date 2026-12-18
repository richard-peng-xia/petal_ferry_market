// Screenshots of every scene after 1.14.0: the whole scene from above (working core on the left, the
// new open land on the right), and a walk into each scene's open land.
// SHOTS=dir node tests/shots-scenes.mjs
import fs from 'node:fs'
import { page, browser, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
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
async function sail(r) {
  await tap('#map')
  await tap('#sail' + r)
  await until((s) => s.voyage === '0' && s.region === String(r), 20000)
  await wait(400)
}
// Where to stand in each scene's open land for the close-up: near its landmark.
const spots = { 1: [56.5, 10.2], 2: [56, 9.6], 3: [62.6, 9.8], 4: [46, 10.4], 5: [56.5, 11.6], 6: [55.5, 10.6], 7: [59.5, 8.4] }
const names = ['village', 'hill', 'inn', 'town', 'night', 'pier', 'windmill', 'tea']
try {
  await open()
  for (let i = 0; i < 6; i++) await tap('#give5k')
  await tap('#unlockall')
  await closePanel()
  // A pony makes the long walks short.
  await tap('#upgrade')
  for (let i = 0; i < 2; i++) {
    await page.locator('#upmount').scrollIntoViewIfNeeded()
    await page.locator('#upmount').tap()
    await wait(300)
  }
  await closePanel()
  // Daylight for the pictures: skip a minute at a time until it is day (the clock is real).
  for (let i = 0; i < 20; i++) {
    const d = +(await state()).day
    if (d > 0.08 && d < 0.5) break
    await open()
    await tap('#dbgtime')
    await closePanel()
  }
  // The village first: its winding lanes and the estate.
  await open()
  await tap('#overview')
  await wait(900)
  await shot('scene-0-village-overview')
  await open()
  await tap('#overview')
  await wait(300)
  for (let r = 1; r <= 7; r++) {
    await sail(r)
    await open()
    await tap('#overview')
    await wait(900)
    await shot('scene-' + r + '-' + names[r] + '-overview')
    await open()
    await tap('#overview')
    await wait(300)
    const [x, y] = spots[r]
    await walk(x, y, true)
    await wait(600)
    await shot('scene-' + r + '-' + names[r] + '-open-land')
  }
  console.log('errors:', errors)
  if (errors.length) process.exitCode = 1
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('scenes-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
