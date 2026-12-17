// A v1 backup code (made with the original game's own encoder) must import and migrate.
import { build } from 'esbuild'
import { page, browser, assert, errors, tap, until, wait, state } from './driver.mjs'
const [{ text }] = (
  await build({
    stdin: { contents: "export * from './src/save';export * from './src/game';", resolveDir: '/home/user/incoming/source' },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    nodePaths: [process.cwd() + '/node_modules'],
    logLevel: 'silent',
  })
).outputFiles
const Old = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
const v1 = Old.fresh()
v1.cash = 321
v1.zone = 3
v1.orders = 57
v1.staff = [1, 1, 0, 1]
v1.up = [2, 1, 0, 0]
v1.firstStock = true
const code = Old.encode(v1)
assert(code.startsWith('PFM1.'))
try {
  await tap('#settings')
  await tap('#backups')
  await tap('#import')
  await page.locator('#code').fill(code)
  await tap('#verify')
  await tap('#confirm')
  await wait(400)
  const s = await until((x) => (x.hired || '').includes('v.pick'), 12000)
  // zone 3 refunds 240 and the dropped cleaner refunds 180: 321 + 240 + 180 = 741, then ×2.5 for the 1.4.0 economy
  assert.equal(s.cash, '1853', 'cash ' + s.cash)
  assert(s.hired.includes('v.cash') && s.hired.includes('v.pick') && !s.hired.includes('v.stock'), s.hired)
  assert(s.open.includes('v.duck') && s.open.includes('v.berry'), s.open)
  assert.equal(s.orders, '57')
  assert.equal(s.region, '0')
  await page.reload()
  const again = await until((x) => (x.hired || '').includes('v.pick'), 12000)
  assert.equal(again.cash, '1853')
  console.log('PASS v1 backup code imports, migrates and survives reload')
  // Every fixture code also imports through the UI.
  const fs = await import('node:fs')
  for (const f of fs.readdirSync('tests/fixtures').filter((x) => x.endsWith('.txt'))) {
    const fx = fs.readFileSync('tests/fixtures/' + f, 'utf8').trim()
    await tap('#settings')
    await tap('#backups')
    await tap('#import')
    await page.locator('#code').fill(fx)
    await tap('#verify')
    await tap('#confirm')
    await wait(400)
    const got = await until((x) => (x.hired || '').length > 0, 12000)
    console.log('PASS fixture', f, 'imported in the browser: cash', got.cash, 'region', got.region, 'staff', got.hired.split(',').length)
  }
  console.log('errors:', errors)
  assert.deepEqual(errors, [])
} catch (e) {
  console.log('FAIL', e.message, JSON.stringify(await state()))
  process.exitCode = 1
} finally {
  await browser.close()
}
