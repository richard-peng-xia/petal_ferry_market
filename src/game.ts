import { path, blocked, minX, minY, maxY } from './paths'
import { GUARD, PATHS, pathLength, along, guardDef, freshGuard, gwhy, gmiddle, gsize, waveOf, pestDefs, crowGoal, reachOf, powerOf, slowOf, catchesOf, upCost, spentOn, MAXLV, type Guard, type Defense, type Pest, type PestKind, type NetState } from './guard'
import {
  TOWN,
  townDef,
  freshTown,
  why as townWhy,
  linkedRoads,
  linked as townLinked,
  doorOf,
  residents as townResidents,
  levelFor,
  applyLayout,
  roadPath,
  COLS,
  middle as townMiddle,
  homeJoy,
  cellXY,
  shopIds,
  size as townSize,
  type Building,
  type Town,
  occupancy,
  isSquare,
  AREA,
  ROW0,
  ROW1,
} from './town'
import {
  t,
  byId as P,
  stations,
  regions,
  jobs,
  jobById,
  machines,
  machineById,
  price,
  shipTargets,
  crateOf,
  landOf,
  madeIn,
  importsOf,
  listed,
  boatPeriod,
  boatCap,
  importPremium,
  demandWave,
  goods,
  boatUpCost,
  helperWalk,
  helperCarry,
  helperWork,
  jobUpCost,
  machineUpCost,
  prices,
  capacity,
  walkSpeed,
  paceFactor,
  cutRadius,
  cutRate,
  slotPos,
  SLOTS,
  clamp,
  distance,
  maxGuests,
  rushEvery,
  rushLength,
  maxLevel,
  type Point,
  type Station,
  type Job,
  pens,
  ECON,
  spots,
  zones,
  appleTrees,
  findKinds,
  findReward,
  mounts,
  shops,
  linked,
  type FindKind,
} from './data'

// Per-station runtime state. Meaning depends on the station kind:
//  n pile / output count     p progress (work, pay, clean, ship)
//  i slot counts (inputs or shelf slots)   w water or towel   t table/room state   paid cash on a pad
// m: bit mask of grown plant slots in a walkable field (bit i = slot i)
export type Sta = { n: number; p: number; i: number[]; w: number; t: number; paid: number; m: number }
export type Guest = {
  id: number
  r: number
  x: number
  y: number
  st: number // 0 enter 1 browse 2 to queue 3 queue 4 to room/table 5 stay 6 leave 7 to spring 8 soak
  k: number // look
  it: number // item carried
  n: number // amount wanted / carried
  w: number // wait timer
  flow: string // till, desk or pass id
  room: string
  mood: number // 0 calm 1 impatient 2 happy
  tip: number // 0 normal 1 big order 2 generous
  sp: number // speed factor
  want: number // item shown in the thought bubble while browsing (-1 none)
}
export type Hand = {
  x: number
  y: number
  ph: number // 0 idle 1 to pickup 2 to dropoff 3 attending 4 tending
  from: string
  to: string
  cargo: number
  qty: number
  delay: number
  task: string
}
export type Hire = { lv: number[] }
// items: progress of each item on the track (0..1 on the main line; a sorter's items continue 1..2 down a
// spur). carry/dest (sorters only): the item id and the spur index of each tracked item.
export type Mach = { lv: number; items: number[]; t: number; carry?: number[]; dest?: number[] }
// Per-station logistics choices (1.11.0): which products a counter or workshop accepts (undefined = all
// of its list) and a target stock per product (undefined = the station's capacity).
export type StationCfg = { accept?: number[]; target?: Record<string, number> }
// Per-helper choices: only these products (undefined = any), only these routes (undefined = the job's
// own routes plus any uncovered request in the scene).
export type StaffCfg = { items?: number[]; routes?: [string, string][] }
// Per-conveyor choice: only these products ride it (undefined = whatever it can carry).
export type BeltCfg = { items?: number[] }
export type Drop = Point & { r: number; age: number; cash: number }
const zeros = (n: number) => Array<number>(n).fill(0)
// 守护田园 (1.21.0): seconds between waves when they come on their own (自动来波).
export const AUTO_GAP = 15
export type Boat = { lv: number; t: number; cargo: Cargo[] }
export type Cargo = { g: number; to: number } // item on the boat and the scene it is bound for (-1 any)
export type ShipRule = { limit: number; mode: 'auto' | 'manual'; split: Record<string, number> }
// One thing a migration moved or refunded: item g × n taken from station `from`, put on station
// `to` ('' when refunded) for `cash` coins. Shown once on the next launch.
export type Tidy = { g: number; n: number; from: string; to: string; cash: number }
// A town build action that can be undone (1.18.0).
// (1.22.0: undone actions can be redone: `b` and `to` keep what redo needs.)
export type TownAct =
  | { t: 'add'; i: number; cost: number; b?: Building }
  | { t: 'roads'; cells: number[]; cost: number }
  | { t: 'move'; i: number; x: number; y: number; r: number; to?: [number, number, number] }
  | { t: 'del'; b: Building; refund: number }
  | { t: 'unroad'; cells: number[]; refund: number }
// 守护田园's build actions, for undo and redo.
type GuardAct =
  | { t: 'add'; i: number; cost: number; d?: Defense }
  | { t: 'move'; i: number; x: number; y: number; r: number; to?: [number, number, number] }
  | { t: 'del'; d: Defense; refund: number }
  | { t: 'up'; i: number; cash: number; item: number; n: number }
// A plan for 自动连路 (1.22.0): new road cells, the buildings they join up, the ones no way reaches.
export type RoadPlan = { cells: number[]; joins: number[]; fail: number[] }
// A product's name (for notices inside methods where `t` is the town).
const itemName = (g: number) => t(goods[g])
export const fresh = () => ({
  version: 16,
  at: Date.now(),
  cash: 0,
  region: 0,
  player: { x: 6, y: 11.8 },
  bag: [] as number[],
  open: [] as string[],
  st: {} as Record<string, Sta>,
  hired: {} as Record<string, Hire>,
  hands: {} as Record<string, Hand>,
  mach: {} as Record<string, Mach>,
  guests: [] as Guest[],
  spawn: zeros(regions.length),
  guestId: 0,
  drops: [] as Drop[],
  up: [0, 0, 0],
  orders: 0,
  served: 0,
  washes: 0,
  checkins: 0,
  tips: 0,
  sold: zeros(regions.length),
  rushNext: 200,
  rushLeft: 0,
  rate: 0,
  autoCash: 0,
  autoTime: 0,
  firstStock: false,
  walked: false,
  tutorial: true,
  mute: false,
  music: 0.7,
  sfx: 0.9,
  eco: false,
  large: false,
  left: false,
  motion: false,
  seen: [] as string[],
  exported: 0, // last manual backup (ms)
  wind: 0, // wind phase (radians)
  fx: 1, // effects intensity 0 low, 1 normal, 2 high
  pace: 1, // movement speed option 0 slow 1 normal 2 fast
  shake: true, // camera shake on big moments
  labels: false, // names above staff
  toolShow: 1, // harvest tool: 0 always shown, 1 only while harvesting in a field, 2 hidden
  ship: {} as Record<string, Record<string, ShipRule>>, // crate id → item → shipping rule
  boat: { lv: 0, t: 30, cargo: [] as Cargo[] } as Boat,
  tidy: [] as Tidy[], // what the last migration moved or refunded, shown once
  cols: {} as Record<string, number[]>, // slot order (item ids) each counted station was saved with
  cfg: {} as Record<string, StationCfg>, // counters and workshops: accepted products and targets
  staffCfg: {} as Record<string, StaffCfg>, // helpers: product and route assignment
  beltCfg: {} as Record<string, BeltCfg>, // conveyors and sorters: item filter
  pet: {} as Record<string, number>, // animal id → when it was last petted (ms, 1.12.0)
  mount: 0, // 0 on foot, 1 bicycle, 2 pony (1.13.0)
  ride: false, // riding the mount right now
  chests: [] as string[], // hidden chests already opened
  picnic: 0, // last picnic (ms)
  found: {} as Record<string, number>, // finds collected, by kind
  daynight: true, // day and night tint
  weather: true, // light rain now and then (it also waters the herbs)
  minimap: true, // minimap in the corner
  town: freshTown() as Town, // the town the player builds (1.18.0)
  guard: freshGuard() as Guard, // 守护田园: defenses and waves (1.20.0)
})
// A shelf, crate or landing pile saved by an older build can have fewer slots than today's item list.
// Pad with zeros and replace anything that is not a count, so a grown list never poisons the state.
export function fixSlots(p: Station, i: unknown): number[] {
  const n = slots(p).length,
    a = Array.isArray(i) ? i : []
  const out: number[] = []
  for (let k = 0; k < n; k++) {
    const v = a[k]
    out.push(Number.isFinite(v) && (v as number) >= 0 ? Math.floor(v as number) : 0)
  }
  return out
}
export type State = ReturnType<typeof fresh>
export type Notify = (key: string, v?: Record<string, string | number>) => void
export type Effect = (kind: string, pos: Point, item: number, r?: number) => void
// An animal living in a pen (1.12.0): wanders, looks up when the player passes, can be petted.
export type Animal = { id: string; pen: string; kind: 'duck' | 'cow' | 'sheep'; x: number; y: number; tx: number; ty: number; wait: number; face: number; mood: number; shy: number; hop: number }
export const animalKinds: Animal['kind'][] = ['duck', 'cow', 'sheep']
const penById = Object.fromEntries(pens.map((p) => [p.id, p]))
// A small find lying in the grass or fluttering about (1.13.0). Not saved: finds come and go.
export type Find = { id: number; kind: FindKind; sub: number; x: number; y: number; age: number; life: number; vx: number; vy: number; fall: number }
// Day and weather run on the real clock, so they continue while the game is closed. A day lasts 16
// minutes: 0 dawn, 0.25 noon, 0.5 dusk, 0.75 midnight.
export const DAY = 16 * 60
export const dayPhase = (now: number) => (now / 1000 / DAY) % 1
// Light rain for two minutes in about a third of all ten-minute windows, fading in and out over 15 s.
export function rainLevel(now: number) {
  const win = Math.floor(now / 600000),
    h = ((win * 9301 + 49297) % 233280) / 233280,
    into = (now % 600000) / 1000
  if (h >= 0.36 || into < 200 || into > 320) return 0
  return Math.min(1, (into - 200) / 15, (320 - into) / 15)
}
export const uniq = (a: number[]) => [...new Set(a)]
export const slots = (p: Station) => (p.kind === 'make' ? uniq(p.recipe) : p.items)
// Reach of a station: the whole bed for walkable fields, a step in front for everything else.
export const near = (p: Point, q: Point) => distance(p, q) <= ((q as Station).sweep ? 2.3 : 1.24)
export const front = (p: Station): Point => ({ x: p.x, y: p.y + 1.35 })
export const queueSpot = (p: Station, k: number): Point => ({
  x: p.x + p.q.x * 0.78 * k + (p.q.y ? 0 : 0.1),
  y: p.y + 1.35 + p.q.y * 0.78 * k,
})
export const seat = (p: Station): Point => ({ x: p.x - 0.95, y: p.y - 0.45 })
export const inside = (p: Station): Point => ({ x: p.x, y: p.y - 0.95 })
export const padCost = (p: Station) =>
  p.kind === 'hire' ? jobById[p.job].cost : p.kind === 'build' ? machineById[p.machine].cost : p.cost
// Any-of groups that make a region's main chain fully automated.
export const autoRules: string[][][] = [
  [['v.cash', 'v.selfpay'], ['v.stock'], ['v.pick', 'v.belt1']],
  [['h.cash', 'h.selfpay'], ['h.stock'], ['h.herb'], ['h.water', 'h.sprinkler']],
  [['i.recep', 'i.kiosk'], ['i.house'], ['i.wash', 'i.washer'], ['i.paper']],
  [['t.cash', 't.selfpay'], ['t.fry']],
  [['n.cash', 'n.selfpay'], ['n.stock'], ['n.lamp', 'n.belt1']],
  [['f.cash', 'f.selfpay'], ['f.fish', 'f.belt1'], ['f.cook']],
  [['w.cash', 'w.selfpay'], ['w.farm', 'w.belt1'], ['w.baker']],
  [['c.cash', 'c.selfpay'], ['c.pick', 'c.belt1', 'c.cable'], ['c.roast'], ['c.server']],
  // The town (1.18.0): someone brings the shipped goods from the landing pile to the shops.
  [['z.dock', 'z.crane'], ['z.build'], ['z.sweep']],
  // 守护田园 (1.20.0): someone ships the pumpkins.
  [['g.clerk', 'g.shipbelt']],
]
// Wind strength for the windmill village: a slow swell between 0.6× and 1.8×.
export const windFactor = (s: State) => 0.6 + 1.2 * (0.5 + 0.5 * Math.sin(s.wind))
export const rep = (s: State) => s.open.length + Object.keys(s.hired).length + Object.keys(s.mach).length
// Progress made in region r toward the goal that unlocks region r + 1.
export const statOf = (s: State, r: number) => {
  const g = regions[Math.min(r + 1, regions.length - 1)].goal
  return g.stat === 'sold' ? s.sold[r] : g.stat === 'checkins' ? s.checkins : s.served
}
export function settle(s: State) {
  const now = Date.now(),
    elapsed = clamp((now - s.at) / 1000, 0, 28800)
  s.at = Math.max(s.at, now)
  const sum = Math.floor(elapsed * s.rate * 0.6)
  s.cash += sum
  // The delivery boat kept its schedule: run the trips that happened while away.
  if (s.open.includes('r1')) {
    const m = new Market(s),
      trips = Math.min(30, Math.floor(elapsed / boatPeriod(s.boat.lv)))
    for (let i = 0; i < trips; i++) {
      m.logistics(true)
      m.boatTick(true)
      m.logistics(false)
    }
  }
  return sum
}
// Seconds between two carries of the free dock hand that works a landing pile before any dock worker is hired.
export const DOCK_HAND = 4
// Seconds a landing pile may hold goods before the gentle 码头有货待取 nudge appears.
export const LAND_WAIT = 12
type Leg = { tx: number; ty: number; points: Point[] }
export class Market {
  axis = { x: 0, y: 0 }
  vel = { x: 0, y: 0 } // smoothed movement, tiles per second
  cutBudget = 0 // plants the tool may cut right now
  streak = 0 // quick successive pickups
  streakAt = -9
  cuts = 0 // plants cut in the latest step (for the camera shake)
  landWait: number[] = zeros(regions.length) // seconds each landing pile has held goods without emptying
  crateWait: number[] = zeros(regions.length) // seconds goods have waited in each crate with nowhere to go
  private handT: number[] = zeros(regions.length)
  private destCache = new Map<string, { r: number; room: number; score: number }[]>()
  // Seconds each request (station:item) has been open, so helpers serve the longest-waiting first.
  private reqAge = new Map<string, number>()
  private reqTick = 0
  private gapCache = new Map<number, [string, string][]>()
  target = ''
  hold = 0
  interval = 0
  pin = ''
  clock = 0
  warn = 0
  dispatch = 0
  payTick = 0
  notice: Notify = () => {}
  effect: Effect = () => {}
  commit = () => {}
  private legs = new Map<string, Leg>()
  private solidCache = new Map<number, Station[]>()
  private visibleCache = new Map<number, Station[]>()
  private openKey = ''
  private herd = new Map<number, Animal[]>()
  private herdKey = ''
  finds: Find[] = []
  private findsRegion = -1
  private findTimer = 4
  private appleTimer = 10
  private findId = 0
  rest = 0 // seconds the player has sat on the picnic blanket
  private freed = new Set<number>()
  // When each request (station:item) last received a delivery from a helper or machine (1.14.2).
  private fedAt = new Map<string, number>()
  // When this session first saw each helper hired, so a helper hired a moment ago is not called busy.
  private seenHired = new Map<string, number>()
  now = () => Date.now()
  forceRain = false // debug: rain now
  // How hard it rains right now (0 none, 1 full), or 0 with the weather option off.
  rain() {
    return !this.s.weather ? 0 : this.forceRain ? 1 : rainLevel(this.now())
  }
  constructor(public s: State) {
    // (Older saves pass through here during their migration, before they have a town.)
    applyLayout(s.town || freshTown())
    if (s.town) this.linkedNow = this.townLinkedIds()
  }
  get max() {
    return capacity(this.s.up[0])
  }
  get region() {
    return regions[this.s.region]
  }
  get place() {
    return P[this.target] as Station | undefined
  }
  get rushing() {
    return this.s.rushLeft > 0
  }
  resetInput() {
    this.axis.x = this.axis.y = 0
  }
  replace(s: State) {
    this.legs.clear()
    this.s = s
    // (1.22.0: nothing of the save that was loaded before is kept: its roads, its undo and redo, a wave.)
    this.roadCache = null
    this.undoStack = []
    this.redoStack = []
    this.guardUndo = []
    this.guardRedoStack = []
    this.solidCache.clear()
    this.visibleCache.clear()
    this.gapCache.clear()
    this.waveT = -1
    this.pests = []
    this.spawnList = []
    this.dogs.clear()
    this.nets.clear()
    if (s.town) {
      applyLayout(s.town)
      this.linkedNow = this.townLinkedIds()
    }
    this.target = this.pin = ''
    this.hold = this.interval = 0
    this.openKey = ''
    this.landWait = zeros(regions.length)
    this.crateWait = zeros(regions.length)
    this.destCache.clear()
    this.resetInput()
  }
  sta(id: string): Sta {
    const s = this.s
    let a = s.st[id]
    if (!a) {
      const p = P[id]
      a = s.st[id] = { n: 0, p: 0, i: zeros(slots(p).length), w: 1, t: 0, paid: 0, m: 0 }
      if (p.kind === 'source') a.n = Math.min(p.cap, p.sweep ? p.cap : 12)
      if (p.kind === 'source' && p.sweep) a.m = 2 ** Math.min(SLOTS, p.cap) - 1
      if (p.kind === 'bath') a.n = 4
      if (p.kind === 'laundry') a.n = 2
    } else if (a.i.length !== slots(P[id]).length) a.i = fixSlots(P[id], a.i)
    return a
  }
  isOpen(g: string) {
    return !g || this.s.open.includes(g)
  }
  regionOpen(r: number) {
    return r === 0 || this.s.open.includes('r' + r)
  }
  hired(id: string) {
    return !!this.s.hired[id]
  }
  built(id: string) {
    return !!this.s.mach[id]
  }
  private refresh() {
    const key = this.s.open.join('|') + '#' + Object.keys(this.s.hired).join('|') + '#' + Object.keys(this.s.mach).join('|')
    if (key === this.openKey) return
    this.openKey = key
    this.solidCache.clear()
    this.visibleCache.clear()
    this.gapCache.clear()
  }
  // Stations that exist right now in a region.
  visible(r: number) {
    this.refresh()
    let v = this.visibleCache.get(r)
    if (!v) {
      v = stations.filter((p) => p.r === r && this.exists(p))
      this.visibleCache.set(r, v)
    }
    return v
  }
  exists(p: Station) {
    const s = this.s
    if (!this.isOpen(p.group)) return false
    if (p.kind === 'plot') return !s.open.includes(p.opens)
    if (p.kind === 'hire') return !s.hired[p.job] && this.isOpen(jobById[p.job].need)
    if (p.kind === 'build')
      return !s.mach[p.machine] && Object.keys(s.hired).length >= machineById[p.machine].need
    if (p.kind === 'ferry' || p.kind === 'land') return s.open.includes('r1')
    if (p.until && s.open.includes(p.until)) return false
    return true
  }
  solids(r: number) {
    this.refresh()
    let v = this.solidCache.get(r)
    if (!v) {
      v = this.visible(r).filter((p) => !p.flat && (p.kind !== 'deco' || this.s.open.includes(p.id)))
      this.solidCache.set(r, v)
    }
    return v
  }
  get active() {
    return this.visible(this.s.region)
  }
  get atDock() {
    const p = this.place
    return !!p && (p.kind === 'dock' || (p.kind === 'gate' && this.regionOpen(p.to))) && this.hold > 0.2
  }
  // Can this pad be paid for right now?
  canBuy(p: Station) {
    if (p.kind === 'gate') return !this.regionOpen(p.to) && statOf(this.s, p.r) >= regions[p.to].goal.n
    if (p.kind === 'deco') return this.exists(p) && !this.s.open.includes(p.id)
    return ['plot', 'hire', 'build'].includes(p.kind) && this.exists(p)
  }
  attendSpeed(id: string) {
    let v = 0
    if (this.target === id && this.hold > 0.1) v = 1
    for (const j of jobs)
      if (j.at === id && this.s.hired[j.id]) {
        const h = this.s.hands[j.id]
        if (h && h.ph === 3 && distance(h, front(P[id])) < 0.3) v += helperWork(this.s.hired[j.id].lv[2])
      }
    for (const m of machines)
      if (m.at === id && this.s.mach[m.id] && ['selfpay', 'kiosk', 'washer'].includes(m.kind))
        v += 0.55 + 0.22 * this.s.mach[m.id].lv
    return v
  }
  automated(r: number) {
    const s = this.s
    // (The town also needs a keeper in every shop it has built.)
    if (r === TOWN && s.town && s.town.b.some((b) => townDef[b.k].shop && !jobs.some((j) => j.need === townDef[b.k].shop && s.hired[j.id]))) return false
    return autoRules[r].every((any) => any.some((id) => s.hired[id] || s.mach[id]))
  }
  // Purchases -------------------------------------------------------------
  purchase(p: Station) {
    const s = this.s
    if (p.kind === 'plot') {
      s.open.push(p.opens)
      this.notice('plot.done', { name: t(p.key) })
      this.effect('unlock', p, -1, p.r)
      // A new shop opens (1.15.0): a banner and fireworks.
      const shop = shops.find((sh) => sh.plot === p.id)
      if (shop) this.effect('shop', p, shops.indexOf(shop), p.r)
      // A parcel of land (1.13.0): its fence comes down and the camera looks over the new ground.
      const fence = stations.filter((q) => q.until === p.opens)
      if (fence.length) this.effect('land', { x: fence[0].x + 6, y: 9.5 }, -1, p.r)
    } else if (p.kind === 'hire') {
      const j = jobById[p.job]
      s.hired[j.id] = { lv: [0, 0, 0] }
      s.hands[j.id] = { x: p.x, y: p.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
      this.notice('msg.hired', { name: t(j.who) })
      this.effect(Object.keys(s.hired).length === 1 ? 'firsthire' : 'hire', p, -1, p.r)
    } else if (p.kind === 'build') {
      s.mach[p.machine] = { lv: 0, items: [], t: 0 }
      this.notice('msg.built', { name: t(machineById[p.machine].key) })
      this.effect(Object.keys(s.mach).length === 1 ? 'firstmachine' : 'build', p, -1, p.r)
    } else if (p.kind === 'deco') {
      s.open.push(p.id)
      this.notice('msg.deco', { name: t(p.key) })
      this.effect('unlock', p, -1, p.r)
    } else if (p.kind === 'gate') {
      s.open.push('r' + p.to)
      this.notice('msg.region', { name: t(regions[p.to].key) })
      this.effect('region', p, p.to, p.r)
    }
    this.sta(p.id).paid = 0
    this.openKey = ''
    if (!s.seen.includes('auto' + p.r) && this.automated(p.r)) {
      s.seen.push('auto' + p.r)
      this.notice('msg.auto', { name: t(regions[p.r].key) })
      this.effect('auto', p, -1, p.r)
    }
    this.commit()
  }
  // Instant purchase with cash (tap button). Standing on the pad also drains cash gradually.
  buyPad(p: Station) {
    const s = this.s
    if (!this.canBuy(p)) return false
    const st = this.sta(p.id),
      left = padCost(p) - st.paid
    if (left > s.cash) return false
    s.cash -= left
    st.paid += left
    this.purchase(p)
    return true
  }
  upgradePlayer(i: number) {
    const s = this.s,
      cost = prices[i][s.up[i]]
    if (!cost || cost > s.cash) return false
    s.cash -= cost
    s.up[i]++
    this.effect('unlock', s.player, i, s.region)
    this.commit()
    return true
  }
  upgradeHelper(id: string, k: number) {
    const s = this.s,
      h = s.hired[id]
    if (!h || h.lv[k] >= maxLevel) return false
    const cost = jobUpCost(jobById[id], h.lv[k])
    if (cost > s.cash) return false
    s.cash -= cost
    h.lv[k]++
    this.effect('unlock', s.hands[id], -1, jobById[id].r)
    this.commit()
    return true
  }
  upgradeMachine(id: string) {
    const s = this.s,
      m = s.mach[id]
    if (!m || m.lv >= 2) return false
    const cost = machineUpCost(machineById[id], m.lv)
    if (cost > s.cash) return false
    s.cash -= cost
    m.lv++
    this.effect('unlock', P[machineById[id].at || machineById[id].from] || s.player, -1, machineById[id].r)
    this.commit()
    return true
  }
  travel(r: number) {
    const s = this.s
    if (!this.regionOpen(r) || r === s.region) return false
    // Leftovers go back onto their source piles so a stack from one region cannot clog another.
    if (s.bag.length) {
      for (const g of s.bag) {
        const home = this.visible(s.region).find((q) => (q.kind === 'source' || q.kind === 'make') && q.item === g && this.sta(q.id).n < q.cap)
        if (home) this.sta(home.id).n++
      }
      s.bag = []
      this.notice('msg.putback')
    }
    s.region = r
    s.player = { ...regions[r].arrive }
    this.target = this.pin = ''
    this.hold = 0
    this.legs.clear()
    this.commit()
    return true
  }
  // Debug helpers
  unlockAll() {
    const s = this.s
    for (let r = 1; r < regions.length; r++) if (!s.open.includes('r' + r)) s.open.push('r' + r)
    for (const p of stations) if (p.kind === 'plot' && !s.open.includes(p.opens)) s.open.push(p.opens)
    this.openKey = ''
    this.commit()
  }
  giveMachines() {
    const s = this.s
    for (const m of machines) if (!s.mach[m.id]) s.mach[m.id] = { lv: 0, items: [], t: 0 }
    this.openKey = ''
    this.commit()
  }
  spawnMany(n: number) {
    for (let i = 0; i < n; i++) this.spawnGuest(this.s.region, true)
  }
  // Simulation ------------------------------------------------------------
  step(dt: number) {
    const s = this.s,
      q = s.player,
      w = this.region.w
    this.clock += dt
    this.warn -= dt
    this.payTick -= dt
    this.destCache.clear()
    // Gentle control: velocity eases toward the joystick over about three quarters of a second, and
    // glides to a stop the same way, so turns and stops never jolt the camera.
    // Riding (1.13.0) is faster and eases in and out a little more gently.
    const riding = s.ride && s.mount > 0
    const top = walkSpeed(s.up[1]) * paceFactor[s.pace] * (riding ? mounts[s.mount].speed : 1),
      k = Math.min(1, dt * (riding ? 3.5 : 6))
    this.vel.x += (this.axis.x * top - this.vel.x) * k
    this.vel.y += (this.axis.y * top - this.vel.y) * k
    if (Math.abs(this.vel.x) < 0.02) this.vel.x = 0
    if (Math.abs(this.vel.y) < 0.02) this.vel.y = 0
    if (this.axis.x || this.axis.y) s.walked = true
    const solid = this.solids(s.region)
    // A save from before a layout change can stand inside something solid, or past a parcel fence:
    // step out to the nearest free spot, or back to the landing for a fenced-off parcel.
    const wall = solid.filter((p) => p.until)
    if (wall.length && q.x > Math.min(...wall.map((p) => p.x)) - 1.09) {
      q.x = this.region.arrive.x
      q.y = this.region.arrive.y
    } else if (blocked(q.x, q.y, solid)) Object.assign(q, this.freeSpot(q, solid))
    // Helpers and customers saved inside something solid (the layout changed) step out too, once per
    // scene after loading.
    if (!this.freed.has(s.region)) {
      this.freed.add(s.region)
      for (const j of jobs) {
        const h = s.hands[j.id]
        if (j.r === s.region && h && blocked(h.x, h.y, solid)) Object.assign(h, this.freeSpot(h, solid))
      }
      for (const g of s.guests) if (g.r === s.region && blocked(g.x, g.y, solid)) Object.assign(g, this.freeSpot(g, solid))
    }
    const x = clamp(q.x + dt * this.vel.x, minX, w - minX),
      y = clamp(q.y + dt * this.vel.y, minY, maxY)
    if (!blocked(x, q.y, solid)) q.x = x
    else this.vel.x = 0
    if (!blocked(q.x, y, solid)) q.y = y
    else this.vel.y = 0
    this.sweep(dt)
    if (this.pin && P[this.pin] && (P[this.pin].r !== s.region || near(q, P[this.pin]))) this.pin = ''
    let p = this.place
    if (!p || p.r !== s.region || !this.exists(p) || distance(q, p) > 1.36) {
      p = this.active.find((p) => p.kind !== 'scenery' && near(q, p))
      this.target = p?.id || ''
      this.hold = 0
      this.interval = 0.15
    }
    this.hold += dt
    this.interval -= dt
    if (p) {
      this.pads(p, dt)
      this.tend(p, dt)
      if (this.interval <= 0) {
        this.transfer(p)
        this.interval = 0.05
      }
    }
    if (this.streak && this.clock - this.streakAt > 1.2) this.streak = 0
    for (let r = 0; r < regions.length; r++) {
      if (!this.regionOpen(r)) continue
      this.produce(r, dt)
      this.machinesStep(r, dt)
      this.dockHand(r, dt)
      this.guests(r, dt)
    }
    this.boatStep(dt)
    this.waiting(dt)
    this.ageRequests(dt)
    this.animalsStep(dt)
    this.findsStep(dt)
    this.weatherStep(dt)
    s.wind = (s.wind + dt / 30) % (Math.PI * 2)
    this.dispatch -= dt
    for (const j of jobs) if (s.hired[j.id]) this.helper(j, dt)
    if (this.regionOpen(TOWN) && s.town) this.townStep(dt)
    if (this.regionOpen(GUARD) && s.guard) this.guardStep(dt)
    if (this.dispatch <= 0) this.dispatch = 0.2
    for (let i = s.drops.length - 1; i >= 0; i--) {
      const c = s.drops[i]
      c.age += dt
      if (c.r === s.region && c.age > 0.25 && distance(c, q) < 2.6) {
        s.cash += c.cash
        s.drops.splice(i, 1)
        this.effect('cash', c, c.cash, c.r)
      } else if (c.age > 120 && c.r !== s.region) {
        s.cash += c.cash
        s.drops.splice(i, 1)
      }
    }
    // Rush hour: more customers and a small bonus for a short while.
    if (s.rushLeft > 0) s.rushLeft = Math.max(0, s.rushLeft - dt)
    else if (s.orders > 10) {
      s.rushNext -= dt
      if (s.rushNext <= 0) {
        s.rushNext = rushEvery + Math.random() * 90
        s.rushLeft = rushLength
        this.notice('msg.rush')
        this.effect('rush', q, -1, s.region)
      }
    }
    // Rolling automatic income rate for away earnings.
    s.autoTime += dt
    if (s.autoTime >= 10) {
      s.rate = +(s.rate * 0.75 + (s.autoCash / s.autoTime) * 0.25).toFixed(3)
      s.autoCash = 0
      s.autoTime = 0
    }
  }
  // Cut every grown plant within the tool's reach, as fast as the tool allows.
  private sweep(dt: number) {
    const s = this.s,
      q = s.player,
      tool = s.up[2] || 0,
      rad = cutRadius(tool)
    this.cutBudget = Math.min(this.cutBudget + cutRate(tool) * dt, 8)
    this.cuts = 0
    // No harvesting from the saddle (1.13.0).
    if (s.bag.length >= this.max || this.cutBudget < 1 || (s.ride && s.mount > 0)) return
    for (const p of this.active) {
      if (!p.sweep || distance(q, p) > rad + 2.6) continue
      const st = this.sta(p.id)
      if (!st.m) continue
      let want = this.demand(p.item, s.region) - s.bag.filter((g) => g === p.item).length
      for (let i = 0; i < SLOTS && want > 0 && this.cutBudget >= 1 && s.bag.length < this.max; i++) {
        const bit = 2 ** i
        if (!(Math.floor(st.m / bit) % 2)) continue
        const sp = slotPos(p, i)
        if (distance(q, sp) > rad) continue
        st.m -= bit
        st.n = Math.max(0, st.n - 1)
        s.bag.push(p.item)
        want--
        this.cutBudget--
        this.cuts++
        this.bump()
        this.effect('cut', sp, p.item, s.region)
      }
    }
    if (this.cuts >= 20) this.effect('shake', q, this.cuts, s.region)
  }
  // Track how long each landing pile has held goods without emptying, and how long a crate has held
  // goods the boat cannot take anywhere. Both drive the gentle warnings.
  private waiting(dt: number) {
    for (let r = 0; r < regions.length; r++) {
      if (!this.regionOpen(r) || !this.s.open.includes('r1')) continue
      const land = landOf(r),
        total = land ? this.sta(land.id).i.reduce((a, b) => a + b, 0) : 0
      this.landWait[r] = total > 0 ? this.landWait[r] + dt : 0
      const crate = crateOf(r)
      const stuck = !!crate && crate.items.some((g, k) => this.sta(crate.id).i[k] > 0 && !this.destinations(g, r).length)
      this.crateWait[r] = stuck ? this.crateWait[r] + dt : 0
    }
  }
  // Free dock hand: until a dock worker or crane exists, one arrival is carried to a counter every few
  // seconds, so a delivery never stalls at the pier. It is slow on purpose; hiring is the upgrade.
  private dockHand(r: number, dt: number) {
    const s = this.s
    if (!s.open.includes('r1')) return
    const land = landOf(r)
    if (!land || !land.items.length) return
    if (this.dockStaffed(r)) return
    this.handT[r] -= dt
    if (this.handT[r] > 0) return
    this.handT[r] = DOCK_HAND
    for (const [g] of this.landing(r)) {
      const dest = this.taker(r, g)
      if (!dest) continue
      this.takeOne(land, g)
      this.put(dest, g)
      this.effect('hput', dest, g, r)
      this.effect('hand', land, g, r)
      break
    }
  }
  // Requests (1.11.0): every counter, workshop, crate and upkeep station asks for the exact products it
  // is short of. Ages are kept per request so the oldest is served first.
  requests(r: number): { p: Station; g: number; n: number; age: number }[] {
    const out: { p: Station; g: number; n: number; age: number }[] = []
    for (const p of this.visible(r)) {
      if (p.kind === 'land' || p.kind === 'source' && !p.water) continue
      for (const g of this.takesList(p)) {
        const n = this.need(p, g)
        if (n > 0) out.push({ p, g, n, age: this.reqAge.get(p.id + ':' + g) || 0 })
      }
    }
    return out.sort((a, b) => b.age - a.age)
  }
  // The products a station can take at all.
  takesList(p: Station): number[] {
    if (p.kind === 'make') return slots(p)
    if (p.kind === 'shelf' || p.kind === 'ferry' || p.kind === 'bath' || p.kind === 'spring') return p.items
    if (p.kind === 'pass') return [p.item]
    if (p.kind === 'room') return [19]
    if (p.kind === 'source' && p.water) return [18]
    return []
  }
  private ageRequests(dt: number) {
    this.reqTick -= dt
    if (this.reqTick > 0) return
    this.reqTick = 0.5
    for (let r = 0; r < regions.length; r++) {
      if (!this.regionOpen(r)) continue
      for (const p of this.visible(r)) {
        if (p.kind === 'land' || (p.kind === 'source' && !p.water)) continue
        for (const g of this.takesList(p)) {
          const k = p.id + ':' + g
          if (this.need(p, g) > 0) this.reqAge.set(k, (this.reqAge.get(k) || 0) + 0.5)
          else this.reqAge.delete(k)
        }
      }
    }
  }
  // Station choices: accepted products and target stock.
  accepts(p: Station, g: number) {
    const a = this.s.cfg[p.id]?.accept
    return !a || a.includes(g)
  }
  // Stock to keep by default: six batches of each ingredient at a workshop, half a counter (one
  // helper's load), a full pile elsewhere. Small targets keep the boat and the helpers serving every request in turn
  // instead of filling one shelf to the brim while a workshop waits for its last ingredient.
  defaultTarget(p: Station, g: number) {
    if (p.kind === 'make') return Math.min(p.cap, 6 * Math.max(1, p.recipe.filter((z) => z === g).length))
    if (p.kind === 'shelf') return Math.min(p.cap, 20)
    return p.cap
  }
  targetOf(p: Station, g: number) {
    const t = this.s.cfg[p.id]?.target?.[g]
    return Number.isFinite(t) ? Math.min(p.cap, t as number) : this.defaultTarget(p, g)
  }
  setCfg(id: string, patch: StationCfg) {
    const s = this.s,
      next = { ...(s.cfg[id] || {}), ...patch }
    if (next.accept && next.accept.length === this.takesList(P[id]).length) delete next.accept
    if (next.target && !Object.keys(next.target).length) delete next.target
    if (!next.accept && !next.target) delete s.cfg[id]
    else s.cfg[id] = next
    this.invalidate()
    this.commit()
  }
  setStaffCfg(id: string, patch: StaffCfg) {
    const s = this.s,
      next = { ...(s.staffCfg[id] || {}), ...patch }
    if (next.items && !next.items.length) delete next.items
    if (next.routes && !next.routes.length) delete next.routes
    if (!next.items && !next.routes) delete s.staffCfg[id]
    else s.staffCfg[id] = next
    this.commit()
  }
  setBeltCfg(id: string, patch: BeltCfg) {
    const s = this.s,
      next = { ...(s.beltCfg[id] || {}), ...patch }
    if (!next.items) delete s.beltCfg[id]
    else s.beltCfg[id] = next
    this.commit()
  }
  // What a conveyor or sorter can carry: its source's product, or every product of a landing pile.
  beltItems(mc: { from: string; id: string; kind?: string }) {
    const from = P[mc.from]
    const all = from.kind === 'land' ? from.items : from.kind === 'laundry' || mc.kind === 'rail' ? [19] : [from.item]
    const f = this.s.beltCfg[mc.id]?.items
    return f ? all.filter((g) => f.includes(g)) : all
  }
  // Routes nobody hired covers in a scene (supply station → station that takes its product), so idle
  // helpers can fill those requests too. Cached until hires or unlocks change.
  gapRoutes(r: number): [string, string][] {
    this.refresh()
    let v = this.gapCache.get(r)
    if (v) return v
    const covered = new Set<string>()
    for (const j of jobs) if (j.r === r && this.s.hired[j.id]) for (const [a, b] of j.routes) covered.add(a + '>' + b)
    v = []
    const vis = this.visible(r)
    for (const from of vis) {
      if (from.kind !== 'make' && from.kind !== 'source' && from.kind !== 'laundry' && from.kind !== 'land') continue
      if (from.kind === 'source' && from.sweep) continue
      const items = from.kind === 'land' ? from.items : [this.cargoOf(from)]
      for (const to of vis) {
        if (to.id === from.id || !items.some((g) => this.takesList(to).includes(g)) || !linked(from, to)) continue
        if (to.kind === 'ferry' && from.kind === 'land') continue
        if (!covered.has(from.id + '>' + to.id)) v.push([from.id, to.id])
      }
    }
    this.gapCache.set(r, v)
    return v
  }
  // The routes a helper works right now: the player's assignment if any, else the job's own routes.
  jobRoutes(j: Job): [string, string][] {
    const cfg = this.s.staffCfg[j.id]
    return cfg?.routes?.length ? cfg.routes : j.routes
  }
  // Whether helper j would carry item g from station a to station b.
  carries(j: Job, a: string, b: string, g: number) {
    const items = this.s.staffCfg[j.id]?.items
    if (items?.length && !items.includes(g)) return false
    return this.jobRoutes(j).some(([x, y]) => x === a && y === b)
  }
  // Open stations of scene r that make item g.
  makers(r: number, g: number) {
    return this.visible(r).filter((q) => (q.kind === 'make' || q.kind === 'source' || q.kind === 'laundry') && this.cargoOf(q) === g)
  }
  // The hire pad of a job.
  padOf(j: Job) {
    return stations.find((q) => q.kind === 'hire' && q.job === j.id)
  }
  // Why a station is waiting for a product (1.14.2), and who could bring it:
  //   ''           nothing wrong (it has some, or it is on its way, or it is still being made)
  //   ingredient   no open scene makes it
  //   hire         made here (or landed here) but no hired helper or machine carries it: hire `job`
  //   busy         the helper who carries it (`job`) is hired but has not brought any for a while
  //   abroad       made in scene `r`, but nobody there takes it to the crate: hire `job` there
  //   boat         on its way by boat
  //   carrier      nobody at all carries it here (the player has to)
  //   unlock       made by a station that is not bought yet: buy `plot` (in scene `r`) first
  why(p: Station, g: number): { kind: '' | 'ingredient' | 'hire' | 'busy' | 'abroad' | 'boat' | 'carrier' | 'unlock'; job?: Job; r?: number; plot?: Station } {
    const s = this.s
    if (this.need(p, g) <= 0) return { kind: '' }
    const st = this.sta(p.id)
    const have = p.kind === 'make' ? st.i[slots(p).indexOf(g)] : p.kind === 'pass' ? st.n : p.kind === 'shelf' || p.kind === 'ferry' ? st.i[p.items.indexOf(g)] : 1
    if (have > 0) return { kind: '' }
    const r = p.r,
      key = p.id + ':' + g,
      unfed = Math.min(this.reqAge.get(key) || 0, this.clock - (this.fedAt.get(key) ?? -1e9))
    // Hired helpers among `cover`: one already on the way means all is well; none means hire one.
    const verdict = (cover: Job[], belt: boolean) => {
      if (belt) return { kind: '' as const }
      for (const j of cover) if (!s.hired[j.id]) this.seenHired.delete(j.id)
      else if (!this.seenHired.has(j.id)) this.seenHired.set(j.id, this.clock)
      const hired = cover.filter((j) => s.hired[j.id])
      if (!hired.length) {
        if (!cover.length) return { kind: 'carrier' as const }
        const job = cover.find((j) => this.isOpen(j.need)) || cover[0]
        return { kind: 'hire' as const, job }
      }
      if (hired.some((j) => s.hands[j.id]?.ph && s.hands[j.id].to === p.id && s.hands[j.id].cargo === g)) return { kind: '' as const }
      // Busy: hired for a while, and nothing delivered here for a while either.
      const settled = hired.filter((j) => this.clock - (this.seenHired.get(j.id) ?? this.clock) >= 20)
      return !settled.length || unfed < 20 ? { kind: '' as const } : { kind: 'busy' as const, job: settled[0] }
    }
    const jobsHere = (rr: number, pairs: [string, string][]) => jobs.filter((j) => j.r === rr && pairs.some(([a, b]) => this.carries(j, a, b, g)))
    const beltFeeds = (from: string[], to: string) => machines.some((mc) => this.s.mach[mc.id] && from.includes(mc.from) && mc.to.includes(to) && this.beltItems(mc).includes(g))
    const local = this.makers(r, g).filter((q) => q.id !== p.id && linked(q, p))
    if (local.length) {
      // Still being made: nothing to carry yet.
      if (local.every((q) => this.supply(q, g) <= 0)) return { kind: '' }
      return verdict(jobsHere(r, local.map((q) => [q.id, p.id])), beltFeeds(local.map((q) => q.id), p.id))
    }
    const maker = regions.find((reg) => reg.id !== r && this.regionOpen(reg.id) && this.makers(reg.id, g).length)
    if (!maker) {
      // Made by a station whose plot is not bought yet (in an open scene): name the first plot to buy.
      const src = stations.find((q) => (q.kind === 'make' || q.kind === 'source') && q.item === g && this.regionOpen(q.r) && !this.isOpen(q.group))
      let plot = src && stations.find((q) => q.kind === 'plot' && q.opens === src.group)
      for (let k = 0; plot && !this.exists(plot) && k < 6; k++) plot = stations.find((q) => q.kind === 'plot' && q.opens === plot!.group)
      return plot && this.exists(plot) ? { kind: 'unlock', plot, r: plot.r } : { kind: 'ingredient' }
    }
    const land = landOf(r)
    if (land && this.exists(land) && land.items.includes(g) && this.sta(land.id).i[land.items.indexOf(g)] > 0) {
      const crane = machines.some((mc) => mc.r === r && mc.kind === 'crane' && s.mach[mc.id])
      return verdict(jobsHere(r, [[land.id, p.id]]), crane || beltFeeds([land.id], p.id))
    }
    // Not landed yet. On the boat or in the crate abroad: it is coming.
    const crate = crateOf(maker.id)
    if (s.boat.cargo.some((c) => c.g === g && (c.to === r || c.to < 0))) return { kind: 'boat' }
    if (!crate || !crate.items.includes(g)) return { kind: 'boat' }
    if (this.sta(crate.id).i[crate.items.indexOf(g)] > 0) return { kind: 'boat' }
    const there = this.makers(maker.id, g)
    if (there.every((q) => this.supply(q, g) <= 0)) return { kind: 'boat' }
    const cover = jobsHere(maker.id, there.map((q) => [q.id, crate.id]))
    if (beltFeeds(there.map((q) => q.id), crate.id) || cover.some((j) => s.hired[j.id])) return { kind: 'boat' }
    return cover.length ? { kind: 'abroad', job: cover.find((j) => this.isOpen(j.need)) || cover[0], r: maker.id } : { kind: 'boat' }
  }
  // Kept for the panels and tests: the kind of why().
  blocker(p: Station, g: number) {
    return this.why(p, g).kind
  }
  // The line shown above a waiting station, e.g. 缺面包 · 需要雇佣：面包师 ('' when nothing is wrong).
  needText(p: Station, g: number) {
    const w = this.why(p, g),
      item = t(goods[g])
    if (w.kind === 'hire' && w.job) return t('ui.need.hire', { item, job: t(w.job.key) })
    if (w.kind === 'busy' && w.job) return t('ui.need.busy', { item, job: t(w.job.key), name: t(w.job.who) })
    if (w.kind === 'abroad' && w.job) return t('ui.need.abroad', { item, place: t(regions[w.r ?? 0].key), job: t(w.job.key) })
    if (w.kind === 'unlock' && w.plot) return t('ui.need.unlock', { item, place: t(regions[w.plot.r].key), plot: t(w.plot.key) })
    return w.kind ? t('ui.block.' + w.kind, { item }) : ''
  }
  // Whether a scene's landing pile has a hired dock worker or a crane.
  dockStaffed(r: number) {
    const s = this.s
    return jobs.some((j) => j.r === r && j.id.endsWith('.dock') && s.hired[j.id]) || machines.some((mc) => mc.r === r && mc.kind === 'crane' && s.mach[mc.id])
  }
  // An open counter or workshop in scene r with room for item g (the landing pile itself never counts).
  // The counter or workshop in scene r that asks most for imported item g (1.14.2: its accepted
  // products and target stock count, as they do for helpers).
  taker(r: number, g: number) {
    let best: Station | undefined,
      most = 0
    for (const q of this.visible(r)) {
      if (q.kind === 'land' || !importsOf(q).includes(g)) continue
      const n = this.need(q, g)
      if (n > most) [best, most] = [q, n]
    }
    return best
  }
  // Whether any open station in scene r uses item g from abroad.
  uses(r: number, g: number) {
    return this.visible(r).some((q) => q.kind !== 'land' && importsOf(q).includes(g))
  }
  // Open scenes other than `from` with a counter or workshop that uses g at all (room or not).
  takers(g: number, from: number) {
    const out: number[] = []
    for (const reg of regions) if (reg.id !== from && this.regionOpen(reg.id) && this.uses(reg.id, g)) out.push(reg.id)
    return out
  }
  // May this crate accept item g right now: a shipping rule allows it and some open scene uses it.
  canShip(crate: Station, g: number) {
    return crate.items.includes(g) && this.rule(crate.id, g).limit !== 0 && this.takers(g, crate.r).length > 0
  }
  // Pickup streak: quick successive pickups raise the pop pitch and pay a small bonus at milestones.
  private bump() {
    const s = this.s
    this.streak++
    this.streakAt = this.clock
    if (this.streak === 10 || this.streak === 25 || this.streak === 50 || this.streak === 100) {
      const bonus = this.streak * 2
      s.cash += bonus
      this.notice('msg.streak', { n: this.streak, c: bonus })
      this.effect('streak', s.player, bonus, s.region)
    }
  }
  private earn(n: number, p: Point, r: number, byPlayer: boolean) {
    const s = this.s
    if (byPlayer) {
      const k = Math.min(10, Math.max(1, Math.round(n / 25)))
      for (let i = 0; i < k; i++) {
        const share = Math.floor(n / k) + (i < n % k ? 1 : 0)
        s.drops.push({ x: p.x + 0.85 + ((i * 37) % 7) * 0.12 - 0.3, y: p.y + 0.5 + ((i * 53) % 5) * 0.12, r, age: 0, cash: share })
      }
    } else {
      s.cash += n
      s.autoCash += n
      this.effect('cash', p, n, r)
    }
  }
  private pads(p: Station, dt: number) {
    const s = this.s
    if (!['plot', 'hire', 'build', 'deco', 'gate'].includes(p.kind) || this.hold < 0.25 || !this.canBuy(p)) return
    const st = this.sta(p.id),
      cost = padCost(p)
    const left = cost - st.paid
    if (left <= 0) return
    const pay = Math.min(left, s.cash, Math.ceil(Math.max(14, cost * 0.6) * dt))
    if (pay <= 0) return
    s.cash -= pay
    st.paid += pay
    if (this.payTick <= 0) {
      this.payTick = 0.14
      this.effect('pay', s.player, pay, p.r)
    }
    if (st.paid >= cost) this.purchase(p)
  }
  // Timed actions while standing at a station: cleaning, laundry.
  private tend(p: Station, dt: number) {
    const st = this.sta(p.id)
    if ((p.kind === 'table' && st.t === 3) || (p.kind === 'room' && st.t === 2)) {
      st.p += dt / (p.kind === 'room' ? 2.2 : 1.8)
      if (st.p >= 1) {
        st.p = 0
        st.t = 0
        this.s.washes++
        this.effect('ready', p, -1, p.r)
        this.notice('msg.clear')
      }
    }
  }
  // How many more of item g the stations of region r could take right now.
  demand(g: number, r: number) {
    let n = 0
    for (const q of this.visible(r)) {
      if (q.kind === 'source') {
        if (q.water && g === 18 && this.sta(q.id).w < 0.98) n += 2
        continue
      }
      n += this.need(q, g)
    }
    return n
  }
  private takeFrom(bag: number[], g: number) {
    const i = bag.lastIndexOf(g)
    if (i >= 0) bag.splice(i, 1)
    return i >= 0
  }
  private transfer(p: Station) {
    const s = this.s,
      st = this.sta(p.id)
    const take = (g: number) => {
      if (s.bag.length >= this.max) {
        if (this.warn <= 0) {
          this.notice('msg.full')
          this.warn = 8
        }
        return false
      }
      // Only grab what some station in this region can still use, so the stack never clogs.
      if (s.bag.filter((z) => z === g).length >= this.demand(g, p.r)) return false
      s.bag.push(g)
      this.bump()
      this.effect('pick', p, g, p.r)
      return true
    }
    const send = (g: number) => {
      this.takeFrom(s.bag, g)
      this.effect('put', p, g, p.r)
    }
    if (p.kind === 'source' && p.sweep) {
      // Walkable fields are harvested by sweeping through them, not by standing still.
      if (p.water && s.bag.includes(18)) {
        send(18)
        st.w = Math.min(1, st.w + 0.5)
      }
      return
    }
    if (p.kind === 'source') {
      // Pouring is always allowed so a stack of water can never get stuck.
      if (p.water && s.bag.includes(18)) {
        send(18)
        st.w = Math.min(1, st.w + 0.5)
        return
      }
      if (st.n > 0 && take(p.item)) st.n--
    } else if (p.kind === 'make') {
      const ins = slots(p)
      const g = [...s.bag].reverse().find((g) => ins.includes(g) && st.i[ins.indexOf(g)] < p.cap)
      if (g !== undefined) {
        send(g)
        st.i[ins.indexOf(g)]++
      } else if (st.n > 0 && take(p.item)) st.n--
    } else if (p.kind === 'shelf' || p.kind === 'ferry') {
      // A crate only takes goods some open scene can still use, so nothing sits in it with nowhere to go.
      const g = [...s.bag].reverse().find((g) => p.items.includes(g) && st.i[p.items.indexOf(g)] < p.cap && (p.kind === 'shelf' || this.need(p, g) > 0))
      if (g !== undefined) {
        send(g)
        st.i[p.items.indexOf(g)]++
        if (p.kind === 'shelf') s.firstStock = true
      }
    } else if (p.kind === 'pass') {
      if (st.n < p.cap && s.bag.includes(p.item)) {
        send(p.item)
        st.n++
      }
    } else if (p.kind === 'bath' || p.kind === 'spring') {
      const g = p.items[0]
      if (st.n < p.cap && s.bag.includes(g)) {
        send(g)
        st.n++
      }
    } else if (p.kind === 'room') {
      if (!st.w && st.t !== 1 && s.bag.includes(19)) {
        send(19)
        st.w = 1
      }
    } else if (p.kind === 'laundry') {
      if (st.n > 0 && take(19)) st.n--
    } else if (p.kind === 'land') {
      for (const [k, g] of p.items.entries())
        if (st.i[k] > 0 && take(g)) {
          st.i[k]--
          break
        }
    }
  }
  // A batch cooker (1.15.0), e.g. the dumpling steamer: every load of its recipe fills one tier (shown
  // stacking up), and when all tiers are full, or a moment after the last one with nothing more coming,
  // it cooks them all at once and puts out tiers × yield together. The tier count is kept in `m`.
  // The noodle pulling table (1.17.0): it takes one dough (its recipe), then pulls it `pull` times at an
  // even beat, each pull doubling the strands (shown with a rising ×2, ×4 … ×64), and after the last one
  // cuts them into `yield` portions at once. `m` is the number of pulls so far, `p` the time to the next.
  private pullStep(p: Station, st: Sta, r: number, dt: number) {
    const s = this.s
    const boost = machines.find((m) => m.kind === 'boost' && m.at === p.id && s.mach[m.id])
    const each = p.time / (p.pull + 1) / (boost ? 2 + 0.5 * s.mach[boost.id].lv : 1)
    if (st.p > 0) {
      st.p = Math.max(0, st.p - dt)
      if (st.p > 0) return
      if (st.w < 1) {
        // (w marks a dough on the table; m counts the pulls.)
        return
      }
      if ((st.m || 0) < p.pull) {
        st.m = (st.m || 0) + 1
        st.p = each
        this.effect('pull', p, 2 ** st.m, r)
        return
      }
      st.n = Math.min(p.cap, st.n + p.yield)
      st.m = 0
      st.w = 0
      this.effect('batch', p, p.yield, r)
      return
    }
    const ins = slots(p),
      per = ins.map((g) => p.recipe.filter((z) => z === g).length)
    if (st.n + p.yield > p.cap || !ins.every((_, k) => st.i[k] >= per[k])) {
      st.w = 0
      return
    }
    ins.forEach((_, k) => (st.i[k] -= per[k]))
    st.m = 0
    st.w = 1
    st.p = each
    this.effect('tier', p, 0, r)
  }
  private batchWait = new Map<string, number>()
  private sinceRare = new Map<string, number>()
  private batchStep(p: Station, st: Sta, r: number, dt: number) {
    const s = this.s
    const boost = machines.find((m) => m.kind === 'boost' && m.at === p.id && s.mach[m.id])
    const time = p.time / (boost ? 2 + 0.5 * s.mach[boost.id].lv : 1)
    let tiers = st.m || 0
    if (st.p > 0) {
      st.p = Math.max(0, st.p - dt)
      if (!st.p) {
        const made = tiers * p.yield
        st.n = Math.min(p.cap, st.n + made)
        st.m = 0
        this.effect('batch', p, made, r)
        // The kiln's 窑变 (1.15.0): now and then (and at least every seventh firing) a piece comes out with
        // a rare glaze, and a collector buys it on the spot for what two full kilns are worth.
        if (p.rare) {
          const since = (this.sinceRare.get(p.id) || 0) + 1
          const lucky = Math.random() < p.rare || since >= 7
          this.sinceRare.set(p.id, lucky ? 0 : since)
          if (lucky) {
            const bonus = Math.round(price[p.item] * p.batch * p.yield * 2)
            this.earn(bonus, p, r, false)
            if (r === s.region) this.notice('msg.glaze', { n: bonus })
            this.effect('glaze', p, bonus, r)
          }
        }
      }
      return
    }
    const ins = slots(p),
      per = ins.map((g) => p.recipe.filter((z) => z === g).length)
    while (tiers < p.batch && st.n + (tiers + 1) * p.yield <= p.cap && ins.every((_, k) => st.i[k] >= per[k])) {
      ins.forEach((_, k) => (st.i[k] -= per[k]))
      st.m = ++tiers
      this.batchWait.set(p.id, 0)
      this.effect('tier', p, tiers, r)
    }
    if (!tiers) return
    const wait = (this.batchWait.get(p.id) || 0) + dt
    this.batchWait.set(p.id, wait)
    if (tiers >= p.batch || wait > 2.5) {
      st.p = time
      this.effect('steam', p, tiers, r)
    }
  }
  private produce(r: number, dt: number) {
    const s = this.s
    for (const p of this.visible(r)) {
      const st = this.sta(p.id)
      if (p.kind === 'source') {
        if (p.water) {
          const sprinkler = machines.find((m) => m.kind === 'sprinkler' && m.to.includes(p.id) && s.mach[m.id])
          st.w = sprinkler ? Math.min(1, st.w + dt * 0.5) : Math.max(0, st.w - dt / 75)
        }
        if (p.tide) {
          // The catch arrives in bursts with the tide, whether or not the basket is empty.
          st.p += dt
          if (st.p >= p.tide) {
            st.p -= p.tide
            st.n = Math.min(p.cap, st.n + p.burst)
            this.effect('tide', p, p.item, r)
          }
        } else if (p.sweep) {
          if (st.n < p.cap) {
            st.p += dt * (p.water && st.w < 0.2 ? 0.3 : 1)
            while (st.p >= p.time && st.n < p.cap) {
              st.p -= p.time
              for (let k = 0; k < p.yield && st.n < p.cap; k++) {
                // Regrow the lowest cut slot.
                for (let i = 0; i < SLOTS; i++) {
                  const bit = 2 ** i
                  if (Math.floor(st.m / bit) % 2) continue
                  st.m += bit
                  st.n++
                  break
                }
              }
            }
          } else st.p = 0
        } else if (st.n < p.cap) {
          st.p += dt * (p.water && st.w < 0.2 ? 0.3 : 1)
          if (st.p >= p.time) {
            st.p -= p.time
            st.n = Math.min(p.cap, st.n + p.yield)
          }
        } else st.p = 0
      } else if (p.kind === 'make' && p.pull) {
        this.pullStep(p, st, r, dt)
      } else if (p.kind === 'make' && p.batch) {
        this.batchStep(p, st, r, dt)
      } else if (p.kind === 'make') {
        const boost = machines.find((m) => m.kind === 'boost' && m.at === p.id && s.mach[m.id])
        const time = p.time / (boost ? 2 + 0.5 * s.mach[boost.id].lv : 1) / (p.wind ? windFactor(s) : 1)
        if (st.p > 0) {
          st.p = Math.max(0, st.p - dt)
          if (!st.p) {
            st.n = Math.min(p.cap, st.n + (p.yield || 1))
            this.effect('ready', p, p.item, r)
          }
        }
        const ins = slots(p)
        if (!st.p && st.n + (p.yield || 1) <= p.cap && ins.every((g, k) => st.i[k] >= p.recipe.filter((z) => z === g).length)) {
          ins.forEach((g, k) => (st.i[k] -= p.recipe.filter((z) => z === g).length))
          st.p = time
        }
      } else if (p.kind === 'laundry') {
        const v = this.attendSpeed(p.id)
        if (v > 0 && st.n < p.cap) {
          st.p += (dt * v) / p.time
          if (st.p >= 1) {
            st.p = 0
            st.n++
            this.effect('ready', p, 19, r)
          }
        }
      }
    }
  }
  // Delivery boat -----------------------------------------------------------
  private boatStep(dt: number) {
    const s = this.s
    if (!s.open.includes('r1')) return
    s.boat.t -= dt
    if (s.boat.t <= 0) {
      s.boat.t = boatPeriod(s.boat.lv)
      this.boatTick()
    }
  }
  // Shipments of the last five minutes, for the logistics screen: time, from, to, item, count.
  shipments: { t: number; from: number; to: number; g: number; n: number }[] = []
  // Where a station's product goes and how it gets there: local takers (by belt, helper or you) and export scenes (by boat).
  routesOf(p: Station): { local: { name: string; via: string }[]; abroad: number[] } {
    const s = this.s,
      g = p.kind === 'ferry' ? -1 : p.item
    const local: { name: string; via: string }[] = []
    if (g >= 0 && (p.kind === 'make' || p.kind === 'source')) {
      for (const q of this.visible(p.r)) {
        if (q.id === p.id) continue
        const takes = q.kind === 'make' ? slots(q).includes(g) : q.kind === 'shelf' || q.kind === 'ferry' ? q.items.includes(g) : q.kind === 'pass' ? q.item === g : false
        if (!takes) continue
        const belt = machines.find((mc) => mc.from === p.id && mc.to.includes(q.id) && s.mach[mc.id])
        const helper = jobs.some((j) => s.hired[j.id] && j.routes.some(([a, b]) => a === p.id && b === q.id))
        local.push({ name: q.kind === 'ferry' ? t('s.crate') : t(q.key), via: belt ? (belt.kind === 'cable' ? 'ui.via.cable' : 'ui.via.belt') : helper ? 'ui.via.staff' : 'ui.via.you' })
      }
    }
    const crate = crateOf(p.r)
    const abroad: number[] = []
    const items = p.kind === 'ferry' ? p.items : crate && g >= 0 && crate.items.includes(g) ? [g] : []
    for (const item of items) for (const q of shipTargets(item, p.r)) if (this.regionOpen(q.r) && this.isOpen(q.group) && !abroad.includes(q.r)) abroad.push(q.r)
    return { local, abroad }
  }
  // How arrivals leave a scene's landing pile: by crane, by the dock worker, or by the free dock hand's cart.
  landVia(r: number) {
    const s = this.s
    if (machines.some((mc) => mc.r === r && mc.kind === 'crane' && s.mach[mc.id])) return 'ui.via.crane'
    if (jobs.some((j) => j.r === r && j.id.endsWith('.dock') && s.hired[j.id])) return 'ui.via.staff'
    return 'ui.via.cart'
  }
  // Where the goods on a landing pile go (or, when it is empty, where its imports would go): counter names.
  landRoutes(r: number): string[] {
    const land = landOf(r)
    if (!land) return []
    const items = this.landing(r).map(([g]) => g)
    const out: string[] = []
    for (const g of items.length ? items : land.items) {
      const q = this.visible(r).find((q) => q.kind !== 'land' && importsOf(q).includes(g))
      if (q && !out.includes(t(q.key))) out.push(t(q.key))
    }
    return out
  }
  // Where an item from one scene can go: open scenes with an open counter or workshop that imports it,
  // scored by free room, the scene's import price and its current demand swell. Room is what those
  // counters can still take, less what already waits on the landing pile or on the boat, and never
  // more than the landing pile can hold: that is each destination's stock limit for the product.
  destinations(g: number, from: number) {
    const key = g + '@' + from
    const hit = this.destCache.get(key)
    if (hit) return hit
    const out: { r: number; room: number; score: number }[] = []
    for (const reg of regions) {
      if (reg.id === from || !this.regionOpen(reg.id)) continue
      const land = landOf(reg.id)
      if (!land || !land.items.includes(g)) continue
      let need = 0
      for (const q of this.visible(reg.id)) if (q.kind !== 'land' && importsOf(q).includes(g)) need += this.need(q, g)
      if (need <= 0) continue
      const piled = this.sta(land.id).i[land.items.indexOf(g)],
        afloat = this.s.boat.cargo.filter((c) => c.g === g && c.to === reg.id).length
      const room = Math.min(need - piled - afloat, land.cap - piled - afloat)
      if (room <= 0) continue
      out.push({ r: reg.id, room, score: room * importPremium[reg.id] * demandWave(reg.id) })
    }
    out.sort((a, b) => b.score - a.score)
    this.destCache.set(key, out)
    return out
  }
  // Forget the per-step destination cache after state was changed outside of step().
  invalidate() {
    this.destCache.clear()
  }
  // 守护田园 (1.20.0) -----------------------------------------------------------------------------------
  // Defenses are placed like the town's buildings (same build mode, same undo); a wave starts with
  // 下一波 and runs only while the player is in the scene (leaving ends it, nothing lost). 1.21.0: with
  // 自动来波 on, waves come on their own every AUTO_GAP seconds and run even while the player is elsewhere.
  private guardUndo: GuardAct[] = []
  private guardRedoStack: GuardAct[] = []
  // (A new action forgets what was undone, 1.22.0.)
  private guardAct(a: GuardAct, redoing = false) {
    this.guardUndo.push(a)
    if (this.guardUndo.length > 30) this.guardUndo.shift()
    if (!redoing) this.guardRedoStack = []
  }
  nets = new Map<number, NetState>()
  autoIn = AUTO_GAP // seconds until the next wave comes on its own (自动来波)
  lastUp = -1 // the defense upgraded last (for its banner)
  pests: Pest[] = []
  private pestId = 0
  private spawnList: { k: PestKind; path: number; at: number }[] = []
  waveT = -1 // seconds into the running wave, -1 when none
  waveScared = 0
  waveLost = 0
  waveTotal = 0
  dogs = new Map<number, { x: number; y: number; target: number; k: string }>() // watchdogs and cats (1.21.0) out of their homes
  guardCan(k: string, x: number, y: number, r: number, ignore = -1) {
    return gwhy(this.s.guard, k, x, y, r, ignore)
  }
  guardBuild(k: string, x: number, y: number, r: number) {
    const d = guardDef[k]
    if (!d || this.guardCan(k, x, y, r) || this.s.cash < d.cost) return false
    this.s.cash -= d.cost
    const b: Defense = { i: this.s.guard.next++, k, x, y, r: d.turn ? r % 4 : 0, lv: 1 }
    this.s.guard.d.push(b)
    this.guardAct({ t: 'add', i: b.i, cost: d.cost })
    this.commit()
    this.effect('built', { x: gmiddle(b).x, y: b.y + gsize(d, b.r)[1] }, b.i, GUARD)
    return true
  }
  guardMove(i: number, x: number, y: number, r: number) {
    const b = this.s.guard.d.find((q) => q.i === i)
    if (!b) return false
    const turn = guardDef[b.k].turn ? r % 4 : 0
    if (this.guardCan(b.k, x, y, turn, i)) return false
    this.guardAct({ t: 'move', i, x: b.x, y: b.y, r: b.r })
    ;[b.x, b.y, b.r] = [x, y, turn]
    this.dogs.delete(i)
    this.commit()
    this.effect('built', { x: gmiddle(b).x, y: b.y + gsize(guardDef[b.k], b.r)[1] }, b.i, GUARD)
    return true
  }
  // Sell a defense for 80 % of what it cost (with its upgrades, 1.21.0).
  guardRemove(i: number) {
    const k = this.s.guard.d.findIndex((q) => q.i === i)
    if (k < 0) return false
    const b = this.s.guard.d[k]
    const refund = this.guardRefund(b)
    this.s.guard.d.splice(k, 1)
    this.dogs.delete(i)
    this.s.cash += refund
    this.guardAct({ t: 'del', d: { ...b }, refund })
    this.commit()
    this.effect('razed', { x: gmiddle(b).x, y: b.y + 1 }, refund, GUARD)
    return true
  }
  guardRefund(b: Defense) {
    return Math.round(spentOn(guardDef[b.k], b.lv) * 0.8)
  }
  // The supply shed's stock of an upgrade good (1.21.0).
  shedHas(item: number) {
    const p = P['g.shed'],
      k = p.items.indexOf(item)
    return k < 0 ? 0 : this.sta('g.shed').i[k] || 0
  }
  private shedTake(item: number, n: number) {
    const k = P['g.shed'].items.indexOf(item)
    if (k >= 0) this.sta('g.shed').i[k] = Math.max(0, (this.sta('g.shed').i[k] || 0) - n)
  }
  // Why a defense cannot go up a level ('' when it can): at the top already, coins, or goods.
  guardUpWhy(i: number): '' | 'max' | 'cash' | 'goods' {
    const b = this.s.guard.d.find((q) => q.i === i)
    if (!b || b.lv >= MAXLV) return 'max'
    const c = upCost(guardDef[b.k], b.lv + 1)
    if (this.s.cash < c.cash) return 'cash'
    if (c.n && this.shedHas(c.item) < c.n) return 'goods'
    return ''
  }
  guardUpgrade(i: number) {
    const b = this.s.guard.d.find((q) => q.i === i)
    if (!b || this.guardUpWhy(i)) return false
    const c = upCost(guardDef[b.k], b.lv + 1)
    this.s.cash -= c.cash
    if (c.n) this.shedTake(c.item, c.n)
    b.lv++
    this.lastUp = i
    this.guardAct({ t: 'up', i, cash: c.cash, item: c.item, n: c.n })
    this.nets.delete(i)
    this.commit()
    this.effect('upgraded', { x: gmiddle(b).x, y: b.y + gsize(guardDef[b.k], b.r)[1] }, b.lv, GUARD)
    return true
  }
  // 自动来波 on or off. Turned on between waves, the next one comes after the usual pause.
  setAutoWave(on: boolean) {
    this.s.guard.auto = on
    if (on && this.waveT < 0) this.autoIn = AUTO_GAP
    this.commit()
  }
  get guardCanUndo() {
    return this.guardUndo.length > 0
  }
  guardBack() {
    const a = this.guardUndo.pop()
    if (!a) return false
    const g = this.s.guard
    if (a.t === 'add') {
      const k = g.d.findIndex((q) => q.i === a.i)
      if (k >= 0) {
        a.d = { ...g.d[k] }
        g.d.splice(k, 1)
        this.dogs.delete(a.i)
        this.s.cash += a.cost
      }
    } else if (a.t === 'move') {
      const b = g.d.find((q) => q.i === a.i)
      if (b && !this.guardCan(b.k, a.x, a.y, a.r, b.i)) {
        a.to = [b.x, b.y, b.r]
        ;[b.x, b.y, b.r] = [a.x, a.y, a.r]
        this.dogs.delete(a.i)
      }
    } else if (a.t === 'up') {
      // (An upgrade taken back gives back its coins and its goods.)
      const b = g.d.find((q) => q.i === a.i)
      if (b && b.lv > 1) {
        b.lv--
        this.s.cash += a.cash
        const k = P['g.shed'].items.indexOf(a.item)
        if (a.n && k >= 0) this.sta('g.shed').i[k] = (this.sta('g.shed').i[k] || 0) + a.n
        this.nets.delete(a.i)
      }
    } else {
      if (this.s.cash < a.refund || this.guardCan(a.d.k, a.d.x, a.d.y, a.d.r)) {
        this.guardUndo.push(a)
        return false
      }
      this.s.cash -= a.refund
      g.d.push({ ...a.d })
    }
    this.guardRedoStack.push(a)
    this.commit()
    this.effect('undo', this.s.player, -1, GUARD)
    return true
  }
  get guardCanRedo() {
    return this.guardRedoStack.length > 0
  }
  // Do again what was last undone (1.22.0); refused, and kept, when it no longer fits or is too dear.
  guardRedo() {
    const a = this.guardRedoStack.pop()
    if (!a) return false
    const g = this.s.guard
    let ok = false
    if (a.t === 'add' && a.d) {
      ok = !this.guardCan(a.d.k, a.d.x, a.d.y, a.d.r) && this.s.cash >= a.cost
      if (ok) {
        this.s.cash -= a.cost
        g.d.push({ ...a.d })
        this.guardAct({ t: 'add', i: a.d.i, cost: a.cost }, true)
      }
    } else if (a.t === 'move' && a.to) {
      const b = g.d.find((q) => q.i === a.i)
      ok = !!b && !this.guardCan(b.k, a.to[0], a.to[1], a.to[2], b.i)
      if (ok && b) {
        this.guardAct({ t: 'move', i: b.i, x: b.x, y: b.y, r: b.r }, true)
        ;[b.x, b.y, b.r] = a.to
        this.dogs.delete(b.i)
      }
    } else if (a.t === 'up') {
      const b = g.d.find((q) => q.i === a.i)
      ok = !!b && b.lv < MAXLV && this.s.cash >= a.cash && (!a.n || this.shedHas(a.item) >= a.n)
      if (ok && b) {
        this.s.cash -= a.cash
        if (a.n) this.shedTake(a.item, a.n)
        b.lv++
        this.guardAct({ ...a }, true)
      }
    } else if (a.t === 'del') {
      const k = g.d.findIndex((q) => q.i === a.d.i)
      ok = k >= 0
      if (ok) {
        const refund = this.guardRefund(g.d[k])
        this.guardAct({ t: 'del', d: { ...g.d[k] }, refund }, true)
        g.d.splice(k, 1)
        this.dogs.delete(a.d.i)
        this.s.cash += refund
      }
    }
    if (!ok) {
      this.guardRedoStack.push(a)
      return false
    }
    this.commit()
    this.effect('undo', this.s.player, -1, GUARD)
    return true
  }
  // Start the next wave (when none is running and the player is in the scene).
  startWave(auto = false) {
    const g = this.s.guard
    if (this.waveT >= 0 || (this.s.region !== GUARD && !auto)) return false
    this.nets.clear()
    this.autoIn = AUTO_GAP
    this.spawnList = waveOf(g.wave)
    // (Stragglers from the last wave still running off just carry on.)
    this.pests = this.pests.filter((p) => p.st !== 'go')
    this.waveT = 0
    this.waveScared = this.waveLost = 0
    this.waveTotal = this.spawnList.length
    this.effect('wave', { x: 8, y: 9 }, g.wave, GUARD)
    if (this.s.region === GUARD) this.notice('msg.wave', { n: g.wave })
    return true
  }
  get waveOn() {
    return this.waveT >= 0
  }
  // The wave: pests come in on their paths (crows fly straight), defenses in reach frighten them (the
  // sprinkler and the wind chime also slow them), watchdogs and cats run at one; a frightened pest runs
  // back off the map and drops coins; one that reaches the field takes a pumpkin. When all have come and
  // gone, the wave ends. (1.21.0: field mice, moles under the path that only cats and net traps reach,
  // levels, and waves that come on their own and run while the player is elsewhere.)
  private guardStep(dt: number) {
    const s = this.s,
      g = s.guard,
      here = s.region === GUARD
    if (this.waveT < 0) {
      // (After the wave, the last ones still running off finish their run and go.)
      if (this.pests.length) {
        if (!here) this.pests = []
        for (const p of this.pests) {
          p.hop += dt
          this.runOff(p, dt)
        }
        this.pests = this.pests.filter((p) => p.st !== 'away')
      }
      // 自动来波: after a pause the next wave comes on its own, whether the player is here or not.
      if (g.auto) {
        this.autoIn -= dt
        if (this.autoIn <= 0) this.startWave(true)
      }
      return
    }
    if (!here && !g.auto) {
      // (Leaving the scene ends the wave quietly: nothing gained, nothing lost.)
      this.waveT = -1
      this.pests = []
      this.spawnList = []
      this.dogs.clear()
      this.nets.clear()
      return
    }
    this.waveT += dt
    while (this.spawnList.length && this.spawnList[0].at <= this.waveT) {
      const q = this.spawnList.shift()!
      const p0 = PATHS[q.path][0]
      this.pests.push({ id: ++this.pestId, k: q.k, path: q.path, d: 0, x: p0.x, y: p0.y + (Math.random() - 0.5) * 0.4, f: 0, slow: 0, st: 'go', vx: 0, vy: 0, hop: Math.random() * 6 })
    }
    const field = this.sta('g.field')
    // A used-up net trap is set again after a few seconds.
    for (const [i, n] of this.nets)
      if (n.left <= 0 && (n.reset -= dt) <= 0) {
        const b = g.d.find((q) => q.i === i)
        n.left = b ? catchesOf(guardDef[b.k], b.lv) : 0
        if (b) this.effect('netset', { x: gmiddle(b).x, y: b.y + 1 }, b.i, GUARD)
      }
    for (const p of this.pests) {
      const pd = pestDefs[p.k]
      p.hop += dt
      if (p.st === 'go') {
        // Defenses in reach.
        p.slow = 0
        for (const b of g.d) {
          const d = guardDef[b.k]
          if (d.chase || !d.hits.includes(p.k)) continue
          const m = gmiddle(b)
          const e = Math.hypot(m.x - p.x, m.y - p.y)
          if (e > reachOf(d, b.lv)) continue
          if (d.onPath) {
            // A net trap catches the first few to cross it (then it needs resetting): caught, then let go
            // with a fright, as if frightened off.
            let n = this.nets.get(b.i)
            if (!n) this.nets.set(b.i, (n = { left: catchesOf(d, b.lv), reset: 0 }))
            if (n.left > 0) {
              n.left--
              if (!n.left) n.reset = 6
              p.f = pd.fright
              this.effect('netted', { x: p.x, y: p.y }, b.i, GUARD)
            }
            continue
          }
          p.f += powerOf(d, b.lv) * dt
          p.slow = Math.max(p.slow, slowOf(d, b.lv))
        }
        const v = pd.speed * (1 - p.slow) * dt
        if (pd.fly) {
          const goal = crowGoal(p.path)
          const dist = Math.hypot(goal.x - p.x, goal.y - p.y)
          if (dist < 0.3) this.pestArrives(p, field)
          else {
            p.x += ((goal.x - p.x) / dist) * v
            p.y += ((goal.y - p.y) / dist) * v
          }
        } else {
          p.d += v
          const pts = PATHS[p.path]
          if (p.d >= pathLength(pts)) this.pestArrives(p, field)
          else Object.assign(p, along(pts, p.d))
        }
        if (p.st === 'go' && p.f >= pd.fright) {
          p.st = 'flee'
          this.waveScared++
          s.cash += pd.coin
          this.effect('scared', { x: p.x, y: p.y }, pd.coin, GUARD)
          p.vx = -3.2
          p.vy = (Math.random() - 0.5) * 0.8
        }
      } else this.runOff(p, dt)
    }
    // Watchdogs and cats: each runs at the nearest pest it can catch within its reach (from home), and
    // frightens it hard; then it trots home.
    for (const b of g.d) {
      const d = guardDef[b.k]
      if (!d.chase) continue
      const home = gmiddle(b),
        reach = reachOf(d, b.lv)
      let dog = this.dogs.get(b.i)
      if (!dog) this.dogs.set(b.i, (dog = { x: home.x, y: home.y + 1, target: -1, k: b.k }))
      let best: Pest | undefined,
        bd = 1e9
      for (const p of this.pests) {
        if (p.st !== 'go' || !d.hits.includes(p.k)) continue
        const e = Math.hypot(p.x - home.x, p.y - home.y)
        if (e < reach && e < bd) [best, bd] = [p, e]
      }
      const to = best || { x: home.x, y: home.y + 1 }
      dog.target = best ? best.id : -1
      const e = Math.hypot(to.x - dog.x, to.y - dog.y)
      if (e > 0.05) {
        const step = Math.min(e, d.speed * [1, 1, 1.15, 1.3][b.lv] * dt)
        dog.x += ((to.x - dog.x) / e) * step
        dog.y += ((to.y - dog.y) / e) * step
      }
      if (best && e < 0.6) best.f += powerOf(d, b.lv) * dt
    }
    this.pests = this.pests.filter((p) => p.st !== 'away')
    if (!this.spawnList.length && !this.pests.some((p) => p.st === 'go')) {
      // The wave is over (stragglers running off finish on their own).
      const clean = this.waveLost === 0
      if (clean) {
        const bonus = 40 * g.wave
        s.cash += bonus
        field.n = Math.min(P['g.field'].cap, field.n + 8 * g.wave)
        g.cleared++
        g.best = Math.max(g.best, g.wave)
        this.effect('waveclear', { x: 30, y: 9 }, bonus, GUARD)
      } else this.effect('waveend', { x: 30, y: 9 }, this.waveLost, GUARD)
      if (here) this.notice(clean ? 'msg.waveclear' : 'msg.waveend', { n: g.wave, a: this.waveScared, b: this.waveLost })
      g.wave++
      this.waveT = -1
      this.autoIn = AUTO_GAP
      this.nets.clear()
      this.commit()
    }
  }
  // Running off (frightened) or away with a pumpkin: west, quickly, then gone.
  private runOff(p: Pest, dt: number) {
    p.x += p.vx * dt
    p.y = Math.max(3.6, Math.min(14.6, p.y + p.vy * dt))
    if (p.x < -1) p.st = 'away'
  }
  private pestArrives(p: Pest, field: Sta) {
    p.st = 'flee'
    this.waveLost++
    // (Later waves are hungrier: two pumpkins each, one more every third wave.)
    const took = Math.min(field.n, 2 + Math.floor(this.s.guard.wave / 3))
    field.n -= took
    this.effect('stolen', { x: p.x, y: p.y }, took, GUARD)
    p.vx = -2.6
    p.vy = 0
  }
  // The town (1.18.0) --------------------------------------------------------------------------------
  // Build actions change `s.town`; each can be undone (the last 30, this session). Roads are cells; every
  // other building an entry with a footprint. A shop's stations follow its building (applyLayout).
  private undoStack: TownAct[] = []
  private redoStack: TownAct[] = []
  private linkedNow = new Set<number>()
  private roadCache: Set<number> | null = null
  private moveInT = 0
  // Road cells (with the square) that lead to the square.
  townRoads() {
    return (this.roadCache ||= linkedRoads(this.s.town))
  }
  // Whether a building does its job: built, and (unless it is a decoration) joined to the square.
  townWorks(b: Building) {
    return b.p >= 1 && (townDef[b.k].deco || townLinked(b, this.townRoads()))
  }
  townHasRoad(b: Building) {
    return townDef[b.k].deco || townLinked(b, this.townRoads())
  }
  townShopWorks(group: string) {
    const b = this.s.town.b.find((q) => townDef[q.k]?.shop === group)
    return !!b && this.townWorks(b)
  }
  // Residents living in homes a road leads to (the ones who come out to shop).
  townPeople() {
    return this.s.town.b.reduce((a, b) => a + (townDef[b.k]?.home && b.n && this.townWorks(b) ? b.n : 0), 0)
  }
  // The road in front of a home people of guest `id` live in (weighted by how many live there).
  townHome(id: number) {
    const homes = this.s.town.b.filter((b) => townDef[b.k]?.home && b.n && this.townWorks(b))
    const total = homes.reduce((a, b) => a + b.n, 0)
    if (!total) return
    let k = (id * 7919) % total
    for (const b of homes) {
      if (k < b.n) return doorOf(b, this.townRoads())
      k -= b.n
    }
  }
  townCan(k: string, x: number, y: number, r: number, ignore = -1) {
    const d = townDef[k]
    if (d?.shop && this.s.town.b.some((b) => b.k === k && b.i !== ignore)) return 'once' as const
    return townWhy(this.s.town, k, x, y, r, ignore)
  }
  private townChanged() {
    this.roadCache = null
    // A building a road has just reached (it was there before and was not joined up): a chime (1.22.0).
    const now = this.townLinkedIds()
    for (const b of this.s.town.b) if (now.has(b.i) && this.linkedNow.has(-b.i - 1) && !this.linkedNow.has(b.i)) this.effect('linked', this.townSpot(b), b.i, TOWN)
    this.linkedNow = now
    applyLayout(this.s.town)
    this.legs.clear()
    this.solidCache.clear()
    this.visibleCache.clear()
    this.gapCache.clear()
    this.invalidate()
    this.commit()
  }
  private pushAct(a: TownAct, redoing = false) {
    this.undoStack.push(a)
    if (this.undoStack.length > 30) this.undoStack.shift()
    // (A new action forgets what was undone; redoing one keeps the rest.)
    if (!redoing) this.redoStack = []
  }
  get canUndo() {
    return this.undoStack.length > 0
  }
  get canRedo() {
    return this.redoStack.length > 0
  }
  // Buildings joined to the square by road (their ids), and every building as −id−1 (to tell new ones).
  private townLinkedIds() {
    const roads = this.townRoads(),
      out = new Set<number>()
    for (const b of this.s.town.b) {
      out.add(-b.i - 1)
      if (!townDef[b.k].deco && townLinked(b, roads)) out.add(b.i)
    }
    return out
  }
  // 自动连路 (1.22.0): for each building no road joins to the square (those given, or all), the shortest
  // way from the square's roads to a cell beside it, over free land; a loose road already there is free
  // to use. Later buildings may use the roads planned for earlier ones. Nothing is laid here.
  townPlan(ids?: number[]): RoadPlan {
    const t = this.s.town
    const at = occupancy(t)
    const net = new Set(this.townRoads())
    const road = new Set(t.road)
    const right = AREA[Math.min(t.lv, AREA.length - 1)]
    const open = (c: number) => {
      const x = c % COLS,
        y = Math.floor(c / COLS)
      if (x < 1 || x > right || x >= COLS - 1 || y < ROW0 || y >= ROW1 || isSquare(c)) return false
      const o = at.get(c)
      return o === undefined || o === -1
    }
    const plan: number[] = [],
      joins: number[] = [],
      fail: number[] = []
    const want = t.b.filter((b) => !townDef[b.k].deco && (!ids || ids.includes(b.i)))
    for (const b of want) {
      if (townLinked(b, net)) continue
      // The cells beside it a road could reach it by.
      const [w, h] = townSize(townDef[b.k], b.r)
      const beside = new Set<number>()
      for (let x = b.x; x < b.x + w; x++) for (const y of [b.y - 1, b.y + h]) beside.add(y * COLS + x)
      for (let y = b.y; y < b.y + h; y++) for (const x of [b.x - 1, b.x + w]) beside.add(y * COLS + x)
      // 0–1 search from the network: a road cell costs nothing, a free one costs one.
      const dist = new Map<number, number>(),
        from = new Map<number, number>()
      const dq: number[] = []
      for (const c of net) {
        dist.set(c, 0)
        dq.push(c)
      }
      let found = -1
      while (dq.length) {
        const c = dq.shift()!
        const dc = dist.get(c)!
        if (beside.has(c) && open(c)) {
          found = c
          break
        }
        const x = c % COLS
        for (const n of [c - COLS, c + COLS, x > 0 ? c - 1 : -1, x < COLS - 1 ? c + 1 : -1]) {
          if (n < 0 || !open(n) || net.has(n)) continue
          const nd = dc + (road.has(n) || plan.includes(n) ? 0 : 1)
          if (dist.has(n) && dist.get(n)! <= nd) continue
          dist.set(n, nd)
          from.set(n, c)
          if (nd === dc) dq.unshift(n)
          else dq.push(n)
        }
      }
      if (found < 0) {
        fail.push(b.i)
        continue
      }
      for (let c = found; !net.has(c); c = from.get(c)!) {
        if (!road.has(c) && !plan.includes(c)) plan.push(c)
        net.add(c)
      }
      joins.push(b.i)
    }
    // (Others the new roads happen to pass by count as joined too.)
    for (const b of t.b) if (!townDef[b.k].deco && !joins.includes(b.i) && !fail.includes(b.i) && !townLinked(b, this.townRoads()) && townLinked(b, net)) joins.push(b.i)
    return { cells: plan.reverse(), joins, fail }
  }
  // Centre of a building's footprint, for effects.
  townSpot(b: { k: string; x: number; y: number; r: number }) {
    const [w, h] = townSize(townDef[b.k], b.r)
    return { x: b.x + w / 2, y: b.y + h }
  }
  townBuild(k: string, x: number, y: number, r: number) {
    const d = townDef[k]
    if (!d || k === 'road' || this.townCan(k, x, y, r) || this.s.cash < d.cost) return false
    this.s.cash -= d.cost
    // (Bigger buildings go up as a building site first, 1.19.0; the shop opens when it is finished.)
    const b: Building = { i: this.s.town.next++, k, x, y, r: d.turn ? r % 4 : r === 2 ? 2 : 0, n: 0, p: d.time ? 0 : 1 }
    this.s.town.b.push(b)
    if (d.shop && b.p >= 1 && !this.s.open.includes(d.shop)) this.s.open.push(d.shop)
    this.pushAct({ t: 'add', i: b.i, cost: d.cost })
    this.townChanged()
    this.effect('built', this.townSpot(b), b.i, TOWN)
    return true
  }
  // Lay road on these cells (the ones that are free and affordable); one undo for all of them.
  townRoad(cells: number[]) {
    const d = townDef.road
    const done: number[] = []
    for (const c of [...new Set(cells)]) {
      if (this.s.cash < d.cost) break
      const x = c % COLS,
        y = Math.floor(c / COLS)
      if (this.townCan('road', x, y, 0)) continue
      this.s.cash -= d.cost
      this.s.town.road.push(c)
      done.push(c)
    }
    if (!done.length) return 0
    this.pushAct({ t: 'roads', cells: done, cost: d.cost * done.length })
    this.townChanged()
    this.effect('paved', { x: (done[done.length - 1] % COLS) + 0.5, y: Math.floor(done[done.length - 1] / COLS) + 1 }, done.length, TOWN)
    return done.length
  }
  townMove(i: number, x: number, y: number, r: number) {
    const b = this.s.town.b.find((q) => q.i === i)
    if (!b) return false
    const d = townDef[b.k]
    const turn = d.turn ? r % 4 : r === 2 ? 2 : 0
    if (this.townCan(b.k, x, y, turn, i)) return false
    if (b.x === x && b.y === y && b.r === turn) return true
    this.pushAct({ t: 'move', i, x: b.x, y: b.y, r: b.r })
    ;[b.x, b.y, b.r] = [x, y, turn]
    this.townChanged()
    this.effect('built', this.townSpot(b), b.i, TOWN)
    return true
  }
  // Remove a building (most of its price back: 80 %). Its residents move out; a shop closes, its stock
  // stays in its stations for when it is built again.
  townRemove(i: number) {
    const k = this.s.town.b.findIndex((q) => q.i === i)
    if (k < 0) return false
    const b = this.s.town.b[k]
    const d = townDef[b.k]
    const refund = Math.round(d.cost * 0.8)
    this.s.town.b.splice(k, 1)
    if (d.shop) this.s.open = this.s.open.filter((g) => g !== d.shop)
    this.s.cash += refund
    this.pushAct({ t: 'del', b: { ...b }, refund })
    this.townChanged()
    this.effect('razed', this.townSpot(b), refund, TOWN)
    return true
  }
  townUnroad(c: number) {
    return this.townUnroads([c]) > 0
  }
  // Take up road along a stroke (the eraser, 1.22.0): 80 % back for each cell; one undo for all.
  townUnroads(cells: number[]) {
    const t = this.s.town
    const road = new Set(t.road)
    const gone = [...new Set(cells)].filter((c) => road.has(c))
    if (!gone.length) return 0
    for (const c of gone) road.delete(c)
    const refund = Math.round(townDef.road.cost * 0.8) * gone.length
    t.road = t.road.filter((c) => road.has(c))
    t.litter = t.litter.filter((c) => road.has(c))
    this.s.cash += refund
    this.pushAct({ t: 'unroad', cells: gone, refund })
    this.townChanged()
    const c = gone[gone.length - 1]
    this.effect('razed', { x: (c % COLS) + 0.5, y: Math.floor(c / COLS) + 1 }, refund, TOWN)
    return gone.length
  }
  // Take back the last build action (placing refunds in full).
  townUndo() {
    const a = this.undoStack.pop()
    if (!a) return false
    const t = this.s.town
    if (a.t === 'add') {
      const k = t.b.findIndex((q) => q.i === a.i)
      if (k >= 0) {
        const d = townDef[t.b[k].k]
        if (d.shop) this.s.open = this.s.open.filter((g) => g !== d.shop)
        a.b = { ...t.b[k] }
        t.b.splice(k, 1)
        this.s.cash += a.cost
      }
    } else if (a.t === 'roads') {
      const gone = new Set(a.cells)
      t.road = t.road.filter((c) => !gone.has(c))
      t.litter = t.litter.filter((c) => !gone.has(c))
      this.s.cash += a.cost
    } else if (a.t === 'move') {
      const b = t.b.find((q) => q.i === a.i)
      if (b && !this.townCan(b.k, a.x, a.y, a.r, b.i)) {
        a.to = [b.x, b.y, b.r]
        ;[b.x, b.y, b.r] = [a.x, a.y, a.r]
      }
    } else if (a.t === 'del') {
      const d = townDef[a.b.k]
      if (this.s.cash < a.refund || this.townCan(a.b.k, a.b.x, a.b.y, a.b.r)) {
        this.undoStack.push(a)
        return false
      }
      this.s.cash -= a.refund
      t.b.push({ ...a.b })
      if (d.shop && a.b.p >= 1 && !this.s.open.includes(d.shop)) this.s.open.push(d.shop)
    } else if (a.t === 'unroad') {
      if (this.s.cash < a.refund) {
        this.undoStack.push(a)
        return false
      }
      for (const c of a.cells) if (!t.road.includes(c) && !this.townCan('road', c % COLS, Math.floor(c / COLS), 0)) t.road.push(c)
      this.s.cash -= a.refund
    }
    this.redoStack.push(a)
    if (this.redoStack.length > 30) this.redoStack.shift()
    this.townChanged()
    this.effect('undo', this.s.player, -1, TOWN)
    return true
  }
  // Do again what was last undone (1.22.0). Refused, and kept, when it no longer fits or is too dear.
  townRedo() {
    const a = this.redoStack.pop()
    if (!a) return false
    const t = this.s.town
    let ok = true
    if (a.t === 'add' && a.b) {
      const b = a.b,
        d = townDef[b.k]
      ok = !this.townCan(b.k, b.x, b.y, b.r) && this.s.cash >= a.cost
      if (ok) {
        this.s.cash -= a.cost
        t.b.push({ ...b })
        if (d.shop && b.p >= 1 && !this.s.open.includes(d.shop)) this.s.open.push(d.shop)
        this.pushAct({ t: 'add', i: b.i, cost: a.cost }, true)
      }
    } else if (a.t === 'roads') {
      const free = a.cells.filter((c) => !this.townCan('road', c % COLS, Math.floor(c / COLS), 0))
      const cost = townDef.road.cost * free.length
      ok = free.length > 0 && this.s.cash >= cost
      if (ok) {
        t.road.push(...free)
        this.s.cash -= cost
        this.pushAct({ t: 'roads', cells: free, cost }, true)
      }
    } else if (a.t === 'move' && a.to) {
      const b = t.b.find((q) => q.i === a.i)
      ok = !!b && !this.townCan(b.k, a.to[0], a.to[1], a.to[2], b.i)
      if (ok && b) {
        this.pushAct({ t: 'move', i: b.i, x: b.x, y: b.y, r: b.r }, true)
        ;[b.x, b.y, b.r] = a.to
      }
    } else if (a.t === 'del') {
      const k = t.b.findIndex((q) => q.i === a.b.i)
      ok = k >= 0
      if (ok) {
        const d = townDef[t.b[k].k]
        if (d.shop) this.s.open = this.s.open.filter((g) => g !== d.shop)
        this.pushAct({ t: 'del', b: { ...t.b[k] }, refund: a.refund }, true)
        t.b.splice(k, 1)
        this.s.cash += a.refund
      }
    } else if (a.t === 'unroad') {
      const road = new Set(t.road)
      const gone = a.cells.filter((c) => road.has(c))
      ok = gone.length > 0
      if (ok) {
        for (const c of gone) road.delete(c)
        t.road = t.road.filter((c) => road.has(c))
        t.litter = t.litter.filter((c) => road.has(c))
        const refund = Math.round(townDef.road.cost * 0.8) * gone.length
        this.s.cash += refund
        this.pushAct({ t: 'unroad', cells: gone, refund }, true)
      }
    } else ok = false
    if (!ok) {
      this.redoStack.push(a)
      return false
    }
    this.townChanged()
    this.effect('undo', this.s.player, -1, TOWN)
    return true
  }
  // The town's life (1.19.0): building sites go up (faster with the builder, or with the player close
  // by); litter the player walks over is swept; once a second, happiness, residents moving in, the level,
  // litter, wishes and the town's income.
  private townT = 0
  private moveAcc = 0
  private litterAcc = 0
  private wishT = 8
  private rentT = 10
  private builderAt = -1
  private builderWork = 1
  homeJoys = new Map<number, number>()
  private townStep(dt: number) {
    const s = this.s,
      t = s.town
    for (const b of t.b) {
      if (b.p >= 1) continue
      const d = townDef[b.k]
      let rate = 1 / Math.max(0.5, d.time)
      if (this.builderAt === b.i) rate *= 1 + 3 * this.builderWork
      if (s.region === TOWN && distance(s.player, townMiddle(b)) < 3.6) rate *= 3
      b.p = Math.min(1, b.p + dt * rate)
      if (b.p >= 1) this.townFinish(b)
    }
    this.builderAt = -1
    if (s.region === TOWN && t.litter.length) {
      const k = t.litter.findIndex((c) => {
        const [x, y] = cellXY(c)
        return Math.hypot(x + 0.5 - s.player.x, y + 0.6 - s.player.y) < 0.8
      })
      if (k >= 0) this.townSwept(k, 2)
    }
    t.boost = Math.max(0, t.boost - dt)
    for (const w of t.wish) w.t += dt
    this.townT -= dt
    if (this.townT > 0) return
    this.townT = 1
    // Happiness, home by home, and the town's (weighted by who lives where).
    const stocked = t.b.filter((b) => townDef[b.k].shop && this.townWorks(b) && this.townStock(b) > 0).map((b) => townMiddle(b))
    let sum = 0,
      n = 0
    for (const b of t.b) {
      if (!townDef[b.k].home) continue
      const j = homeJoy(t, b, stocked)
      this.homeJoys.set(b.i, j)
      sum += j * Math.max(1, b.n)
      n += Math.max(1, b.n)
    }
    t.joy = n ? Math.round(sum / n) : 50
    // Residents move in, faster in a happy town.
    this.moveAcc += 1 / (1.2 * (1.6 - t.joy / 100))
    while (this.moveAcc >= 1) {
      this.moveAcc--
      const home = t.b.find((b) => townDef[b.k]?.home && b.n < townDef[b.k].home && this.townWorks(b))
      if (!home) {
        this.moveAcc = 0
        break
      }
      home.n++
      this.effect('movein', this.townSpot(home), home.n, TOWN)
    }
    const lv = Math.max(t.lv, levelFor(townResidents(t), t.joy))
    if (lv > t.lv) {
      t.lv = lv
      if (s.region === TOWN) this.notice('msg.townlv', { n: lv })
      this.effect('townlv', s.player, lv, TOWN)
    }
    const people = this.townPeople()
    // A busy town leaves leaves and wrappers on its roads.
    const roads = [...this.townRoads()].filter((c) => t.road.includes(c))
    this.litterAcc += people / 240
    if (this.litterAcc >= 1 && roads.length && t.litter.length < 24) {
      this.litterAcc = 0
      const c = roads[Math.floor(Math.random() * roads.length)]
      if (!t.litter.includes(c)) t.litter.push(c)
    }
    // Wishes: up to three at a time, for goods the town's open shops sell.
    this.wishT -= 1
    const goods = [...new Set(t.b.filter((b) => townDef[b.k].shop && this.townWorks(b)).flatMap((b) => P[shopIds(townDef[b.k].shop)[0]].items))]
    if (this.wishT <= 0 && people > 0 && t.wish.length < Math.min(3, goods.length)) {
      this.wishT = 25
      const free = goods.filter((g) => !t.wish.some((w) => w.g === g))
      if (free.length) {
        const g = free[Math.floor(Math.random() * free.length)]
        t.wish.push({ g, n: Math.min(60, 10 + 5 * Math.floor(people / 10)), got: 0, t: 0 })
        if (s.region === TOWN) this.notice('msg.wish', { item: itemName(g) })
      }
    }
    // The town's income: its residents, the happier the more.
    this.rentT -= 1
    if (this.rentT <= 0) {
      this.rentT = 10
      const rent = Math.round(people * (0.3 + t.joy / 100))
      if (rent > 0) {
        s.cash += rent
        this.effect('rent', { x: 4, y: 9.6 }, rent, TOWN)
      }
    }
  }
  // Stock on a shop building's counter.
  townStock(b: Building) {
    const id = shopIds(townDef[b.k].shop)[0]
    return this.sta(id).i.reduce((a, v) => a + v, 0)
  }
  private townFinish(b: Building) {
    const d = townDef[b.k]
    if (d.shop && !this.s.open.includes(d.shop)) this.s.open.push(d.shop)
    this.townChanged()
    this.effect('built', this.townSpot(b), b.i, TOWN)
    this.effect('finish', this.townSpot(b), b.i, TOWN)
  }
  private townSwept(k: number, tip: number) {
    const t = this.s.town
    const [x, y] = cellXY(t.litter[k])
    t.litter.splice(k, 1)
    if (tip) this.s.cash += tip
    this.effect('swept', { x: x + 0.5, y: y + 0.6 }, tip, TOWN)
  }
  // Residents bought n of item g in a town shop: wishes for it come closer.
  private townSold(g: number, n: number) {
    const t = this.s.town
    for (let k = t.wish.length - 1; k >= 0; k--) {
      const w = t.wish[k]
      if (w.g !== g) continue
      w.got = Math.min(w.n, w.got + n)
      if (w.got < w.n) continue
      const reward = Math.round(price[g] * w.n * 2)
      this.earn(reward, { x: 4, y: 9.6 }, TOWN, false)
      t.wish.splice(k, 1)
      t.done++
      t.boost = 300
      this.effect('wish', { x: 4, y: 9.6 }, reward, TOWN)
      if (this.s.region === TOWN) this.notice('msg.wishdone', { item: itemName(g), n: reward })
    }
  }
  // The town's builder and street cleaner (1.19.0): the builder walks to the nearest building site and
  // works on it; the cleaner sweeps the nearest litter. Idle, they wait by their pads on the square.
  private townHelper(j: Job, h: Hand, dt: number, walk: number, work: number) {
    const t = this.s.town
    if (j.id === 'z.build') {
      let best: Building | undefined,
        d = 1e9
      for (const b of t.b) {
        if (b.p >= 1) continue
        const e = distance(h, townMiddle(b))
        if (e < d) [best, d] = [b, e]
      }
      if (!best) {
        h.ph = 0
        this.move(h, j.home, walk, dt, 'h' + j.id, TOWN)
        return
      }
      const [w, hh] = townSize(townDef[best.k], best.r)
      h.ph = 1
      if (this.move(h, { x: best.x + w / 2, y: best.y + hh + 0.45 }, walk, dt, 'h' + j.id, TOWN)) {
        // (Standing at work: phase 0, as the renderer reads 4 as tending a station.)
        h.ph = 0
        this.builderAt = best.i
        this.builderWork = work
      }
      return
    }
    // The street cleaner.
    let best = -1,
      d = 1e9
    t.litter.forEach((c, k) => {
      const [x, y] = cellXY(c)
      const e = Math.hypot(x + 0.5 - h.x, y + 0.6 - h.y)
      if (e < d) [best, d] = [k, e]
    })
    if (best < 0) {
      h.ph = 0
      this.move(h, j.home, walk, dt, 'h' + j.id, TOWN)
      return
    }
    const [x, y] = cellXY(t.litter[best])
    h.ph = 1
    if (this.move(h, { x: x + 0.5, y: y + 0.6 }, walk, dt, 'h' + j.id, TOWN)) {
      h.ph = 0
      h.delay += dt * work
      if (h.delay >= 0.6) {
        h.delay = 0
        this.townSwept(best, 0)
      }
    }
  }

  // How many more of item g all destinations together could take from a crate right now.
  shipRoom(g: number, from: number) {
    return this.destinations(g, from).reduce((a, d) => a + d.room, 0)
  }
  // Crate stock in scene r that could sail right now (wanted somewhere, not held back by a rule).
  shippable(r: number) {
    const crate = crateOf(r)
    if (!crate || !this.regionOpen(r)) return 0
    const cs = this.sta(crate.id)
    let n = 0
    for (const [k, g] of crate.items.entries()) {
      if (!cs.i[k] || this.rule(crate.id, g).limit === 0) continue
      n += Math.min(cs.i[k], this.shipRoom(g, r))
    }
    return n
  }
  rule(crateId: string, g: number): ShipRule {
    return this.s.ship[crateId]?.[g] ?? { limit: -1, mode: 'auto', split: {} }
  }
  setRule(crateId: string, g: number, patch: Partial<ShipRule>) {
    const s = this.s,
      next = { ...this.rule(crateId, g), ...patch }
    const plain = next.limit === -1 && next.mode === 'auto' && !Object.values(next.split).some(Boolean)
    if (plain) {
      if (s.ship[crateId]) delete s.ship[crateId][g]
      if (s.ship[crateId] && !Object.keys(s.ship[crateId]).length) delete s.ship[crateId]
    } else (s.ship[crateId] ||= {})[g] = next
    this.invalidate()
    this.commit()
  }
  // Plan the next boat's load from a scene's crate: [item, count, destination scene] entries. Crates
  // are loaded in scene order, so the hold is shared out (1.11.0): a scene gets room in proportion to
  // what it has waiting against what the later stops have, and within a scene each product gets its
  // share. The first product of the first scene can no longer fill the boat on every call while a
  // workshop elsewhere waits for its last ingredient.
  private loadOrder = regions.map((q) => q.id)
  private trip = 0
  nextLoad(r: number): [number, number, number][] {
    const crate = crateOf(r)
    if (!crate) return []
    const cs = this.sta(crate.id)
    const free = boatCap(this.s.boat.lv) - this.s.boat.cargo.length
    const mine = this.shippable(r)
    let later = 0
    for (const id of this.loadOrder.slice(this.loadOrder.indexOf(r) + 1)) later += this.shippable(id)
    let space = mine + later > 0 ? Math.min(free, Math.max(Math.min(mine, 4), Math.ceil((free * mine) / (mine + later)))) : free
    const out: [number, number, number][] = []
    const add = (g: number, n: number, to: number) => {
      const row = out.find((o) => o[0] === g && o[2] === to)
      if (row) row[1] += n
      else out.push([g, n, to])
      space -= n
    }
    const loaded = (g: number) => out.reduce((a, o) => a + (o[0] === g ? o[1] : 0), 0)
    // What a product could still send: its stock, the shipping limit and the room at its destinations.
    const could = (g: number, k: number) => {
      const rule = this.rule(crate.id, g)
      if (rule.limit === 0) return 0
      return Math.max(0, Math.min(cs.i[k], rule.limit < 0 ? 99 : rule.limit, this.shipRoom(g, r)) - loaded(g))
    }
    const total = crate.items.reduce((a, g, k) => a + could(g, k), 0),
      budget = space
    // Two passes: each product up to its share of the room, then whatever still fits.
    for (const pass of [0, 1]) {
      for (const [k, g] of crate.items.entries()) {
        if (space <= 0) break
        let max = Math.min(could(g, k), space)
        if (pass === 0 && total > budget) max = Math.min(max, Math.max(1, Math.floor((budget * could(g, k)) / total)))
        if (max <= 0) continue
        const rule = this.rule(crate.id, g)
        let dests = this.destinations(g, r)
          .map((d) => ({ ...d, room: d.room - (out.find((o) => o[0] === g && o[2] === d.r)?.[1] || 0) }))
          .filter((d) => d.room > 0)
        if (rule.mode === 'manual') dests = dests.filter((d) => (rule.split[d.r] || 0) > 0)
        if (!dests.length) continue
        // Shared in proportion to the chosen split, or to each scene's score (room × import price ×
        // demand swell): the best-paying scene gets the most but no scene with room is left out.
        const weight = (d: { r: number; score: number }) => (rule.mode === 'manual' ? rule.split[d.r] || 0 : d.score)
        const sum = dests.reduce((a, d) => a + weight(d), 0) || 1
        let left = max
        for (const d of dests) {
          const n = Math.min(d.room, Math.round((max * weight(d)) / sum), left)
          if (n > 0) {
            add(g, n, d.r)
            d.room -= n
            left -= n
          }
        }
        // Rounding leftovers, and room freed by capped scenes, go to the best scenes with room.
        for (const d of dests) {
          if (left <= 0) break
          const extra = Math.min(d.room, left)
          if (extra <= 0) continue
          add(g, extra, d.r)
          d.room -= extra
          left -= extra
        }
      }
    }
    return out
  }
  // One call of the boat: it docks at every open pier at once. First everything on board that is bound
  // for a scene is unloaded onto that scene's landing pile, then every crate is loaded. Goods therefore
  // ride the boat for a whole period, visibly, and arrive on the next call.
  boatTick(quiet = false) {
    const s = this.s,
      b = s.boat
    for (const reg of regions) {
      if (!this.regionOpen(reg.id)) continue
      const land = landOf(reg.id)
      if (!land || !land.items.length) continue
      const ls = this.sta(land.id),
        arrived = new Map<number, number>()
      for (let k = b.cargo.length - 1; k >= 0; k--) {
        const c = b.cargo[k],
          slot = land.items.indexOf(c.g)
        if (slot < 0 || ls.i[slot] >= land.cap) continue
        if (c.to !== reg.id && !(c.to === -1 && this.uses(reg.id, c.g))) continue
        ls.i[slot]++
        b.cargo.splice(k, 1)
        arrived.set(c.g, (arrived.get(c.g) || 0) + 1)
      }
      if (arrived.size) {
        this.effect('arrive', land, [...arrived.values()].reduce((a, b) => a + b, 0), reg.id)
        if (reg.id === s.region && !quiet) this.notice('msg.arrived', { items: [...arrived].map(([g, n]) => t(goods[g]) + '×' + n).join('　') })
      }
    }
    this.destCache.clear()
    // (1.20.0: the scene loaded first takes turns from trip to trip, so with many scenes and a small boat
    // the last one in the list is never left without room.)
    this.trip++
    const k0 = this.trip % regions.length
    this.loadOrder = [...regions.slice(k0), ...regions.slice(0, k0)].map((q) => q.id)
    for (const id of this.loadOrder) {
      const reg = regions[id]
      if (!this.regionOpen(reg.id)) continue
      const crate = crateOf(reg.id)
      if (!crate || !crate.items.length) continue
      let moved = 0
      // Load the planned cargo, each unit tagged with its destination.
      for (const [g, n, to] of this.nextLoad(reg.id)) {
        const cs = this.sta(crate.id),
          k = crate.items.indexOf(g)
        let took = 0
        for (let i = 0; i < n && cs.i[k] > 0; i++) {
          cs.i[k]--
          b.cargo.push({ g, to })
          took++
        }
        if (took) {
          this.shipments.push({ t: this.clock, from: reg.id, to, g, n: took })
          moved++
        }
      }
      this.destCache.clear()
      if (moved && !quiet) this.effect('ship', crate, -1, reg.id)
    }
    this.shipments = this.shipments.filter((f) => this.clock - f.t < 300)
  }
  // Flow per minute between two scenes over the last five minutes, by item.
  flowRates() {
    const window = Math.max(60, Math.min(300, this.clock))
    const out = new Map<string, { from: number; to: number; g: number; perMin: number }>()
    for (const f of this.shipments) {
      const key = f.from + '>' + f.to + ':' + f.g
      const row = out.get(key) || { from: f.from, to: f.to, g: f.g, perMin: 0 }
      row.perMin += (f.n * 60) / window
      out.set(key, row)
    }
    return [...out.values()]
  }
  // What shipping staff and dock machines would have done between two boats while the game was closed:
  // clerks and conveyors fill crates from output piles; dock workers and cranes empty landing piles.
  logistics(load: boolean) {
    const s = this.s
    for (const reg of regions) {
      if (!this.regionOpen(reg.id)) continue
      const pre = reg.id,
        crate = crateOf(pre),
        land = landOf(pre)
      if (load && crate) {
        const clerk = jobs.find((j) => j.r === reg.id && j.id.endsWith('.clerk') && s.hired[j.id])
        const belt = machines.find((mc) => mc.r === reg.id && mc.kind === 'belt' && mc.to[0] === crate.id && s.mach[mc.id])
        if (!clerk && !belt) continue
        let budget = clerk ? helperCarry(s.hired[clerk.id].lv[1]) * 3 : 0
        if (belt) budget += 12
        const cs = this.sta(crate.id)
        for (const [k, g] of crate.items.entries()) {
          const src = stations.find((p) => p.r === reg.id && (p.kind === 'make' || p.kind === 'source') && p.item === g)
          if (!src || !this.exists(src)) continue
          const ss = this.sta(src.id)
          while (budget > 0 && ss.n > 0 && this.need(crate, g) > 0) {
            this.takeOne(src, g)
            cs.i[k]++
            this.destCache.clear()
            budget--
          }
        }
      }
      if (!load && land) {
        const docker = jobs.find((j) => j.r === reg.id && j.id.endsWith('.dock') && s.hired[j.id])
        const crane = machines.find((mc) => mc.r === reg.id && mc.kind === 'crane' && s.mach[mc.id])
        // Without staff the free dock hand still worked the pile, one item every few seconds.
        let budget = docker || crane ? (docker ? helperCarry(s.hired[docker.id].lv[1]) * 3 : 0) + (crane ? 12 : 0) : Math.floor(boatPeriod(s.boat.lv) / DOCK_HAND)
        for (const [g] of this.landing(reg.id)) {
          while (budget > 0 && this.supply(land, g) > 0) {
            const dest = this.taker(reg.id, g)
            if (!dest) break
            this.takeOne(land, g)
            this.put(dest, g)
            budget--
          }
        }
      }
    }
  }
  // Goods waiting on a scene's landing pile: [item, count] pairs.
  landing(r: number): [number, number][] {
    const land = landOf(r)
    if (!land) return []
    const ls = this.sta(land.id)
    return land.items.map((g, k) => [g, ls.i[k]] as [number, number]).filter(([, n]) => n > 0)
  }
  // Free space for item g on a shelf or counter.
  room(q: Station, g: number) {
    const st = this.sta(q.id)
    if (q.kind === 'pass') return q.item === g ? q.cap - st.n : 0
    if (q.kind === 'make') {
      const k = slots(q).indexOf(g)
      return k < 0 ? 0 : q.cap - st.i[k]
    }
    const k = q.items.indexOf(g)
    return k < 0 ? 0 : q.cap - st.i[k]
  }
  private put(q: Station, g: number) {
    this.fedAt.set(q.id + ':' + g, this.clock)
    const st = this.sta(q.id)
    if (q.kind === 'pass') st.n++
    else if (q.kind === 'make') st.i[slots(q).indexOf(g)]++
    else {
      st.i[q.items.indexOf(g)]++
      if (q.kind === 'shelf') this.s.firstStock = true
    }
  }
  // Imported goods a shelf or counter has run out of: [item, scene that makes it]. (1.15.0: only a scene
  // with an open station that makes it counts, so a product nothing makes yet, e.g. ice cream before the
  // estate is bought, does not send the player to fetch it; the waiting line says what to buy instead.)
  missing(q: Station): [number, number][] {
    const out: [number, number][] = []
    if (q.kind !== 'shelf' && q.kind !== 'pass' && q.kind !== 'make') return out
    const st = this.sta(q.id)
    for (const g of importsOf(q)) {
      const empty = q.kind === 'pass' ? st.n === 0 : q.kind === 'make' ? st.i[slots(q).indexOf(g)] === 0 : st.i[q.items.indexOf(g)] === 0
      const from = empty && regions.find((r) => r.id !== q.r && this.regionOpen(r.id) && madeIn(r.id).includes(g) && this.makers(r.id, g).length)
      if (from) out.push([g, from.id])
    }
    return out
  }
  upgradeBoat() {
    const s = this.s,
      cost = boatUpCost[s.boat.lv]
    if (!cost || cost > s.cash) return false
    s.cash -= cost
    s.boat.lv++
    this.effect('unlock', s.player, -1, s.region)
    this.commit()
    return true
  }
  // Debug: pretend the game was closed for n hours.
  offline(hours: number) {
    this.s.at -= hours * 3600e3
    return settle(this.s)
  }
  private machinesStep(r: number, dt: number) {
    const s = this.s
    for (const m of machines) {
      if (m.r !== r || !s.mach[m.id]) continue
      if (m.kind === 'crane') {
        // Moves one arrival from the landing pile to a counter that needs it, every so often.
        const mc = s.mach[m.id],
          land = P[m.at]
        mc.t -= dt
        if (mc.t > 0) continue
        mc.t = 1.4 - 0.3 * mc.lv
        for (const [g] of this.landing(r)) {
          const dest = this.taker(r, g)
          if (!dest) continue
          this.takeOne(land, g)
          this.put(dest, g)
          this.effect('hput', dest, g, r)
          break
        }
        continue
      }
      if (m.kind !== 'belt' && m.kind !== 'rail' && m.kind !== 'cable' && m.kind !== 'sorter') continue
      const mc = s.mach[m.id],
        from = P[m.from],
        src = this.sta(from.id),
        sorter = m.kind === 'sorter'
      if (sorter) {
        mc.carry ||= []
        mc.dest ||= []
      }
      const pathLen = (pts: Point[]) => {
        let l = 0
        for (let k = 1; k < pts.length; k++) l += distance(pts[k - 1], pts[k])
        return l
      }
      const len = pathLen(m.path) + (sorter ? Math.max(...m.branches.map(pathLen)) : 0)
      const speed = (m.kind === 'cable' ? 1.6 + 0.5 * mc.lv : 2.2 + 0.8 * mc.lv) / Math.max(1, len),
        gap = (m.kind === 'cable' ? 1.2 : 0.45) / Math.max(1, len),
        end = sorter ? 2 : 1
      const allowed = this.beltItems(m)
      // A conveyor into a crate yields to the player standing at its source with room on the stack:
      // the player transfers before machines run, so without this the belt would take every output.
      const yields = this.target === from.id && s.bag.length < this.max && m.to.some((id) => P[id]?.kind === 'ferry')
      // What to pull next. A plain belt carries its source's product while some destination asks for
      // more than is already on the track. A sorter looks at every product waiting on its pile and takes
      // the one with the biggest open request among its spurs, remembering which spur it is for.
      mc.t -= dt
      const last = mc.items[mc.items.length - 1]
      let pull = -1,
        spur = 0
      if (sorter) {
        let bestN = 0
        for (const g of allowed) {
          if (this.supply(from, g) <= 0) continue
          m.to.forEach((id, k) => {
            const inflight = mc.carry!.filter((c, i) => c === g && mc.dest![i] === k).length
            const n = (P[id] ? this.need(P[id], g) : 0) - inflight
            if (n > bestN) {
              bestN = n
              pull = g
              spur = k
            }
          })
        }
      } else {
        const item = m.kind === 'rail' ? 19 : from.item
        if (allowed.includes(item) && src.n > 0 && m.to.reduce((a, id) => a + (P[id] ? this.need(P[id], item) : 0), 0) > mc.items.length) pull = item
      }
      if (mc.t <= 0 && pull >= 0 && !yields && mc.items.length < 20 && (last === undefined || last > gap)) {
        this.takeOne(from, pull)
        mc.items.push(0)
        if (sorter) {
          mc.carry!.push(pull)
          mc.dest!.push(spur)
        }
        mc.t = 0.12
      }
      // Advance. The lead item blocks when its destination is full; the others keep their spacing.
      for (let k = 0; k < mc.items.length; k++) {
        const limit = k === 0 ? end : mc.items[k - 1] - gap
        mc.items[k] = Math.min(limit, mc.items[k] + dt * speed)
      }
      if (mc.items.length && mc.items[0] >= end) {
        const item = sorter ? mc.carry![0] : m.kind === 'rail' ? 19 : from.item
        const targets = sorter ? [m.to[mc.dest![0]], ...m.to.filter((_, k) => k !== mc.dest![0])] : m.to
        let ok = false
        for (const id of targets) {
          const dest = P[id],
            ds = this.sta(id)
          if (!dest) continue
          if (dest.kind === 'make') {
            const k = slots(dest).indexOf(item)
            if (k >= 0 && ds.i[k] < dest.cap && this.accepts(dest, item)) {
              ds.i[k]++
              ok = true
            }
          } else if (dest.kind === 'room' && !ds.w && ds.t !== 1 && this.exists(dest)) {
            ds.w = 1
            ok = true
          } else if (dest.kind === 'shelf' || dest.kind === 'ferry') {
            const k = dest.items.indexOf(item)
            if (k >= 0 && ds.i[k] < dest.cap && this.accepts(dest, item) && (dest.kind === 'shelf' || this.need(dest, item) > 0)) {
              ds.i[k]++
              ok = true
            }
          }
          if (ok) break
        }
        if (ok) {
          mc.items.shift()
          if (sorter) {
            mc.carry!.shift()
            mc.dest!.shift()
          }
        }
      }
    }
  }
  // Customers ---------------------------------------------------------------
  private flows(r: number) {
    const out: Station[] = []
    for (const p of this.visible(r)) {
      // (In the town a shop serves only once a road leads to it.)
      if (r === TOWN && !this.townShopWorks(p.group)) continue
      if (p.kind === 'till' || p.kind === 'desk') out.push(p)
      if (p.kind === 'pass') out.push(p)
    }
    return out
  }
  spawnGuest(r: number, force = false) {
    const s = this.s,
      flows = this.flows(r)
    if (!flows.length) return false
    const mine = s.guests.filter((g) => g.r === r)
    const people = r === TOWN ? this.townPeople() : 0
    const cap = r === TOWN ? Math.min(maxGuests, 4 + Math.ceil(people / 2)) : Math.min(maxGuests, 10 + 2 * rep(s))
    if (!force && mine.length >= cap) return false
    const waiting = mine.filter((g) => g.st <= 3).length
    if (!force && waiting >= 16) return false
    const flow = flows[Math.floor(Math.random() * flows.length)]
    const id = ++s.guestId,
      roll = Math.random()
    const tip = id % 11 === 0 ? 1 : id % 17 === 0 ? 2 : 0
    // Customers of a shop in the open land (1.15.0) come in from the east edge of the scene.
    const door = this.door(r, flow, false, id)
    const g: Guest = {
      id,
      r,
      x: door.x,
      y: door.y + (Math.random() - 0.5) * 0.6,
      st: 0,
      k: 5 + (id % 8),
      it: -1,
      n: tip === 1 ? 16 : roll < 0.5 ? 2 + (id % 2) : roll < 0.85 ? 4 + (id % 3) : 8 + (id % 5),
      w: 0,
      flow: flow.id,
      room: '',
      mood: 0,
      tip,
      sp: 0.85 + ((id * 7919) % 100) / 300,
      want: -1,
    }
    if (flow.kind === 'till') {
      const shelf = P[flow.use]
      if (shelf && shelf.items.length) g.want = shelf.items[id % shelf.items.length]
    } else if (flow.kind === 'pass') g.want = flow.item
    // (Happy residents buy more, 1.19.0.)
    if (r === TOWN) g.n = Math.max(1, Math.round(g.n * (0.6 + s.town.joy / 100)))
    s.guests.push(g)
    return true
  }
  private guests(r: number, dt: number) {
    const s = this.s
    s.spawn[r] -= dt
    if (s.spawn[r] <= 0) {
      // An open shop (1.15.0) brings its own customers on top of the scene's.
      const open = shops.filter((sh) => sh.r === r && this.isOpen(sh.group)).length
      // The town's shoppers are its residents: the more there are, the more often one comes out.
      const every =
        r === TOWN
          ? clamp(26 / (this.townPeople() + 1), 0.4, 8) * (this.rushing ? 0.5 : 1)
          : (clamp(regions[r].spawn / (1 + 0.09 * rep(s)), 0.8, 9) * (this.rushing ? 0.5 : 1)) / (1 + 0.7 * open)
      s.spawn[r] = every * (0.7 + Math.random() * 0.6)
      if (s.firstStock || r > 0 || s.orders) this.spawnGuest(r)
    }
    // Queue order per flow: lower id is earlier.
    const lines = new Map<string, Guest[]>()
    for (const g of s.guests)
      if (g.r === r && (g.st === 2 || g.st === 3)) {
        const l = lines.get(g.flow) || []
        l.push(g)
        lines.set(g.flow, l)
      }
    for (const l of lines.values()) l.sort((a, b) => a.id - b.id)
    const speed = 2.7 * (this.rushing ? 1.15 : 1)
    for (let i = s.guests.length - 1; i >= 0; i--) {
      const g = s.guests[i]
      if (g.r !== r) continue
      const flow = P[g.flow]
      if (!flow || !this.exists(flow)) {
        s.guests.splice(i, 1)
        continue
      }
      const line = lines.get(g.flow) || [],
        k = line.indexOf(g)
      if (g.st === 0) {
        if (flow.kind === 'till') {
          const shelf = P[flow.use]
          // Shoppers wander: two in three first drift to a spot along the path before they browse.
          if (g.w === 0 && g.id % 3 !== 0) {
            const stroll = { x: clamp(shelf.x - 9 + (g.id % 13) * 1.5, 2.5, regions[r].w - 3), y: 12.1 + (g.id % 4) * 0.3 }
            if (this.move(g, stroll, speed * g.sp * 0.8, dt, 'g' + g.id, r)) g.w = 1
            continue
          }
          const spot = { x: shelf.x + ((g.id % 3) - 1) * 0.6, y: shelf.y + 1.3 + (g.id % 2) * 0.25 }
          if (this.move(g, spot, speed * g.sp, dt, 'g' + g.id, r)) {
            g.st = 1
            g.w = 0
          }
        } else g.st = 2
      } else if (g.st === 1) {
        const shelf = P[flow.use],
          ss = this.sta(shelf.id)
        const have = shelf.items.map((it, j) => j).filter((j) => ss.i[j] > 0)
        if (have.length) {
          const wanted = have.find((j) => shelf.items[j] === g.want)
          const j = wanted !== undefined ? wanted : have[(g.id + Math.floor(g.w * 3)) % have.length]
          const local = madeIn(r).includes(shelf.items[j])
          const n = Math.min(local ? g.n : Math.max(1, Math.round(g.n * demandWave(r))), ss.i[j])
          ss.i[j] -= n
          g.it = shelf.items[j]
          g.n = n
          g.st = 2
          g.w = 0
          g.mood = 0
        } else {
          g.w += dt
          if (g.w > 12) g.mood = 1
          if (g.w > 26) this.leave(g, true)
        }
      } else if (g.st === 2 || g.st === 3) {
        const spot = queueSpot(flow, Math.max(0, k))
        const there = this.move(g, spot, speed * g.sp, dt, 'g' + g.id, r)
        if (there && g.st === 2) {
          g.st = 3
          g.w = 0
        }
        if (g.st === 3) {
          g.w += dt
          if (g.w > 14 && k > 0) g.mood = 1
          if (k === 0 && there) this.serve(g, flow, r, dt)
          if (g.w > (flow.kind === 'desk' ? 95 : 70)) this.leave(g, true)
        }
      } else if (g.st === 4) {
        const dest = P[g.room]
        const spot = flow.kind === 'desk' ? inside(dest) : seat(dest)
        if (this.move(g, spot, speed * g.sp, dt, 'g' + g.id, r)) {
          g.st = 5
          g.w = 0
          if (dest.kind === 'table') this.sta(dest.id).t = 2
        }
      } else if (g.st === 5) {
        const dest = P[g.room],
          ds = this.sta(dest.id)
        g.w += dt
        if (g.w >= dest.time) {
          ds.t = dest.kind === 'table' ? 3 : 2
          ds.p = 0
          if (dest.kind === 'room') {
            ds.w = 0
            if (!this.hired('i.house') && r === s.region) this.notice('msg.room')
            const spring = P['i.spring']
            if (this.exists(spring) && this.sta(spring.id).n > 0 && g.id % 2 === 0) {
              g.st = 7
              continue
            }
            if (g.id % 3 !== 1 || g.tip) {
              const tip = 6 + (g.id % 5) * 3 + (g.tip === 2 ? 20 : 0)
              s.tips += tip
              s.drops.push({ x: dest.x + 0.9, y: dest.y + 0.6, r, age: 0, cash: tip })
              this.effect('tip', dest, tip, r)
            }
          } else if (!jobs.some((j) => j.r === dest.r && j.targets.includes('table') && this.hired(j.id)) && r === s.region) this.notice('msg.plate')
          this.leave(g, false)
        }
      } else if (g.st === 7) {
        const spring = P['i.spring']
        if (this.move(g, inside(spring), speed * g.sp, dt, 'g' + g.id, r)) {
          const ss = this.sta(spring.id)
          if (ss.n > 0) {
            ss.n--
            g.st = 8
            g.w = 0
          } else this.leave(g, false)
        }
      } else if (g.st === 8) {
        g.w += dt
        if (g.w >= 6) {
          const spring = P['i.spring']
          this.earn(spring.cost + (g.tip === 2 ? 20 : 0), spring, r, false)
          s.orders++
          this.leave(g, false)
        }
      } else if (g.st === 6) {
        if (this.move(g, this.door(r, flow, true, g.id), speed * g.sp, dt, 'g' + g.id, r)) {
          s.guests.splice(i, 1)
          this.legs.delete('g' + g.id)
        }
      }
    }
  }
  // Where a customer of this flow comes in and leaves: the scene's entry, or its east edge for a shop in
  // the open land.
  door(r: number, flow?: Station, leaving = false, id = 0) {
    const reg = regions[r]
    // In the town (1.18.0) people come out of their homes and go back to the same one.
    if (r === TOWN) return this.townHome(id) || reg.entry
    return flow && flow.x > reg.core ? { x: reg.w - 1.9, y: 12.4 } : leaving ? reg.exit : reg.entry
  }
  private leave(g: Guest, sad: boolean) {
    g.st = 6
    g.w = 0
    g.mood = sad ? 1 : 2
    if (sad) this.effect('sad', g, -1, g.r)
  }
  private serve(g: Guest, flow: Station, r: number, dt: number) {
    const s = this.s,
      fs = this.sta(flow.id)
    const v = this.attendSpeed(flow.id)
    const byPlayer = v === 1 && this.target === flow.id
    const bonus = this.rushing ? 1.25 : 1
    if (flow.kind === 'till') {
      if (v <= 0) return
      fs.p += (dt * v) / 0.6
      if (fs.p < 1) return
      fs.p = 0
      const foreign = !stations.some((p) => p.r === r && (p.kind === 'make' || p.kind === 'source') && p.item === g.it)
      let n = Math.round(price[g.it] * g.n * (foreign ? importPremium[r] : 1) * bonus)
      if (g.tip === 2) {
        n += 15
        s.tips += 15
        this.notice('msg.gold', { n: 15 })
        this.effect('gold', flow, 15, r)
      }
      s.orders++
      s.sold[r] += g.n
      this.earn(n, flow, r, byPlayer)
      if (r === TOWN) this.townSold(g.it, g.n)
      g.mood = 2
      g.st = 6
      g.w = 0
      // A shop where people eat in (1.17.0): sit down at a free table of the scene, if there is one.
      if (flow.dine) {
        const table = this.visible(r).find((p) => p.kind === 'table' && this.sta(p.id).t === 0)
        if (table) {
          const ts = this.sta(table.id)
          ts.t = 1
          ts.n = g.id
          g.room = table.id
          g.st = 4
        }
      }
    } else if (flow.kind === 'desk') {
      const room = this.visible(r).find((p) => p.kind === 'room' && this.sta(p.id).t === 0 && this.sta(p.id).w === 1)
      const bath = this.sta('i.bath')
      if (!room || bath.n <= 0) {
        if (g.w > 3) g.mood = 1
        if (bath.n <= 0 && this.warn <= 0 && r === s.region) {
          this.notice('msg.paper')
          this.warn = 10
        }
        return
      }
      if (v <= 0) return
      fs.p += (dt * v) / flow.time
      if (fs.p < 1) return
      fs.p = 0
      bath.n--
      const rs = this.sta(room.id)
      rs.t = 1
      rs.n = g.id
      g.room = room.id
      s.checkins++
      s.orders++
      this.earn(Math.round(room.cost * bonus), flow, r, byPlayer)
      g.st = 4
      g.mood = 2
      g.w = 0
    } else if (flow.kind === 'pass') {
      const table = this.visible(r).find((p) => p.kind === 'table' && this.sta(p.id).t === 0)
      if (!table || fs.n <= 0) {
        if (g.w > 6) g.mood = 1
        return
      }
      if (v <= 0) return
      fs.p += (dt * v) / 0.6
      if (fs.p < 1) return
      fs.p = 0
      fs.n--
      const ts = this.sta(table.id)
      ts.t = 1
      ts.n = g.id
      g.room = table.id
      g.it = flow.item
      g.n = 1
      s.served++
      s.orders++
      s.sold[r]++
      this.earn(Math.round(price[flow.item] * bonus), flow, r, byPlayer)
      g.st = 4
      g.mood = 2
      g.w = 0
    }
  }
  // Movement with cached legs. Off-screen regions move in straight lines.
  private move(o: Point, target: Point, speed: number, dt: number, key: string, r: number) {
    const len = dt * speed
    let goal = target
    if (r === this.s.region) {
      let leg = this.legs.get(key)
      if (!leg || leg.tx !== target.x || leg.ty !== target.y) {
        // Town residents (1.18.0) keep to the roads when a road route joins the two places.
        const road = r === TOWN && key[0] === 'g' ? roadPath(this.s.town, this.townRoads(), o, target) : undefined
        leg = { tx: target.x, ty: target.y, points: road || path(o, target, this.solids(r), regions[r].w) }
        this.legs.set(key, leg)
      }
      goal = leg.points[0]
      const d = distance(goal, o)
      if (d > len) {
        o.x += ((goal.x - o.x) * len) / d
        o.y += ((goal.y - o.y) * len) / d
        return false
      }
      o.x = goal.x
      o.y = goal.y
      if (leg.points.length > 1) {
        leg.points.shift()
        return false
      }
      return true
    }
    const d = distance(goal, o)
    if (d > len) {
      o.x += ((goal.x - o.x) * len) / d
      o.y += ((goal.y - o.y) * len) / d
      return false
    }
    o.x = goal.x
    o.y = goal.y
    return true
  }
  // Discoveries (1.13.0) ------------------------------------------------------
  // Small finds appear now and then in the open zones of the scene the player is in, apples drop in the
  // orchard, butterflies flutter. Walking over one collects it. Chests open once; the picnic blanket
  // gives a short rest once every five minutes.
  private findsStep(dt: number) {
    const s = this.s,
      q = s.player,
      r = s.region
    if (this.findsRegion !== r) {
      this.findsRegion = r
      this.finds = []
      this.findTimer = 3
    }
    const solid = this.solids(r)
    const open = zones.filter((z) => z.r === r && this.isOpen(z.group))
    this.findTimer -= dt
    if (this.findTimer <= 0 && open.length) {
      this.findTimer = 6 + Math.random() * 6
      const z = open[Math.floor(Math.random() * open.length)],
        kind = z.kinds[Math.floor(Math.random() * z.kinds.length)]
      const cap: Record<FindKind, number> = { wild: 2, mush: 3, fly: 4, apple: 3, shell: 3 }
      if (this.finds.filter((f) => f.kind === kind).length < cap[kind])
        for (let k = 0; k < 8; k++) {
          const x = z.x0 + Math.random() * (z.x1 - z.x0),
            y = z.y0 + Math.random() * (z.y1 - z.y0)
          if (blocked(x, y, solid, 0.25) || distance({ x, y }, q) < 2.5) continue
          // Four rare wildflowers; the four-leaf clover is the rarest.
          const sub = kind === 'wild' ? [0, 0, 1, 1, 2, 2, 3][Math.floor(Math.random() * 7)] : kind === 'shell' ? Math.floor(Math.random() * 3) : 0
          this.finds.push({ id: ++this.findId, kind, sub, x, y, age: 0, life: kind === 'fly' ? 60 : kind === 'wild' ? 120 : 150, vx: 0, vy: 0, fall: 0 })
          break
        }
    }
    const trees = appleTrees.filter((a) => r === 0 && this.isOpen(a.group))
    this.appleTimer -= dt
    if (this.appleTimer <= 0 && trees.length) {
      this.appleTimer = 18 + Math.random() * 14
      if (this.finds.filter((f) => f.kind === 'apple').length < 3) {
        const a = trees[Math.floor(Math.random() * trees.length)]
        this.finds.push({ id: ++this.findId, kind: 'apple', sub: 0, x: a.x + (Math.random() - 0.5) * 2, y: a.y + 1.0 + Math.random() * 0.7, age: 0, life: 90, vx: 0, vy: 0, fall: 0.6 })
      }
    }
    for (let i = this.finds.length - 1; i >= 0; i--) {
      const f = this.finds[i]
      f.age += dt
      f.fall = Math.max(0, f.fall - dt)
      if (f.kind === 'fly') {
        // A lazy flutter that keeps to its zone.
        f.vx += (Math.random() - 0.5) * dt * 2.4
        f.vy += (Math.random() - 0.5) * dt * 2.4
        const v = Math.hypot(f.vx, f.vy)
        if (v > 0.5) {
          f.vx *= 0.5 / v
          f.vy *= 0.5 / v
        }
        const z = open.find((z) => f.x >= z.x0 - 1 && f.x <= z.x1 + 1 && f.y >= z.y0 - 1 && f.y <= z.y1 + 1)
        if (z) {
          if (f.x < z.x0 || f.x > z.x1) f.vx = (f.x < z.x0 ? 1 : -1) * Math.abs(f.vx)
          if (f.y < z.y0 || f.y > z.y1) f.vy = (f.y < z.y0 ? 1 : -1) * Math.abs(f.vy)
        }
        f.x += f.vx * dt
        f.y = clamp(f.y + f.vy * dt, minY, maxY)
      }
      if (f.fall <= 0 && distance(f, q) < (f.kind === 'fly' ? 0.8 : 0.7)) {
        this.finds.splice(i, 1)
        const n = Math.round(findReward[f.kind] * ECON)
        s.cash += n
        s.found[f.kind] = (s.found[f.kind] || 0) + 1
        this.effect('find', f, findKinds.indexOf(f.kind) * 10 + f.sub, r)
        this.notice('find.' + f.kind + (f.kind === 'wild' ? f.sub : ''), { n })
        continue
      }
      if (f.age > f.life) this.finds.splice(i, 1)
    }
    for (const sp of spots) {
      if (sp.r !== r || !this.isOpen(sp.group)) continue
      const d = distance(sp, q)
      if (sp.kind === 'chest' && d < 0.9 && !s.chests.includes(sp.id)) {
        const n = Math.round(sp.reward * ECON)
        s.cash += n
        s.chests.push(sp.id)
        this.effect('chest', sp, n, r)
        this.notice('find.chest', { n })
        this.commit()
      }
      if (sp.kind === 'picnic') {
        this.rest = d < 0.9 && !this.vel.x && !this.vel.y ? this.rest + dt : 0
        if (this.rest > 2.5 && this.now() - s.picnic > 300000) {
          const n = Math.round(sp.reward * ECON)
          s.cash += n
          s.picnic = this.now()
          this.rest = 0
          this.effect('picnic', sp, n, r)
          this.notice(sp.r ? 'find.rest' + sp.r : 'find.picnic', { n })
          this.commit()
        }
      }
    }
  }
  // Rain (1.13.0) waters the herb beds a little, in whatever scene they are, while the weather is on.
  private weatherStep(dt: number) {
    const s = this.s
    const rain = this.rain()
    if (rain < 0.3) return
    for (const p of stations) if (p.kind === 'source' && p.water && this.regionOpen(p.r) && this.exists(p)) this.sta(p.id).w = Math.min(1, this.sta(p.id).w + dt * 0.04 * rain)
  }
  // Nearest spot that is not inside anything solid (a spiral search).
  private freeSpot(q: Point, solid: Station[]) {
    const w = this.region.w
    for (let d = 0.25; d < 6; d += 0.25)
      for (let a = 0; a < 16; a++) {
        const x = clamp(q.x + Math.cos((a / 16) * Math.PI * 2) * d, minX, w - minX),
          y = clamp(q.y + Math.sin((a / 16) * Math.PI * 2) * d, minY, maxY)
        if (!blocked(x, y, solid)) return { x, y }
      }
    return { x: this.region.arrive.x, y: this.region.arrive.y }
  }
  // Travel mounts (1.13.0).
  buyMount() {
    const s = this.s,
      next = mounts[s.mount + 1]
    if (!next || next.cost > s.cash) return false
    s.cash -= next.cost
    s.mount++
    s.ride = true
    this.notice('mount.got', { name: t(next.key) })
    this.effect('unlock', s.player, -1, s.region)
    this.commit()
    return true
  }
  setRide(on: boolean) {
    if (!this.s.mount) return
    this.s.ride = on
    this.commit()
  }
  // Animals (1.12.0) ------------------------------------------------------------
  // The animals of a scene: born somewhere in their pens when the scene is first looked at, kept until a
  // pen opens or closes. Positions are not saved; only when each was last petted is.
  animals(r: number): Animal[] {
    const key = this.s.open.join('|')
    if (key !== this.herdKey) {
      this.herdKey = key
      this.herd.clear()
    }
    let a = this.herd.get(r)
    if (!a) {
      a = []
      for (const pen of pens)
        if (pen.r === r && this.isOpen(pen.group))
          for (let i = 0; i < pen.n; i++) {
            const x = pen.x0 + Math.random() * (pen.x1 - pen.x0),
              y = pen.y0 + Math.random() * (pen.y1 - pen.y0)
            a.push({ id: pen.id + i, pen: pen.id, kind: pen.kind, x, y, tx: x, ty: y, wait: Math.random() * 3, face: Math.random() < 0.5 ? 1 : -1, mood: 0, shy: 0, hop: 0 })
          }
      this.herd.set(r, a)
    }
    return a
  }
  // Wander between rests, look up and call when the player comes close (then ignore them for a while).
  private animalsStep(dt: number) {
    const s = this.s,
      q = s.player,
      r = s.region,
      solid = this.solids(r)
    for (const a of this.animals(r)) {
      const pen = penById[a.pen]
      a.mood = Math.max(0, a.mood - dt)
      a.shy = Math.max(0, a.shy - dt)
      a.hop = Math.max(0, a.hop - dt)
      if (a.shy <= 0 && distance(a, q) < 1.7) {
        a.mood = 2.2
        a.shy = 7
        a.hop = 0.5
        a.face = q.x < a.x ? -1 : 1
        a.wait = Math.max(a.wait, 1.6)
        this.effect('react', a, animalKinds.indexOf(a.kind), r)
      }
      if (a.wait > 0) {
        a.wait -= dt
        continue
      }
      const dx = a.tx - a.x,
        dy = a.ty - a.y,
        len = Math.hypot(dx, dy)
      if (len < 0.05) {
        a.wait = 1.5 + Math.random() * 4
        for (let k = 0; k < 8; k++) {
          const x = pen.x0 + Math.random() * (pen.x1 - pen.x0),
            y = pen.y0 + Math.random() * (pen.y1 - pen.y0)
          if (!blocked(x, y, solid, 0.3) && distance({ x, y }, q) > 1.2) {
            a.tx = x
            a.ty = y
            break
          }
        }
        continue
      }
      const k = Math.min(1, ((a.kind === 'duck' ? 0.7 : 0.42) * dt) / len)
      a.x += dx * k
      a.y += dy * k
      a.face = dx < 0 ? -1 : 1
    }
  }
  // Petting: a small coin bonus once per animal every 45 s, only from close by. Returns the bonus, 0 when
  // the animal was petted recently, -1 when the player is too far away.
  pet(a: Animal) {
    const s = this.s
    if (distance(a, s.player) > 2.6) return -1
    const last = s.pet[a.id] || 0
    if (Date.now() - last < 45000) return 0
    const bonus = Math.round(6 * ECON)
    s.cash += bonus
    s.pet[a.id] = Date.now()
    a.mood = 2.5
    a.hop = 0.6
    a.wait = Math.max(a.wait, 2)
    a.face = s.player.x < a.x ? -1 : 1
    this.effect('pet', a, bonus, s.region)
    this.commit()
    return bonus
  }
  // Helpers -----------------------------------------------------------------
  need(to: Station, cargo: number) {
    const st = this.sta(to.id)
    if (to.kind === 'make') {
      const k = slots(to).indexOf(cargo)
      return k < 0 || !this.accepts(to, cargo) ? 0 : Math.max(0, this.targetOf(to, cargo) - st.i[k])
    }
    if (to.kind === 'shelf') {
      const k = to.items.indexOf(cargo)
      return k < 0 || !this.accepts(to, cargo) ? 0 : Math.max(0, this.targetOf(to, cargo) - st.i[k])
    }
    if (to.kind === 'ferry') {
      // A crate wants only what some open scene can still take: surplus stays on the source pile or
      // sells locally instead of being shipped to a place that cannot use it.
      const k = to.items.indexOf(cargo)
      if (k < 0 || !this.canShip(to, cargo)) return 0
      return Math.max(0, Math.min(to.cap - st.i[k], this.shipRoom(cargo, to.r) - st.i[k]))
    }
    if (to.kind === 'room') return cargo === 19 && !st.w && st.t !== 1 ? 1 : 0
    if (to.kind === 'bath' || to.kind === 'spring') return cargo === to.items[0] ? Math.max(0, to.cap - st.n) : 0
    if (to.kind === 'pass') return cargo === to.item && this.accepts(to, cargo) ? Math.max(0, this.targetOf(to, cargo) - st.n) : 0
    if (to.kind === 'source') return to.water && cargo === 18 && st.w < 0.55 ? 2 : 0
    return 0
  }
  supply(from: Station, g = -1) {
    const st = this.sta(from.id)
    if (from.kind === 'land') {
      const k = from.items.indexOf(g)
      return k < 0 ? 0 : st.i[k]
    }
    return from.kind === 'source' || from.kind === 'make' || from.kind === 'laundry' ? st.n : 0
  }
  cargoOf(from: Station) {
    return from.kind === 'laundry' ? 19 : from.item
  }
  // Every item a helper could pick up here (landing piles hold several kinds).
  private cargos(from: Station) {
    if (from.kind === 'land') return from.items.filter((g) => this.supply(from, g) > 0)
    return [this.cargoOf(from)]
  }
  takeOne(from: Station, g: number) {
    const st = this.sta(from.id)
    if (from.kind === 'land') st.i[from.items.indexOf(g)]--
    else if (from.kind === 'source' && from.sweep) {
      // Clear the highest grown slot so the field empties from the back.
      for (let i = SLOTS - 1; i >= 0; i--) {
        const bit = 2 ** i
        if (Math.floor(st.m / bit) % 2) {
          st.m -= bit
          break
        }
      }
      st.n = Math.max(0, st.n - 1)
    } else st.n--
  }
  private assign(j: Job, h: Hand) {
    const s = this.s
    if (j.targets.length) {
      const targets = this.visible(j.r).filter(
        (p) => j.targets.includes(p.kind) && ((p.kind === 'table' && this.sta(p.id).t === 3) || (p.kind === 'room' && this.sta(p.id).t === 2)),
      )
      if (targets.length) {
        targets.sort((a, b) => distance(a, h) - distance(b, h))
        h.task = targets[0].id
        h.to = targets[0].id
        h.ph = 4
        return
      }
    }
    // Candidate routes: the player's assignment if any, else the job's own routes; a carrier with
    // nothing to do on them helps with any request in the scene that no hired helper covers. A
    // product filter narrows what the helper will carry.
    const cfg = s.staffCfg[j.id]
    let best = this.pick(j, cfg, cfg?.routes?.length ? cfg.routes : j.routes)
    if (!best && !cfg?.routes?.length && j.kind === 'carry') best = this.pick(j, cfg, this.gapRoutes(j.r))
    if (best) {
      h.cargo = best.g
      h.from = best.from.id
      h.to = best.to.id
      h.ph = 1
      return
    }
    if (j.at) {
      h.to = j.at
      h.ph = 3
      // A server only leaves the counter when burgers are waiting on the bench.
    }
  }
  // The most useful carry among some routes: the biggest fillable request, longest-waiting first.
  private pick(j: Job, cfg: StaffCfg | undefined, pairs: [string, string][]) {
    const h = this.s.hands[j.id]
    let best: { score: number; from: Station; to: Station; g: number } | undefined
    for (const [a, b] of pairs) {
      const from = P[a],
        to = P[b]
      if (!from || !to || !this.exists(from) || !this.exists(to)) continue
      for (const g of this.cargos(from)) {
      if (cfg?.items?.length && !cfg.items.includes(g)) continue
      const have = this.supply(from, g),
        want = this.need(to, g)
      if (!have || !want) continue
      let score = Math.min(have, want)
      const key = to.id + ':' + g,
        age = this.reqAge.get(key) || 0
      score += Math.min(20, age * 0.5)
      // Fairness (1.14.2): a request nobody has delivered to for a while climbs above requests that are
      // fed all the time, so a helper with many routes serves every one in turn. (Before, the village
      // stocker kept refilling the shelf, which customers empty as fast as it is filled, and never
      // took anything to the crate.)
      const unfed = Math.min(age, this.clock - (this.fedAt.get(key) ?? -1e9))
      score += Math.min(40, Math.max(0, unfed - 15) * 0.8)
      // Nearby work first: a little less for a long walk.
      if (h) score -= 0.12 * (distance(h, from) + distance(from, to))
      if (to.kind === 'shelf' && this.sta(to.id).i[to.items.indexOf(g)] === 0) score += 10
      // Feed higher-tier recipes: a brewed tea is worth more than the dried herb sold raw.
      if (to.kind === 'make' && price[to.item] > price[g] * 1.5) score += 8
      if (to.kind === 'room' || to.kind === 'bath') score += 15
      if (to.kind === 'source') score += 10
      if (to.kind === 'ferry') score += this.sta(to.id).i[to.items.indexOf(g)] === 0 ? 4 : -2
      if (to.kind === 'make' && this.sta(to.id).i[slots(to).indexOf(g)] >= 4) score -= 5
      if (from.kind === 'make' && this.sta(from.id).n >= from.cap - 1) score += 6
      if (from.kind === 'land') score += 12
      if (!best || score > best.score) best = { score, from, to, g }
      }
    }
    return best
  }
  private helper(j: Job, dt: number) {
    const s = this.s,
      h = s.hands[j.id],
      lv = s.hired[j.id].lv
    if (!h) return
    const work = helperWork(lv[2]),
      cap = helperCarry(lv[1]),
      walk = helperWalk(lv[0])
    if (j.kind === 'town') return this.townHelper(j, h, dt, walk, work)
    if (h.ph === 3) {
      // Attending: leave when a carry task is available or targets appeared.
      if (this.dispatch <= 0 && (j.routes.length || j.targets.length)) {
        const keep = h.to
        this.assign(j, h)
        if (h.ph === 3) h.to = keep
        else this.legs.delete('h' + j.id)
      }
      if (h.ph === 3) {
        this.move(h, front(P[h.to]), walk, dt, 'h' + j.id, j.r)
        return
      }
    }
    if (h.ph === 4) {
      const p = P[h.task],
        st = this.sta(p.id)
      const dirty = (p.kind === 'table' && st.t === 3) || (p.kind === 'room' && st.t === 2)
      if (!dirty) {
        h.ph = 0
        return
      }
      if (this.move(h, front(p), walk, dt, 'h' + j.id, j.r)) {
        st.p += (dt * work) / (p.kind === 'room' ? 2.6 : 2.2)
        if (st.p >= 1) {
          st.p = 0
          st.t = 0
          s.washes++
          this.effect('ready', p, -1, p.r)
          h.ph = 0
        }
      }
      return
    }
    if (!h.ph) {
      if (this.dispatch <= 0) this.assign(j, h)
      if (!h.ph) {
        this.move(h, j.home, walk, dt, 'h' + j.id, j.r)
        return
      }
    }
    const p = P[h.ph === 1 ? h.from : h.to]
    if (!p || !this.exists(p)) {
      h.ph = h.qty ? 2 : 0
      if (!h.ph) h.qty = 0
      return
    }
    if (!this.move(h, front(p), walk, dt, 'h' + j.id, j.r)) return
    h.delay -= dt
    if (h.delay > 0) return
    const st = this.sta(p.id)
    if (h.ph === 1) {
      const to = P[h.to]
      const limit = Math.min(cap, this.need(to, h.cargo) || 0)
      if (this.supply(p, h.cargo) > 0 && h.qty < limit) {
        this.takeOne(p, h.cargo)
        h.qty++
        h.delay = 0.16 / work
        this.effect('hpick', p, h.cargo, p.r)
      } else h.ph = h.qty ? 2 : 0
    } else {
      if (!h.qty) {
        h.ph = 0
        return
      }
      const g = h.cargo
      let ok = false
      if (p.kind === 'make') {
        const k = slots(p).indexOf(g)
        if (k >= 0 && st.i[k] < p.cap) {
          st.i[k]++
          ok = true
        }
      } else if (p.kind === 'shelf' || p.kind === 'ferry') {
        const k = p.items.indexOf(g)
        if (k >= 0 && st.i[k] < p.cap) {
          st.i[k]++
          ok = true
          if (p.kind === 'shelf') s.firstStock = true
        }
      } else if (p.kind === 'room') {
        if (!st.w && st.t !== 1) {
          st.w = 1
          ok = true
        }
      } else if (p.kind === 'bath' || p.kind === 'spring' || p.kind === 'pass') {
        if (st.n < p.cap) {
          st.n++
          ok = true
        }
      } else if (p.kind === 'source' && p.water) {
        st.w = Math.min(1, st.w + 0.5)
        ok = true
      }
      if (ok) {
        h.qty--
        h.delay = 0.16 / work
        this.fedAt.set(p.id + ':' + g, this.clock)
        this.effect('hput', p, g, p.r)
        if (!h.qty) h.ph = 0
      } else {
        // Destination full: find another taker for the same cargo, else wait.
        const alt = [...jobById[j.id].routes, ...this.gapRoutes(j.r)]
          .map(([, b]) => P[b])
          .find((q) => q && q.id !== p.id && this.exists(q) && this.need(q, g) > 0)
        if (alt) h.to = alt.id
        else if (j.at) {
          // Counter full: go back to serving and bring the stack along for later.
          h.ph = 3
          h.to = j.at
          this.legs.delete('h' + j.id)
        } else h.delay = 0.8
      }
    }
  }
}
