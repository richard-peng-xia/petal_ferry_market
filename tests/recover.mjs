// 1.14.1: a save written by 1.9.0 must load in this build, an unreadable save is kept aside instead of
// being overwritten, and Settings can restore any automatic backup.
import fs from 'node:fs'
import { build } from 'esbuild'
import { gunzipSync } from 'fflate'
import { page, browser, assert, errors, tap, until, wait, state } from './driver.mjs'
const [{ text }] = (await build({ stdin: { contents: "export * from './src/save';", resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent' })).outputFiles
const S = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
function raw(code) {
  const [, data] = code.replace(/\s/g, '').split('.')
  return JSON.parse(new TextDecoder().decode(gunzipSync(Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), (v) => v.charCodeAt(0)))))
}
const code = fs.readFileSync('tests/fixtures/v9-bot90.txt', 'utf8').trim()
const v9 = raw(code)
v9.at = Date.now()
const want = S.decode(code)
// Put records straight into the game's IndexedDB, then reload.
async function put(records, clear = true) {
  await page.evaluate(
    ([records, clear]) =>
      new Promise((ok) => {
        const req = indexedDB.open('petal-ferry-v1', 1)
        req.onsuccess = () => {
          const tr = req.result.transaction('snapshots', 'readwrite'),
            st = tr.objectStore('snapshots')
          if (clear) st.clear()
          for (const [k, v] of Object.entries(records)) st.put(v, k)
          tr.oncomplete = () => {
            req.result.close()
            ok()
          }
        }
      }),
    [records, clear],
  )
  await page.reload()
}
const read = (key) =>
  page.evaluate(
    (key) =>
      new Promise((ok) => {
        const req = indexedDB.open('petal-ferry-v1', 1)
        req.onsuccess = () => {
          const g = req.result.transaction('snapshots', 'readonly').objectStore('snapshots').get(key)
          g.onsuccess = () => ok(g.result || null)
        }
      }),
    key,
  )
try {
  // 1. The save 1.9.0 left in IndexedDB loads with its progress.
  await put({ current: { rev: 1, s: v9 } })
  let s = await until((x) => x.region === String(want.region) && +x.cash >= want.cash * 0.98, 15000)
  console.log('PASS a 1.9.0 save in IndexedDB loads: region', s.region, 'cash', s.cash, '(migrated', Math.round(want.cash) + ')')

  // 2. An unreadable save is kept aside as 'lost', never silently overwritten.
  const junk = { version: 9, at: Date.now(), cash: 77, st: 'not an object' }
  await put({ current: { rev: 1, s: junk } })
  await until((x) => !!x.region, 15000)
  await wait(7000) // let the game autosave over the unreadable current save
  const lost = await read('lost')
  assert(lost && lost.s && lost.s.cash === 77, 'unreadable save kept as lost: ' + JSON.stringify(lost))
  console.log('PASS an unreadable save is kept aside instead of being overwritten')

  // 3. A fresh game with an old 1.9.0 snapshot: Settings restores it from the automatic backups.
  await put({})
  await until((x) => !!x.region, 15000)
  await wait(7000) // the new game saves itself
  assert((await read('current'))?.s?.version === S.SCHEMA, 'new game saved')
  await put({ auto0: { at: Date.now() - 60000, s: v9 }, autoMeta: { next: 1 } }, false)
  s = await until((x) => !!x.region, 15000)
  assert(+s.cash < want.cash / 2, 'starts as a new game, cash ' + s.cash)
  await tap('#settings')
  await tap('#backups')
  await tap('#autos')
  await page.locator('#auto-0').waitFor({ timeout: 5000 })
  // The list is newest first; pick the entry showing the 1.9.0 save's scene and money.
  const rows = await page.evaluate(() => [...document.querySelectorAll('[id^=auto-]')].map((b) => [b.id, b.parentElement.textContent]))
  console.log('  backups listed:', rows.map((r) => r[1].replace(/\s+/g, ' ').slice(0, 60)).join(' | '))
  const pick = rows.find((r) => r[1].includes(String(Math.round(want.cash))))
  assert(pick, 'the 1.9.0 snapshot is listed')
  await tap('#' + pick[0])
  await tap('#confirm')
  s = await until((x) => x.region === String(want.region) && +x.cash >= want.cash * 0.98, 15000)
  console.log('PASS restored from an automatic backup in Settings: region', s.region, 'cash', s.cash)
  assert.deepEqual(errors, [])
  console.log('errors: []')
} finally {
  await browser.close()
}
