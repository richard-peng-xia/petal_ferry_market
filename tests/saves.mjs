// Every save code in tests/fixtures/ must load in the current build with its progress intact.
// Drop your own exported code into tests/fixtures/<name>.txt (one code per file) to cover it.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { gunzipSync } from 'fflate'
const [{ text }] = (
  await build({
    stdin: { contents: "export * from './src/save';export * from './src/game';export * from './src/data';", resolveDir: process.cwd() },
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
    logLevel: 'silent',
  })
).outputFiles
const S = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
// Read the raw payload of a code without any validation, to compare against the migrated state.
function raw(code) {
  const [, data] = code.replace(/\s/g, '').split('.')
  const bytes = Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), (v) => v.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(gunzipSync(bytes)))
}
const files = fs.readdirSync('tests/fixtures').filter((f) => f.endsWith('.txt'))
assert(files.length > 0, 'no fixtures')
let n = 0
for (const f of files) {
  const code = fs.readFileSync('tests/fixtures/' + f, 'utf8').trim()
  const before = raw(code)
  const s = S.decode(code)
  assert.equal(s.version, S.SCHEMA, f + ' schema')
  assert(S.valid(s), f + ' valid')
  // Saves made before the 1.4.0 economy convert their money by ECON; nothing else changes.
  const K = before.version >= 5 ? 1 : S.ECON
  // 1.6.0 (v7) returns goods that were stranded where nothing could use them, or refunds them at the
  // base price; the save lists every such move so the player (and this test) can see it.
  const refunded = (before.version >= 7 ? [] : s.tidy).reduce((a, x) => a + x.cash, 0)
  const touched = new Set(s.tidy.flatMap((x) => [x.from, x.to]))
  for (const x of s.tidy) console.log('  tidy', f + ':', S.t(S.goods[x.g]), '×' + x.n, 'from', x.from, x.to ? '→ ' + x.to : '→ refunded ' + x.cash)
  if (before.version >= 2) {
    assert.equal(s.cash, Math.round(before.cash * K) + refunded, f + ' cash ×' + K + ' + refunds ' + refunded)
    assert.equal(s.region, before.region, f + ' region')
    assert.deepEqual(s.open, before.open, f + ' unlocks')
    assert.deepEqual(Object.keys(s.hired).sort(), Object.keys(before.hired).sort(), f + ' staff')
    const oldMach = Object.keys(before.mach).filter((id) => Object.hasOwn(S.machineById, id)).sort()
    assert.deepEqual(Object.keys(s.mach).sort(), oldMach, f + ' machines')
    // 1.7.0 (v8) added a tool tier: a bought scythe, mower or harvester moves up one tier number.
    const wantUp = before.up.map((v, i) => (i === 2 && before.version <= 7 && v >= 1 ? v + 1 : v))
    assert.deepEqual(s.up.slice(0, before.up.length), wantUp, f + ' upgrades kept (tool tier mapped, new slots start at 0)')
    assert.equal(s.orders, before.orders, f + ' orders')
    assert.equal(s.checkins, before.checkins, f + ' check-ins')
    for (const [id, st] of Object.entries(before.st))
      if (Object.hasOwn(S.byId, id)) {
        const p = S.byId[id],
          got = s.st[id]
        // Slot arrays grow with the item lists: the saved counts keep their slots, new slots start at 0.
        assert.equal(got.i.length, S.slots(p).length, f + ' station slots ' + id)
        if (!touched.has(id)) {
          assert.deepEqual(got.i.slice(0, st.i.length), st.i, f + ' station stock ' + id)
          assert(got.i.slice(st.i.length).every((n) => n === 0), f + ' new slots empty ' + id)
        }
        assert.equal(got.w, st.w, f + ' station water ' + id)
        assert.equal(got.t, st.t, f + ' station state ' + id)
        assert.equal(got.paid, st.paid * K, f + ' station paid ' + id)
        if (!(p.kind === 'source' && p.sweep) && !touched.has(id)) assert.equal(got.n, st.n, f + ' station count ' + id)
      }
  } else {
    assert(s.cash >= before.cash, f + ' cash kept')
  }
  // Unknown fields survive a migration.
  const extra = { ...before, version: 2, futureField: { keep: true }, boat: undefined }
  if (before.version === 2) {
    const m = S.migrate(JSON.parse(JSON.stringify({ ...extra })))
    assert(m && m.futureField?.keep === true, f + ' unknown field kept')
  }
  // The migrated state runs.
  const m = new S.Market(s)
  for (let i = 0; i < 300; i++) m.step(1 / 30)
  assert(S.valid(m.s), f + ' valid after play')
  console.log('PASS fixture', f, 'v' + before.version, '→ v' + s.version, 'cash', s.cash, 'region', s.region, 'staff', Object.keys(s.hired).length, 'tidied', s.tidy.length)
  n++
}
// A current code round-trips byte-for-byte in content.
const s0 = S.fresh()
s0.cash = 123
const s1 = S.decode(S.encode(s0))
assert.deepEqual(s1, s0)
// A current save whose shelves grow in a later build is repaired on load without a schema bump.
const s2 = S.fresh()
s2.st['v.shelf'] = { n: 0, p: 0, i: [1, 2], w: 1, t: 0, paid: 0, m: 0 }
s2.st['h.shelf'] = { n: 0, p: 0, i: [0, 0, NaN, 3], w: 1, t: 0, paid: 0, m: 0 }
const s3 = S.decode(S.encode(s2))
assert.deepEqual(s3.st['v.shelf'].i, [1, 2, 0, 0, 0, 0, 0])
assert.deepEqual(s3.st['h.shelf'].i, [0, 0, 0, 3, 0, 0])
assert(S.valid(s3))
console.log('PASS', n, 'fixtures, encode/decode round trip')
