// The 需要雇佣 line in the browser (1.14.2): a save without the windmill baker shows
// "缺面包 · 需要雇佣：面包师" above the jam bun table, with an arrow and a marker on the hire pad, and the
// top hint points there; hiring the baker on the pad makes the line go away. The staff overview lists
// what each helper carries. A save without the milkmaid shows the line above the farm shop; one without
// the village clerk shows "芦苇渡需要雇佣：发货员" above the windmill bakery counter.
// SHOTS=dir saves the pictures for the pull request.
import fs from 'node:fs'
import { G } from './sim.mjs'
import { page, browser, assert, errors, tap, shot, until, walk, wait, state, closePanel } from './driver.mjs'
const out = process.env.SHOTS
if (out) fs.mkdirSync(out, { recursive: true })
const base = () => G.decode(fs.readFileSync('tests/fixtures/v9-bot240.txt', 'utf8').trim())
const code = (s) => {
  s.at = Date.now()
  s.tutorial = false
  s.daynight = false
  return G.encode(s)
}
async function load(c) {
  await tap('#settings')
  await tap('#backups')
  await tap('#import')
  await page.locator('#code').fill(c)
  await tap('#verify')
  await tap('#confirm')
  await wait(600)
  await closePanel()
}
const needs = (s) => Object.fromEntries((s.needs || '').split('|').filter(Boolean).map((x) => x.split('=')))
try {
  // 1. The windmill village without its baker.
  {
    const s = base()
    delete s.hired['w.baker']
    delete s.hands['w.baker']
    if (!s.open.includes('w.jam')) s.open.push('w.jam')
    s.region = 6
    s.player = { x: 17, y: 8.4 }
    s.st['w.oven'] = { ...(s.st['w.oven'] || { p: 0, i: [0], w: 1, t: 0, paid: 0, m: 0 }), n: 8 }
    await load(code(s))
    const got = await until((x) => x.region === '6' && needs(x)['w.churn'], 15000)
    assert.equal(needs(got)['w.churn'], '缺面包 · 需要雇佣：面包师', 'line above the jam bun table: ' + needs(got)['w.churn'])
    assert((await page.locator('#hint').textContent()).includes('面包师'), 'the top hint points at the baker: ' + (await page.locator('#hint').textContent()))
    await wait(400)
    await shot('hint-1-need-baker')
    // Hire the baker on the pad (standing there pays).
    await walk(13, 7.5)
    await page.locator('#buy').waitFor({ timeout: 2500 }).catch(() => {})
    if (await page.locator('#buy').isVisible()) await tap('#buy')
    await until((x) => x.hired.split(',').includes('w.baker'), 8000)
    await walk(19, 8.6)
    const later = await until((x) => !(needs(x)['w.churn'] || '').includes('需要雇佣'), 15000)
    console.log('after hiring:', needs(later)['w.churn'] || '(no line)')
    await wait(2500)
    await shot('hint-2-baker-hired')
    console.log('PASS 缺面包 · 需要雇佣：面包师 above the jam bun table, gone after hiring the baker')
    // The staff overview says what each helper carries.
    await tap('#team')
    await page.locator('.row small.carries').first().waitFor({ timeout: 4000 })
    const lines = await page.locator('.row small.carries').allTextContents()
    assert(lines.some((l) => l.includes('面包炉→') && l.includes('果酱面包台')), 'the baker carries bread from the oven to the jam bun table: ' + lines.find((l) => l.includes('面包炉')))
    assert(lines.every((l) => l.startsWith('搬：')))
    await page.locator('[id="find-w.baker"]').scrollIntoViewIfNeeded()
    await shot('hint-3-staff-carries')
    await closePanel()
    console.log('PASS staff overview lists what every helper carries from where to where (' + lines.length + ' helpers)')
  }
  // 2. The village farm shop without the milkmaid; the windmill counter without the village clerk.
  {
    const s = base()
    for (const g of ['v.duck', 'v.berry', 'v.bee', 'v.l1', 'v.cow', 'v.l2', 'v.farm']) if (!s.open.includes(g)) s.open.push(g)
    for (const id of ['v.milk', 'v.clerk']) {
      delete s.hired[id]
      delete s.hands[id]
    }
    s.region = 0
    s.player = { x: 54, y: 12.2 }
    s.st['v.cheese'] = { n: 10, p: 0, i: [0], w: 1, t: 0, paid: 0, m: 0 }
    await load(code(s))
    const got = await until((x) => x.region === '0' && needs(x)['v.fshelf'], 15000)
    assert.equal(needs(got)['v.fshelf'], '缺牛奶 · 需要雇佣：挤奶工', 'line above the farm shop: ' + needs(got)['v.fshelf'])
    await wait(400)
    await shot('hint-4-need-milkmaid')
    console.log('PASS 缺牛奶 · 需要雇佣：挤奶工 above the farm shop')
    await tap('#map')
    await tap('#sail6')
    const w = await until((x) => x.voyage === '0' && x.region === '6' && needs(x)['w.shelf'], 20000)
    assert.equal(needs(w)['w.shelf'], '缺奶酪 · 芦苇渡需要雇佣：发货员', 'line above the windmill counter: ' + needs(w)['w.shelf'])
    await walk(12, 11.6)
    await wait(400)
    await shot('hint-5-need-clerk-abroad')
    console.log('PASS 缺奶酪 · 芦苇渡需要雇佣：发货员 above the windmill bakery counter')
  }
  console.log('errors:', errors)
  assert.deepEqual(errors, [])
  console.log('PASS hint.mjs')
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()).slice(0, 600))
  await shot('hint-fail')
  process.exitCode = 1
} finally {
  await browser.close()
}
