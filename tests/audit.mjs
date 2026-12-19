// Product audit: for every item, where it is made, used, sold and how it travels. Prints a markdown table.
import { build } from 'esbuild'
const [{ text }] = (await build({ stdin: { contents: "export * from './src/data';export * from './src/game';", resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent' })).outputFiles
const G = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
const { goods, stations, regions, machines, jobs, importsOf, madeIn, t, price, crateOf } = G
const scene = (r) => t(regions[r].key)
const rows = []
let gaps = 0
for (let g = 0; g < goods.length; g++) {
  const made = stations.filter((p) => ((p.kind === 'make' || p.kind === 'source') && p.item === g) || (p.kind === 'laundry' && g === 19))
  const used = stations.filter((p) => p.kind === 'make' && p.recipe.includes(g))
  const sold = stations.filter((p) => (p.kind === 'shelf' && !p.store && p.items.includes(g)) || (p.kind === 'pass' && p.item === g))
  const other = stations.filter((p) => (p.kind === 'bath' || p.kind === 'spring') && p.items[0] === g) .concat(stations.filter((p) => p.kind === 'room' && g === 19), stations.filter((p) => p.kind === 'source' && p.water && g === 18))
  const exportedFrom = regions.filter((r) => crateOf(r.id)?.items.includes(g)).map((r) => scene(r.id))
  const importedTo = [...new Set([...used, ...sold].filter((p) => !madeIn(p.r).includes(g)).map((p) => scene(p.r)))]
  const transport = []
  const kinds = new Set(machines.filter((mc) => (mc.kind === 'belt' || mc.kind === 'cable' || mc.kind === 'rail') && mc.from && (stations.find((p) => p.id === mc.from)?.item === g || (mc.kind === 'rail' && g === 19))).map((mc) => (mc.kind === 'cable' ? '缆车' : mc.kind === 'rail' ? '毛巾索道' : '传送带')))
  for (const k of kinds) transport.push(k)
  if (jobs.some((j) => j.routes.some(([a]) => stations.find((p) => p.id === a)?.item === g || (a === 'i.laundry' && g === 19)))) transport.push('伙伴')
  if (exportedFrom.length) transport.push('小船→' + importedTo.join('/') + '，到货区→柜台（小推车/搬运工/吊臂）')
  transport.push('玩家')
  const dest = used.length + sold.length + other.length
  if (!dest) gaps++
  rows.push(`| ${g} | ${t(goods[g])} | ${price[g] || '—'} | ${[...new Set(made.map((p) => scene(p.r) + '·' + t(p.key)))].join('、') || '—'} | ${[...new Set(used.map((p) => scene(p.r) + '·' + t(p.key) + '→' + t(goods[p.item])))].join('、') || '—'} | ${[...new Set(sold.map((p) => scene(p.r) + '·' + t(p.key)))].concat([...new Set(other.map((p) => scene(p.r) + '·' + t(p.key)))]).join('、') || '—'} | ${transport.join('，')} |${dest ? '' : ' ⚠ no destination'}`)
}
console.log('| # | 产品 | 基础价 | 产地 | 用途（加工） | 销售/使用 | 运输 |')
console.log('|---|------|--------|------|--------------|-----------|------|')
for (const r of rows) console.log(r)
console.log('\nproducts without any destination:', gaps)
