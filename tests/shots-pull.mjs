// Screenshot of the kiln's noodle pulling table for the pull request: the noodle house running with its
// staff, a few pictures a pull apart. SHOTS=dir node tests/shots-pull.mjs
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, tap, shot, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS || 'shots'
fs.mkdirSync(out, { recursive: true })
process.env.SHOTS = out
const s = G.decode(fs.readFileSync('tests/fixtures/v9-bot240.txt', 'utf8').trim())
s.open.push('w.noodle', 'w.noodle2')
for (const id of ['w.nmiller', 'w.npuller', 'w.nserve', 'w.nclean', 'w.ncash']) {
  const j = G.jobById[id]
  s.hired[id] = { lv: [1, 1, 1] }
  s.hands[id] = { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
s.mach['w.nbelt'] = { lv: 0, items: [], t: 0 }
s.region = 6
const sim = new G.Market(s)
for (let i = 0; i < 50 * 30; i++) sim.step(1 / 30)
s.player = { x: 53.4, y: 8.4 }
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
  await wait(2500)
  for (let k = 0; k < 8; k++) {
    await shot('shop-noodle-pull-' + k)
    await wait(300)
  }
  console.log('PASS pull shots')
} catch (e) {
  console.log('FAIL', e.message)
  process.exitCode = 1
} finally {
  await browser.close()
}
