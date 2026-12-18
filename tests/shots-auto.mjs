// Screenshots of pull logistics and the simplified shops (1.11.0): a counter's accept / target rows
// and open requests, a helper's assignment, the crate's simple destination choice, a warning badge,
// the inn's sorting conveyor and its panel. SHOTS=dir node tests/shots-auto.mjs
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
// Screen position of a built track in the current scene (a sorter's junction), from the test hook.
const trackAt = (s, id) => {
  const m = (' ' + s.machs + ' ').match(' ' + id.replace(/\./g, '\\.') + ':(-?\\d+),(-?\\d+)')
  return m ? [+m[1], +m[2]] : null
}
async function sail(r) {
  await tap('#map')
  await tap('#sail' + r)
  await until((s) => s.voyage === '0' && s.region === String(r), 15000)
  await wait(300)
}
async function tapHere() {
  const [tx, ty] = (await state()).tap.split(',').map(Number)
  await page.touchscreen.tap(tx, ty)
}
try {
  await dbg()
  await tap('#give5k')
  await tap('#give5k')
  await tap('#unlockall')
  await closePanel()
  // 1. Village counter: accept / target rows and the open requests.
  await walk(13, 11.0)
  await wait(300)
  await tapHere()
  await page.locator('button[id^="accept-v.shelf-"]').first().waitFor({ timeout: 4000 })
  await page.locator('button[id^="target-v.shelf-"]').first().tap()
  await wait(250)
  await shot('auto-1-counter-accept-target')
  await closePanel()
  // 2. Hire the stocker and open their assignment (分工) from the staff panel.
  await walk(10.5, 13.2)
  if (!(await state()).hired.includes('v.stock')) {
    await page.locator('#buy').waitFor({ timeout: 2500 }).catch(() => {})
    if (await page.locator('#buy').isVisible()) await tap('#buy')
  }
  await until((s) => s.hired.includes('v.stock'), 6000)
  await closePanel()
  await tap('#team')
  await page.locator('[id="cfg-v.stock"]').tap()
  await page.locator('button[id^="sitem-v.stock-"]').first().waitFor({ timeout: 3000 })
  await page.locator('button[id^="sitem-v.stock-"]').nth(1).tap()
  await wait(250)
  await shot('auto-2-staff-assignment')
  await closePanel()
  // 3. Crate: the simple destination choice (auto → the inn → do not ship).
  await walk(8.8, 14.4)
  await wait(300)
  await tapHere()
  await page.locator('button[id^="mode-v.ferry-"]').first().waitFor({ timeout: 4000 })
  await page.locator('[id="mode-v.ferry-7"]').tap()
  await wait(250)
  await shot('auto-3-crate-destination')
  await closePanel()
  // 4. The inn: the jam toast table waits for bread from abroad, so it carries a ⚠ badge.
  await sail(2)
  await walk(22, 11.6)
  await wait(500)
  await shot('auto-4-warning-badge')
  // 5. Build everything: the sorting conveyor from the landing pile splits what the boat brings.
  await dbg()
  await tap('#allmach')
  await closePanel()
  await until((s) => s.mach.includes('i.sorter'), 3000)
  await walk(19.5, 11.6)
  await until((s) => sta(s, 'i.land') && sta(s, 'i.land').i.some((n) => n > 0), 60000).catch(() => {})
  await wait(1500)
  await shot('auto-5-sorter')
  // 6. Tap the sorter's junction: its panel shows what it carries, from where to where, and the requests.
  const hit = trackAt(await state(), 'i.sorter')
  if (!hit) throw Error('no screen position for i.sorter: ' + (await state()).machs)
  await page.touchscreen.tap(hit[0], hit[1])
  await page.locator('button[id^="bitem-i.sorter-"]').first().waitFor({ timeout: 4000 })
  await wait(250)
  await shot('auto-6-sorter-panel')
  await closePanel()
  console.log('errors:', errors)
  if (errors.length) process.exitCode = 1
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('auto-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
