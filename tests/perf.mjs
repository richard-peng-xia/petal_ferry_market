// Busy-scene frame rate: all machines, two crowds, helpers, in headless software rendering.
import { page, browser, assert, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
try {
  await dbg()
  await tap('#give5k')
  await tap('#unlockall')
  await tap('#allmach')
  await tap('#showfps')
  await closePanel()
  await dbg()
  await tap('#spawn20')
  await closePanel()
  await dbg()
  await tap('#spawn20')
  await closePanel()
  // Standing on a pad already drains its price, so the tap is only needed if the walk ended early.
  for (const [x, y, id] of [[19.6, 13.2, 'v.cash'], [4, 13.2, 'v.pick'], [10.5, 13.2, 'v.stock']]) {
    await walk(x, y)
    if (!(await state()).hired.includes(id)) {
      await page.locator('#buy').waitFor({ timeout: 2500 }).catch(() => {})
      if (await page.locator('#buy').isVisible()) await tap('#buy')
    }
    await until((s) => s.hired.includes(id), 6000)
  }
  await until((s) => +s.guests >= 30, 5000)
  const samples = []
  for (let i = 0; i < 8; i++) {
    await walk(8 + i * 3, 11.5 - (i % 2))
    samples.push(+(await state()).fps)
  }
  await shot('busy')
  const avg = samples.reduce((a, b) => a + b, 0) / samples.length
  console.log('fps samples', samples.join(' '), 'avg', avg.toFixed(1), 'guests', (await state()).guests)
  assert(avg >= 40, 'frame rate too low: ' + avg)
  console.log('errors:', errors)
  assert.deepEqual(errors, [])
  console.log('PASS busy scene frame rate')
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('perf-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
