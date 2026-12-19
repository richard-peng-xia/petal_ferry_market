import dict from './text.json'
export function t(k: string, args: Record<string, string | number> = {}) {
  const s = (dict as Record<string, string>)[k]
  if (!s) throw Error('Unknown string ' + k)
  return s.replace(/\{(\w+)\}/g, (_, p) => String(args[p] ?? ''))
}
export type Point = { x: number; y: number }
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
// Pixels per tile. The ground is drawn with a mild top-down perspective.
export const X = 60,
  Y = 43,
  HEIGHT = 18

// ---------------------------------------------------------------------------
// Items. The integer index is the durable item ID used in saves and icons.
export const goods = [
  'r.flower', // 0
  'r.egg', // 1
  'r.berry', // 2
  'r.lotus', // 3
  'r.flour', // 4
  'p.bouquet', // 5
  'p.eggs', // 6
  'p.jam', // 7
  'p.crisp', // 8
  'p.roll', // 9
  'p.patty', // 10
  'p.burger', // 11
  'r.mint', // 12
  'r.mum', // 13
  'r.osm', // 14
  'p.dried', // 15
  'p.tea', // 16
  'p.balm', // 17
  'r.water', // 18
  'p.towel', // 19
  'r.paper', // 20
  'r.honey', // 21
  'p.honey', // 22
  'r.cpaper', // 23
  'r.candle', // 24
  'p.lantern', // 25
  'r.sugar', // 26
  'p.sugar', // 27
  'r.fish', // 28
  'p.grilled', // 29
  'r.wheat', // 30
  'p.bread', // 31
  'r.tealeaf', // 32
  'p.roasted', // 33
  'p.driedfish', // 34
  'p.jambun', // 35
  'p.honeytea', // 36
  'p.toast', // 37
  'r.milk', // 38 (1.12.0: the estate)
  'p.cheese', // 39
  'p.icecream', // 40
  'p.milktea', // 41
  'r.wool', // 42
  'p.yarn', // 43
  'p.scarf', // 44
  'r.chive', // 45 (1.15.0: the dumpling house)
  'r.dough', // 46
  'r.filling', // 47
  'r.rawdump', // 48
  'p.steamdump', // 49
  'p.frydump', // 50
  'p.tangyuan', // 51
  'r.clay', // 52 (1.15.0: the pottery studio)
  'r.blank', // 53
  'p.cup', // 54
  'p.flowerpot', // 55
  'p.vase', // 56
  'r.noodle', // 57 (1.15.0: the noodle house)
  'r.scallion', // 58
  'p.plainnoodle', // 59
  'p.scalnoodle', // 60
  'p.eggnoodle', // 61
  'p.pumpkin', // 62 (1.20.0: grown in the defended field)
]
// Base sale price per item (0 = not sold directly).
export const price: number[] = []
for (const [i, v] of Object.entries({
  5: 12,
  6: 16,
  7: 22,
  8: 26,
  11: 52,
  15: 20,
  16: 44,
  17: 80,
  22: 34,
  25: 66,
  27: 38,
  29: 70,
  31: 48,
  33: 90,
  34: 46,
  35: 90,
  36: 120,
  37: 100,
  38: 18,
  39: 56,
  40: 64,
  41: 110,
  43: 40,
  44: 120,
  49: 20,
  50: 24,
  51: 18,
  54: 14,
  55: 18,
  56: 40,
  59: 30,
  60: 40,
  61: 48,
  62: 26,
}))
  price[+i] = v
for (let i = 0; i < goods.length; i++) price[i] ||= 0

// ---------------------------------------------------------------------------
// Regions (scenes). Each is a separate map reached by ferry.
export type Region = {
  id: number
  key: string
  w: number
  entry: Point
  exit: Point
  music: string
  cost: number // paid at the previous region's gate
  goal: { stat: 'sold' | 'checkins' | 'served'; n: number }
  spawn: number // base seconds between customers
  arrive: Point // where the ferry drops the player
  pier: number // x of the delivery pier at the bottom shore (tiles)
  core: number // width of the original working area (tiles); east of it lies open land (1.14.0)
}
export const regions: Region[] = [
  {
    id: 0,
    key: 'map.1',
    w: 78,
    entry: { x: 0.7, y: 12.1 },
    exit: { x: 0.7, y: 14.2 },
    music: 'village',
    cost: 0,
    goal: { stat: 'sold', n: 0 },
    spawn: 3.1,
    arrive: { x: 36.9, y: 13.4 },
    pier: 7.4,
    core: 29.3,
  },
  {
    id: 1,
    key: 'map.2',
    w: 72,
    entry: { x: 0.7, y: 12.1 },
    exit: { x: 0.7, y: 14.2 },
    music: 'hill',
    cost: 3600,
    goal: { stat: 'sold', n: 220 },
    spawn: 3.3,
    arrive: { x: 40.5, y: 13.4 },
    pier: 5,
    core: 46,
  },
  {
    id: 2,
    key: 'map.3',
    w: 76,
    entry: { x: 0.7, y: 12.1 },
    exit: { x: 0.7, y: 14.2 },
    music: 'inn',
    cost: 6000,
    goal: { stat: 'sold', n: 250 },
    spawn: 5.2,
    arrive: { x: 44.5, y: 13.4 },
    pier: 5,
    core: 50,
  },
  {
    id: 3,
    key: 'map.4',
    w: 82,
    entry: { x: 0.7, y: 12.1 },
    exit: { x: 0.7, y: 14.2 },
    music: 'town',
    cost: 9000,
    goal: { stat: 'checkins', n: 80 },
    spawn: 2.7,
    arrive: { x: 50.5, y: 13.4 },
    pier: 5,
    core: 56,
  },
  {
    id: 4,
    key: 'map.5',
    w: 66,
    entry: { x: 0.7, y: 12.1 },
    exit: { x: 0.7, y: 14.2 },
    music: 'night',
    cost: 15000,
    goal: { stat: 'served', n: 100 },
    spawn: 2.2,
    arrive: { x: 34.5, y: 13.4 },
    pier: 5,
    core: 40,
  },
  {
    id: 5,
    key: 'map.6',
    w: 72,
    entry: { x: 0.7, y: 12.1 },
    exit: { x: 0.7, y: 14.2 },
    music: 'pier',
    cost: 20000,
    goal: { stat: 'sold', n: 200 },
    spawn: 2.4,
    arrive: { x: 40.5, y: 13.4 },
    pier: 5,
    core: 46,
  },
  {
    id: 6,
    key: 'map.7',
    w: 72,
    entry: { x: 0.7, y: 12.1 },
    exit: { x: 0.7, y: 14.2 },
    music: 'wind',
    cost: 28000,
    goal: { stat: 'sold', n: 200 },
    spawn: 2.4,
    arrive: { x: 40.5, y: 13.4 },
    pier: 5,
    core: 46,
  },
  {
    id: 7,
    key: 'map.8',
    w: 76,
    entry: { x: 0.7, y: 12.1 },
    exit: { x: 0.7, y: 14.2 },
    music: 'tea',
    cost: 38000,
    goal: { stat: 'sold', n: 220 },
    spawn: 2.2,
    arrive: { x: 45.5, y: 13.4 },
    pier: 5,
    core: 50,
  },
  // The town (1.18.0): an open meadow the player builds on, reached from the tea terraces. Its shoppers
  // are its residents, who come out of their homes (see town.ts), so the entry here is only a fallback.
  {
    id: 8,
    key: 'map.9',
    w: 90,
    entry: { x: 4.5, y: 11.6 },
    exit: { x: 4.5, y: 11.6 },
    music: 'hometown',
    cost: 60000,
    goal: { stat: 'sold', n: 300 },
    spawn: 2.0,
    arrive: { x: 5.5, y: 12.4 },
    pier: 4,
    core: 90,
  },
  // 守护田园, the cozy defense (1.20.0): a valley with a pumpkin field, reached from the windmill village.
  // Nobody shops here; pests come in waves (see guard.ts).
  {
    id: 9,
    key: 'map.10',
    w: 74,
    entry: { x: 3, y: 14.2 },
    exit: { x: 3, y: 14.2 },
    music: 'guard',
    cost: 48000,
    goal: { stat: 'sold', n: 300 },
    spawn: 9,
    arrive: { x: 8.5, y: 14.3 },
    pier: 4,
    core: 74,
  },
]
export const goalStat = (r: Region) => r.goal.stat

// ---------------------------------------------------------------------------
// Stations. Anything the player can stand next to.
export type Kind =
  | 'source' // grows raw items into a pile
  | 'make' // turns inputs into an output pile
  | 'shelf' // holds products for shoppers
  | 'till' // shoppers pay here
  | 'pass' // burgers are handed to diners here
  | 'table' // diners eat here, then it needs clearing
  | 'desk' // inn reception
  | 'room' // inn room: clean + towel → guest → dirty
  | 'bath' // shared bathroom: toilet paper pile
  | 'laundry' // makes towels while attended (or with a washer)
  | 'spring' // hot spring: guests visit, consumes towels
  | 'ferry' // shipping crate on the pier: the boat loads it
  | 'land' // landing pile on the pier: the boat unloads imports here
  | 'plot' // pad that opens a station group
  | 'hire' // pad that hires a helper
  | 'build' // pad that buys a machine
  | 'deco' // pad that buys a decoration
  | 'gate' // pad that opens the next region, becomes the dock
  | 'dock' // travel pad
  | 'scenery' // solid landscape (pond, barn, orchard tree): painted into the terrain, never tapped
export type Station = {
  id: string
  r: number
  x: number
  y: number
  kind: Kind
  key: string
  group: string // '' or the group that must be open
  item: number // produced item, or -1
  recipe: number[] // make inputs
  time: number // make seconds / grow seconds / stay seconds
  yield: number
  cap: number
  items: number[] // shelf slots / crate accepts
  cost: number
  job: string
  machine: string
  deco: string
  opens: string // group opened by a plot pad
  to: number // region opened by a gate, or shelf used by a till (index)
  use: string // till → shelf id, pass → '' , hire/build → ''
  q: Point // queue direction
  water: boolean
  flat: boolean // no collision footprint
  tide: number // seconds between catches (a source that fills in bursts)
  burst: number // items per tide
  wind: boolean // a make station whose speed follows the wind
  sweep: boolean // a walkable field of many plants, cut in an arc around the player
  quiet: boolean // no label of its own (one patch of a meadow)
  until: string // exists only until this group opens (the fence of a land parcel)
  batch: number // a batch cooker (1.15.0): loads up to this many tiers, then cooks them all at once
  rare: number // a batch cooker's chance per batch of a rare piece that sells for a bonus (the kiln's 窑变)
  pull: number // a noodle pulling table (1.17.0): pulls per dough, each doubling the strands
  dine: boolean // a till whose customers sit down at a free table of the scene to eat (1.17.0)
  keep: string // a station that trades only with stations of this group (and those starting with it), e.g. a
  //               shop's own wheat patch and mill, so its flour is not mixed up with the scene's other mill
  store: boolean // a shelf that sells nothing: goods wait there to be used (守护田园's supply shed, 1.21.0)
  index: number
}
const base = (
  id: string,
  r: number,
  x: number,
  y: number,
  kind: Kind,
  key: string,
  extra: Partial<Station> = {},
): Station => ({
  id,
  r,
  x,
  y,
  kind,
  key,
  group: '',
  item: -1,
  recipe: [],
  time: 0,
  yield: 1,
  cap: 40,
  items: [],
  cost: 0,
  job: '',
  machine: '',
  deco: '',
  opens: '',
  to: -1,
  use: '',
  q: { x: 1, y: 0 },
  water: false,
  flat: false,
  tide: 0,
  burst: 0,
  wind: false,
  sweep: false,
  quiet: false,
  until: '',
  batch: 0,
  rare: 0,
  pull: 0,
  dine: false,
  keep: '',
  store: false,
  index: 0,
  ...extra,
})
export const stations: Station[] = []
const add = (st: Station) => {
  st.index = stations.length
  stations.push(st)
  return st
}
const source = (id: string, r: number, x: number, y: number, key: string, item: number, time: number, extra = {}) =>
  add(base(id, r, x, y, 'source', key, { item, time, yield: 2, cap: 12, ...extra }))
const make = (
  id: string,
  r: number,
  x: number,
  y: number,
  key: string,
  item: number,
  recipe: number[],
  time: number,
  extra = {},
) => add(base(id, r, x, y, 'make', key, { item, recipe, time, cap: 40, ...extra }))
const shelf = (id: string, r: number, x: number, y: number, items: number[], extra = {}) =>
  add(base(id, r, x, y, 'shelf', 's.shelf', { items, cap: 40, ...extra }))
const till = (id: string, r: number, x: number, y: number, use: string, extra = {}) =>
  add(base(id, r, x, y, 'till', 's.till', { use, ...extra }))
const pad = (id: string, r: number, x: number, y: number, kind: Kind, key: string, cost: number, extra = {}) =>
  add(base(id, r, x, y, kind, key, { cost, flat: true, ...extra }))
const plot = (id: string, r: number, x: number, y: number, key: string, cost: number, opens: string, extra = {}) =>
  pad(id, r, x, y, 'plot', key, cost, { opens, ...extra })
const hire = (id: string, r: number, x: number, y: number, job: string, extra = {}) =>
  pad(id, r, x, y, 'hire', 'ui.hirepad', 0, { job, ...extra })
const build = (id: string, r: number, x: number, y: number, machine: string, extra = {}) =>
  pad(id, r, x, y, 'build', 'ui.buildpad', 0, { machine, ...extra })
const deco = (id: string, r: number, x: number, y: number, deco: string, cost: number, extra = {}) =>
  pad(id, r, x, y, 'deco', 'deco.' + deco, cost, { deco, flat: false, ...extra })
const gate = (id: string, r: number, x: number, y: number, to: number) =>
  add(base(id, r, x, y, 'gate', 'ui.gate', { to, cost: regions[to].cost, flat: true }))

// Region 0: Reed Landing (starting village)
source('v.bed', 0, 4, 10.2, 's.bed', 0, 0.5, { cap: 40, sweep: true, flat: true })
make('v.wrap', 0, 8, 10.2, 's.wrap', 5, [0, 0], 1.2)
shelf('v.shelf', 0, 13, 10.2, [5, 6, 7, 22])
till('v.till', 0, 17, 10.2, 'v.shelf')
plot('v.p.duck', 0, 6, 5.35, 'z1', 48, 'v.duck')
source('v.nest', 0, 4, 5.35, 's.nest', 1, 2, { group: 'v.duck', yield: 4, cap: 40 })
make('v.pack', 0, 8, 5.35, 's.pack', 6, [1, 1], 1.5, { group: 'v.duck' })
plot('v.p.berry', 0, 15, 5.35, 'z2', 160, 'v.berry', { group: 'v.duck' })
source('v.bush', 0, 13, 5.35, 's.bush', 2, 0.6, { group: 'v.berry', cap: 40, sweep: true, flat: true })
make('v.pot', 0, 17, 5.35, 's.pot', 7, [2, 2], 2, { group: 'v.berry' })
plot('v.p.bee', 0, 24, 5.35, 'z7', 420, 'v.bee', { group: 'v.berry' })
source('v.hive', 0, 22, 5.35, 's.hive', 21, 2.5, { group: 'v.bee', yield: 3, cap: 40 })
make('v.jar', 0, 26, 5.35, 's.jar', 22, [21, 21], 2, { group: 'v.bee' })
hire('v.h.cash', 0, 19.6, 13.2, 'v.cash')
hire('v.h.pick', 0, 4, 13.2, 'v.pick')
hire('v.h.stock', 0, 10.5, 13.2, 'v.stock')
hire('v.h.egg', 0, 6, 7.5, 'v.egg', { group: 'v.duck' })
hire('v.h.berry', 0, 15, 7.5, 'v.berry', { group: 'v.berry' })
hire('v.h.bee', 0, 24, 7.5, 'v.bee', { group: 'v.bee' })
build('v.b.belt1', 0, 6, 9.5, 'v.belt1')
build('v.b.belt2', 0, 6, 4.65, 'v.belt2', { group: 'v.duck' })
build('v.b.belt3', 0, 15, 4.65, 'v.belt3', { group: 'v.berry' })
build('v.b.selfpay', 0, 15, 13.2, 'v.selfpay')
deco('v.d1', 0, 31, 5.35, 'pots', 120)
deco('v.d2', 0, 31, 10.2, 'bench', 200)
deco('v.d3', 0, 35.5, 5.35, 'lantern', 360)
// The estate (1.12.0): east of the village the land opens up. A flower meadow of six patches that
// regrow (swept like any field) and the passenger dock on the shore are there from the start; the rest
// is bought as three parcels of land (1.13.0), each fenced off until it is bought: the barn, pond and
// cow pasture; the sheep pen and farm shop; the orchard with more meadow and a picnic spot.
const scenery = (id: string, r: number, x: number, y: number, key: string, extra = {}) => add(base(id, r, x, y, 'scenery', key, extra))
// A fence across the whole height of the map, standing until its parcel is bought.
const fenceLine = (id: string, x: number, until: string) => {
  for (const [k, y] of [4.95, 6.55, 8.15, 9.75, 11.35, 12.95, 14.55, 16.15].entries()) scenery(id + k, 0, x, y, 'sc.fence', { until })
}
for (const [i, [x, y]] of [[29.9, 12.0], [32.3, 12.4], [34.7, 11.9], [29.0, 14.1], [31.6, 14.5], [34.0, 14.1]].entries())
  source('v.m' + (i + 1), 0, x, y, 's.meadow', 0, 0.6, { cap: 40, sweep: true, flat: true, quiet: i !== 1 })
gate('v.gate', 0, 37.4, 14.9, 1)
// Parcel 1: the barn, the pond and the cow pasture.
plot('v.p.l1', 0, 37.0, 9.4, 'z23', 1500, 'v.l1', { group: 'v.bee' })
fenceLine('v.f1.', 38.9, 'v.l1')
scenery('v.barn', 0, 42.6, 5.35, 'sc.barn', { group: 'v.l1' })
scenery('v.pond1', 0, 43.6, 13.0, 'sc.pond', { group: 'v.l1' })
scenery('v.pond2', 0, 45.8, 13.0, 'sc.pond', { group: 'v.l1' })
scenery('v.pond3', 0, 48.0, 13.0, 'sc.pond', { group: 'v.l1' })
plot('v.p.cow', 0, 46.5, 7.6, 'z18', 1400, 'v.cow', { group: 'v.l1' })
source('v.pail', 0, 45.4, 5.35, 's.pail', 38, 3, { group: 'v.cow', yield: 2, cap: 40 })
make('v.cheese', 0, 48.2, 5.35, 's.cheese', 39, [38, 38], 2.2, { group: 'v.cow' })
make('v.icecream', 0, 51.0, 5.35, 's.icecream', 40, [38, 38, 21], 2.5, { group: 'v.cow' })
hire('v.h.milk', 0, 41.6, 7.6, 'v.milk', { group: 'v.cow' })
build('v.b.belt4', 0, 46.8, 4.65, 'v.belt4', { group: 'v.cow' })
// Parcel 2: the sheep pen and the farm shop.
plot('v.p.l2', 0, 52.0, 10.1, 'z24', 2600, 'v.l2', { group: 'v.cow' })
fenceLine('v.f2.', 53.6, 'v.l2')
plot('v.p.sheep', 0, 58, 7.5, 'z19', 2000, 'v.sheep', { group: 'v.l2' })
source('v.wool', 0, 56, 5.35, 's.shear', 42, 4, { group: 'v.sheep', yield: 2, cap: 40 })
make('v.spin', 0, 60, 5.35, 's.spin', 43, [42, 42], 2.5, { group: 'v.sheep' })
hire('v.h.shear', 0, 62.5, 7.5, 'v.shear', { group: 'v.sheep' })
build('v.b.belt5', 0, 58, 4.65, 'v.belt5', { group: 'v.sheep' })
plot('v.p.farm', 0, 56, 10.2, 'z20', 800, 'v.farm', { group: 'v.l2' })
shelf('v.fshelf', 0, 56, 10.2, [38, 39, 40, 43], { group: 'v.farm', key: 's.farmshop' })
till('v.ftill', 0, 60, 10.2, 'v.fshelf', { group: 'v.farm' })
hire('v.h.fcash', 0, 62.6, 13.2, 'v.fcash', { group: 'v.farm' })
// Parcel 3: the orchard, more meadow and a picnic spot.
plot('v.p.l3', 0, 64.0, 10.6, 'z25', 3600, 'v.l3', { group: 'v.l2' })
fenceLine('v.f3.', 65.6, 'v.l3')
scenery('v.tree1', 0, 68, 5.35, 'sc.tree', { group: 'v.l3' })
scenery('v.tree2', 0, 71, 5.35, 'sc.tree', { group: 'v.l3' })
scenery('v.tree3', 0, 74, 5.35, 'sc.tree', { group: 'v.l3' })
for (const [i, [x, y]] of [[68.0, 14.3], [70.6, 14.6]].entries())
  source('v.m' + (i + 7), 0, x, y, 's.meadow', 0, 0.6, { group: 'v.l3', cap: 40, sweep: true, flat: true, quiet: true })

// Region 1: Herb Hillside
source('h.mint', 1, 4, 5.35, 's.mintbed', 12, 0.5, { water: true, cap: 40, sweep: true, flat: true })
plot('h.p.mum', 1, 10, 5.35, 'z8', 450, 'h.mum')
source('h.mum', 1, 10, 5.35, 's.mumbed', 13, 0.7, { water: true, group: 'h.mum', cap: 40, sweep: true, flat: true })
plot('h.p.osm', 1, 16, 5.35, 'z10', 1100, 'h.osm', { group: 'h.mum' })
source('h.osm', 1, 16, 5.35, 's.osmbed', 14, 0.9, { water: true, group: 'h.osm', cap: 40, sweep: true, flat: true })
source('h.well', 1, 4, 10.2, 's.well', 18, 0.4, { cap: 24, yield: 3 })
make('h.rack', 1, 9, 10.2, 's.rack', 15, [12, 12], 1.5)
make('h.pot', 1, 14, 10.2, 's.brew', 16, [15, 13], 2, { group: 'h.mum' })
make('h.stove', 1, 19, 10.2, 's.stove', 17, [14, 14, 15], 2.5, { group: 'h.osm' })
shelf('h.shelf', 1, 25, 10.2, [15, 16, 17, 22], { key: 's.apoth' })
till('h.till', 1, 29, 10.2, 'h.shelf')
hire('h.h.water', 1, 2.3, 13.2, 'h.water')
hire('h.h.herb', 1, 6.5, 13.2, 'h.herb')
hire('h.h.stock', 1, 22, 13.2, 'h.stock')
hire('h.h.cash', 1, 31.5, 13.2, 'h.cash')
build('h.b.sprinkler', 1, 7, 7.5, 'h.sprinkler')
build('h.b.belt1', 1, 6.6, 9.5, 'h.belt1')
build('h.b.selfpay', 1, 27, 13.2, 'h.selfpay')
deco('h.d1', 1, 22, 5.35, 'birdbath', 350)
deco('h.d2', 1, 28, 5.35, 'pots', 500)
deco('h.d3', 1, 34, 5.35, 'bench', 700)
gate('h.gate', 1, 41, 14.9, 2)

// Region 2: Lakeside Inn
add(base('i.desk', 2, 6, 10.2, 'desk', 's.desk', { time: 0.8 }))
for (let k = 1; k <= 6; k++) {
  const group = k <= 2 ? '' : 'i.r' + k
  if (k > 2) plot('i.p.r' + k, 2, 4 + (k - 1) * 5, 5.35, 'ui.room', [0, 0, 0, 900, 1500, 2400, 3600][k], 'i.r' + k, {
    group: k > 3 ? 'i.r' + (k - 1) : '',
  })
  add(base('i.room' + k, 2, 4 + (k - 1) * 5, 5.35, 'room', 's.room', { time: 10, group, cost: 60 }))
}
add(base('i.bath', 2, 34, 5.35, 'bath', 's.bath', { cap: 24, items: [20] }))
add(base('i.laundry', 2, 12, 10.2, 'laundry', 's.laundry', { item: 19, time: 1.2, cap: 24 }))
source('i.paper', 2, 18, 10.2, 's.paper', 20, 1.2, { cap: 40, yield: 2 })
plot('i.p.cafe', 2, 28, 10.2, 'z11', 2000, 'i.cafe')
shelf('i.cshelf', 2, 26, 10.2, [16, 36, 37, 35, 6], { group: 'i.cafe', key: 's.cafe' })
make('i.toast', 2, 22, 10.2, 's.toast', 37, [31, 7], 1.5, { group: 'i.cafe' })
till('i.ctill', 2, 30, 10.2, 'i.cshelf', { group: 'i.cafe' })
plot('i.p.spring', 2, 37, 10.2, 'z12', 3200, 'i.spring', { group: 'i.cafe' })
add(base('i.spring', 2, 37, 10.2, 'spring', 's.spring', { cap: 6, items: [19], group: 'i.spring', cost: 28 }))
hire('i.h.recep', 2, 3, 13.2, 'i.recep')
hire('i.h.house', 2, 9, 7.5, 'i.house')
hire('i.h.wash', 2, 12, 13.2, 'i.wash')
hire('i.h.paper', 2, 18, 13.2, 'i.paper')
hire('i.h.ccash', 2, 32, 13.2, 'i.ccash', { group: 'i.cafe' })
build('i.b.washer', 2, 14.5, 13.2, 'i.washer')
build('i.b.kiosk', 2, 7.5, 13.2, 'i.kiosk')
build('i.b.rail', 2, 15, 7.5, 'i.rail')
build('i.b.sorter', 2, 20, 13.2, 'i.sorter', { group: 'i.cafe' })
deco('i.d1', 2, 40, 5.35, 'lantern', 800)
deco('i.d2', 2, 44, 5.35, 'pots', 1000)
deco('i.d3', 2, 42, 10.2, 'bench', 1300)
gate('i.gate', 2, 45, 14.9, 3)

// Region 3: Riverside Town
source('t.pond', 3, 4, 5.35, 's.dock', 3, 2, { yield: 4, cap: 48 })
make('t.griddle', 3, 8, 5.35, 's.grill', 10, [3], 1.5)
plot('t.p.bake', 3, 17, 5.35, 'z4', 3000, 't.bake')
source('t.mill', 3, 13, 5.35, 's.mill', 4, 1.5, { group: 't.bake', yield: 2, cap: 40 })
make('t.oven', 3, 17, 5.35, 's.oven', 9, [4], 2, { group: 't.bake' })
make('t.build', 3, 22, 5.35, 's.build', 11, [10, 9], 1.2, { group: 't.bake' })
add(base('t.pass', 3, 27, 5.35, 'pass', 's.pass', { group: 't.bake', cap: 24, item: 11, q: { x: 1, y: 0 } }))
plot('t.p.knit', 3, 33, 5.35, 'z21', 2600, 't.knit', { group: 't.bake' })
make('t.knit', 3, 33, 5.35, 's.knit', 44, [43, 43], 2.5, { group: 't.knit' })
make('t.fry', 3, 4, 10.2, 's.chip', 8, [3, 3], 2)
shelf('t.shelf', 3, 9, 10.2, [8, 17, 34, 25, 44], { key: 's.street' })
till('t.till', 3, 13, 10.2, 't.shelf')
add(base('t.tab1', 3, 21, 10.2, 'table', 's.table', { group: 't.bake', time: 8 }))
add(base('t.tab2', 3, 25, 10.2, 'table', 's.table', { group: 't.bake', time: 8 }))
plot('t.p.tab3', 3, 29, 10.2, 's.table', 2200, 't.tab3', { group: 't.bake' })
add(base('t.tab3', 3, 29, 10.2, 'table', 's.table', { group: 't.tab3', time: 8 }))
plot('t.p.tab4', 3, 33, 10.2, 's.table', 3200, 't.tab4', { group: 't.tab3' })
add(base('t.tab4', 3, 33, 10.2, 'table', 's.table', { group: 't.tab4', time: 8 }))
hire('t.h.fry', 3, 6.5, 13.2, 't.fry')
hire('t.h.cash', 3, 15.5, 13.2, 't.cash')
hire('t.h.cook', 3, 10.5, 7.5, 't.cook', { group: 't.bake' })
hire('t.h.serve', 3, 24.5, 7.5, 't.serve', { group: 't.bake' })
hire('t.h.clean', 3, 23, 13.2, 't.clean', { group: 't.bake' })
build('t.b.belt1', 3, 6, 4.65, 't.belt1')
build('t.b.belt2', 3, 15, 4.65, 't.belt2', { group: 't.bake' })
build('t.b.selfpay', 3, 11, 13.2, 't.selfpay')
build('t.b.boost', 3, 8, 7.5, 't.boost')
build('t.b.sorter', 3, 6, 8.6, 't.sorter')
deco('t.d1', 3, 38, 5.35, 'flags', 1500)
deco('t.d2', 3, 38, 10.2, 'fountain', 2400)
deco('t.d3', 3, 44, 5.35, 'lantern', 1800)
deco('t.d4', 3, 44, 10.2, 'bench', 1600)
gate('t.gate', 3, 51, 14.9, 4)

// Region 4: Lantern Night Market
source('n.cpaper', 4, 4, 5.35, 's.cpaper', 23, 1.5, { yield: 3, cap: 40 })
source('n.candle', 4, 9, 5.35, 's.candle', 24, 2, { yield: 2, cap: 40 })
plot('n.p.sweet', 4, 18.5, 5.35, 'z13', 4000, 'n.sweet')
source('n.sugar', 4, 16, 5.35, 's.sugar', 26, 1.5, { group: 'n.sweet', yield: 3, cap: 40 })
make('n.tang', 4, 21, 5.35, 's.tang', 27, [26, 26], 1.5, { group: 'n.sweet' })
make('n.lamp', 4, 6, 10.2, 's.lamp', 25, [23, 23, 24], 2.4)
shelf('n.shelf', 4, 13, 10.2, [25, 27, 29, 40], { key: 's.nightstall' })
till('n.till', 4, 17, 10.2, 'n.shelf')
hire('n.h.lamp', 4, 6, 13.2, 'n.lamp')
hire('n.h.stock', 4, 10, 13.2, 'n.stock')
hire('n.h.cash', 4, 19.5, 13.2, 'n.cash')
hire('n.h.sugar', 4, 18.5, 7.5, 'n.sugar', { group: 'n.sweet' })
build('n.b.belt1', 4, 4.5, 9.5, 'n.belt1')
build('n.b.selfpay', 4, 15, 13.2, 'n.selfpay')
deco('n.d1', 4, 26, 10.2, 'lanterntree', 3000)
deco('n.d2', 4, 27, 5.35, 'flags', 2400)
deco('n.d3', 4, 31, 10.2, 'bench', 2000)
gate('n.gate', 4, 35, 14.9, 5)

// Region 5: Fishing Pier. The catch comes in with the tide, in bursts.
source('f.net', 5, 4, 5.35, 's.net', 28, 0, { cap: 60, tide: 40, burst: 35 })
make('f.grill', 5, 9, 5.35, 's.fishgrill', 29, [28], 2)
plot('f.p.dry', 5, 14, 5.35, 'z14', 5000, 'f.dry')
make('f.dry', 5, 14, 5.35, 's.fishdry', 34, [28, 28], 2.5, { group: 'f.dry' })
shelf('f.shelf', 5, 16, 10.2, [29, 34, 8], { key: 's.seastall' })
till('f.till', 5, 20, 10.2, 'f.shelf')
hire('f.h.fish', 5, 6.5, 7.5, 'f.fish')
hire('f.h.cook', 5, 11, 13.2, 'f.cook')
hire('f.h.cash', 5, 22.5, 13.2, 'f.cash')
build('f.b.belt1', 5, 6.5, 4.65, 'f.belt1')
build('f.b.selfpay', 5, 18, 13.2, 'f.selfpay')
deco('f.d1', 5, 24, 5.35, 'flags', 3500)
deco('f.d2', 5, 30, 5.35, 'lantern', 4000)
deco('f.d3', 5, 30, 10.2, 'bench', 3000)
gate('f.gate', 5, 41, 14.9, 6)

// Region 6: Windmill Bakery Village. The mill grinds faster on windy days.
source('w.wheat', 6, 4, 5.35, 's.wheat', 30, 0.5, { cap: 40, sweep: true, flat: true })
make('w.mill', 6, 10, 5.35, 's.windmill', 4, [30], 2, { wind: true })
make('w.oven', 6, 15, 5.35, 's.breadoven', 31, [4, 4], 2)
plot('w.p.jam', 6, 21, 5.35, 'z15', 7000, 'w.jam')
make('w.churn', 6, 21, 5.35, 's.jambun', 35, [31, 7], 1.5, { group: 'w.jam' })
shelf('w.shelf', 6, 12, 10.2, [31, 35, 39], { key: 's.bakery' })
till('w.till', 6, 16, 10.2, 'w.shelf')
hire('w.h.farm', 6, 6.5, 7.5, 'w.farm')
hire('w.h.baker', 6, 13, 7.5, 'w.baker')
hire('w.h.cash', 6, 18.5, 13.2, 'w.cash')
build('w.b.belt1', 6, 7, 4.65, 'w.belt1')
build('w.b.selfpay', 6, 14, 13.2, 'w.selfpay')
build('w.b.boost', 6, 17.5, 7.5, 'w.boost')
deco('w.d1', 6, 28, 5.35, 'flags', 3600)
deco('w.d2', 6, 34, 5.35, 'pots', 4200)
deco('w.d3', 6, 30, 10.2, 'bench', 4000)
gate('w.gate', 6, 41, 14.9, 7)
// 1.20.0: a second ferry, to 守护田园.
gate('w.gate2', 6, 44.6, 14.9, 9)

// Region 7: Tea Terraces. A cable car brings leaves down from the high terrace; a tea house serves cups.
source('c.tea1', 7, 4, 5.35, 's.tealow', 32, 0.6, { cap: 40, sweep: true, flat: true })
plot('c.p.tea2', 7, 10, 5.35, 'z16', 9000, 'c.tea2')
source('c.tea2', 7, 10, 5.35, 's.teahigh', 32, 0.45, { cap: 40, group: 'c.tea2', sweep: true, flat: true })
make('c.roast', 7, 16, 5.35, 's.roast', 33, [32, 32], 2)
plot('c.p.blend', 7, 22, 5.35, 'z17', 11000, 'c.blend')
make('c.blend', 7, 22, 5.35, 's.blend', 36, [33, 22], 1.5, { group: 'c.blend' })
plot('c.p.milk', 7, 25.5, 5.35, 'z22', 12000, 'c.milk', { group: 'c.blend' })
make('c.milktea', 7, 25.5, 5.35, 's.milktea', 41, [33, 38], 1.5, { group: 'c.milk' })
add(base('c.house', 7, 29, 5.35, 'pass', 's.teahouse', { cap: 24, item: 33, q: { x: 1, y: 0 } }))
add(base('c.tab1', 7, 27, 10.2, 'table', 's.table', { time: 7 }))
add(base('c.tab2', 7, 31, 10.2, 'table', 's.table', { time: 7 }))
plot('c.p.tab3', 7, 35, 10.2, 's.table', 8000, 'c.tab3')
add(base('c.tab3', 7, 35, 10.2, 'table', 's.table', { group: 'c.tab3', time: 7 }))
shelf('c.shelf', 7, 12, 10.2, [33, 36, 41], { key: 's.teastall' })
till('c.till', 7, 16, 10.2, 'c.shelf')
hire('c.h.pick', 7, 6.5, 7.5, 'c.pick')
hire('c.h.roast', 7, 18.5, 7.5, 'c.roast')
hire('c.h.server', 7, 31.5, 7.5, 'c.server')
hire('c.h.clean', 7, 29, 13.2, 'c.clean')
hire('c.h.cash', 7, 18.5, 13.2, 'c.cash')
build('c.b.belt1', 7, 7, 4.65, 'c.belt1')
build('c.b.cable', 7, 13, 7.5, 'c.cable', { group: 'c.tea2' })
build('c.b.selfpay', 7, 14, 13.2, 'c.selfpay')
deco('c.d1', 7, 40, 5.35, 'lantern', 4500)
deco('c.d2', 7, 44, 5.35, 'birdbath', 4000)
deco('c.d3', 7, 40, 10.2, 'bench', 4200)
add(base('c.dock', 7, 46, 14.9, 'dock', 'ui.dock', { flat: true }))
// 1.18.0: the ferry on to the town.
gate('c.gate', 7, 41, 14.9, 8)
// Open land east of every scene (1.14.0). The working core keeps its place; the passenger docks moved
// to the shore. Landmarks the player walks around are solid scenery, painted by wilds() in art.ts. A
// stream or canal is a column of solid posts with a gap where the bridge crosses.
const stream = (id: string, r: number, x: number) => {
  for (const [k, y] of [4.95, 6.55, 8.15, 12.6, 14.2, 15.8].entries()) scenery(id + k, r, x, y, 'sc.stream')
}
stream('h.s.', 1, 55)
scenery('h.rocks', 1, 66, 5.35, 'sc.rock')
for (const [k, x] of [58, 60.2, 62.4, 64.6].entries()) scenery('i.lake' + k, 2, x, 13.0, 'sc.lake')
scenery('i.gazebo', 2, 54, 5.35, 'sc.pavilion')
stream('t.s.', 3, 61)
scenery('t.band', 3, 71, 5.35, 'sc.pavilion')
// 1.15.0: the lantern pond and pavilion moved east to make room for the dumpling house.
for (const [k, x] of [59.8, 62.0].entries()) scenery('n.pond' + k, 4, x, 13.0, 'sc.lake')
scenery('n.pav', 4, 62.6, 5.35, 'sc.pavilion')
// The dumpling house (1.15.0), behind the moon gate of the night market. Flour comes by boat (windmill
// village or river town), fish by boat from the fishing harbour; chives grow in its own little garden
// and the sugar is the night market's own. Dough and filling are wrapped into raw dumplings, which go
// up into a big bamboo steamer tier by tier: six tiers steam at once and come out as eighteen plates.
// A second plot adds the pan for fried dumplings and the pot for sweet rice balls.
plot('n.p.dump', 4, 51, 9.6, 'z26', 9000, 'n.dump')
source('n.chive', 4, 47.6, 5.35, 's.chive', 45, 0.5, { group: 'n.dump', cap: 40, sweep: true, flat: true })
make('n.ddough', 4, 50.6, 5.35, 's.ddough', 46, [4], 0.8, { group: 'n.dump', yield: 4 })
make('n.dfill', 4, 53.6, 5.35, 's.dfill', 47, [1, 45], 0.8, { group: 'n.dump', yield: 4 })
make('n.dwrap', 4, 56.6, 5.35, 's.dwrap', 48, [46, 47], 0.6, { group: 'n.dump', yield: 3 })
make('n.dsteam', 4, 56.8, 10.2, 's.dsteam', 49, [48], 3.5, { group: 'n.dump', yield: 4, batch: 6, cap: 60 })
shelf('n.dshelf', 4, 46.8, 10.2, [49, 50, 51], { group: 'n.dump', key: 's.dumpshop' })
till('n.dtill', 4, 43.4, 10.2, 'n.dshelf', { group: 'n.dump' })
plot('n.p.dump2', 4, 51.6, 10.2, 'z27', 5000, 'n.dump2', { group: 'n.dump' })
make('n.dpot', 4, 50.2, 10.2, 's.dpot', 51, [46, 26], 1.4, { group: 'n.dump2', yield: 5 })
make('n.dfry', 4, 53.5, 10.2, 's.dfry', 50, [48], 1.2, { group: 'n.dump2', yield: 4 })
hire('n.h.dough', 4, 52.1, 7.6, 'n.dough', { group: 'n.dump' })
hire('n.h.steam', 4, 55.1, 7.6, 'n.steam', { group: 'n.dump' })
hire('n.h.dcash', 4, 45.2, 13.2, 'n.dcash', { group: 'n.dump' })
hire('n.h.drun', 4, 48.6, 13.2, 'n.drun', { group: 'n.dump' })
build('n.b.dbelt', 4, 58.9, 7.6, 'n.dbelt', { group: 'n.dump' })
build('n.b.dboost', 4, 59.2, 10.0, 'n.dboost', { group: 'n.dump' })
build('n.b.dselfpay', 4, 41.8, 13.2, 'n.dselfpay', { group: 'n.dump' })
build('n.b.dserve', 4, 55.2, 13.2, 'n.dserve', { group: 'n.dump' })
// The pottery studio (1.15.0), in the herb hillside's open land on both banks of the stream. Clay is dug
// by the stream; the wheel throws cup blanks; the big kiln fires eight at once, and now and then a firing
// turns out a rare 窑变 glaze that a collector buys on the spot. Flower pots are pressed from clay; the
// vase table puts a bouquet from the village (by boat) into a cup.
plot('h.p.pot', 1, 52.6, 9.6, 'z28', 7000, 'h.pot')
source('h.clay', 1, 48.8, 5.35, 's.clay', 52, 0.45, { group: 'h.pot', cap: 40, sweep: true, flat: true })
make('h.wheel', 1, 52.0, 5.35, 's.wheel', 53, [52], 0.7, { group: 'h.pot', yield: 4 })
make('h.kiln', 1, 59.0, 5.35, 's.kiln', 54, [53], 4.5, { group: 'h.pot', yield: 2, batch: 8, cap: 80, rare: 0.12 })
till('h.ptill', 1, 58.0, 10.2, 'h.pshelf', { group: 'h.pot' })
shelf('h.pshelf', 1, 61.4, 10.2, [54, 55, 56], { group: 'h.pot', key: 's.potshop' })
plot('h.p.pot2', 1, 49.6, 10.2, 'z29', 4000, 'h.pot2', { group: 'h.pot' })
make('h.press', 1, 49.6, 10.2, 's.press', 55, [52, 52], 1.0, { group: 'h.pot2', yield: 3 })
make('h.vase', 1, 62.6, 5.35, 's.vase', 56, [54, 5], 1.2, { group: 'h.pot2', yield: 4 })
hire('h.h.potter', 1, 50.6, 7.7, 'h.potter', { group: 'h.pot' })
hire('h.h.kilner', 1, 57.4, 7.7, 'h.kilner', { group: 'h.pot' })
hire('h.h.pclerk', 1, 63.0, 13.2, 'h.pclerk', { group: 'h.pot' })
hire('h.h.pcash', 1, 59.4, 13.2, 'h.pcash', { group: 'h.pot' })
build('h.b.pbelt', 1, 47.0, 7.7, 'h.pbelt', { group: 'h.pot' })
build('h.b.bellows', 1, 61.0, 7.7, 'h.bellows', { group: 'h.pot' })
build('h.b.pselfpay', 1, 65.0, 9.6, 'h.pselfpay', { group: 'h.pot' })
// The noodle house (1.17.0), in the windmill village's open land around the second windmill, which now
// grinds for it. Wheat from its own patch is milled; on the pulling table every pull doubles the strands
// (2, 4 … 64), so one dough becomes eight portions; three pans make the bowls. Customers pay at the till
// and sit down at a table to eat; a cleaner clears the bowls. Eggs come by boat from the village.
plot('w.p.noodle', 6, 57.4, 9.0, 'z30', 14000, 'w.noodle')
source('w.nwheat', 6, 56.0, 5.35, 's.nwheat', 30, 0.5, { group: 'w.noodle', cap: 40, sweep: true, flat: true, keep: 'w.noodle' })
make('w.nmill', 6, 60.0, 5.35, 's.nmill', 4, [30], 1.5, { group: 'w.noodle', yield: 3, wind: true, keep: 'w.noodle' })
make('w.npull', 6, 51.6, 5.35, 's.npull', 57, [4], 2.8, { group: 'w.noodle', yield: 8, pull: 6, cap: 60, keep: 'w.noodle' })
make('w.nsoup', 6, 48.6, 10.2, 's.nsoup', 59, [57], 0.8, { group: 'w.noodle', yield: 2 })
till('w.ntill', 6, 59.0, 10.2, 'w.nshelf', { group: 'w.noodle', dine: true })
shelf('w.nshelf', 6, 62.4, 10.2, [59, 60, 61], { group: 'w.noodle', key: 's.noodleshop' })
add(base('w.ntab1', 6, 66.0, 10.2, 'table', 's.table', { group: 'w.noodle', time: 6 }))
add(base('w.ntab2', 6, 69.2, 10.2, 'table', 's.table', { group: 'w.noodle', time: 6 }))
plot('w.p.noodle2', 6, 52.0, 10.2, 'z31', 8000, 'w.noodle2', { group: 'w.noodle' })
make('w.nscpan', 6, 52.0, 10.2, 's.nscpan', 60, [57, 58], 1.0, { group: 'w.noodle2', yield: 2 })
make('w.negg', 6, 55.4, 10.2, 's.negg', 61, [57, 1], 1.0, { group: 'w.noodle2', yield: 4 })
source('w.nscal', 6, 63.6, 5.35, 's.nscal', 58, 0.5, { group: 'w.noodle2', cap: 40, sweep: true, flat: true })
add(base('w.ntab3', 6, 67.6, 5.35, 'table', 's.table', { group: 'w.noodle2', time: 6 }))
hire('w.h.nmiller', 6, 57.4, 7.9, 'w.nmiller', { group: 'w.noodle' })
hire('w.h.npuller', 6, 49.4, 7.7, 'w.npuller', { group: 'w.noodle' })
hire('w.h.nserve', 6, 64.4, 7.7, 'w.nserve', { group: 'w.noodle' })
hire('w.h.nclean', 6, 67.4, 13.2, 'w.nclean', { group: 'w.noodle' })
hire('w.h.ncash', 6, 60.8, 13.2, 'w.ncash', { group: 'w.noodle' })
build('w.b.nbelt', 6, 47.0, 7.7, 'w.nbelt', { group: 'w.noodle' })
build('w.b.npress', 6, 53.6, 7.7, 'w.npress', { group: 'w.noodle' })
build('w.b.nselfpay', 6, 57.4, 13.2, 'w.nselfpay', { group: 'w.noodle' })
// The town's shops (1.18.0). Each is a counter, a till and its shopkeeper's hire pad, standing wherever
// the player puts the shop's building (town.ts moves them); until then they are closed and out of the way.
// Each sells goods shipped in from other scenes, three of its own kind, each sold in at most two places.
// The town's passenger dock, by the square.
add(base('z.dock', 8, 16.5, 14.9, 'dock', 'ui.dock', { flat: true }))
shelf('z.bshelf', 8, 2, 4.6, [31, 7, 38, 62], { group: 'z.bakery', key: 's.zbakery' })
till('z.btill', 8, 4, 4.6, 'z.bshelf', { group: 'z.bakery' })
hire('z.h.bkeep', 8, 6, 4.6, 'z.bkeep', { group: 'z.bakery' })
shelf('z.fshelf', 8, 2, 4.6, [5, 55, 56], { group: 'z.florist', key: 's.zflorist' })
till('z.ftill', 8, 4, 4.6, 'z.fshelf', { group: 'z.florist' })
hire('z.h.fkeep', 8, 6, 4.6, 'z.fkeep', { group: 'z.florist' })
// 1.19.0: a homeware shop (clay cups, yarn, scarves) and a sweet shop (sugar paintings, milk tea, jam toast).
shelf('z.hshelf', 8, 2, 4.6, [54, 43, 44], { group: 'z.homeware', key: 's.zhomeware' })
till('z.htill', 8, 4, 4.6, 'z.hshelf', { group: 'z.homeware' })
hire('z.h.hkeep', 8, 6, 4.6, 'z.hkeep', { group: 'z.homeware' })
shelf('z.sshelf', 8, 2, 4.6, [27, 41, 37], { group: 'z.sweets', key: 's.zsweets' })
till('z.still', 8, 4, 4.6, 'z.sshelf', { group: 'z.sweets' })
hire('z.h.skeep', 8, 6, 4.6, 'z.skeep', { group: 'z.sweets' })
// 守护田园 (1.20.0): the pumpkin field (its stock is what the pests steal and what ships out), and the
// passenger dock.
source('g.field', 9, 64, 10.2, 's.gfield', 62, 2, { cap: 150 })
add(base('g.dock', 9, 16.5, 14.9, 'dock', 'ui.dock', { flat: true }))
// (1.21.0) The supply shed: the goods the defenses' upgrades want come here by boat (up to 20 of each);
// the dock worker or the player carries them over from the landing pile. Nothing is sold here.
shelf('g.shed', 9, 21, 14.3, [44, 22, 29, 34, 43, 54], { key: 's.gshed', cap: 20, store: true })
// The town's builder and street cleaner hire on the square.
hire('z.h.build', 8, 2.3, 10.9, 'z.build')
hire('z.h.sweep', 8, 6.7, 10.9, 'z.sweep')
scenery('f.castle', 5, 62, 13.0, 'sc.rock')
scenery('f.rocks', 5, 68, 5.35, 'sc.rock')
scenery('w.mill2', 6, 60, 5.35, 'sc.windmill')
// 1.17.0: the hay bales moved out of the noodle house's kitchen yard.
scenery('w.hay1', 6, 70.6, 7.6, 'sc.hay')
scenery('w.hay2', 6, 46.6, 14.0, 'sc.hay')
scenery('c.pav', 7, 58, 5.35, 'sc.pavilion')

// Delivery dock crates: one per scene on the pier at the bottom shore. A crate accepts the
// products made in its scene that some shelf or counter in another scene lists.
const uniqItems = (a: number[]) => [...new Set(a)]
// Both lookups depend only on the static station data, so they are memoised: delivery planning
// calls them for every station of every scene many times a second.
const madeCache = new Map<number, number[]>()
export const madeIn = (r: number) => {
  let v = madeCache.get(r)
  if (!v) {
    v = uniqItems(stations.filter((p) => p.r === r && (p.kind === 'make' || p.kind === 'source') && p.item >= 0).map((p) => p.item))
    madeCache.set(r, v)
  }
  return v
}
export const listed = (p: Station) => (p.kind === 'pass' ? [p.item] : p.items)
// Items a shelf, counter or workshop needs from other scenes.
const importCache = new Map<string, number[]>()
export const importsOf = (p: Station) => {
  let v = importCache.get(p.id)
  if (!v) {
    const local = madeIn(p.r)
    const wants = p.kind === 'make' ? [...new Set(p.recipe)] : listed(p)
    v = wants.filter((g) => !local.includes(g))
    importCache.set(p.id, v)
  }
  return v
}
// What an imported product sells for in each scene, relative to its base price.
export const importPremium = [1, 1.3, 1.6, 1.4, 1.9, 1.5, 1.4, 1.5, 1.7, 1.5]
// Gentle demand swell per scene (period about four minutes, phases spread out).
export const demandWave = (r: number, now = Date.now()) => 1 + 0.3 * Math.sin(now / 1000 / 240 + r * 1.3)
// Which scene makes an item (the first one that does).
export const makerOf = (g: number) => regions.find((r) => madeIn(r.id).includes(g))?.id ?? -1
export const prefixes = ['v', 'h', 'i', 't', 'n', 'f', 'w', 'c', 'z', 'g']
for (const r of regions) {
  const local = madeIn(r.id)
  const wanted = uniqItems(
    stations
      .filter((p) => p.r !== r.id && (p.kind === 'shelf' || p.kind === 'pass' || p.kind === 'make'))
      .flatMap(importsOf)
      .filter((g) => local.includes(g)),
  )
  add(base(prefixes[r.id] + '.ferry', r.id, r.pier + 1.4, 14.55, 'ferry', 's.crate', { items: wanted, cap: 40, flat: true }))
  // Landing pile: everything this scene's shelves and counters import arrives here first.
  const imports = uniqItems(stations.filter((p) => p.r === r.id && (p.kind === 'shelf' || p.kind === 'pass' || p.kind === 'make')).flatMap((p) => importsOf(p)))
  add(base(prefixes[r.id] + '.land', r.id, r.pier + 4.6, 14.55, 'land', 's.land', { items: imports, cap: 40, flat: true }))
}
// Shipping staff and dock machines per scene (hire pads and build pads sit on the shore row).
export const shipCosts = {
  clerk: [150, 350, 600, 900, 1500, 2200, 2800, 3500, 0, 1600],
  dock: [0, 300, 450, 800, 1400, 2100, 2600, 3300, 2400, 1800],
  belt: [900, 1100, 0, 2700, 0, 6200, 7200, 8500, 0, 3000],
  crane: [0, 1300, 2200, 2900, 5200, 6800, 7800, 9500, 6000, 5000],
  need: [7, 8, 10, 14, 18, 22, 25, 28, 4, 6],
}
export const shipPads: Station[] = []
for (const r of regions) {
  const pre = prefixes[r.id],
    crate = byId_(pre + '.ferry'),
    land = byId_(pre + '.land')
  if (crate.items.length) shipPads.push(hire(pre + '.h.clerk', r.id, r.pier - 1.8, 14.6, pre + '.clerk', { group: 'r1' }))
  if (land.items.length) shipPads.push(hire(pre + '.h.dock', r.id, r.pier + 7.0, 14.6, pre + '.dock', { group: 'r1' }))
  if (crate.items.length && shipCosts.belt[r.id]) shipPads.push(build(pre + '.b.shipbelt', r.id, r.pier - 4.0, 14.6, pre + '.shipbelt', { group: 'r1' }))
  if (land.items.length && shipCosts.crane[r.id]) shipPads.push(build(pre + '.b.crane', r.id, r.pier + 9.4, 14.6, pre + '.crane', { group: 'r1' }))
}
function byId_(id: string) {
  return stations.find((p) => p.id === id)!
}
export const crateOf = (r: number) => byId[prefixes[r] + '.ferry']
// Whether a product may go from station a to station b (1.17.0: `keep` stations trade only inside their shop).
export const linked = (a: Station, b: Station) => (!a.keep || b.group.startsWith(a.keep)) && (!b.keep || a.group.startsWith(b.keep))
export const landOf = (r: number) => byId[prefixes[r] + '.land']
export const byId = Object.fromEntries(stations.map((p) => [p.id, p])) as Record<string, Station>
export const inRegion = (r: number) => stations.filter((p) => p.r === r)

// ---------------------------------------------------------------------------
// Helpers for hire. One pad per job; levels [walk, carry, work].
export type Job = {
  id: string
  r: number
  key: string // job title key
  who: string // helper name key
  kind: 'carry' | 'attend' | 'tend' | 'town' // town: the town's builder and street cleaner (1.19.0)
  routes: [string, string][]
  at: string
  targets: Kind[]
  cost: number
  look: number
  home: Point
  need: string // group that must be open
  type: JobType // uniform colour and icon
}
export type JobType = 'farm' | 'kitchen' | 'inn' | 'ship' | 'shop' | 'craft'
export const jobs: Job[] = []
const jobTypes: Record<string, JobType> = {
  'job.pick': 'farm', 'job.egg': 'farm', 'job.berry': 'farm', 'job.bee': 'farm', 'job.water': 'farm', 'job.herb': 'farm',
  'job.farmer': 'farm', 'job.fisher': 'farm', 'job.teapick': 'farm', 'job.milk': 'farm', 'job.shear': 'farm',
  'job.cook': 'kitchen', 'job.fry': 'kitchen', 'job.serve': 'kitchen', 'job.griller': 'kitchen', 'job.baker': 'kitchen',
  'job.roaster': 'kitchen', 'job.teaserver': 'kitchen', 'job.cafe': 'kitchen',
  'job.recep': 'inn', 'job.house': 'inn', 'job.wash': 'inn', 'job.paper': 'inn', 'job.clean': 'inn',
  'job.clerk': 'ship', 'job.docker': 'ship',
  'job.cash': 'shop', 'job.apoth': 'shop', 'job.stock': 'shop',
  'job.lamp': 'craft', 'job.sugar': 'craft',
  'job.dough': 'kitchen', 'job.steamer': 'kitchen', 'job.runner': 'shop',
  'job.potter': 'craft', 'job.kilner': 'craft', 'job.potclerk': 'shop',
  'job.miller': 'farm', 'job.puller': 'kitchen',
  'job.keeper': 'shop', 'job.builder': 'craft', 'job.sweeper': 'inn', 'job.deliver': 'ship',
}
const job = (
  id: string,
  r: number,
  key: string,
  who: string,
  kind: Job['kind'],
  cost: number,
  look: number,
  home: Point,
  extra: Partial<Job> = {},
) => jobs.push({ id, r, key, who, kind, routes: [], at: '', targets: [], cost, look, home, need: '', type: jobTypes[key] || 'shop', ...extra })
job('v.cash', 0, 'job.cash', 'npc.cash', 'attend', 60, 1, { x: 18, y: 11.6 }, { at: 'v.till' })
// 1.14.2: the flower picker also brings flowers from the estate's meadow patches (nearby work first).
job('v.pick', 0, 'job.pick', 'npc.pick', 'carry', 90, 2, { x: 6, y: 11.6 }, {
  routes: [['v.bed', 'v.wrap'], ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => ['v.m' + i, 'v.wrap'] as [string, string])],
})
job('v.stock', 0, 'job.stock', 'npc.stock', 'carry', 130, 3, { x: 11, y: 11.6 }, {
  routes: [
    ['v.wrap', 'v.shelf'],
    ['v.pack', 'v.shelf'],
    ['v.pot', 'v.shelf'],
    ['v.jar', 'v.shelf'],
    ['v.wrap', 'v.ferry'],
    ['v.pot', 'v.ferry'],
    ['v.jar', 'v.ferry'],
  ],
})
job('v.egg', 0, 'job.egg', 'npc.egg', 'carry', 110, 4, { x: 6, y: 7 }, { routes: [['v.nest', 'v.pack']], need: 'v.duck' })
job('v.berry', 0, 'job.berry', 'npc.berry', 'carry', 150, 8, { x: 15, y: 7 }, { routes: [['v.bush', 'v.pot']], need: 'v.berry' })
// The estate (1.12.0): a milkmaid, a shepherd and a cashier for the farm shop.
job('v.milk', 0, 'job.milk', 'npc.milk', 'carry', 600, 55, { x: 41.6, y: 7 }, {
  routes: [
    ['v.pail', 'v.cheese'],
    ['v.pail', 'v.icecream'],
    ['v.hive', 'v.icecream'],
    ['v.pail', 'v.fshelf'],
    ['v.cheese', 'v.fshelf'],
    ['v.icecream', 'v.fshelf'],
  ],
  need: 'v.cow',
})
job('v.shear', 0, 'job.shear', 'npc.shear', 'carry', 800, 56, { x: 62.5, y: 7 }, {
  routes: [
    ['v.wool', 'v.spin'],
    ['v.spin', 'v.fshelf'],
  ],
  need: 'v.sheep',
})
job('v.fcash', 0, 'job.cash', 'npc.vfcash', 'attend', 500, 57, { x: 61, y: 11.6 }, { at: 'v.ftill', need: 'v.farm' })
job('v.bee', 0, 'job.bee', 'npc.bee', 'carry', 240, 9, { x: 24, y: 7 }, { routes: [['v.hive', 'v.jar']], need: 'v.bee' })
job('h.water', 1, 'job.water', 'npc.water', 'carry', 220, 10, { x: 4, y: 11.6 }, {
  routes: [
    ['h.well', 'h.mint'],
    ['h.well', 'h.mum'],
    ['h.well', 'h.osm'],
  ],
})
job('h.herb', 1, 'job.herb', 'npc.herb', 'carry', 300, 11, { x: 8, y: 7 }, {
  routes: [
    ['h.mint', 'h.rack'],
    ['h.mum', 'h.pot'],
    ['h.rack', 'h.pot'],
    ['h.osm', 'h.stove'],
    ['h.rack', 'h.stove'],
  ],
})
job('h.stock', 1, 'job.stock', 'npc.hstock', 'carry', 380, 12, { x: 22, y: 11.6 }, {
  routes: [
    ['h.rack', 'h.shelf'],
    ['h.pot', 'h.shelf'],
    ['h.stove', 'h.shelf'],
    ['h.pot', 'h.ferry'],
    ['h.stove', 'h.ferry'],
  ],
})
job('h.cash', 1, 'job.apoth', 'npc.hcash', 'attend', 450, 13, { x: 30, y: 11.6 }, { at: 'h.till' })
job('i.recep', 2, 'job.recep', 'npc.recep', 'attend', 400, 14, { x: 7, y: 11.6 }, { at: 'i.desk' })
job('i.house', 2, 'job.house', 'npc.house', 'tend', 550, 15, { x: 12, y: 7 }, {
  targets: ['room'],
  routes: [1, 2, 3, 4, 5, 6].map((k) => ['i.laundry', 'i.room' + k] as [string, string]),
})
job('i.wash', 2, 'job.wash', 'npc.wash', 'attend', 450, 16, { x: 13, y: 11.6 }, { at: 'i.laundry' })
job('i.paper', 2, 'job.paper', 'npc.paper', 'carry', 350, 17, { x: 19, y: 11.6 }, {
  routes: [
    ['i.paper', 'i.bath'],
    ['i.laundry', 'i.spring'],
  ],
})
job('i.ccash', 2, 'job.cafe', 'npc.ccash', 'attend', 700, 18, { x: 31, y: 11.6 }, { at: 'i.ctill', need: 'i.cafe' })
job('t.fry', 3, 'job.fry', 'npc.fry', 'carry', 800, 19, { x: 6, y: 11.6 }, {
  routes: [
    ['t.pond', 't.fry'],
    ['t.fry', 't.shelf'],
    ['t.fry', 't.ferry'],
  ],
})
job('t.cash', 3, 'job.cash', 'npc.tcash', 'attend', 700, 20, { x: 14, y: 11.6 }, { at: 't.till' })
job('t.cook', 3, 'job.cook', 'npc.cook', 'carry', 1100, 21, { x: 11, y: 7 }, {
  routes: [
    ['t.pond', 't.griddle'],
    ['t.mill', 't.oven'],
    ['t.griddle', 't.build'],
    ['t.oven', 't.build'],
  ],
  need: 't.bake',
})
job('t.serve', 3, 'job.serve', 'npc.serve', 'attend', 1000, 22, { x: 26, y: 7 }, {
  at: 't.pass',
  routes: [['t.build', 't.pass']],
  need: 't.bake',
})
job('t.clean', 3, 'job.clean', 'npc.clean', 'tend', 800, 23, { x: 24, y: 11.6 }, { targets: ['table'], need: 't.bake' })
job('n.lamp', 4, 'job.lamp', 'npc.lamp', 'carry', 1500, 24, { x: 6, y: 11.6 }, {
  routes: [
    ['n.cpaper', 'n.lamp'],
    ['n.candle', 'n.lamp'],
  ],
})
job('n.stock', 4, 'job.stock', 'npc.nstock', 'carry', 1600, 25, { x: 10, y: 11.6 }, {
  routes: [
    ['n.lamp', 'n.shelf'],
    ['n.tang', 'n.shelf'],
    ['n.lamp', 'n.ferry'],
    ['n.tang', 'n.ferry'],
  ],
})
job('n.cash', 4, 'job.cash', 'npc.ncash', 'attend', 1300, 26, { x: 18, y: 11.6 }, { at: 'n.till' })
job('n.sugar', 4, 'job.sugar', 'npc.sugar', 'carry', 1800, 27, { x: 19, y: 7 }, {
  // 1.15.0: also takes malt sugar to the dumpling house's rice-ball pot (as the dough maker does).
  routes: [['n.sugar', 'n.tang'], ['n.sugar', 'n.dpot']],
  need: 'n.sweet',
})
// The dumpling house (1.15.0): one makes dough and filling and wraps, one feeds the steamer and pan, a
// runner stocks the counter, one minds the till.
job('n.dough', 4, 'job.dough', 'npc.dough', 'carry', 2400, 58, { x: 52.1, y: 7 }, {
  routes: [
    ['n.chive', 'n.dfill'],
    ['n.ddough', 'n.dwrap'],
    ['n.dfill', 'n.dwrap'],
    ['n.ddough', 'n.dpot'],
    ['n.sugar', 'n.dpot'],
  ],
  need: 'n.dump',
})
job('n.steam', 4, 'job.steamer', 'npc.steam', 'carry', 2600, 59, { x: 55.1, y: 7 }, {
  routes: [
    ['n.dwrap', 'n.dsteam'],
    ['n.dwrap', 'n.dfry'],
  ],
  need: 'n.dump',
})
// The runner takes everything cooked to the counter, so the steamer cook only feeds the steamer and pan.
job('n.drun', 4, 'job.runner', 'npc.drun', 'carry', 2200, 61, { x: 48.6, y: 12.4 }, {
  routes: [
    ['n.dsteam', 'n.dshelf'],
    ['n.dfry', 'n.dshelf'],
    ['n.dpot', 'n.dshelf'],
  ],
  need: 'n.dump',
})
job('n.dcash', 4, 'job.cash', 'npc.dcash', 'attend', 2000, 60, { x: 44.5, y: 11.6 }, { at: 'n.dtill', need: 'n.dump' })
// The pottery studio (1.15.0): the potter digs and throws, the kiln master loads and unloads the kiln, the
// shop hand stocks the counter, a cashier at the till.
job('h.potter', 1, 'job.potter', 'npc.potter', 'carry', 1400, 62, { x: 50.6, y: 7.2 }, {
  routes: [
    ['h.clay', 'h.wheel'],
    ['h.clay', 'h.press'],
  ],
  need: 'h.pot',
})
job('h.kilner', 1, 'job.kilner', 'npc.kilner', 'carry', 1600, 63, { x: 57.4, y: 7.2 }, {
  routes: [
    ['h.wheel', 'h.kiln'],
    ['h.kiln', 'h.vase'],
  ],
  need: 'h.pot',
})
job('h.pclerk', 1, 'job.potclerk', 'npc.pclerk', 'carry', 1300, 64, { x: 63.0, y: 12.6 }, {
  routes: [
    ['h.kiln', 'h.pshelf'],
    ['h.press', 'h.pshelf'],
    ['h.vase', 'h.pshelf'],
  ],
  need: 'h.pot',
})
job('h.pcash', 1, 'job.cash', 'npc.pcash', 'attend', 1200, 65, { x: 58.6, y: 11.6 }, { at: 'h.ptill', need: 'h.pot' })
// The noodle house (1.17.0): the miller brings wheat and flour, the noodle master takes the noodles to
// the pans and scallions to the scallion-oil pan, the server stocks the counter, a cleaner clears the
// tables, a cashier at the till.
job('w.nmiller', 6, 'job.miller', 'npc.nmiller', 'carry', 2800, 66, { x: 57.4, y: 7.4 }, {
  routes: [
    ['w.nwheat', 'w.nmill'],
    ['w.nmill', 'w.npull'],
  ],
  need: 'w.noodle',
})
job('w.npuller', 6, 'job.puller', 'npc.npuller', 'carry', 3000, 67, { x: 49.4, y: 7.2 }, {
  routes: [
    ['w.npull', 'w.nsoup'],
    ['w.npull', 'w.nscpan'],
    ['w.npull', 'w.negg'],
    ['w.nscal', 'w.nscpan'],
  ],
  need: 'w.noodle',
})
job('w.nserve', 6, 'job.serve', 'npc.nserve', 'carry', 2600, 68, { x: 64.4, y: 7.2 }, {
  routes: [
    ['w.nsoup', 'w.nshelf'],
    ['w.nscpan', 'w.nshelf'],
    ['w.negg', 'w.nshelf'],
  ],
  need: 'w.noodle',
})
job('w.nclean', 6, 'job.clean', 'npc.nclean', 'tend', 2400, 69, { x: 67.4, y: 12.6 }, { targets: ['table'], need: 'w.noodle' })
job('w.ncash', 6, 'job.cash', 'npc.wncash', 'attend', 2400, 70, { x: 59.6, y: 11.6 }, { at: 'w.ntill', need: 'w.noodle' })
// The town's shopkeepers (1.18.0); their place moves with the shop (town.ts).
job('z.bkeep', 8, 'job.keeper', 'npc.bkeep', 'attend', 1800, 71, { x: 4, y: 5.2 }, { at: 'z.btill', need: 'z.bakery' })
job('z.fkeep', 8, 'job.keeper', 'npc.fkeep', 'attend', 1800, 72, { x: 4, y: 5.2 }, { at: 'z.ftill', need: 'z.florist' })
job('z.hkeep', 8, 'job.keeper', 'npc.hkeep', 'attend', 2200, 75, { x: 4, y: 5.2 }, { at: 'z.htill', need: 'z.homeware' })
job('z.skeep', 8, 'job.keeper', 'npc.skeep', 'attend', 2600, 76, { x: 4, y: 5.2 }, { at: 'z.still', need: 'z.sweets' })
// 1.19.0: the builder finishes building sites four times as fast; the street cleaner sweeps the litter
// that a busy town leaves on its roads (both walk the town on their own, see game.ts townHelper).
job('z.build', 8, 'job.builder', 'npc.builder', 'town', 2000, 73, { x: 2.3, y: 10.3 })
job('z.sweep', 8, 'job.sweeper', 'npc.sweeper', 'town', 1600, 74, { x: 6.7, y: 10.3 })
job('f.fish', 5, 'job.fisher', 'npc.fisher', 'carry', 2000, 28, { x: 6, y: 7 }, {
  routes: [
    ['f.net', 'f.grill'],
    ['f.net', 'f.dry'],
  ],
})
job('f.cook', 5, 'job.griller', 'npc.griller', 'carry', 2200, 29, { x: 12, y: 11.6 }, {
  routes: [
    ['f.grill', 'f.shelf'],
    ['f.dry', 'f.shelf'],
    ['f.grill', 'f.ferry'],
    ['f.dry', 'f.ferry'],
  ],
})
job('f.cash', 5, 'job.cash', 'npc.fcash', 'attend', 2000, 30, { x: 21, y: 11.6 }, { at: 'f.till' })
job('w.farm', 6, 'job.farmer', 'npc.farmer', 'carry', 2600, 31, { x: 6, y: 7 }, { routes: [['w.wheat', 'w.mill']] })
job('w.baker', 6, 'job.baker', 'npc.baker', 'carry', 2900, 32, { x: 13, y: 7 }, {
  routes: [
    ['w.mill', 'w.oven'],
    ['w.oven', 'w.shelf'],
    ['w.oven', 'w.churn'],
    ['w.churn', 'w.shelf'],
    ['w.oven', 'w.ferry'],
    ['w.churn', 'w.ferry'],
  ],
})
job('w.cash', 6, 'job.cash', 'npc.wcash', 'attend', 2400, 33, { x: 17, y: 11.6 }, { at: 'w.till' })
job('c.pick', 7, 'job.teapick', 'npc.teapick', 'carry', 3200, 34, { x: 6, y: 7 }, {
  routes: [
    ['c.tea1', 'c.roast'],
    ['c.tea2', 'c.roast'],
  ],
})
job('c.roast', 7, 'job.roaster', 'npc.roaster', 'carry', 3500, 35, { x: 18, y: 7 }, {
  routes: [
    ['c.roast', 'c.shelf'],
    ['c.roast', 'c.house'],
    ['c.roast', 'c.blend'],
    ['c.roast', 'c.milktea'],
    ['c.blend', 'c.shelf'],
    ['c.milktea', 'c.shelf'],
    ['c.roast', 'c.ferry'],
    ['c.blend', 'c.ferry'],
  ],
})
job('c.server', 7, 'job.teaserver', 'npc.teaserver', 'attend', 3000, 36, { x: 30, y: 7 }, { at: 'c.house', routes: [['c.roast', 'c.house']] })
job('c.clean', 7, 'job.clean', 'npc.cclean', 'tend', 2800, 37, { x: 30, y: 11.6 }, { targets: ['table'] })
job('c.cash', 7, 'job.cash', 'npc.ccash2', 'attend', 2800, 38, { x: 17, y: 11.6 }, { at: 'c.till' })
// Shipping clerks carry finished goods to the crate; dock workers carry arrivals to the counters.
for (const r of regions) {
  const pre = prefixes[r.id],
    crate = byId[pre + '.ferry'],
    land = byId[pre + '.land']
  if (crate.items.length) {
    const routes: [string, string][] = []
    for (const g of crate.items) {
      const src = stations.find((p) => p.r === r.id && (p.kind === 'make' || p.kind === 'source') && p.item === g && !p.keep)
      if (src) routes.push([src.id, crate.id])
    }
    job(pre + '.clerk', r.id, 'job.clerk', 'npc.clerk' + r.id, 'carry', shipCosts.clerk[r.id], 39 + r.id, { x: r.pier + 1.4, y: 13.5 }, { routes, need: 'r1' })
  }
  if (land.items.length) {
    const routes: [string, string][] = stations
      .filter((p) => p.r === r.id && (p.kind === 'shelf' || p.kind === 'pass' || p.kind === 'make') && importsOf(p).length)
      .map((p) => [land.id, p.id])
    // Also carry what an import-fed workshop makes to the scene's counter (jam toast → café).
    for (const w of stations.filter((p) => p.r === r.id && p.kind === 'make' && importsOf(p).length)) {
      const counter = stations.find((p) => p.r === r.id && p.kind === 'shelf' && p.items.includes(w.item))
      if (counter) routes.push([w.id, counter.id])
    }
    job(pre + '.dock', r.id, 'job.docker', 'npc.dock' + r.id, 'carry', shipCosts.dock[r.id], 47 + r.id, { x: r.pier + 4.6, y: 13.5 }, { routes, need: 'r1' })
  }
}
// (In the town, 1.19.0, the dock worker is its deliverer: the same work, a town name.)
for (const j of jobs) if (j.id === 'z.dock') j.key = 'job.deliver'
export const jobById = Object.fromEntries(jobs.map((j) => [j.id, j])) as Record<string, Job>
// Animal pens (1.12.0): where the estate's animals wander once their group is open. Positions are not
// saved; the animals are born in their pen when a scene is shown.
export type Pen = { id: string; r: number; kind: 'duck' | 'cow' | 'sheep'; group: string; n: number; x0: number; y0: number; x1: number; y1: number }
export const pens: Pen[] = [
  { id: 'v.ducks', r: 0, kind: 'duck', group: 'v.duck', n: 5, x0: 2.4, y0: 6.0, x1: 10.0, y1: 7.9 },
  { id: 'v.cows', r: 0, kind: 'cow', group: 'v.cow', n: 4, x0: 40.4, y0: 6.1, x1: 52.2, y1: 8.9 },
  { id: 'v.sheep', r: 0, kind: 'sheep', group: 'v.sheep', n: 5, x0: 55.0, y0: 6.1, x1: 64.3, y1: 8.9 },
]
// Things to discover while wandering (1.13.0). Spots are fixed: a hidden chest in each parcel (opened
// once) and a picnic blanket (a short rest, once every five minutes). Zones are where small finds
// appear now and then: rare wildflowers, mushrooms, butterflies. Apples fall from the orchard trees.
export type Spot = { id: string; r: number; kind: 'chest' | 'picnic'; x: number; y: number; group: string; reward: number }
export const spots: Spot[] = [
  { id: 'v.chest1', r: 0, kind: 'chest', x: 40.0, y: 4.1, group: 'v.l1', reward: 240 },
  { id: 'v.chest2', r: 0, kind: 'chest', x: 64.0, y: 14.6, group: 'v.l2', reward: 400 },
  { id: 'v.chest3', r: 0, kind: 'chest', x: 76.0, y: 14.4, group: 'v.l3', reward: 640 },
  { id: 'v.picnic', r: 0, kind: 'picnic', x: 73.4, y: 12.8, group: 'v.l3', reward: 30 },
  // 1.14.0: a hidden chest and a resting place in the open land of every other scene.
  { id: 'h.chest', r: 1, kind: 'chest', x: 69.8, y: 4.1, group: '', reward: 320 },
  { id: 'h.rest', r: 1, kind: 'picnic', x: 64, y: 12.8, group: '', reward: 40 },
  { id: 'i.chest', r: 2, kind: 'chest', x: 73.5, y: 4.3, group: '', reward: 380 },
  { id: 'i.rest', r: 2, kind: 'picnic', x: 54, y: 6.9, group: '', reward: 45 },
  { id: 't.chest', r: 3, kind: 'chest', x: 80, y: 14.3, group: '', reward: 440 },
  { id: 't.rest', r: 3, kind: 'picnic', x: 68, y: 12.8, group: '', reward: 50 },
  { id: 'n.chest', r: 4, kind: 'chest', x: 64, y: 14.4, group: '', reward: 500 },
  { id: 'n.rest', r: 4, kind: 'picnic', x: 62.6, y: 6.9, group: '', reward: 55 },
  { id: 'f.chest', r: 5, kind: 'chest', x: 70, y: 14.5, group: '', reward: 560 },
  { id: 'f.rest', r: 5, kind: 'picnic', x: 55, y: 12.8, group: '', reward: 60 },
  { id: 'w.chest', r: 6, kind: 'chest', x: 68, y: 14.2, group: '', reward: 620 },
  { id: 'w.rest', r: 6, kind: 'picnic', x: 53, y: 12.8, group: '', reward: 65 },
  { id: 'c.chest', r: 7, kind: 'chest', x: 73, y: 4.3, group: '', reward: 680 },
  { id: 'c.rest', r: 7, kind: 'picnic', x: 58, y: 6.9, group: '', reward: 70 },
]
export const findKinds = ['wild', 'mush', 'fly', 'apple', 'shell'] as const
export type FindKind = (typeof findKinds)[number]
export const findReward: Record<FindKind, number> = { wild: 10, mush: 6, fly: 4, apple: 4, shell: 8 }
export type Zone = { r: number; group: string; x0: number; y0: number; x1: number; y1: number; kinds: FindKind[] }
export const zones: Zone[] = [
  { r: 0, group: '', x0: 28.4, y0: 10.6, x1: 36.0, y1: 15, kinds: ['wild', 'fly'] },
  { r: 0, group: '', x0: 2.5, y0: 14.3, x1: 27, y1: 15, kinds: ['mush'] },
  { r: 0, group: 'v.l1', x0: 40.2, y0: 9.9, x1: 52.4, y1: 15, kinds: ['wild', 'fly', 'mush'] },
  { r: 0, group: 'v.l2', x0: 54.8, y0: 11.8, x1: 64.2, y1: 15, kinds: ['wild', 'fly'] },
  { r: 0, group: 'v.l3', x0: 66.8, y0: 6.2, x1: 76.2, y1: 15, kinds: ['wild', 'fly', 'mush'] },
  { r: 1, group: '', x0: 47, y0: 6.4, x1: 70.2, y1: 15, kinds: ['wild', 'fly', 'mush'] },
  { r: 2, group: '', x0: 51, y0: 6.4, x1: 74.2, y1: 15, kinds: ['wild', 'fly', 'mush'] },
  { r: 3, group: '', x0: 57, y0: 6.4, x1: 80.2, y1: 15, kinds: ['wild', 'fly'] },
  { r: 4, group: '', x0: 41, y0: 6.4, x1: 64.2, y1: 15, kinds: ['wild', 'mush', 'fly'] },
  { r: 5, group: '', x0: 47, y0: 9.4, x1: 70.2, y1: 15, kinds: ['shell', 'shell', 'fly'] },
  { r: 6, group: '', x0: 47, y0: 6.4, x1: 70.2, y1: 15, kinds: ['wild', 'fly'] },
  { r: 7, group: '', x0: 51, y0: 6.4, x1: 74.2, y1: 15, kinds: ['wild', 'fly', 'mush'] },
]
// New shops (1.15.0): each its own place with a mechanic of its own. The plot opens it; the till's
// customers come in from the east edge of the scene, and an open shop brings more customers to the scene.
export type Shop = { id: string; r: number; key: string; plot: string; group: string; till: string; more: string[] }
export const shops: Shop[] = [
  { id: 'dumpling', r: 4, key: 'shop.dumpling', plot: 'n.p.dump', group: 'n.dump', till: 'n.dtill', more: ['n.p.dump2'] },
  { id: 'pottery', r: 1, key: 'shop.pottery', plot: 'h.p.pot', group: 'h.pot', till: 'h.ptill', more: ['h.p.pot2'] },
  { id: 'noodle', r: 6, key: 'shop.noodle', plot: 'w.p.noodle', group: 'w.noodle', till: 'w.ntill', more: ['w.p.noodle2'] },
]
// Where small birds peck about in the open land of each scene (only drawn; they fly off when the
// player comes near).
export const perches: Point[][] = [
  [{ x: 30.5, y: 10.2 }, { x: 31.2, y: 10.4 }, { x: 36.2, y: 14.6 }, { x: 47, y: 9.7 }, { x: 47.6, y: 9.9 }, { x: 70, y: 9.6 }],
  ...regions.slice(1).map((r) => [
    { x: r.core + 4, y: 9.4 },
    { x: r.core + 4.7, y: 9.7 },
    { x: r.core + 16, y: 13.8 },
    { x: r.core + 21, y: 10.2 },
  ]),
]
export const appleTrees: (Point & { group: string })[] = [
  { x: 68, y: 5.35, group: 'v.l3' },
  { x: 71, y: 5.35, group: 'v.l3' },
  { x: 74, y: 5.35, group: 'v.l3' },
]
// Travel mounts (1.13.0): bought in 升级, ridden with the 骑车 button. Riding is faster but does not
// harvest; picking up and dropping off goods still work.
export const mounts = [
  { key: 'mount.walk', speed: 1, cost: 0 },
  { key: 'mount.bike', speed: 1.7, cost: 2400 },
  { key: 'mount.pony', speed: 2.1, cost: 7000 },
]
export const upKinds = ['walk', 'carry', 'work'] as const
export const jobUpCost = (j: Job, lv: number) => Math.round(j.cost * [0.9, 1.5, 2.4][lv] / 10) * 10
export const helperWalk = (lv: number) => 2.7 + 0.4 * lv
export const helperCarry = (lv: number) => 10 + 8 * lv
export const helperWork = (lv: number) => 1 + 0.25 * lv
export const maxLevel = 3

// ---------------------------------------------------------------------------
// Machines. Bought at build pads, then upgraded.
export type Machine = {
  id: string
  r: number
  key: string
  kind: 'belt' | 'sprinkler' | 'selfpay' | 'washer' | 'boost' | 'kiosk' | 'rail' | 'cable' | 'crane' | 'sorter'
  from: string
  to: string[]
  at: string
  cost: number
  need: number // hired helpers required anywhere
  path: Point[] // belt track in tiles (a sorter's main line, up to the junction)
  branches: Point[][] // sorter only: one spur per destination, from the junction
}
export const machines: Machine[] = []
const machine = (
  id: string,
  r: number,
  key: string,
  kind: Machine['kind'],
  cost: number,
  need: number,
  extra: Partial<Machine> = {},
) => machines.push({ id, r, key, kind, from: '', to: [], at: '', cost, need, path: [], branches: [], ...extra })
const belt = (id: string, r: number, from: string, to: string, cost: number, need: number, path: Point[]) =>
  machine(id, r, 'mach.belt', 'belt', cost, need, { from, to: [to], path })
belt('v.belt1', 0, 'v.bed', 'v.wrap', 700, 7, [
  { x: 5.15, y: 9.65 },
  { x: 6.85, y: 9.65 },
])
belt('v.belt2', 0, 'v.nest', 'v.pack', 900, 8, [
  { x: 5.15, y: 4.8 },
  { x: 6.85, y: 4.8 },
])
belt('v.belt3', 0, 'v.bush', 'v.pot', 1100, 9, [
  { x: 14.15, y: 4.8 },
  { x: 15.85, y: 4.8 },
])
belt('v.belt4', 0, 'v.pail', 'v.cheese', 1500, 10, [
  { x: 46.55, y: 4.8 },
  { x: 47.05, y: 4.8 },
])
belt('v.belt5', 0, 'v.wool', 'v.spin', 2000, 11, [
  { x: 57.15, y: 4.8 },
  { x: 58.85, y: 4.8 },
])
machine('v.selfpay', 0, 'mach.selfpay', 'selfpay', 1000, 6, { at: 'v.till' })
machine('h.sprinkler', 1, 'mach.sprinkler', 'sprinkler', 800, 7, { to: ['h.mint', 'h.mum', 'h.osm'] })
belt('h.belt1', 1, 'h.mint', 'h.rack', 900, 7, [
  { x: 5.3, y: 6.2 },
  { x: 5.3, y: 9.6 },
  { x: 7.8, y: 9.6 },
])
machine('h.selfpay', 1, 'mach.selfpay', 'selfpay', 1200, 8, { at: 'h.till' })
machine('i.washer', 2, 'mach.washer', 'washer', 1800, 10, { at: 'i.laundry' })
machine('i.kiosk', 2, 'mach.kiosk', 'kiosk', 2000, 10, { at: 'i.desk' })
// Sorting conveyor (1.11.0): takes whatever waits on the inn's landing pile and sends each product down
// the spur of the counter or workshop that asked for it (bread and jam to the toast table, the rest to
// the café counter).
machine('i.sorter', 2, 'mach.sorter', 'sorter', 2400, 11, {
  from: 'i.land',
  to: ['i.toast', 'i.cshelf'],
  path: [
    { x: 11.2, y: 13.6 },
    { x: 11.2, y: 12.6 },
    { x: 19.5, y: 12.6 },
  ],
  branches: [
    [
      { x: 19.5, y: 12.6 },
      { x: 22, y: 12.6 },
      { x: 22, y: 11.6 },
    ],
    [
      { x: 19.5, y: 12.6 },
      { x: 26, y: 12.6 },
      { x: 26, y: 11.6 },
    ],
  ],
})
machine('i.rail', 2, 'mach.rail', 'rail', 2600, 11, {
  from: 'i.laundry',
  to: [1, 2, 3, 4, 5, 6].map((k) => 'i.room' + k),
  path: [
    { x: 12, y: 8.3 },
    { x: 12, y: 6.9 },
    { x: 29, y: 6.9 },
  ],
})
belt('t.belt1', 3, 't.pond', 't.griddle', 2400, 14, [
  { x: 5.15, y: 4.8 },
  { x: 6.85, y: 4.8 },
])
belt('t.belt2', 3, 't.mill', 't.oven', 2800, 14, [
  { x: 14.15, y: 4.8 },
  { x: 15.85, y: 4.8 },
])
machine('t.selfpay', 3, 'mach.selfpay', 'selfpay', 2600, 14, { at: 't.till' })
// Splitting conveyor (1.11.0): lotus roots from the pond go to whichever of the griddle and the fryer
// asks, so neither starves while the other overflows.
machine('t.sorter', 3, 'mach.sorter', 'sorter', 2000, 14, {
  from: 't.pond',
  to: ['t.griddle', 't.fry'],
  path: [
    { x: 2.6, y: 6.2 },
    { x: 2.6, y: 7.6 },
  ],
  branches: [
    [
      { x: 2.6, y: 7.6 },
      { x: 8, y: 7.6 },
      { x: 8, y: 6.7 },
    ],
    [
      { x: 2.6, y: 7.6 },
      { x: 2.6, y: 8.9 },
      { x: 4, y: 8.9 },
    ],
  ],
})
machine('t.boost', 3, 'mach.boost', 'boost', 3000, 15, { at: 't.griddle' })
belt('n.belt1', 4, 'n.cpaper', 'n.lamp', 4500, 18, [
  { x: 4.6, y: 6.2 },
  { x: 4.6, y: 9.6 },
  { x: 4.9, y: 9.6 },
])
machine('n.selfpay', 4, 'mach.selfpay', 'selfpay', 5000, 18, { at: 'n.till' })
// The dumpling house (1.15.0): a conveyor from the wrapping table up to the steamer, an automatic
// steamer that steams twice as fast, and a self-checkout.
belt('n.dbelt', 4, 'n.dwrap', 'n.dsteam', 3200, 18, [
  { x: 57.9, y: 5.9 },
  { x: 57.9, y: 8.6 },
])
machine('n.dboost', 4, 'mach.dboost', 'boost', 4000, 18, { at: 'n.dsteam' })
// The serving conveyor: steamed dumplings ride from the steamer to the counter behind the cookers.
machine('n.dserve', 4, 'mach.dserve', 'belt', 3600, 18, { from: 'n.dsteam', to: ['n.dshelf'], path: [{ x: 55.4, y: 8.8 }, { x: 48.2, y: 8.8 }] })
// The pottery studio's machines: a conveyor over the stream from the wheel to the kiln, the bellows (the
// kiln fires twice as fast) and self-pay at its till.
belt('h.pbelt', 1, 'h.wheel', 'h.kiln', 1800, 12, [
  { x: 53.3, y: 6.9 },
  { x: 57.7, y: 6.9 },
])
machine('h.bellows', 1, 'mach.bellows', 'boost', 2400, 12, { at: 'h.kiln' })
machine('h.pselfpay', 1, 'mach.selfpay', 'selfpay', 2000, 12, { at: 'h.ptill' })
// The noodle house's machines: a conveyor from the mill to the pulling table, the noodle press (pulls
// twice as fast) and self-pay at its till.
belt('w.nbelt', 6, 'w.nmill', 'w.npull', 4000, 20, [
  { x: 58.8, y: 6.9 },
  { x: 52.8, y: 6.9 },
])
machine('w.npress', 6, 'mach.npress', 'boost', 5000, 20, { at: 'w.npull' })
machine('w.nselfpay', 6, 'mach.selfpay', 'selfpay', 4000, 20, { at: 'w.ntill' })
machine('n.dselfpay', 4, 'mach.selfpay', 'selfpay', 3600, 18, { at: 'n.dtill' })
belt('f.belt1', 5, 'f.net', 'f.grill', 6000, 22, [
  { x: 5.15, y: 4.8 },
  { x: 7.85, y: 4.8 },
])
machine('f.selfpay', 5, 'mach.selfpay', 'selfpay', 6500, 22, { at: 'f.till' })
belt('w.belt1', 6, 'w.wheat', 'w.mill', 7000, 25, [
  { x: 5.15, y: 4.8 },
  { x: 8.85, y: 4.8 },
])
machine('w.selfpay', 6, 'mach.selfpay', 'selfpay', 7500, 25, { at: 'w.till' })
machine('w.boost', 6, 'mach.boost', 'boost', 8000, 26, { at: 'w.oven' })
belt('c.belt1', 7, 'c.tea1', 'c.roast', 8000, 28, [
  { x: 5.3, y: 6.3 },
  { x: 14.7, y: 6.3 },
])
machine('c.cable', 7, 'mach.cable', 'cable', 10000, 28, {
  from: 'c.tea2',
  to: ['c.roast'],
  path: [
    { x: 10, y: 3.2 },
    { x: 16, y: 3.2 },
  ],
})
machine('c.selfpay', 7, 'mach.selfpay', 'selfpay', 9000, 28, { at: 'c.till' })
for (const r of regions) {
  const pre = prefixes[r.id],
    crate = byId[pre + '.ferry'],
    land = byId[pre + '.land']
  if (crate.items.length && shipCosts.belt[r.id]) {
    const src = stations.find((p) => p.r === r.id && (p.kind === 'make' || p.kind === 'source') && p.item === crate.items[0])!
    belt(pre + '.shipbelt', r.id, src.id, crate.id, shipCosts.belt[r.id], shipCosts.need[r.id], [
      { x: src.x, y: src.y + 1.15 },
      { x: src.x, y: 13.75 },
      { x: crate.x, y: 13.75 },
    ])
  }
  if (land.items.length && shipCosts.crane[r.id]) machine(pre + '.crane', r.id, 'mach.crane', 'crane', shipCosts.crane[r.id], shipCosts.need[r.id], { at: land.id, from: land.id })
}
export const machineById = Object.fromEntries(machines.map((m) => [m.id, m])) as Record<string, Machine>
export const machineUpCost = (m: Machine, lv: number) => Math.round((m.cost * [0.6, 1.1][lv]) / 10) * 10

// Where ferry crates send each item: shelves in other regions that list it.
export const shipTargets = (item: number, from: number) =>
  stations.filter((p) => (p.kind === 'shelf' || p.kind === 'pass' || p.kind === 'make') && p.r !== from && importsOf(p).includes(item))
// The delivery boat: one service for the whole river. Level raises frequency and cargo.
export const boatPeriod = (lv: number) => [30, 22, 15][Math.min(lv, 2)]
export const boatCap = (lv: number) => [30, 50, 80][Math.min(lv, 2)]
export const boatUpCost = [1200, 2600]

// ---------------------------------------------------------------------------
// Player upgrades: [stack size, walking speed].
export const ups = ['bag', 'walk', 'tool'] as const
export const prices = [
  [40, 80, 150, 280, 500, 900, 1600, 2800],
  [60, 120, 240, 480, 900],
  [150, 320, 600, 1400],
]
// Plant slots inside a walkable field: 8 columns × 5 rows, each with its own grown/cut bit.
export const SLOTS = 40
// A meadow patch (1.12.0) scatters its flowers instead of planting them in rows, so the six patches
// read as one flowing meadow; the offsets are fixed per slot, so cutting and regrowing stay put.
const meadowJitter = (p: Station, i: number) => {
  const h = (p.index * 131 + i * 977) % 1009
  return { x: ((h % 23) / 22 - 0.5) * 0.36, y: (((h * 7) % 19) / 18 - 0.5) * 0.3 }
}
export const slotPos = (p: Station, i: number): Point => {
  const x = p.x - 1.05 + (i % 8) * 0.3,
    y = p.y - 2.0 + Math.floor(i / 8) * 0.32
  if (!p.quiet && p.id !== 'v.m2') return { x, y }
  const j = meadowJitter(p, i)
  return { x: x + j.x, y: y + j.y }
}
// Money in Chinese short form: 1,234 · 1.2万 · 3.5亿
export const fmt = (n: number) => {
  const v = Math.round(n)
  if (v < 1e4) return v.toLocaleString('zh-CN')
  if (v < 1e8) return t('hud.short', { n: (Math.floor(v / 1e3) / 10).toLocaleString('zh-CN') })
  return t('hud.big', { n: (Math.floor(v / 1e7) / 10).toLocaleString('zh-CN') })
}
export const capacity = (u: number) => [10, 16, 24, 34, 46, 60, 76, 94, 120][Math.min(u, 8)]
// Base pace 2.6 tiles/s (1.6.0: another quarter below 1.5.0's 3.5, which still felt dizzying);
// upgrades add 8% each, so the top speed is 3.6. The settings pace option scales it.
export const walkSpeed = (u: number) => 2.6 * (1 + u * 0.08)
export const paceFactor = [0.8, 1, 1.2]
// Harvest tools (1.7.0: five tiers): wooden sickle, iron sickle, long scythe, push mower, harvester
// cart. Radius in tiles, cuts per second. The two pushed tools roll in front of the character.
export const toolNames = ['tool.0', 'tool.1', 'tool.2', 'tool.3', 'tool.4']
export const TOOLS = toolNames.length
export const cutRadius = (l: number) => [1.15, 1.4, 1.7, 2.2, 3][Math.min(l, TOOLS - 1)]
export const cutRate = (l: number) => [14, 17, 21, 30, 45][Math.min(l, TOOLS - 1)]
export const pushed = (l: number) => l >= 3
export const shelfCap = 40
export const maxGuests = 40
export const rushEvery = 300
export const rushLength = 45
export const decoLooks = ['pots', 'bench', 'lantern', 'birdbath', 'flags', 'fountain', 'lanterntree']

// ---------------------------------------------------------------------------
// Economy scale. Quantities grew about fourfold in 1.4.0 (sweep harvests, batch piles, bulk
// buyers), so every cost grows by the same factor and older saves convert their cash by it.
export const ECON = 2.5
const round10 = (n: number) => Math.round((n * ECON) / 10) * 10
for (const p of stations) if (p.cost && p.kind !== 'room' && p.kind !== 'spring') p.cost = round10(p.cost)
for (const j of jobs) j.cost = round10(j.cost)
for (const mc of machines) mc.cost = round10(mc.cost)
for (const r of regions) r.cost = round10(r.cost)
for (const row of prices) for (let i = 0; i < row.length; i++) row[i] = round10(row[i])
for (let i = 0; i < boatUpCost.length; i++) boatUpCost[i] = round10(boatUpCost[i])
for (const mt of mounts) mt.cost = round10(mt.cost)
