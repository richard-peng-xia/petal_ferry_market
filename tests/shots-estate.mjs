// Screenshots of the estate (1.12.0): the whole scene from above, a walk through the flower meadow,
// the cow pasture with a petted cow, the sheep pen, the pond and the farm shop.
// SHOTS=dir node tests/shots-estate.mjs
import fs from 'node:fs'
import { page, browser, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
// The animals of the scene from the test hook: id, screen position, world position.
const animals = (s) =>
  (s.animals || '')
    .split(' ')
    .filter(Boolean)
    .map((e) => {
      const [id, sc, w] = e.split(':')
      const [sx, sy] = sc.split(',').map(Number),
        [x, y] = w.split(',').map(Number)
      return { id, sx, sy, x, y }
    })
try {
  await dbg()
  await tap('#give5k')
  await tap('#give5k')
  await tap('#unlockall')
  await closePanel()
  // 1. The whole estate from above.
  await walk(33, 11.6)
  await dbg()
  await tap('#overview')
  await wait(900)
  await shot('estate-1-overview')
  await dbg()
  await tap('#overview')
  await wait(400)
  // 2. Wandering through the flower meadow, sweeping it.
  await walk(31, 11.2)
  await walk(35, 12.8)
  await wait(300)
  await shot('estate-2-meadow')
  // 3. The pasture: walk up to the nearest cow and pet it.
  await walk(44, 9.6)
  await wait(600)
  let cows = animals(await state()).filter((a) => a.id.startsWith('v.cows'))
  if (!cows.length) throw Error('no cows: ' + (await state()).animals)
  const me = await state()
  cows.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))
  await walk(cows[0].x + 0.9, Math.min(8.9, cows[0].y + 0.6))
  await wait(400)
  cows = animals(await state()).filter((a) => a.id === cows[0].id)
  await page.touchscreen.tap(cows[0].sx, cows[0].sy)
  await page.locator('#message', { hasText: '摸了摸' }).waitFor({ timeout: 2500 })
  await wait(150)
  await shot('estate-3-pasture-pet')
  console.log('toast:', await page.locator('#message').textContent())
  // 4. The sheep pen.
  await walk(59.5, 7.8)
  await wait(900)
  await shot('estate-4-sheep')
  // 5. The pond and the farm shop.
  await walk(47.5, 13.4)
  await wait(500)
  await shot('estate-5-pond')
  await walk(58, 11.6)
  await wait(500)
  await shot('estate-6-farmshop')
  console.log('errors:', errors)
  if (errors.length) process.exitCode = 1
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('estate-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
