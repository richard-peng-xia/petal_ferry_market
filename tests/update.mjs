// Save recovery and the "new version" flow in the browser.
import { page, browser, assert, errors, tap, until, wait, state, dbg, closePanel } from './driver.mjs'
try {
  // Play a little, then corrupt the main save: the game must come back from a rolling snapshot.
  await dbg()
  await tap('#give5k')
  await closePanel()
  await page.evaluate(
    () =>
      new Promise((ok) => {
        const req = indexedDB.open('petal-ferry-v1', 1)
        req.onsuccess = () => {
          const db = req.result,
            tr = db.transaction('snapshots', 'readwrite'),
            st = tr.objectStore('snapshots')
          st.get('current').onsuccess = (e) => {
            const cur = e.target.result
            st.put({ at: Date.now(), s: cur.s }, 'auto0')
            st.put({ rev: cur.rev, s: { version: 3, broken: true } }, 'current')
            st.put({ s: 'junk' }, 'previous')
          }
          tr.oncomplete = () => ok()
        }
      }),
  )
  await page.reload()
  const s = await until((x) => x.cash === '5000', 10000)
  assert.equal(s.cash, '5000', 'recovered cash')
  const msg = await page.locator('#message').textContent()
  assert(msg.includes('自动备份'), 'recovery toast: ' + msg)
  console.log('PASS corrupted main save recovered from a rolling snapshot, player told')
  // A newer version on the server shows the update button after saving, and never reloads by itself.
  await page.route('**/version.json*', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ version: '9.9.9', built: '2099-01-01 00:00' }) }))
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.locator('#update').waitFor({ state: 'visible', timeout: 8000 })
  const before = await state()
  await wait(1500)
  assert.equal((await state()).cash, before.cash)
  await tap('#update')
  await until((x) => x.cash === '5000', 10000)
  console.log('PASS new-version button appears, reload keeps the save')
  console.log('errors:', errors)
  assert.deepEqual(errors, [])
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  process.exitCode = 1
} finally {
  await browser.close()
}
