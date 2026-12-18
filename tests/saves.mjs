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
const colsV8 = JSON.parse(fs.readFileSync('src/cols-v8.json', 'utf8'))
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
  // Records this migration added (older ones were already applied when they were made).
  const refunded = s.tidy.slice(Array.isArray(before.tidy) ? before.tidy.length : 0).reduce((a, x) => a + x.cash, 0)
  const touched = new Set(s.tidy.flatMap((x) => [x.from, x.to]))
  for (const x of s.tidy) console.log('  tidy', f + ':', S.t(S.goods[x.g]), '×' + x.n, 'from', x.from, x.to ? '→ ' + x.to : '→ refunded ' + x.cash)
  // 1.14.1: stations, staff and machines a later build removed are dropped on load, with the price
  // paid for them refunded (pads: what was paid onto them; ship staff and dock machines: their price).
  const ship = (id, kind) => { const c = S.shipCosts[kind][S.prefixes.indexOf(id.split('.')[0])]; return Number.isFinite(c) ? c : 0 }
  let pruned = 0
  for (const [id, st] of Object.entries(before.st || {})) if (!Object.hasOwn(S.byId, id) && Number.isFinite(st?.paid)) pruned += st.paid * K
  for (const id of Object.keys(before.hired || {})) if (!Object.hasOwn(S.jobById, id)) pruned += id.endsWith('.clerk') ? ship(id, 'clerk') : id.endsWith('.dock') ? ship(id, 'dock') : 0
  for (const id of Object.keys(before.mach || {})) if (!Object.hasOwn(S.machineById, id)) pruned += id.endsWith('.shipbelt') ? ship(id, 'belt') : id.endsWith('.crane') ? ship(id, 'crane') : 0
  if (pruned) console.log('  pruned', f + ': refunded', pruned, 'for removed stations, staff and machines')
  if (before.version >= 2) {
    assert.equal(s.cash, Math.round(Math.round(before.cash * K) + refunded + pruned), f + ' cash ×' + K + ' + refunds ' + refunded + ' + removed ' + pruned)
    assert.equal(s.region, before.region, f + ' region')
    assert.deepEqual(s.open, before.open, f + ' unlocks')
    assert.deepEqual(Object.keys(s.hired).sort(), Object.keys(before.hired).filter((id) => Object.hasOwn(S.jobById, id)).sort(), f + ' staff (removed jobs dropped)')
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
        // Slot arrays follow the item lists: every saved count ends up in the slot of the same item (the
        // order it was saved in is the save's own `cols`, else the v8 snapshot of that era), new slots
        // start at 0, and a count of a product the station no longer lists shows up in `tidy`.
        assert.equal(got.i.length, S.slots(p).length, f + ' station slots ' + id)
        const order = before.version >= 9 && before.cols?.[id] ? before.cols[id] : colsV8[id] || S.slots(p)
        const now = S.slots(p)
        st.i.forEach((n, k) => {
          const g = order[k]
          if (g === undefined) return
          const j = now.indexOf(g)
          if (s.tidy.some((x) => (x.from === id || x.to === id) && x.g === g)) return
          if (j >= 0) assert.equal(got.i[j], n, f + ' stock of item ' + g + ' at ' + id)
          else assert.equal(n, 0, f + ' dropped item ' + g + ' at ' + id + ' had stock but is not in tidy')
        })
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
// A v8 save: its slot arrays follow the v8 order snapshot; the v9 migration moves every count to the
// slot of the same item even where the list was reordered (the inn's landing pile gained 炒茶 before 面包).
{
  const colsV8 = JSON.parse(fs.readFileSync('src/cols-v8.json', 'utf8'))
  const v8 = S.fresh()
  v8.version = 8
  delete v8.cols
  const landOld = colsV8['i.land'],
    shelfOld = colsV8['v.shelf']
  v8.st['i.land'] = { n: 0, p: 0, i: landOld.map((g) => (g === 31 ? 7 : g === 5 ? 3 : 0)), w: 1, t: 0, paid: 0, m: 0 }
  v8.st['v.shelf'] = { n: 0, p: 0, i: shelfOld.map((g) => (g === 37 ? 4 : 0)), w: 1, t: 0, paid: 0, m: 0 }
  const v9 = S.migrate(JSON.parse(JSON.stringify(v8)))
  assert(v9 && v9.version === S.SCHEMA, 'v8 migrates')
  const landNow = S.slots(S.byId['i.land']),
    shelfNow = S.slots(S.byId['v.shelf'])
  assert.equal(v9.st['i.land'].i[landNow.indexOf(31)], 7, 'bread count followed the bread slot: ' + v9.st['i.land'].i)
  assert(!landNow.includes(5) && v9.tidy.some((x) => x.from === 'i.land' && x.g === 5 && x.n === 3), 'bouquets are no longer café goods: the 3 went home or were refunded')
  assert(!shelfNow.includes(37) && v9.tidy.some((x) => x.from === 'v.shelf' && x.g === 37 && x.n === 4), 'toast is no longer sold at the village: the 4 went home or were refunded')
  assert.deepEqual(v9.cols['i.land'], landNow, 'the save now records its slot order')
  // A v9 save whose recorded order differs from today's is remapped by item on load, whatever the build.
  const odd = S.fresh()
  odd.st['t.shelf'] = { n: 0, p: 0, i: [9, 8, 7, 6, 5, 4, 3], w: 1, t: 0, paid: 0, m: 0 }
  odd.cols = { 't.shelf': [...S.slots(S.byId['t.shelf'])].reverse() }
  // (encode() stamps the current order, so the planted order is checked through repair(), which is what
  // every load runs.)
  const back = S.repair(JSON.parse(JSON.stringify(odd)))
  assert(S.valid(back), 'repaired state valid')
  const want = [...S.slots(S.byId['t.shelf'])].reverse()
  for (const [k, g] of S.slots(S.byId['t.shelf']).entries()) assert.equal(back.st['t.shelf'].i[k], [9, 8, 7, 6, 5, 4, 3][want.indexOf(g)], 'remapped by item ' + g)
  console.log('PASS slot-order remap: v8 → v9 by snapshot, v9+ by the order recorded in the save')
}
// A current save whose shelves grow in a later build is repaired on load without a schema bump.
const s2 = S.fresh()
s2.st['v.shelf'] = { n: 0, p: 0, i: [1, 2], w: 1, t: 0, paid: 0, m: 0 }
s2.st['h.shelf'] = { n: 0, p: 0, i: [0, 0, NaN, 3], w: 1, t: 0, paid: 0, m: 0 }
const s3 = S.decode(S.encode(s2))
assert.deepEqual(s3.st['v.shelf'].i, [1, 2, 0, 0])
assert.deepEqual(s3.st['h.shelf'].i, [0, 0, 0, 3])
assert(S.valid(s3))
console.log('PASS', n, 'fixtures, encode/decode round trip')
