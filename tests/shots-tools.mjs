// Screenshots of the harvest tools for the pull request: every tier side by side (sprite sheet),
// and the character using each tier in the flower field. SHOTS=dir node tests/shots-tools.mjs
import fs from 'node:fs'
import { build } from 'esbuild'
import { page, browser, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
const count = (s, g) => s.bag.split(',').filter((x) => x === String(g)).length
try {
  // 1. Sprite sheet: the five tools at menu size, wheels added where the renderer adds them.
  const compiled = await build({ entryPoints: ['src/art.ts'], format: 'iife', globalName: 'Art', bundle: true, write: false, logLevel: 'silent' })
  await page.addScriptTag({ content: compiled.outputFiles[0].text })
  const sheet = await page.evaluate(() => {
    const names = ['木镰刀', '铁镰刀', '长柄大镰刀', '推式割草机', '小型收割车']
    const c = document.createElement('canvas')
    c.width = 1100
    c.height = 260
    const g = c.getContext('2d')
    g.fillStyle = '#eaf4e2'
    g.fillRect(0, 0, c.width, c.height)
    for (let i = 0; i < 5; i++) {
      const x = 110 + i * 220,
        z = 1.5 + i * 0.12
      g.fillStyle = '#fff6d9'
      g.beginPath()
      g.roundRect(x - 95, 20, 190, 200, 24)
      g.fill()
      g.strokeStyle = '#825338'
      g.lineWidth = 3
      g.stroke()
      const sp = Art.makeSprite('tool' + i)
      g.drawImage(sp, x - 44 * z, 110 - 44 * z - 10, 88 * z, 88 * z)
      const w = Art.toolWheels[i]
      if (w) {
        const wh = Art.makeSprite('wheel')
        for (const d of [-1, 1]) g.drawImage(wh, x + d * w.x * z - 16 * z, 100 + w.y * z - 16 * z, 32 * z, 32 * z)
      }
      g.fillStyle = '#503d2e'
      g.font = '800 20px "PingFang SC","Noto Sans CJK SC",sans-serif'
      g.textAlign = 'center'
      g.fillText(names[i], x, 205)
    }
    return c.toDataURL()
  })
  fs.writeFileSync(out + '/tools-tiers.png', Buffer.from(sheet.split(',')[1], 'base64'))
  // 2. In use: sweep the field with every tier, buying the next tool between sweeps.
  await dbg()
  await tap('#give5k')
  await tap('#give5k')
  await tap('#give5k')
  await closePanel()
  // A slightly bigger stack (16), so a sweep keeps cutting long enough to catch the reach ring
  // without hiding the character behind a tower of flowers.
  await tap('#upgrade')
  await tap('#tab-me')
  await tap('#up0')
  await closePanel()
  for (let tier = 0; tier < 5; tier++) {
    if (tier > 0) {
      await tap('#upgrade')
      await tap('#tab-me')
      await page.locator('#up2').tap()
      await wait(700)
      await shot('tools-bought-' + tier)
      await wait(900)
    }
    // Approach the field along the path row, below the wrapping bench (the walker has no pathfinding).
    await walk(10.5, 11.3)
    await walk(5, 11.0)
    await walk(2.4, 9.75)
    // Sweep along the field's lower edge, so the tool and the reach ring are in front of the plants,
    // and shoot in the middle of the sweep while the tool is cutting.
    const sweep = walk(5.6, 9.75)
    await wait(tier >= 3 ? 190 : 450)
    await shot('tools-use-' + tier)
    await sweep
    // Empty the stack at the bench, wait for the bench to work through its flowers (so the next
    // stack can be unloaded too), and let the field regrow.
    await walk(8, 11.0)
    await until((s) => count(s, 0) === 0, 40000)
    await walk(13, 10.2)
    await until((s) => s.bag === '', 20000)
    await wait(2500)
  }
  console.log('errors:', errors)
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('tools-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
