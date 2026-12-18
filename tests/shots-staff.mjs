// Screenshots of staff versus customers for the pull request. SHOTS=dir node tests/shots-staff.mjs
import fs from 'node:fs'
import { build } from 'esbuild'
import { page, browser, errors, tap, shot, until, walk, dbg, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
try {
  // 1. Line-up sheet: one helper per job type in uniform with the job badge, and eight customers.
  const compiled = await build({ entryPoints: ['src/art.ts'], format: 'iife', globalName: 'Art', bundle: true, write: false, logLevel: 'silent' })
  await page.addScriptTag({ content: compiled.outputFiles[0].text })
  const sheet = await page.evaluate(() => {
    const staff = [
      [2, 'farm', '农活'],
      [21, 'kitchen', '厨房'],
      [15, 'inn', '客栈'],
      [39, 'ship', '物流'],
      [1, 'shop', '店面'],
      [24, 'craft', '手艺'],
    ]
    const c = document.createElement('canvas')
    c.width = 1180
    c.height = 420
    const g = c.getContext('2d')
    g.fillStyle = '#eaf4e2'
    g.fillRect(0, 0, c.width, c.height)
    g.font = '800 22px "PingFang SC","Noto Sans CJK SC",sans-serif'
    g.textAlign = 'center'
    g.fillStyle = '#215b48'
    g.fillText('伙伴（制服 + 工种徽章）', 330, 36)
    g.fillText('客人（便装）', 900, 36)
    staff.forEach(([look, type, name], i) => {
      const x = 80 + i * 100
      g.drawImage(Art.person(look, 0, false), x - 52, 60, 104, 120)
      g.drawImage(Art.makeSprite('job-' + type), x - 22, 44, 44, 44)
      g.fillStyle = '#503d2e'
      g.font = '700 17px "PingFang SC","Noto Sans CJK SC",sans-serif'
      g.fillText(name, x, 205)
    })
    for (let i = 0; i < 8; i++) {
      const x = 720 + (i % 4) * 110,
        y = i < 4 ? 60 : 230
      g.drawImage(Art.person(5 + i, 0, true), x - 52, y, 104, 120)
    }
    g.fillStyle = '#503d2e'
    g.font = '700 17px "PingFang SC","Noto Sans CJK SC",sans-serif'
    for (let i = 0; i < 6; i++) g.drawImage(Art.person(2 + (i % 3) * 7, i % 2 ? 1 : -1, false), 80 + i * 100 - 52, 240, 104, 120)
    g.fillText('行走帧', 330, 385)
    return c.toDataURL()
  })
  fs.writeFileSync(out + '/staff-lineup.png', Buffer.from(sheet.split(',')[1], 'base64'))
  // 2. In the village: three helpers at work among a crowd of shoppers.
  await dbg()
  await tap('#give5k')
  await closePanel()
  for (const [x, y, id] of [[19.6, 13.2, 'v.cash'], [4, 13.2, 'v.pick'], [10.5, 13.2, 'v.stock']]) {
    await walk(x, y)
    if (!(await state()).hired.includes(id)) {
      await page.locator('#buy').waitFor({ timeout: 2500 }).catch(() => {})
      if (await page.locator('#buy').isVisible()) await tap('#buy')
    }
    await until((s) => s.hired.includes(id), 6000)
  }
  await dbg()
  await tap('#spawn20')
  await closePanel()
  await walk(12, 12.6)
  await until((s) => +s.guests >= 14, 6000)
  await wait(7500)
  await shot('staff-vs-customers')
  // Labels on: names above the helpers.
  await tap('#settings')
  await page.locator('#opt-labels').tap()
  await closePanel()
  await wait(400)
  await shot('staff-labels')
  // The staff overview: tapping a row glides the camera to the helper and highlights them.
  await tap('#team')
  await shot('staff-panel')
  await page.locator('#content .row.tap').first().tap()
  await wait(700)
  await shot('staff-locate')
  console.log('errors:', errors)
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  await shot('staff-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
