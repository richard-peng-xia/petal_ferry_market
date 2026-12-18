// Write tests/fixtures/v5-stale.txt: a save shaped like one from 1.4.0 (schema 5), with the short slot
// arrays of that build and goods stranded where nothing can use them, so the v7 migration is exercised
// on every test run. Regenerate with: node tests/mkstale.mjs
import { build } from 'esbuild'
import fs from 'node:fs'
import { gzipSync } from 'fflate'
const [{ text }] = (await build({ stdin: { contents: "export * from './src/save';export * from './src/game';export * from './src/data';", resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent' })).outputFiles
const S = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
const s = S.fresh()
// Back to the 1.4.0 shape: no movement options, numeric cargo and ship rules, guests without `want`.
delete s.pace
delete s.shake
delete s.labels
delete s.tidy
delete s.cols
delete s.toolShow
delete s.pet
delete s.mount
delete s.ride
delete s.chests
delete s.picnic
delete s.found
delete s.daynight
delete s.weather
delete s.minimap
s.version = 5
s.at = 1765999999000
s.cash = 12345
s.region = 3
s.open = ['v.duck', 'v.berry', 'v.bee', 'v.d1', 'r1', 'h.mum', 'r2', 'i.r3', 'r3', 't.bake']
s.up = [3, 2, 1]
s.orders = 480
s.sold = [300, 260, 40, 20, 0, 0, 0, 0]
s.checkins = 90
s.exported = 1765900000000
for (const id of ['v.cash', 'v.pick', 'v.stock', 'h.herb', 'h.cash', 'i.recep', 't.fry', 'v.clerk', 'h.dock']) {
  const j = S.jobById[id]
  s.hired[id] = { lv: [1, 0, 0] }
  s.hands[id] = { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
s.mach['v.selfpay'] = { lv: 1, items: [], t: 0 }
s.mach['v.belt1'] = { lv: 0, items: [0.3, 0.7], t: 0 }
const st = (id, i, extra = {}) => (s.st[id] = { n: 0, p: 0, i, w: 1, t: 0, paid: 0, m: 0, ...extra })
// 1.4.0 slot arrays were shorter than today's item lists (the first slots match today's order).
st('v.shelf', [6, 2, 1, 3]) // today: [5,6,7,22,16,31,37]
st('h.shelf', [4, 2, 0, 5]) // today: [15,16,17,22,7,35]
st('i.cshelf', [0, 0, 0]) // today: 8 items; the café is NOT open in this save
st('t.shelf', [5, 1, 2, 0]) // today: [8,7,22,17,31,34]
st('v.ferry', [3, 7, 9]) // today: [22,7,5,6]; 9 bouquets but no open scene can use bouquets (café closed) → stranded
st('t.ferry', [6]) // today: [11,8]; 6 burgers for the night market, which is not open → stranded
st('i.land', [2, 0, 4]) // today: [5,16,7,...]; 2 bouquets + 4 jam landed at the inn, café closed → stranded
st('h.land', [5]) // honey landed at the hillside, the apothecary uses it → fine
st('v.wrap', [], { n: 38 }) // nearly full output pile: only 2 bouquets fit back, the rest is refunded
st('t.build', [0, 0], { n: 10 })
st('v.bed', [], { n: 40, m: 2 ** 40 - 1 })
st('v.p.duck', [], { paid: 0 })
s.boat = { lv: 1, t: 12, cargo: [22, 22, 5] } // 1.4.0 cargo: plain item numbers
s.ship = { 'v.ferry': { 22: 5, 7: 0 } } // 1.4.0 rules: plain per-boat limits
s.guests = [{ id: 7, r: 0, x: 3, y: 12, st: 0, k: 5, it: -1, n: 2, w: 0, flow: 'v.till', room: '', mood: 0, tip: 0, sp: 1 }]
s.seen = ['migrated', 'econ5', 'econ5told', 'auto0']
function crc(a) {
  let r = -1
  for (const b of a) {
    r ^= b
    for (let j = 0; j < 8; j++) r = (r >>> 1) ^ (r & 1 ? 0xedb88320 : 0)
  }
  return ((r ^ -1) >>> 0).toString(16).padStart(8, '0')
}
const data = gzipSync(new TextEncoder().encode(JSON.stringify(s)))
const code = 'PFM5.' + Buffer.from(data).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.' + crc(data)
fs.writeFileSync('tests/fixtures/v5-stale.txt', code + '\n')
const out = S.decode(code)
console.log('wrote tests/fixtures/v5-stale.txt; migrates to v' + out.version, 'valid', S.valid(out), 'cash', out.cash, 'tidy', JSON.stringify(out.tidy))
