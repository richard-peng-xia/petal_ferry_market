// Automation diagnostic: run a fully unlocked, fully staffed world for N minutes with no player, then
// report where goods get stuck, who idles while something waits, and what cannot be made for lack of
// an ingredient. Used for the 1.11.0 audit:  node tests/autodiag.mjs [minutes]
import { G } from './sim.mjs'
const { Market, fresh, byId, stations, regions, jobs, machines, importsOf, madeIn, t, goods, crateOf, landOf } = G
const minutes = +(process.argv[2] || 15)
const s = fresh(),
  m = new Market(s)
m.unlockAll()
m.giveMachines()
for (const j of jobs) {
  s.hired[j.id] = { lv: [1, 1, 1] }
  s.hands[j.id] = { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
s.firstStock = true
s.player = { x: 24, y: 12.6 }
// BOAT=2 node tests/autodiag.mjs: start with an upgraded boat (the default hold is the usual bottleneck).
if (process.env.BOAT) s.boat.lv = +process.env.BOAT
const scene = (r) => t(regions[r].key)
const name = (p) => scene(p.r) + '·' + t(p.key)
// Samples over time.
const full = new Map(), starved = new Map(), idle = new Map(), blocked = new Map(), landWait = new Map(), crateWait = new Map()
const bump = (map, k) => map.set(k, (map.get(k) || 0) + 1)
let samples = 0
for (let sec = 0; sec < minutes * 60; sec++) {
  for (let n = 0; n < 30; n++) m.step(1 / 30)
  if (sec % 5) continue
  samples++
  for (const p of stations) {
    if (!m.exists(p) || !m.regionOpen(p.r)) continue
    const st = m.sta(p.id)
    if ((p.kind === 'make' || p.kind === 'source') && !p.sweep && st.n >= p.cap - 1) bump(full, name(p) + ' 产出 ' + t(goods[p.item]))
    if (p.kind === 'make' && st.p <= 0) {
      // Idle for lack of an input (a station that is busy making is not starved, whatever its inputs).
      const ins = G.slots(p)
      for (const [k, g] of ins.entries()) {
        if (st.i[k] >= p.recipe.filter((z) => z === g).length) continue
        // Starved: is there supply of g anywhere in the scene (pile, landing) or on its way?
        const local = stations.some((q) => q.r === p.r && q.id !== p.id && (q.kind === 'make' || q.kind === 'source') && q.item === g && m.sta(q.id).n > 0)
        const landed = landOf(p.r).items.includes(g) && m.sta(landOf(p.r).id).i[landOf(p.r).items.indexOf(g)] > 0
        bump(starved, name(p) + ' 缺 ' + t(goods[g]) + (local ? '（本地有存货）' : landed ? '（到货区有）' : madeIn(p.r).includes(g) ? '（本地生产中）' : '（需进口）'))
      }
    }
    if (p.kind === 'shelf' || p.kind === 'pass') {
      for (const g of G.listed(p)) {
        const stock = p.kind === 'pass' ? st.n : st.i[p.items.indexOf(g)]
        if (stock > 0) continue
        const local = stations.some((q) => q.r === p.r && (q.kind === 'make' || q.kind === 'source') && q.item === g && m.sta(q.id).n > 0)
        const landed = landOf(p.r).items.includes(g) && m.sta(landOf(p.r).id).i[landOf(p.r).items.indexOf(g)] > 0
        if (local || landed) bump(starved, name(p) + ' 空 ' + t(goods[g]) + (local ? '（本地有存货）' : '（到货区有）'))
      }
    }
  }
  for (const j of jobs) {
    const h = s.hands[j.id]
    if (!h || h.ph !== 0) continue
    // Idle while some route of theirs has supply and need.
    const could = j.routes.some(([a, b]) => m.exists(byId[a]) && m.exists(byId[b]) && m.supply(byId[a]) > 0 && m.need(byId[b], m.cargoOf(byId[a])) > 0)
    if (could) bump(idle, scene(j.r) + '·' + t(j.key) + ' 空闲但有活')
  }
  for (const mc of machines) {
    if (!s.mach[mc.id] || (mc.kind !== 'belt' && mc.kind !== 'cable' && mc.kind !== 'rail')) continue
    const items = s.mach[mc.id].items
    if (items.length && items[0] >= 1) bump(blocked, scene(mc.r) + '·' + t(mc.key) + ' ' + t(byId[mc.from].key) + '→' + t(byId[mc.to[0]].key) + ' 出口堵住')
  }
  for (const r of regions) {
    if (!m.regionOpen(r.id)) continue
    for (const [g, n] of m.landing(r.id)) if (n >= 10) bump(landWait, scene(r.id) + ' 到货区积压 ' + t(goods[g]))
    const c = crateOf(r.id), cs = m.sta(c.id)
    for (const [k, g] of c.items.entries()) if (cs.i[k] >= 10 && !m.destinations(g, r.id).length) bump(crateWait, scene(r.id) + ' 发货箱滞留 ' + t(goods[g]))
  }
}
const pct = (n) => Math.round((100 * n) / samples) + '%'
const report = (title, map) => {
  console.log('\n## ' + title)
  const rows = [...map].filter(([, n]) => n / samples >= 0.2).sort((a, b) => b[1] - a[1])
  if (!rows.length) console.log('（无）')
  for (const [k, n] of rows) console.log('- ' + k + '：' + pct(n) + ' 的时间')
}
console.log('# 自动化诊断：' + minutes + ' 分钟全自动，无玩家；收入 ' + Math.round(s.cash) + '，成交 ' + s.orders)
report('产出堆满（没人来取）', full)
report('缺料 / 空货架（但附近有货）', starved)
report('伙伴空闲但自己的线路上有活', idle)
report('传送带出口堵住', blocked)
report('到货区积压（≥10）', landWait)
report('发货箱滞留（≥10，无处可发）', crateWait)
