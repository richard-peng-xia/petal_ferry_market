// Routing audit (1.14.2): every place a product can be carried from and every place that takes it, in
// each scene, and who carries it: the jobs whose routes include it, and the machines that move it.
// Fails if a route has no job at all (a machine alone is not enough: a player without that machine
// must be able to hire someone). `node tests/routes.mjs --table` prints the audit as a markdown table.
import { G, assert, log } from './sim.mjs'
const { Market, fresh, stations, jobs, machines, regions, goods, t, byId, crateOf, landOf } = G
const s = fresh(),
  m = new Market(s)
m.unlockAll()
const name = (id) => t(byId[id].key)
const job = (j) => t(j.key)
const rows = []
for (const reg of regions) {
  const here = stations.filter((p) => p.r === reg.id && p.kind !== 'scenery')
  const from = here.filter((p) => ['source', 'make', 'laundry', 'land'].includes(p.kind) && (p.kind === 'land' ? p.items.length : p.item >= 0 || p.kind === 'laundry'))
  for (const a of from) {
    const items = a.kind === 'land' ? a.items : [m.cargoOf(a)]
    for (const b of here) {
      if (b.id === a.id || (a.kind === 'land' && b.kind === 'ferry') || !G.linked(a, b)) continue
      const take = m.takesList(b)
      for (const g of items) {
        if (!take.includes(g)) continue
        const by = jobs.filter((j) => j.r === reg.id && j.routes.some(([x, y]) => x === a.id && y === b.id)).map((j) => j.id)
        const mach = machines
          .filter((mc) => mc.r === reg.id && ((mc.from === a.id && mc.to.includes(b.id)) || (mc.kind === 'crane' && a.kind === 'land')))
          .map((mc) => mc.id)
        if (a.kind === 'land') mach.push('free dock hand')
        rows.push({ r: reg.id, from: a.id, to: b.id, g, jobs: by, mach })
      }
    }
  }
}
if (process.argv.includes('--table')) {
  console.log('| 场景 | 货 | 从 | 到 | 谁来搬（雇佣） | 机器 |')
  console.log('|---|---|---|---|---|---|')
  for (const x of rows)
    console.log(
      '| ' + [t(regions[x.r].key), t(goods[x.g]), name(x.from), name(x.to), x.jobs.map((id) => job(G.jobById[id])).join('、') || '**无**', x.mach.map((id) => (id === 'free dock hand' ? '码头小推车' : t(G.machineById[id].key))).join('、') || '—'].join(' | ') + ' |',
    )
}
const gaps = rows.filter((x) => !x.jobs.length)
if (process.argv.includes('--gaps')) for (const x of gaps) console.log('gap', regions[x.r].id, x.from, '→', x.to, t(goods[x.g]), 'machines:', x.mach.join(','))
log('routes ' + rows.length + ', gaps ' + gaps.length)
assert.deepEqual(gaps.map((x) => x.from + '>' + x.to + ':' + x.g), [], 'every route has a job that carries it')
log('PASS every product route has a job that can carry it (' + rows.length + ' routes)')
