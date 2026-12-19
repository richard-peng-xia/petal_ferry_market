import { gzipSync, gunzipSync } from 'fflate'
import { fresh, fixSlots, slots, Market, type State, type Tidy } from './game'
import { byId, jobById, machineById, regions, goods, stations, ECON, boatPeriod, price, crateOf, landOf, makerOf, prefixes, shipCosts } from './data'
import colsV8 from './cols-v8.json'
import colsV10 from './cols-v10.json'
import { townDef, freshTown, COLS, ROW1, cellsOf } from './town'
import { guardDef, freshGuard, GCOLS, GROW1, gcells, pathCells } from './guard'

// Every save carries a schema version. Migrations run one step at a time (1 → 2 → 3 …) and
// keep any field they do not recognise, so a newer build never throws progress away.
export const SCHEMA = 16
// Accept only finite, bounded snapshots. No imported text is used as markup.
const integer = (v: unknown, n = 1e9, low = 0): v is number => Number.isSafeInteger(v) && (v as number) >= low && (v as number) <= n
const number = (v: unknown, n = 1e9, low = 0): v is number => Number.isFinite(v) && (v as number) >= low && (v as number) <= n
const vector = (a: unknown, n: number, ok: (x: any) => boolean) => Array.isArray(a) && a.length === n && a.every(ok)
const list = (a: unknown, ok: (x: any) => boolean, max = 5000) => Array.isArray(a) && a.length <= max && a.every(ok)
const str = (v: unknown, n = 40) => typeof v === 'string' && v.length <= n
const pos = (p: any) => !!p && number(p.x, 120) && number(p.y, 20)
export function valid(s: State) {
  try {
    const shape = fresh()
    return (
      s.version === SCHEMA &&
      number(s.at, 1e14) &&
      integer(s.cash) &&
      integer(s.region, regions.length - 1) &&
      pos(s.player) &&
      Object.keys(shape).every((k) => Object.hasOwn(s, k) && typeof s[k as keyof State] === typeof shape[k as keyof State]) &&
      vector(s.up, 3, (x) => integer(x, 8)) &&
      integer(s.fx, 2) &&
      integer(s.pace, 2) &&
      typeof s.shake === 'boolean' &&
      typeof s.labels === 'boolean' &&
      integer(s.toolShow, 2) &&
      list(s.bag, (g) => integer(g, goods.length - 1), 130) &&
      list(s.open, (g) => str(g), 400) &&
      Object.entries(s.st).every(
        ([id, a]) =>
          Object.hasOwn(byId, id) &&
          integer(a.n, 1e9) &&
          number(a.p, 1e6) &&
          number(a.w, 1) &&
          integer(a.t, 3) &&
          number(a.paid, 1e9) &&
          (a.m === undefined || number(a.m, 2 ** 41)) &&
          // (1.20.0: up to 24 slots; the town's landing pile takes 13 goods.)
          list(a.i, (x) => integer(x, 1000), 24),
      ) &&
      !!s.cols &&
      typeof s.cols === 'object' &&
      Object.entries(s.cols).every(([id, a]) => Object.hasOwn(byId, id) && list(a, (x) => integer(x, goods.length - 1), 24)) &&
      Object.entries(s.hired).every(([id, a]) => Object.hasOwn(jobById, id) && vector(a.lv, 3, (x) => integer(x, 3))) &&
      Object.entries(s.hands).every(
        ([id, a]) =>
          Object.hasOwn(jobById, id) &&
          pos(a) &&
          integer(a.ph, 4) &&
          integer(a.cargo, goods.length - 1, -1) &&
          integer(a.qty, 60) &&
          Number.isFinite(a.delay) &&
          [a.from, a.to, a.task].every((x) => typeof x === 'string' && (x === '' || Object.hasOwn(byId, x))),
      ) &&
      Object.entries(s.mach).every(
        ([id, a]) =>
          Object.hasOwn(machineById, id) &&
          integer(a.lv, 2) &&
          Number.isFinite(a.t) &&
          list(a.items, (x) => number(x, 2), 24) &&
          (a.carry === undefined || list(a.carry, (x) => integer(x, goods.length - 1), 24)) &&
          (a.dest === undefined || list(a.dest, (x) => integer(x, 8), 24)),
      ) &&
      !!s.cfg &&
      typeof s.cfg === 'object' &&
      Object.entries(s.cfg).every(
        ([id, a]) =>
          Object.hasOwn(byId, id) &&
          !!a &&
          typeof a === 'object' &&
          (a.accept === undefined || list(a.accept, (x) => integer(x, goods.length - 1), 24)) &&
          (a.target === undefined || (typeof a.target === 'object' && Object.entries(a.target).every(([g, n]) => integer(+g, goods.length - 1) && integer(n, 1000)))),
      ) &&
      !!s.staffCfg &&
      typeof s.staffCfg === 'object' &&
      Object.entries(s.staffCfg).every(
        ([id, a]) =>
          Object.hasOwn(jobById, id) &&
          !!a &&
          typeof a === 'object' &&
          (a.items === undefined || list(a.items, (x) => integer(x, goods.length - 1), 24)) &&
          (a.routes === undefined || list(a.routes, (x) => Array.isArray(x) && x.length === 2 && x.every((id: unknown) => typeof id === 'string' && Object.hasOwn(byId, id)), 40)),
      ) &&
      !!s.beltCfg &&
      typeof s.beltCfg === 'object' &&
      Object.entries(s.beltCfg).every(([id, a]) => Object.hasOwn(machineById, id) && !!a && typeof a === 'object' && (a.items === undefined || list(a.items, (x) => integer(x, goods.length - 1), 12))) &&
      integer(s.mount, 2) &&
      typeof s.ride === 'boolean' &&
      list(s.chests, (x) => str(x), 20) &&
      number(s.picnic, 1e14) &&
      !!s.found &&
      typeof s.found === 'object' &&
      Object.entries(s.found).length <= 12 &&
      Object.values(s.found).every((n) => integer(n, 1e9)) &&
      [s.daynight, s.weather, s.minimap].every((b) => typeof b === 'boolean') &&
      !!s.pet &&
      typeof s.pet === 'object' &&
      Object.entries(s.pet).length <= 200 &&
      Object.entries(s.pet).every(([k, v]) => str(k) && number(v, 1e14)) &&
      list(
        s.guests,
        (g) =>
          integer(g.id) &&
          integer(g.r, regions.length - 1) &&
          pos(g) &&
          integer(g.st, 8) &&
          integer(g.k, 20) &&
          integer(g.it, goods.length - 1, -1) &&
          integer(g.n, 40) &&
          number(g.w, 1e6) &&
          str(g.flow) &&
          Object.hasOwn(byId, g.flow) &&
          (g.room === '' || Object.hasOwn(byId, g.room)) &&
          integer(g.mood, 2) &&
          integer(g.tip, 2) &&
          number(g.sp, 2) &&
          integer(g.want, goods.length - 1, -1),
        400,
      ) &&
      vector(s.spawn, regions.length, (x) => Number.isFinite(x)) &&
      vector(s.sold, regions.length, (x) => integer(x)) &&
      integer(s.guestId) &&
      integer(s.orders) &&
      integer(s.served) &&
      integer(s.washes) &&
      integer(s.checkins) &&
      integer(s.tips) &&
      number(s.rushNext, 1e5) &&
      number(s.rushLeft, 1e3) &&
      number(s.rate, 1e7) &&
      number(s.autoCash, 1e9) &&
      number(s.autoTime, 1e5) &&
      number(s.music, 1) &&
      number(s.sfx, 1) &&
      list(s.seen, (g) => str(g), 100) &&
      number(s.exported, 1e14) &&
      number(s.wind, 10) &&
      !!s.ship &&
      typeof s.ship === 'object' &&
      Object.entries(s.ship).every(
        ([id, v]) =>
          Object.hasOwn(byId, id) &&
          !!v &&
          typeof v === 'object' &&
          Object.values(v as Record<string, any>).every(
            (rule) =>
              !!rule &&
              integer(rule.limit, 99, -1) &&
              (rule.mode === 'auto' || rule.mode === 'manual') &&
              !!rule.split &&
              typeof rule.split === 'object' &&
              Object.entries(rule.split).every(([k, w]) => integer(+k, regions.length - 1) && integer(w, 100)),
          ),
      ) &&
      !!s.boat &&
      integer(s.boat.lv, 2) &&
      Number.isFinite(s.boat.t) &&
      list(s.boat.cargo, (c) => !!c && integer(c.g, goods.length - 1) && integer(c.to, regions.length - 1, -1), 100) &&
      list(s.drops, (a) => pos(a) && integer(a.r, regions.length - 1) && integer(a.cash, 1e6) && number(a.age, 1e4), 1200) &&
      list(s.tidy, (a) => !!a && integer(a.g, goods.length - 1) && integer(a.n, 1e6) && str(a.from) && str(a.to) && integer(a.cash, 1e9), 200) &&
      townOk(s.town) &&
      guardOk(s.guard)
    )
  } catch {
    return false
  }
}
// The town's layout (1.18.0): known kinds on the grid, no two things on one cell, residents within room.
function townOk(t: any) {
  if (!t || typeof t !== 'object' || !integer(t.next, 1e9, 1) || !integer(t.lv, 9, 1)) return false
  if (!list(t.road, (c) => integer(c, COLS * ROW1), 4000)) return false
  // 1.19.0: happiness, wishes, litter, wishes granted, the glow of the last one.
  if (!number(t.joy, 100) || !integer(t.done) || !number(t.boost, 1e4)) return false
  if (!list(t.wish, (w) => !!w && integer(w.g, goods.length - 1) && integer(w.n, 1000, 1) && integer(w.got, w.n) && number(w.t, 1e9), 5)) return false
  if (!list(t.litter, (c) => integer(c, COLS * ROW1), 200)) return false
  const used = new Set<number>(t.road)
  if (used.size !== t.road.length) return false
  return list(
    t.b,
    (b) => {
      if (!b || !integer(b.i, 1e9, 1) || !Object.hasOwn(townDef, b.k) || b.k === 'road' || !integer(b.x, COLS) || !integer(b.y, ROW1) || !integer(b.r, 3) || !integer(b.n, townDef[b.k].home) || !number(b.p, 1)) return false
      for (const c of cellsOf(b)) {
        if (used.has(c)) return false
        used.add(c)
      }
      return b.i < t.next
    },
    2000,
  )
}
// 守护田园's layout and progress (1.20.0): known defenses on free cells off the paths, levels 1–3.
function guardOk(g: any) {
  if (!g || typeof g !== 'object' || !integer(g.next, 1e9, 1) || !integer(g.wave, 1e6, 1) || !integer(g.best, 1e6) || !integer(g.cleared, 1e6) || typeof g.auto !== 'boolean') return false
  const used = new Set<number>()
  return list(
    g.d,
    (d) => {
      if (!d || !integer(d.i, 1e9, 1) || d.i >= g.next || !Object.hasOwn(guardDef, d.k) || !integer(d.x, GCOLS) || !integer(d.y, GROW1) || !integer(d.r, 3) || !integer(d.lv, 3, 1)) return false
      for (const c of gcells(d)) {
        // (A net trap stands on a path, everything else beside one, 1.21.0.)
        if (used.has(c) || pathCells.has(c) !== guardDef[d.k].onPath) return false
        used.add(c)
      }
      return true
    },
    500,
  )
}
// Move saved per-item counts from the slot order they were saved in (`from`) to today's order (`to`),
// by item id, so a reordered or grown list never shifts stock onto the wrong product.
function remap(i: unknown, from: number[], to: number[]) {
  const a = Array.isArray(i) ? i : []
  return to.map((g) => {
    const k = from.indexOf(g)
    const v = k >= 0 ? a[k] : 0
    return Number.isFinite(v) && (v as number) >= 0 ? Math.floor(v as number) : 0
  })
}
// Record the slot order every counted station was saved with, so a later build can remap by item.
export function stampCols(s: State) {
  const cols: Record<string, number[]> = {}
  for (const id of Object.keys(s.st)) {
    const p = byId[id]
    if (p && slots(p).length) cols[id] = slots(p)
  }
  s.cols = cols
  return s
}
// Shelves, crates and landing piles gain products between builds, and a save made earlier keeps
// the shorter slot array. Pad every station's slots to today's item list (keeping the counts that
// were there; by item id when the save recorded its slot order in `cols`, by position otherwise)
// and turn anything that is not a number back into 0. Safe to run on any version.
// Stations, jobs and machines a later build removed (1.11.0 dropped the village dock worker pad, the
// inn clerk pad and the inn clerk when shops were simplified) would make the whole save invalid, and
// the game would start over. Drop every entry whose id this build no longer knows, refund the hire or
// build price where it is known plus anything paid onto a removed pad, and clear references to them.
// Runs on every load, so it refunds once: the entries are gone afterwards.
function prune(o: any) {
  let refund = 0
  const shipCost = (id: string, kind: 'clerk' | 'dock' | 'belt' | 'crane') => {
    const r = prefixes.indexOf(id.split('.')[0])
    const c = r >= 0 ? (shipCosts[kind] as number[])[r] : 0
    return Number.isFinite(c) ? c : 0
  }
  for (const [id, a] of Object.entries(o.st) as [string, any][])
    if (!byId[id]) {
      if (a && number(a.paid, 1e9)) refund += a.paid
      delete o.st[id]
    }
  for (const k of ['cols', 'cfg', 'ship'])
    if (o[k] && typeof o[k] === 'object') for (const id of Object.keys(o[k])) if (!byId[id]) delete o[k][id]
  if (o.hired && typeof o.hired === 'object')
    for (const id of Object.keys(o.hired))
      if (!jobById[id]) {
        if (id.endsWith('.clerk')) refund += shipCost(id, 'clerk')
        else if (id.endsWith('.dock')) refund += shipCost(id, 'dock')
        delete o.hired[id]
      }
  for (const k of ['hands', 'staffCfg'])
    if (o[k] && typeof o[k] === 'object') for (const id of Object.keys(o[k])) if (!jobById[id]) delete o[k][id]
  if (o.mach && typeof o.mach === 'object')
    for (const id of Object.keys(o.mach))
      if (!machineById[id]) {
        if (id.endsWith('.shipbelt')) refund += shipCost(id, 'belt')
        else if (id.endsWith('.crane')) refund += shipCost(id, 'crane')
        delete o.mach[id]
      }
  if (o.beltCfg && typeof o.beltCfg === 'object') for (const id of Object.keys(o.beltCfg)) if (!machineById[id]) delete o.beltCfg[id]
  // Helpers walking to or from a removed station start their round again.
  if (o.hands && typeof o.hands === 'object')
    for (const a of Object.values(o.hands) as any[])
      if (a && typeof a === 'object')
        for (const k of ['from', 'to', 'task']) if (typeof a[k] === 'string' && a[k] !== '' && !byId[a[k]]) a[k] = ''
  // Guests headed for a removed counter or room simply leave.
  if (Array.isArray(o.guests)) o.guests = o.guests.filter((g: any) => g && byId[g.flow] && (!g.room || byId[g.room]))
  if (Array.isArray(o.open)) o.open = o.open.filter((g: unknown) => typeof g === 'string')
  if (refund > 0 && Number.isFinite(o.cash)) o.cash = Math.round(o.cash + refund)
}
// Before 1.21.1 a road cell counted as free when placing, so a road could be laid twice on one cell and a
// building could go on a road. Either made the whole save fail its check. Heal it: one road per cell, and
// a building keeps its spot while the road under it is lifted (its price refunded).
function healTown(o: any) {
  const t = o.town
  if (!t || typeof t !== 'object' || !Array.isArray(t.road) || !Array.isArray(t.b)) return
  const under = new Set<number>()
  for (const b of t.b) if (b && Object.hasOwn(townDef, b.k)) for (const c of cellsOf(b)) under.add(c)
  const seen = new Set<number>()
  let lifted = 0
  t.road = t.road.filter((c: unknown) => {
    if (typeof c !== 'number' || seen.has(c)) return false
    seen.add(c)
    if (under.has(c)) {
      lifted++
      return false
    }
    return true
  })
  if (lifted && Number.isFinite(o.cash)) o.cash = Math.round(o.cash + lifted * townDef.road.cost)
  // Two buildings on one cell (not expected, but never let it cost the whole save): the later one moves
  // out, refunded in full.
  const used = new Set<number>()
  t.b = t.b.filter((b: any) => {
    if (!b || !Object.hasOwn(townDef, b.k)) return true
    const cells = cellsOf(b)
    if (cells.some((c) => used.has(c))) {
      if (Number.isFinite(o.cash)) o.cash = Math.round(o.cash + townDef[b.k].cost)
      return false
    }
    for (const c of cells) used.add(c)
    return true
  })
  if (Number.isInteger(t.next)) for (const b of t.b) if (b && Number.isInteger(b.i) && b.i >= t.next) t.next = b.i + 1
}
export function repair<T>(s: T): T {
  const o = s as any
  if (!o || typeof o !== 'object' || !o.st || typeof o.st !== 'object') return s
  prune(o)
  healTown(o)
  const cols = o.cols && typeof o.cols === 'object' ? o.cols : {}
  for (const [id, a] of Object.entries(o.st) as [string, any][]) {
    const p = byId[id]
    if (!p || !a || typeof a !== 'object') continue
    const was = cols[id]
    a.i = Array.isArray(was) && was.join() !== slots(p).join() ? remap(a.i, was, slots(p)) : fixSlots(p, a.i)
    for (const k of ['n', 'p', 'w', 't', 'paid', 'm'] as const) if (!Number.isFinite(a[k])) a[k] = k === 'w' ? 1 : 0
  }
  if (!Array.isArray(o.tidy)) o.tidy = []
  // Per-scene counters grow with the scenes (1.18.0): pad with zeros, never drop anything.
  for (const k of ['spawn', 'sold']) if (Array.isArray(o[k])) while (o[k].length < regions.length) o[k].push(0)
  for (const k of ['cfg', 'staffCfg', 'beltCfg', 'pet']) if (!o[k] || typeof o[k] !== 'object') o[k] = {}
  stampCols(o)
  return s
}
// Bring every slot array to today's item lists. `cols` in the save says which item each saved slot
// held; a save without that record is read in the order of the oldest snapshot its era shares
// (`fallback`). Stock of an item a station no longer lists goes back to its maker's pile or is refunded,
// and the move is listed in `tidy`. Arrays stay by item id after this, so nothing is misplaced later.
function reconcile(s: any, tidy: Tidy[], fallback: Record<string, number[]>) {
  if (!s.st || typeof s.st !== 'object') return
  const cols: Record<string, number[]> = s.cols && typeof s.cols === 'object' ? { ...s.cols } : {}
  const gone: { id: string; g: number; n: number }[] = []
  for (const [id, a] of Object.entries(s.st) as [string, any][]) {
    const p = byId[id]
    if (!p || !a || typeof a !== 'object') continue
    const was = Array.isArray(cols[id]) ? cols[id] : fallback[id]
    if (!Array.isArray(was)) continue
    cols[id] = was
    const now = slots(p),
      arr = Array.isArray(a.i) ? a.i : []
    was.forEach((g, k) => {
      const n = Number.isFinite(arr[k]) ? Math.floor(arr[k]) : 0
      if (n > 0 && !now.includes(g)) gone.push({ id, g, n })
    })
  }
  s.cols = cols
  repair(s)
  if (!gone.length) return
  const m = new Market(s)
  for (const { id, g, n } of gone) sendHome(m, s, tidy, g, n, id, makerOf(g))
}
// Put n of item g back on its output pile in scene r, or refund it at the base price; records the move.
function sendHome(m: Market, s: any, tidy: Tidy[], g: number, n: number, from: string, r: number) {
  const src = r >= 0 && m.regionOpen(r) ? stations.find((p) => p.r === r && (p.kind === 'make' || p.kind === 'source') && p.item === g && !p.sweep && m.exists(p)) : undefined
  let back = 0
  if (src) {
    const st = m.sta(src.id)
    back = Math.min(n, Math.max(0, src.cap - st.n))
    st.n += back
  }
  const cash = (n - back) * (price[g] || 0)
  s.cash += cash
  if (back) tidy.push({ g, n: back, from, to: src!.id, cash: 0 })
  if (n - back) tidy.push({ g, n: n - back, from, to: '', cash })
}
// Version 1 saves (single map, six linear zones) carry over cash, upgrades and helpers.
function up1(o: any): any {
    if (!integer(o.cash) || !integer(o.zone, 5)) return
    const s: any = fresh()
    s.version = 2
    delete s.exported
    delete s.boat
    s.at = number(o.at, 1e14) ? o.at : Date.now()
    s.cash = o.cash
    const costs = [0, 48, 130, 240, 320, 420],
      fees = [60, 110, 140, 180]
    if (o.zone >= 1) s.open.push('v.duck')
    if (o.zone >= 2) s.open.push('v.berry')
    for (let z = 3; z <= o.zone; z++) s.cash += costs[z]
    const up = Array.isArray(o.up) ? o.up : [0, 0, 0, 0]
    s.up = [Math.min(8, up[0] | 0), Math.min(5, up[1] | 0)]
    const staff = Array.isArray(o.staff) ? o.staff : []
    const map = ['v.cash', 'v.pick', 'v.stock', '']
    staff.forEach((v: number, i: number) => {
      if (!v) return
      const id = map[i]
      if (!id) {
        s.cash += fees[i]
        return
      }
      const p = stations.find((p) => p.kind === 'hire' && p.job === id)!
      s.hired[id] = { lv: [0, 0, 0] }
      s.hands[id] = { x: p.x, y: p.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
    })
    if (s.hired['v.pick'] && s.hired['v.stock'] && s.hired['v.cash']) s.seen.push('auto0')
    s.orders = integer(o.orders) ? o.orders : 0
    s.served = integer(o.burgers) ? o.burgers : 0
    s.washes = integer(o.washes) ? o.washes : 0
    s.sold[0] = s.orders
    s.firstStock = !!o.firstStock
    s.walked = !!o.walked
    for (const k of ['tutorial', 'mute', 'eco', 'large', 'left', 'motion'] as const) if (typeof o[k] === 'boolean') s[k] = o[k]
    s.seen.push('migrated')
    return s
}
const pad = (a: unknown, n: number) => {
  const out = Array.isArray(a) ? a.slice(0, n) : []
  while (out.length < n) out.push(0)
  return out
}
// Version 2 → 3: one shared delivery boat replaces the per-scene ferry machines, scenes can be
// added later (per-scene vectors grow), and station state for removed stations is dropped.
function up2(o: any): any {
  const s: any = { ...o, version: 3 }
  s.exported = number(o.exported, 1e14) ? o.exported : 0
  s.wind = 0
  s.boat = { lv: 0, t: 36, cargo: [] }
  s.mach = { ...(o.mach || {}) }
  for (const id of ['v.ferry', 'h.ferry'])
    if (s.mach[id]) {
      s.boat.lv = Math.max(s.boat.lv, Math.min(2, ((s.mach[id].lv | 0) + 1)))
      delete s.mach[id]
    }
  for (const id of Object.keys(s.mach)) if (!Object.hasOwn(machineById, id)) delete s.mach[id]
  s.st = { ...(o.st || {}) }
  for (const id of Object.keys(s.st)) if (!Object.hasOwn(byId, id)) delete s.st[id]
  s.hired = { ...(o.hired || {}) }
  s.hands = { ...(o.hands || {}) }
  for (const id of Object.keys(s.hired)) if (!Object.hasOwn(jobById, id)) delete s.hired[id]
  for (const id of Object.keys(s.hands)) if (!Object.hasOwn(jobById, id) || !s.hired[id]) delete s.hands[id]
  s.spawn = pad(o.spawn, regions.length)
  s.sold = pad(o.sold, regions.length)
  if (Array.isArray(o.guests)) s.guests = o.guests.filter((g: any) => g && Object.hasOwn(byId, g.flow) && (g.room === '' || Object.hasOwn(byId, g.room)))
  if (integer(o.region) && o.region >= regions.length) s.region = 0
  return s
}
// Version 3 → 4: per-crate shipping choices.
function up3(o: any): any {
  const s: any = { ...o, version: 4 }
  s.ship = o.ship && typeof o.ship === 'object' ? { ...o.ship } : {}
  for (const id of Object.keys(s.ship)) if (!Object.hasOwn(byId, id)) delete s.ship[id]
  s.hired = { ...(o.hired || {}) }
  s.hands = { ...(o.hands || {}) }
  for (const id of Object.keys(s.hired)) if (!Object.hasOwn(jobById, id)) delete s.hired[id]
  for (const id of Object.keys(s.hands)) if (!Object.hasOwn(jobById, id) || !s.hired[id]) delete s.hands[id]
  s.mach = { ...(o.mach || {}) }
  for (const id of Object.keys(s.mach)) if (!Object.hasOwn(machineById, id)) delete s.mach[id]
  s.st = { ...(o.st || {}) }
  for (const id of Object.keys(s.st)) if (!Object.hasOwn(byId, id)) delete s.st[id]
  s.spawn = pad(o.spawn, regions.length)
  s.sold = pad(o.sold, regions.length)
  return s
}
// Version 4 → 5: the economy grew ECON-fold (bigger harvests, batch piles, bulk buyers, costs ×ECON),
// so money converts by the same factor; the harvest tool is a new upgrade; fields gain plant masks.
function up4(o: any): any {
  const s: any = { ...o, version: 5 }
  const K = ECON
  s.cash = Math.round((integer(o.cash) ? o.cash : 0) * K)
  s.rate = number(o.rate, 1e7) ? o.rate * K : 0
  s.autoCash = number(o.autoCash, 1e9) ? o.autoCash * K : 0
  const up = Array.isArray(o.up) ? o.up : [0, 0]
  s.up = [Math.min(8, up[0] | 0), Math.min(5, up[1] | 0), 0]
  s.fx = 1
  s.drops = Array.isArray(o.drops) ? o.drops.map((d: any) => ({ ...d, cash: Math.round((d.cash | 0) * K) })) : []
  s.st = {}
  for (const [id, a] of Object.entries(o.st || {}) as [string, any][]) {
    const p = byId[id]
    if (!p) continue
    const b = { ...a, paid: number(a.paid, 1e9) ? a.paid * K : 0 }
    if (p.kind === 'source' && p.sweep) {
      b.n = Math.min(integer(a.n, 1e9) ? a.n : 0, p.cap)
      b.m = b.n >= 40 ? 2 ** 40 - 1 : 2 ** b.n - 1
    } else b.m = 0
    s.st[id] = b
  }
  if (s.boat && Number.isFinite(s.boat.t)) s.boat = { ...s.boat, t: Math.min(s.boat.t, boatPeriod(s.boat.lv | 0)) }
  s.seen = [...(Array.isArray(o.seen) ? o.seen : []), 'econ5']
  return s
}
// Version 5 → 6: movement/camera/label options, customers' wanted item, cargo bound for a scene,
// and shipping rules with a mode and a destination split instead of a bare per-boat limit.
function up5(o: any): any {
  const s: any = { ...o, version: 6 }
  s.pace = 1
  s.shake = true
  s.labels = false
  s.guests = (Array.isArray(o.guests) ? o.guests : []).map((g: any) => ({ ...g, want: integer(g.want, goods.length - 1, -1) ? g.want : -1 }))
  const cargo = Array.isArray(o.boat?.cargo) ? o.boat.cargo : []
  s.boat = { ...(o.boat || { lv: 0, t: 30 }), cargo: cargo.map((c: any) => (typeof c === 'number' ? { g: c, to: -1 } : c)) }
  s.ship = {}
  for (const [id, rules] of Object.entries(o.ship || {}) as [string, any][]) {
    if (!Object.hasOwn(byId, id) || !rules || typeof rules !== 'object') continue
    s.ship[id] = {}
    for (const [g, v] of Object.entries(rules)) {
      if (typeof v === 'number') s.ship[id][g] = { limit: v === 0 ? 0 : v, mode: 'auto', split: {} }
      else if (v && typeof v === 'object') s.ship[id][g] = v
    }
  }
  return s
}
// Version 6 → 7: slot arrays are padded to the grown item lists (1.5.0 added products to shelves,
// crates and landing piles; a save from before kept the short arrays, which poisoned every delivery:
// the boat never loaded, arrivals vanished and dock workers idled). Then goods stranded where nothing
// can use them (a crate item no open scene wants, a landing pile item no open counter here takes,
// cargo bound for such a scene) go back to their output pile, or become cash at the base price when
// the pile is full or the maker's scene is closed. Each move is recorded in `tidy` for the player.
function up6(o: any): any {
  const s: any = { ...o, version: 7, st: { ...(o.st || {}) }, boat: { ...(o.boat || { lv: 0, t: 30, cargo: [] }) }, tidy: [] }
  const tidy: Tidy[] = []
  // Saves older than the v8 snapshot keep its slot order (the lists only grew until then).
  reconcile(s, tidy, colsV8 as Record<string, number[]>)
  s.boat.cargo = Array.isArray(s.boat.cargo) ? s.boat.cargo.filter((c: any) => c && integer(c.g, goods.length - 1)) : []
  const m = new Market(s)
  const home = (g: number, n: number, from: string, r: number) => sendHome(m, s, tidy, g, n, from, r)
  for (const reg of regions) {
    if (!m.regionOpen(reg.id)) continue
    const crate = crateOf(reg.id),
      cs = m.sta(crate.id)
    for (const [k, g] of crate.items.entries()) {
      if (cs.i[k] > 0 && !m.takers(g, reg.id).length) {
        const n = cs.i[k]
        cs.i[k] = 0
        home(g, n, crate.id, reg.id)
      }
    }
    const land = landOf(reg.id),
      ls = m.sta(land.id)
    for (const [k, g] of land.items.entries()) {
      if (ls.i[k] > 0 && !m.uses(reg.id, g)) {
        const n = ls.i[k]
        ls.i[k] = 0
        home(g, n, land.id, makerOf(g))
      }
    }
  }
  const keep: any[] = [],
    gone = new Map<string, number>()
  for (const c of s.boat.cargo) {
    const to = integer(c.to, regions.length - 1, -1) ? c.to : -1
    if (to >= 0 && m.regionOpen(to) && m.uses(to, c.g)) keep.push({ g: c.g, to })
    else if (to < 0 && m.takers(c.g, -1).length) keep.push({ g: c.g, to: -1 })
    else gone.set(c.g + '>' + to, (gone.get(c.g + '>' + to) || 0) + 1)
  }
  s.boat.cargo = keep
  for (const [key, n] of gone) home(+key.split('>')[0], n, 'boat', makerOf(+key.split('>')[0]))
  s.tidy = tidy
  return s
}
// Version 7 → 8: the harvest tool gains a tier (1.7.0: wooden sickle, iron sickle, long scythe, push
// mower, harvester cart). A bought tool keeps its stats: the old scythe, mower and harvester move up
// one tier number, so nothing the player paid for is lost.
function up7(o: any): any {
  const s: any = { ...o, version: 8 }
  const up = Array.isArray(o.up) ? o.up : [0, 0, 0]
  const tool = integer(up[2], 8) ? up[2] : 0
  s.up = [up[0] | 0, up[1] | 0, tool >= 1 ? tool + 1 : 0]
  return s
}
// Version 8 → 9: shelves gained products (炒茶 at the café and the night stall, 花灯 at the village
// market and the market street, 草本茶 at the seafood stall), which reorders some landing piles. The
// counts of a v8 save are moved to the new slots by item id using the v8 order snapshot, and from now
// on every save records its own slot order (`cols`), so no future change can misplace stock.
function up8(o: any): any {
  const s: any = { ...o, version: 9, st: { ...(o.st || {}) }, tidy: Array.isArray(o.tidy) ? [...o.tidy] : [] }
  reconcile(s, s.tidy, colsV8 as Record<string, number[]>)
  return s
}
// Version 9 → 10: the harvest-tool display option (shown only while harvesting by default).
function up9(o: any): any {
  return { ...o, version: 10, toolShow: 1 }
}
// Version 10 → 11: shops were simplified (each counter sells 3–5 products of its own kind, each product
// is sold in one or two fitting places), so stock of a product a counter no longer lists goes back to
// its output pile or is refunded at the base price, as does crate stock and boat cargo with no
// remaining destination. The move is listed in `tidy`. Logistics choices (cfg, staffCfg, beltCfg)
// start empty, which means: everything flows to wherever it is asked for.
function up10(o: any): any {
  const s: any = { ...o, version: 11, st: { ...(o.st || {}) }, boat: { ...(o.boat || { lv: 0, t: 30, cargo: [] }) }, cfg: {}, staffCfg: {}, beltCfg: {}, tidy: Array.isArray(o.tidy) ? [...o.tidy] : [] }
  const tidy: Tidy[] = s.tidy
  // v9 and v10 saves record their own slot order; the v10 snapshot stands in if it is missing.
  reconcile(s, tidy, colsV10 as Record<string, number[]>)
  const m = new Market(s)
  // Boat cargo bound for a scene that no longer uses the product.
  const keep: any[] = []
  for (const c of Array.isArray(s.boat.cargo) ? s.boat.cargo : []) {
    if (!c || !integer(c.g, goods.length - 1)) continue
    const to = integer(c.to, regions.length - 1, -1) ? c.to : -1
    if ((to >= 0 && m.regionOpen(to) && m.uses(to, c.g)) || (to < 0 && m.takers(c.g, -1).length)) keep.push({ g: c.g, to })
    else sendHome(m, s, tidy, c.g, 1, 'boat', makerOf(c.g))
  }
  s.boat.cargo = keep
  // Crate stock whose product no open scene uses any more.
  for (const reg of regions) {
    if (!m.regionOpen(reg.id)) continue
    const crate = crateOf(reg.id),
      cs = m.sta(crate.id)
    for (const [k, g] of crate.items.entries())
      if (cs.i[k] > 0 && !m.takers(g, reg.id).length) {
        const n = cs.i[k]
        cs.i[k] = 0
        sendHome(m, s, tidy, g, n, crate.id, reg.id)
      }
  }
  return s
}
// Version 11 → 12 (1.12.0, the estate): the village map grew eastwards and gained animals; the only new
// field is when each animal was last petted. New stations start empty; everything else is by id.
function up11(o: any): any {
  return { ...o, version: 12, pet: {} }
}
// Version 12 → 13 (1.13.0): the estate east of the meadow became three parcels of land, bought in turn.
// A save that already opened estate plots gets the parcels they stand on, so nothing disappears. New:
// the travel mount, discoveries (chests opened, last picnic, finds), and the day, weather and minimap
// options (all on).
// Version 13 → 14 (1.18.0, the town): a new scene, so the per-scene counters grow by one (repair pads
// them); the town starts as an empty meadow. Nothing that exists moves.
function up13(o: any): any {
  return { ...o, version: 14, town: freshTown() }
}
// Version 14 → 15 (1.19.0, the town grows): happiness, wishes, litter; what is already built is finished.
function up14(o: any): any {
  const t = o.town && typeof o.town === 'object' ? o.town : freshTown()
  return {
    ...o,
    version: 15,
    town: { ...freshTown(), ...t, b: (Array.isArray(t.b) ? t.b : []).map((b: any) => ({ ...b, p: 1 })), joy: 50, wish: [], litter: [], done: 0, boost: 0 },
  }
}
// Version 15 → 16 (1.20.0, 守护田园): a new scene, so the per-scene counters grow again (repair pads
// them); no defenses yet, the first wave to come.
function up15(o: any): any {
  return { ...o, version: 16, guard: freshGuard() }
}
function up12(o: any): any {
  const s: any = { ...o, version: 13, open: Array.isArray(o.open) ? [...o.open] : [], mount: 0, ride: false, chests: [], picnic: 0, found: {}, daynight: true, weather: true, minimap: true }
  const need = (g: string) => !s.open.includes(g) && s.open.push(g)
  if (['v.cow', 'v.sheep', 'v.farm'].some((g) => s.open.includes(g))) need('v.l1')
  if (['v.sheep', 'v.farm'].some((g) => s.open.includes(g))) need('v.l2')
  return s
}
// Bring any older snapshot up to the current schema, one version at a time.
export function migrate(o: any): State | undefined {
  try {
    let s = o
    if (!s || !integer(s.version, 99, 1)) return
    if (s.version === 1) s = up1(s)
    if (s && s.version === 2) s = up2(s)
    if (s && s.version === 3) s = up3(s)
    if (s && s.version === 4) s = up4(s)
    if (s && s.version === 5) s = up5(s)
    if (s && s.version === 6) s = up6(s)
    if (s && s.version === 7) s = up7(s)
    if (s && s.version === 8) s = up8(s)
    if (s && s.version === 9) s = up9(s)
    if (s && s.version === 10) s = up10(s)
    if (s && s.version === 11) s = up11(s)
    if (s && s.version === 12) s = up12(s)
    if (s && s.version === 13) s = up13(s)
    if (s && s.version === 14) s = up14(s)
    if (s && s.version === 15) s = up15(s)
    if (s) repair(s)
    return s && valid(s) ? s : undefined
  } catch {
    return
  }
}
function crc(a: Uint8Array) {
  let r = -1
  for (const b of a) {
    r ^= b
    for (let j = 0; j < 8; j++) r = (r >>> 1) ^ (r & 1 ? 0xedb88320 : 0)
  }
  return ((r ^ -1) >>> 0).toString(16).padStart(8, '0')
}
export function encode(s: State) {
  stampCols(s)
  const data = gzipSync(new TextEncoder().encode(JSON.stringify(s)))
  return (
    'PFM' + SCHEMA + '.' +
    btoa(Array.from(data, (v) => String.fromCharCode(v)).join(''))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '') +
    '.' +
    crc(data)
  )
}
export function decode(txt: string): State {
  const code = txt.replace(/\s/g, '')
  // The schema number has two digits from 10 on.
  if (code.length > 262144 || !/^PFM\d{1,2}\.[\w-]+\.[a-f0-9]{8}$/.test(code)) throw Error()
  const [head, data, check] = code.split('.')
  const bytes = Uint8Array.from(atob(data.replace(/-/g, '+').replace(/_/g, '/')), (v) => v.charCodeAt(0))
  if (crc(bytes) !== check || bytes.length < 18 || new DataView(bytes.buffer).getUint32(bytes.length - 4, true) > 1048576) throw Error()
  const obj = JSON.parse(new TextDecoder().decode(gunzipSync(bytes, { out: new Uint8Array(1048576) })))
  void head
  if (obj && obj.version === SCHEMA && valid(repair(obj))) return obj
  const s = migrate(obj)
  if (!s) throw Error()
  return s
}
// Can this build load the save (directly or through the migrations)? Works on a copy.
function readable(s: any) {
  try {
    return !!migrate(structuredClone(s))
  } catch {
    return false
  }
}
export const AUTO = 5 // rolling automatic snapshots
export class Archive {
  db?: IDBDatabase
  rev = 0
  conflict = false
  restored = '' // '' | 'previous' | 'auto' | 'backup': where the loaded save came from
  migrated = false
  async init() {
    this.db = await new Promise<IDBDatabase>((ok, no) => {
      const req = indexedDB.open('petal-ferry-v1', 1)
      req.onupgradeneeded = () => req.result.createObjectStore('snapshots')
      req.onerror = req.onblocked = () => no(Error())
      req.onsuccess = () => ok(req.result)
    })
    return this.read()
  }
  private accept(a: any): State | undefined {
    if (!a) return
    if (a.s && a.s.version === SCHEMA && valid(repair(a.s))) return a.s
    const m = migrate(a.s)
    if (m) this.migrated = true
    return m
  }
  // Load order: current, the save before it, the newest valid automatic snapshot, the pre-import backup.
  async read(backup = false) {
    if (!this.db) return
    return new Promise<State | undefined>((ok, no) => {
      const tr = this.db!.transaction('snapshots', 'readonly'),
        db = tr.objectStore('snapshots')
      const cur = db.get(backup ? 'backup' : 'current'),
        old = db.get('previous'),
        pre = db.get('backup'),
        autos = Array.from({ length: AUTO }, (_, k) => db.get('auto' + k))
      tr.oncomplete = () => {
        const a = cur.result
        if (!backup) {
          this.rev = a?.rev || 0
          this.conflict = false
        }
        const now = this.accept(a)
        if (now) return ok(now)
        if (backup) return ok(undefined)
        const prev = this.accept(old.result)
        if (prev) {
          this.restored = 'previous'
          return ok(prev)
        }
        const snaps = autos.map((q) => q.result).filter((x) => x && number(x.at, 1e14))
        snaps.sort((p, q) => q.at - p.at)
        for (const snap of snaps) {
          const s = this.accept(snap)
          if (s) {
            this.restored = 'auto'
            return ok(s)
          }
        }
        const b = this.accept(pre.result)
        if (b) this.restored = 'backup'
        ok(b)
      }
      tr.onabort = no
    })
  }
  // Rolling snapshot: overwrite the oldest of the AUTO slots.
  snapshot(s: State) {
    if (!this.db || this.conflict) return Promise.resolve()
    stampCols(s)
    const snap = structuredClone(s)
    return new Promise<void>((ok) => {
      const tr = this.db!.transaction('snapshots', 'readwrite'),
        db = tr.objectStore('snapshots')
      const meta = db.get('autoMeta')
      meta.onsuccess = () => {
        const k = ((meta.result?.next | 0) + AUTO) % AUTO
        db.put({ at: Date.now(), s: snap }, 'auto' + k)
        db.put({ next: (k + 1) % AUTO }, 'autoMeta')
      }
      tr.oncomplete = () => ok()
      tr.onabort = () => ok()
    })
  }
  // Every stored copy that loads in this build, newest first, for "restore from an automatic backup":
  // the rolling snapshots, the save before the current one, and a save this build could not read when
  // it was replaced ('lost', kept so a fixed build can bring it back).
  async recoverable() {
    if (!this.db) return [] as { key: string; at: number; s: State }[]
    return new Promise<{ key: string; at: number; s: State }[]>((ok) => {
      const tr = this.db!.transaction('snapshots', 'readonly'),
        db = tr.objectStore('snapshots')
      const keys = [...Array.from({ length: AUTO }, (_, k) => 'auto' + k), 'previous', 'lost']
      const got = keys.map((k) => db.get(k))
      tr.oncomplete = () => {
        const out: { key: string; at: number; s: State }[] = []
        got.forEach((q, k) => {
          const raw = q.result
          if (!raw || !raw.s) return
          const at = number(raw.at, 1e14) ? raw.at : number(raw.s.at, 1e14) ? raw.s.at : 0
          let s: State | undefined
          try {
            s = this.accept(structuredClone(raw))
          } catch {
            s = undefined
          }
          if (s) out.push({ key: keys[k], at, s })
        })
        out.sort((p, q) => q.at - p.at)
        ok(out)
      }
      tr.onabort = () => ok([])
    })
  }
  // Timestamps of the stored snapshots, newest first (for the settings page).
  async snapshots() {
    if (!this.db) return [] as number[]
    return new Promise<number[]>((ok) => {
      const tr = this.db!.transaction('snapshots', 'readonly'),
        db = tr.objectStore('snapshots')
      const autos = Array.from({ length: AUTO }, (_, k) => db.get('auto' + k))
      tr.oncomplete = () => ok(autos.map((q) => q.result?.at).filter((x) => number(x, 1e14)).sort((p, q) => q - p))
      tr.onabort = () => ok([])
    })
  }
  write(s: State, backup?: State, reset = false) {
    if (!this.db || this.conflict) return Promise.reject(Error())
    stampCols(s)
    const snap = structuredClone(s),
      before = backup && structuredClone(backup)
    return new Promise<void>((ok, no) => {
      const tr = this.db!.transaction('snapshots', 'readwrite'),
        db = tr.objectStore('snapshots')
      const cur = db.get('current')
      tr.onabort = () => no(Error())
      tr.oncomplete = () => {
        this.rev++
        ok()
      }
      cur.onsuccess = () => {
        const old = cur.result
        if ((old?.rev || 0) !== this.rev) {
          this.conflict = true
          tr.abort()
          return
        }
        if (reset) db.clear()
        else if (old && (valid(old.s) || old.s?.version === 1)) db.put(old, 'previous')
        // A save from an older build is replaced only on the first write after an update: keep it as
        // 'previous' when this build can read it, else aside as 'lost' so it is never silently
        // overwritten. (Same-version saves skip this, so autosaves stay cheap.)
        else if (old && old.s && typeof old.s === 'object' && integer(old.s.version, SCHEMA - 1, 1) && readable(old.s)) db.put(old, 'previous')
        // A same-version save that fails its check is kept aside too (only happens after a bug, so cheap).
        else if (old && old.s && typeof old.s === 'object') {
          const lost = db.get('lost')
          lost.onsuccess = () => {
            if (!lost.result) db.put({ at: number(old.s.at, 1e14) ? old.s.at : Date.now(), s: old.s }, 'lost')
          }
        }
        if (before) db.put({ s: before }, 'backup')
        db.put({ rev: this.rev + 1, s: snap }, 'current')
      }
    })
  }
}
