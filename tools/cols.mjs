// Print the slot order (item ids) of every station that keeps per-item counts, as JSON. Run it before
// changing any shelf, crate, landing pile or recipe and keep the output as src/cols-v<N>.json, so the
// next migration can move saved counts to the right slots by item id:  node tools/cols.mjs > src/cols-v9.json
import { build } from 'esbuild'
const [{ text }] = (await build({ stdin: { contents: "export * from './src/data';export * from './src/game';", resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent' })).outputFiles
const G = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
const out = {}
for (const p of G.stations) {
  const s = G.slots(p)
  if (s.length) out[p.id] = s
}
console.log(JSON.stringify(out))
