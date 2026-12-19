import { byId as P, t, regions, jobById, machineById, goods, stations, importsOf, shops, type Station } from './data'
import { Market, padCost, slots, statOf, LAND_WAIT } from './game'
import { TOWN, townDef } from './town'
import { GUARD, guardDef } from './guard'
// The hint always reflects the current situation, so it recovers after any detour.
export type Hint = { text: string; id: string }
const h = (k: string, id = '', v: Record<string, string | number> = {}): Hint => ({ text: t(k, v), id })
const to = (id: string): Hint => ({ text: t('ui.find', { name: t(P[id].key) }), id })
export function nextPad(m: Market): Station | undefined {
  const s = m.s
  const pads = m.active.filter((p) => ['plot', 'hire', 'build', 'deco'].includes(p.kind) && m.canBuy(p))
  pads.sort((a, b) => padCost(a) - m.sta(a.id).paid - (padCost(b) - m.sta(b.id).paid))
  // Prefer the first helper, then plots, over decorations.
  // (1.15.0: a new shop is a goal worth saving up for, so its plot comes a little earlier.)
  const weight = (p: Station) => (p.kind === 'deco' ? 1.6 : p.kind === 'build' ? 1.15 : shops.some((sh) => sh.plot === p.id) ? 0.6 : 1)
  pads.sort((a, b) => padCost(a) * weight(a) - padCost(b) * weight(b))
  void s
  return pads[0]
}
export function goalText(m: Market, p: Station): Hint {
  const s = m.s,
    cost = padCost(p),
    left = Math.max(0, cost - m.sta(p.id).paid)
  const name =
    p.kind === 'hire' ? t(jobById[p.job].key) : p.kind === 'build' ? t(machineById[p.machine].key) : t(p.key)
  if (left > s.cash) return h('goal.save', p.id, { name, n: left - s.cash })
  const key = p.kind === 'hire' ? 'goal.hire' : p.kind === 'build' ? 'goal.build' : p.kind === 'deco' ? 'goal.deco' : 'goal.open'
  return h(key, p.id, { name, n: left })
}
export function guide(m: Market): Hint {
  const s = m.s,
    r = s.region,
    reg = regions[r]
  if (m.pin && P[m.pin] && P[m.pin].r === r) return to(m.pin)
  const bag = s.bag,
    vis = m.active
  const tut = s.tutorial
  // Village opening steps.
  if (r === 0 && tut && !s.orders) {
    if (!s.walked) return h('t01', 'v.bed')
    const wrap = m.sta('v.wrap'),
      shelf = m.sta('v.shelf')
    const queued = s.guests.some((g) => g.r === 0 && (g.st === 2 || g.st === 3))
    if (queued && !s.hired['v.cash']) return h('t06', 'v.till')
    if (bag.includes(5)) return h('t05', 'v.shelf')
    if (wrap.n > 0) return h('t04', 'v.wrap')
    if (bag.includes(0)) return h('t03', 'v.wrap')
    if (shelf.i.some(Boolean)) return h('t06', 'v.till')
    if (wrap.p > 0 || wrap.i[0] > 0) return h('ui.wait', 'v.wrap')
    return h('t02', 'v.bed')
  }
  if (s.drops.some((d) => d.r === r) && !s.hired[r === 0 ? 'v.cash' : '']) {
    const near = s.drops.filter((d) => d.r === r)
    if (near.length >= 3 || (s.orders <= 2 && r === 0)) return h('t07', '')
  }
  // Carrying something that belongs somewhere.
  for (let i = bag.length - 1; i >= 0; i--) {
    const g = bag[i]
    const dest = vis.find((p) => {
      const st = m.sta(p.id)
      if (p.kind === 'make') {
        const k = slots(p).indexOf(g)
        return k >= 0 && st.i[k] < p.cap
      }
      if (p.kind === 'shelf') return p.items.includes(g) && st.i[p.items.indexOf(g)] < p.cap
      if (p.kind === 'pass') return g === p.item && st.n < p.cap
      if (p.kind === 'ferry') return p.items.includes(g) && st.i[p.items.indexOf(g)] < p.cap && m.rule(p.id, g).limit !== 0
      if (p.kind === 'bath' || p.kind === 'spring') return g === p.items[0] && st.n < p.cap
      if (p.kind === 'room') return g === 19 && !st.w && st.t !== 1
      if (p.kind === 'source') return p.water && g === 18 && st.w < 0.6
      return false
    })
    if (dest) {
      if (dest.id === 'v.wrap' && tut && s.orders < 3) return h('t03', dest.id)
      if (dest.id === 'v.shelf' && tut && s.orders < 3) return h('t05', dest.id)
      return to(dest.id)
    }
  }
  // A station waiting for something only an unhired helper brings (1.14.2): point at the hire pad.
  // (Goods waiting on the landing pile come first: that nudge is older and about the dock.)
  const docked = s.open.includes('r1') && vis.some((p) => p.kind === 'land') && m.landWait[r] > LAND_WAIT
  if (!docked) for (const p of vis) {
    if (p.kind !== 'make' && p.kind !== 'shelf' && p.kind !== 'pass') continue
    for (const g of m.takesList(p)) {
      const w = m.why(p, g)
      if (w.kind !== 'hire' || !w.job) continue
      const pad = m.padOf(w.job)
      if (pad && pad.r === r && m.exists(pad)) return h('g.hire', pad.id, { item: t(goods[g]), place: t(p.key), job: t(w.job.key) })
    }
  }
  // Urgent upkeep.
  const bath = vis.find((p) => p.kind === 'bath')
  if (bath && m.sta(bath.id).n === 0 && !s.hired['i.paper']) return bag.includes(20) ? to(bath.id) : h('i03', 'i.paper')
  const dirty = vis.find((p) => (p.kind === 'room' && m.sta(p.id).t === 2) || (p.kind === 'table' && m.sta(p.id).t === 3))
  if (dirty && !s.hired[dirty.kind === 'room' ? 'i.house' : 't.clean']) return h(dirty.kind === 'room' ? 'i02' : 'ui.wipe', dirty.id)
  const towelless = vis.find((p) => p.kind === 'room' && !m.sta(p.id).w && m.sta(p.id).t === 0)
  if (towelless && !s.hired['i.house']) {
    const laundry = P['i.laundry']
    return m.sta(laundry.id).n > 0 ? h('i02', laundry.id) : h('ui.laundry.info', laundry.id)
  }
  // Cross-scene supply: something here is out of imported stock, or another scene is waiting for ours.
  if (s.open.includes('r1')) {
    // Goods have waited on the landing pile for a while: a gentle nudge, with the arrow, to carry them.
    const land = vis.find((p) => p.kind === 'land')
    if (land && bag.length < m.max && m.landWait[r] > LAND_WAIT) {
      for (const [g] of m.landing(r)) {
        const dest = vis.find((q) => q.kind !== 'land' && importsOf(q).includes(g) && m.room(q, g) > 0)
        if (dest) return h('g.waiting', land.id, { item: t(goods[g]), place: t(dest.key) })
      }
    }
    // Arrivals with a counter that has run out, when nobody is hired to carry them yet.
    if (land && !bag.length && !m.dockStaffed(r)) {
      for (const [g] of m.landing(r)) {
        const dest = vis.find((q) => (q.kind === 'shelf' || q.kind === 'pass') && m.missing(q).some(([item]) => item === g))
        if (dest) return h('g.landing', land.id, { item: t(goods[g]), place: t(dest.key) })
      }
    }
    const crate = vis.find((p) => p.kind === 'ferry')
    if (crate && tut && !s.seen.includes('dock')) {
      s.seen.push('dock')
    }
    for (const p of vis) {
      const lack = m.missing(p)
      if (lack.length && (p.kind === 'pass' || s.guests.some((g) => g.r === r && g.flow === (p.kind === 'shelf' ? vis.find((q) => q.kind === 'till' && q.use === p.id)?.id : p.id))))
        return h('g.missing', crate?.id || '', { item: t(goods[lack[0][0]]), place: t(regions[lack[0][1]].key) })
    }
    if (crate) {
      const cs = m.sta(crate.id)
      for (const [k, g] of crate.items.entries()) {
        if (cs.i[k] > 0) continue
        const waiting = stations.find((q) => q.r !== r && m.regionOpen(q.r) && m.isOpen(q.group) && (q.kind === 'shelf' || q.kind === 'pass') && m.missing(q).some(([item]) => item === g))
        if (waiting) {
          const src = vis.find((q) => (q.kind === 'make' || q.kind === 'source') && q.item === g && m.sta(q.id).n > 0)
          if (bag.includes(g)) return to(crate.id)
          if (src && bag.length < m.max) return h('g.ship', src.id, { item: t(goods[g]), place: t(regions[waiting.r].key) })
          return h('g.ship', crate.id, { item: t(goods[g]), place: t(regions[waiting.r].key) })
        }
      }
    }
  }
  // Customers waiting with nobody at the counter.
  for (const p of vis) {
    if (p.kind !== 'till' && p.kind !== 'desk' && p.kind !== 'pass') continue
    const waiting = s.guests.filter((g) => g.r === r && g.flow === p.id && g.st === 3).length
    if (waiting && m.attendSpeed(p.id) === 0 && m.target !== p.id) {
      if (p.kind === 'pass' && m.sta(p.id).n === 0) continue
      return h(p.kind === 'desk' ? 'i01' : p.kind === 'pass' ? 'b03' : 't06', p.id)
    }
  }
  // First-visit hints per region.
  if (tut) {
    if (r === 1 && !s.sold[1]) {
      const mint = m.sta('h.mint')
      if (mint.w < 0.3 && !bag.includes(18)) return h('h01', 'h.well')
      if (!m.sta('h.rack').n && !m.sta('h.rack').i[0] && !bag.includes(12)) return h('h02', 'h.mint')
    }
    if (r === 1 && s.sold[1] >= 3 && !s.seen.includes('dockhint')) {
      const crate = vis.find((p) => p.kind === 'ferry')
      if (crate) {
        s.seen.push('dockhint')
        return h('h03', crate.id)
      }
    }
    if (r === 2 && !s.checkins) return h('i01', 'i.desk')
    if (r === 3 && !s.served && m.isOpen('t.bake')) {
      if (!bag.includes(3) && !m.sta('t.griddle').i[0] && !m.sta('t.griddle').n) return h('b01', 't.pond')
      if (m.sta('t.griddle').n && !m.sta('t.build').i[0]) return h('b02', 't.griddle')
    }
    if (r === 4 && !s.sold[4] && !bag.length && !m.sta('n.lamp').n) return h('n01', 'n.cpaper')
    if (r === 5 && !s.sold[5] && !bag.length && !m.sta('f.grill').n) return h('f01', m.sta('f.net').n ? 'f.net' : 'f.grill')
    if (r === 6 && !s.sold[6] && !bag.length && !m.sta('w.oven').n) return h('w01', 'w.wheat')
    if (r === 7 && !s.sold[7] && !bag.length && !m.sta('c.roast').n) return h('c01', 'c.tea1')
  }
  // 守护田园 (1.20.0): before the first wave, how it works.
  if (r === GUARD && !s.guard.d.length && s.guard.wave === 1) return h('g.guard.start')
  // 1.21.0: moles are coming and nothing can reach them; goods for an upgrade are waiting in the shed.
  if (r === GUARD && !m.waveOn && s.guard.wave >= 4 && !s.guard.d.some((b) => guardDef[b.k].onPath || b.k === 'cat')) return h('g.guard.mole')
  if (r === GUARD && !m.waveOn && s.guard.d.every((b) => b.lv === 1) && s.guard.d.some((b) => !m.guardUpWhy(b.i))) return h('g.guard.up', 'g.shed')
  // The town (1.18.0): how to start, a house no road reaches, a first shop.
  if (r === TOWN) {
    const tw = s.town
    if (!tw.road.length && !tw.b.length) return h('g.town.start')
    if (tw.b.some((b) => !m.townWorks(b))) return h('g.town.road')
    if (!tw.b.some((b) => townDef[b.k].shop) && tw.b.length) return h('g.town.shop')
    // 1.19.0: a messy street, sites waiting, an unhappy town.
    if (tw.litter.length >= 6 && !s.hired['z.sweep']) return h('g.town.sweep', 'z.h.sweep')
    if (tw.b.filter((b) => b.p < 1).length >= 2 && !s.hired['z.build']) return h('g.town.build', 'z.h.build')
    if (tw.joy < 45 && tw.b.some((b) => b.n > 0)) return h('g.town.joy')
  }
  // The next purchase.
  const pad = nextPad(m)
  if (pad) {
    const txt = goalText(m, pad)
    if (tut && pad.kind === 'hire' && pad.job === 'v.cash' && s.cash >= padCost(pad)) return h('t09', pad.id)
    if (tut && pad.kind === 'hire' && pad.job === 'v.pick' && s.cash >= padCost(pad)) return h('t10', pad.id)
    if (tut && pad.kind === 'plot' && pad.opens === 'v.duck' && s.cash >= padCost(pad)) return h('t08', pad.id)
    // While saving up, point at something useful to do (1.17.0: not in a scene that already runs itself,
    // where carrying by hand adds little and the goal itself is the better hint).
    if (m.sta(pad.id).paid === 0 && s.cash < padCost(pad) && !m.automated(r)) {
      const ready = vis.find((p) => p.kind === 'make' && m.sta(p.id).n > 0 && bag.length < m.max)
      if (ready && !s.hired[r === 0 ? 'v.stock' : r === 1 ? 'h.stock' : r === 4 ? 'n.stock' : '']) return to(ready.id)
    }
    return txt
  }
  const gate = vis.find((p) => p.kind === 'gate' && !m.regionOpen(p.to))
  if (gate) {
    const next = regions[gate.to]
    if (m.canBuy(gate)) return h('goal.gate', gate.id, { n: Math.max(0, gate.cost - m.sta(gate.id).paid) })
    return h('goal.gatewait', '', { name: t('goal.' + next.goal.stat), n: statOf(s, r), max: next.goal.n })
  }
  const dock = vis.find((p) => p.kind === 'dock' || (p.kind === 'gate' && m.regionOpen(p.to)))
  const nextRegion = regions.find((q) => q.id !== r && m.regionOpen(q.id) && !m.automated(q.id))
  if (dock && nextRegion && m.automated(r)) return h('t12', dock.id)
  if (dock && m.automated(r) && !regions.every((q) => m.regionOpen(q.id))) return h('ui.hint.dock', dock.id)
  const ready = vis.find((p) => p.kind === 'make' && m.sta(p.id).n > 0 && bag.length < m.max)
  if (ready) return to(ready.id)
  void reg
  return h(regions.every((q) => m.regionOpen(q.id)) ? 'ui.done' : 't11')
}
