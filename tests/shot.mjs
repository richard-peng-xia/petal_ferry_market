// Quick visual check: boot, optionally run a script, screenshot.
import { page, browser, errors, tap, shot, until, walk, dbg, wait, state } from './driver.mjs'
const steps = (process.env.STEPS || '').split(';').filter(Boolean)
try {
  for (const s of steps) {
    const [cmd, ...a] = s.trim().split(/\s+/)
    if (cmd === 'walk') await walk(+a[0], +a[1], true)
    else if (cmd === 'tap') await tap(a[0])
    else if (cmd === 'wait') await wait(+a[0])
    else if (cmd === 'dbg') await dbg()
    else if (cmd === 'shot') await shot(a[0])
    else if (cmd === 'eval') await page.evaluate(a.join(' '))
    else if (cmd === 'size') await page.setViewportSize({ width: +a[0], height: +a[1] })
    else if (cmd === 'tapst') {
      // Tap the station the player is standing at (its screen position comes from the test hook).
      const [tx, ty] = (await state()).tap.split(',').map(Number)
      await page.touchscreen.tap(tx, ty)
      await wait(300)
    }
  }
  console.log(JSON.stringify(await state()))
  console.log('errors:', errors)
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('fail')
} finally {
  await browser.close()
}
