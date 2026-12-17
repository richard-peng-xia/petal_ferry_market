// Record the new game feel: a harvest sweep, the fish haul, and cash collection.
// Writes feel-*.png and, with VIDEO=dir, a .webm recording of the whole run.
import { chromium } from 'playwright-core'
import path from 'node:path'
import fs from 'node:fs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/chromium', args: ['--no-sandbox', '--disable-gpu'], headless: true })
const context = await browser.newContext({
  viewport: { width: 1152, height: 768 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1,
  recordVideo: process.env.VIDEO ? { dir: process.env.VIDEO, size: { width: 1152, height: 768 } } : undefined,
})
const page = await context.newPage()
const errors = []
page.on('console', (msg) => msg.type() === 'error' && errors.push(msg.text()))
page.on('pageerror', (e) => errors.push(e.message))
await page.route('**/*', (r) => {
  const uri = new URL(r.request().url()),
    pathname = uri.pathname === '/' ? '/index.html' : uri.pathname
  const file = path.resolve('dist', '.' + pathname)
  if (uri.host !== 'petal.test' || !file.startsWith(path.resolve('dist') + path.sep) || !fs.existsSync(file)) return r.abort()
  return r.fulfill({ path: file })
})
await page.goto('https://petal.test/')
await page.waitForTimeout(700)
const state = async () => page.evaluate(() => ({ ...document.querySelector('#play').dataset }))
const wait = (n) => page.waitForTimeout(n)
const cdp = await page.context().newCDPSession(page)
const drag = (type, x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type: 'touch' + type, touchPoints: type === 'End' ? [] : [{ x: 302 + x, y: 612 + y, id: 11, force: 1, radiusX: 9, radiusY: 9 }] })
async function walk(x, y, slack = 0.4) {
  await drag('Start')
  const end = Date.now() + 15000
  while (Date.now() < end) {
    const s = await state(), dx = x - s.x, dy = y - s.y, d = Math.hypot(dx, dy)
    if (d < slack) break
    const r = Math.min(52, 8 + d * 12)
    await drag('Move', (dx / d) * r, (dy / d) * r)
    await wait(40)
  }
  await drag('End')
  await wait(80)
}
const shot = (n) => page.screenshot({ path: out + '/feel-' + n + '.png' })
async function dbg() {
  for (let i = 0; i < 5; i++) await page.touchscreen.tap(48, 43)
  await page.locator('#give').waitFor({ timeout: 2000 })
}
const tap = async (sel) => { await page.locator(sel).tap({ timeout: 3000 }); await wait(120) }
try {
  // 1. Harvest sweep through the flower field with the sickle, then with the harvester.
  await walk(2.6, 8.9)
  await drag('Start')
  for (let i = 0; i < 14; i++) { await drag('Move', 50, 2); await wait(45); if (i === 5) await shot('harvest-a'); if (i === 9) await shot('harvest-b') }
  await drag('End')
  await shot('harvest-c')
  await walk(8, 11.2)
  await wait(700)
  await shot('unload')
  await dbg(); await tap('#give5k'); await tap('#give5k'); await tap('#unlockall'); await tap('#close')
  await tap('#upgrade'); await tap('#tab-me')
  for (let i = 0; i < 3; i++) { const b = page.locator('#up2'); if (await b.isEnabled()) { await b.tap(); await wait(120) } }
  for (let i = 0; i < 3; i++) { const b = page.locator('#up0'); if (await b.isEnabled()) { await b.tap(); await wait(120) } }
  await tap('#close')
  await walk(2.6, 8.6)
  await drag('Start')
  for (let i = 0; i < 16; i++) { await drag('Move', 50, 4); await wait(45); if (i === 6) await shot('harvester-a'); if (i === 11) await shot('harvester-b') }
  await drag('End')
  await shot('harvester-c')
  // 2. Fish haul at the pier: wait for the tide, watch the pour.
  await tap('#map'); await tap('#sail5'); await wait(5500)
  await walk(6, 8)
  const t0 = Date.now()
  while (Date.now() - t0 < 50000) {
    const st = (await state()).st.match(/f\.net=(\d+)\|/)
    if (st && +st[1] >= 30) break
    await wait(300)
  }
  await shot('tide-a'); await wait(350); await shot('tide-b')
  await walk(4, 4.4); await wait(900); await shot('haul')
  // 3. Cash: sell and collect a coin pile at the village till.
  await tap('#map'); await tap('#sail0'); await wait(5500)
  await dbg(); await tap('#spawn20'); await walk(13, 11.0); await wait(400); await walk(17, 11.0)
  await wait(6000); await shot('coins-a')
  await walk(17.9, 11.9); await wait(250); await shot('coins-b'); await wait(500); await shot('coins-c')
  console.log(JSON.stringify(await state()).slice(0, 200))
  console.log('errors:', errors)
} catch (e) {
  console.log('FAIL', e.message)
} finally {
  await context.close()
  await browser.close()
  if (process.env.VIDEO) {
    const files = fs.readdirSync(process.env.VIDEO).filter((f) => f.endsWith('.webm'))
    for (const f of files) fs.renameSync(path.join(process.env.VIDEO, f), path.join(process.env.VIDEO, 'feel.webm'))
    console.log('video:', path.join(process.env.VIDEO, 'feel.webm'))
  }
}
