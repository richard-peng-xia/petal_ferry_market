// Screenshot of the kiln's rare glaze (窑变) for the pull request: the pottery studio running with its
// staff, waiting until a firing turns out a rare piece. SHOTS=dir node tests/shots-glaze.mjs
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, tap, shot, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
const s = G.decode(fs.readFileSync('tests/fixtures/v9-bot90.txt', 'utf8').trim())
s.open.push('h.pot', 'h.pot2')
for (const id of ['h.potter', 'h.kilner', 'h.pclerk', 'h.pcash', 'v.clerk']) {
  const j = G.jobById[id]
  s.hired[id] = { lv: [1, 1, 1] }
  s.hands[id] = { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
s.mach['h.pbelt'] = { lv: 0, items: [], t: 0 }
s.region = 1
const sim = new G.Market(s)
for (let i = 0; i < 3 * 60 * 30; i++) sim.step(1 / 30)
s.player = { x: 57.6, y: 12.8 }
s.at = Date.now()
s.tutorial = false
s.daynight = false
try {
  await tap('#settings')
  await tap('#backups')
  await tap('#import')
  await page.locator('#code').fill(G.encode(s))
  await tap('#verify')
  await tap('#confirm')
  await wait(600)
  await closePanel()
  const end = Date.now() + 90000
  let got = false
  while (Date.now() < end && !got) {
    await wait(80)
    const text = await page.locator('#message').textContent()
    if (text.includes('窑变')) got = true
  }
  if (!got) throw Error('no rare glaze within 90 s')
  await wait(250)
  await shot('shop-pottery-8-glaze')
  console.log('PASS rare glaze shot: ' + (await page.locator('#message').textContent()))
} catch (e) {
  console.log('FAIL', e.message)
  process.exitCode = 1
} finally {
  await browser.close()
}
