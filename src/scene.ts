import Phaser from 'phaser'
import { path } from './paths'
import {
  type Point,
  type Station,
  t,
  byId as P,
  clamp,
  distance,
  regions,
  machines,
  jobs,
  jobById,
  machineById,
  helperCarry,
  price,
  goods,
  X,
  Y,
  HEIGHT,
} from './data'
import { Market, slots, front, queueSpot, padCost, statOf, windFactor, LAND_WAIT, near, dayPhase, type Guest } from './game'
import { boatPeriod, slotPos, SLOTS, fmt, cutRadius, pushed, toolNames, spots, zones, findKinds, perches, shops, stations } from './data'
import { townBuilding, roadTile, roadStrip, roadPatch, roadMask, noRoadIcon, footPoor, townGrid, footCell, dragHandle, townSite, litter as litterArt, reachRing, noteBoard, guardPiece, critter } from './art'
import { GUARD, guardDef, gsize, gmiddle, pathCells, GCOLS, GROW0, GROW1, FIELD_X, reachOf, pestDefs } from './guard'
import { TOWN, townDef, size as townSize, cell, cellXY, isSquare, AREA, ROW0, ROW1, COLS, middle as townMiddle } from './town'
import { terrain, station, makeSprite, tag, banner, person, beltTile, railTile, palettes, ferryBoat, windmillBlades, cableTower, cableWire, gondola, sailboat, craneSprite, toolWheels } from './art'
import { guide } from './guide'
type Fx = { kind: string; pos: Point; g: number; start: number; r: number }
type Voyage = { from: number; to: number; t: number; done: boolean }
const CHUNK = 960
// The station at a point (effects carry a position, not an id).
const stationAt = (pos: { x: number; y: number }) => stations.find((q) => (q.batch || q.pull) && Math.abs(q.x - pos.x) < 0.01 && Math.abs(q.y - pos.y) < 0.01)?.id || ''
export class Island extends Phaser.Scene {
  routeKey = ''
  trail: Point[] = []
  pool: Phaser.GameObjects.Image[] = []
  lastPlayer: Point | null = null
  blend = 1
  next = 0
  lastRegion = -1
  chunkCount = 0
  seconds = 0
  fx: Fx[] = []
  banners: { text: string; start: number }[] = []
  zoom = 1
  cx = 566
  cy = 389
  first = true
  ready = false
  voyage: Voyage | null = null
  blade = 0
  dt = 0
  masks = new Map<string, number>() // last seen plant masks, to spot regrowth
  grown = new Map<string, number>() // slot key → time it popped back up
  patches = new Map<string, { x: number; y: number; w: number; h: number; depth: number }>() // cached full fields
  // Whether any plant of this field is still playing its pop-up animation.
  private growing(p: Station) {
    for (const k of this.grown.keys()) if (k.startsWith(p.id + ':')) return true
    return false
  }
  shakeT = 0
  shakeAmp = 0
  focus: { x: number; y: number; until: number; id: string } | null = null
  squash = 0
  swing = 0
  roll = 0 // wheel angle of a pushed tool
  cutAt = -9 // when the tool last cut something
  sparkAt = 0
  trailAt = 0
  dustAt = 0
  onMid: (to: number) => void = () => {}
  born = new Map<string, number>()
  lastVisible: Station[] | null = null
  drawn = 0
  constructor(
    public market: Market,
    public run: (dt: number, fps: number) => boolean,
  ) {
    super('island')
  }
  create() {
    this.ready = true
    this.cameras.main.setBackgroundColor(palettes[this.market.s.region].sky)
    // Day and night, and rain, tint the world below the labels and icons (1.13.0).
    this.shade = this.add.rectangle(0, 0, 10, 10, 0x000000, 0).setDepth(790).setOrigin(0.5, 0.5)
  }
  // The town (1.18.0): roads (each tile joined to its neighbours), buildings (bouncing when placed, lit at
  // night), and in build mode the grid of the area the town may use, the ghost being placed, the
  // selection and the buildings no road reaches yet.
  private drawTown(range: number) {
    const m = this.market,
      s = m.s,
      tw = s.town
    const roads = new Set(tw.road)
    const isRoad = (x: number, y: number) => roads.has(cell(x, y)) || isSquare(cell(x, y))
    const g = this.ghost
    // Roads, baked into strips of 22 cells. (1.22.0: when roads change, only the cells around the changed
    // ones are painted again, in place, instead of every strip: no hitch when a road is laid.)
    const STRIP = 22
    const key = tw.road.length + ':' + tw.road.reduce((a, c) => (a * 31 + c) % 1e9, 7)
    if (key !== this.roadKey) {
      const changed: number[] = []
      for (const c of roads) if (!this.roadSet.has(c)) changed.push(c)
      for (const c of this.roadSet) if (!roads.has(c)) changed.push(c)
      // (A whole new town, or most of it, is simply baked again.)
      if (!this.roadKey || changed.length > 160) {
        for (const k of this.roadStrips) this.textures.remove(k)
        this.roadStrips = []
        this.roadTex.clear()
        this.roadGen++
      } else
        for (const [x0, tex] of this.roadTex) {
          const x1 = Math.min(COLS, x0 + STRIP)
          const near = changed.filter((c) => c % COLS >= x0 - 2 && c % COLS < x1 + 2)
          if (!near.length) continue
          roadPatch(tex.getSourceImage() as HTMLCanvasElement, x0, x1, isRoad, near.map((c) => cellXY(c)))
          tex.refresh()
        }
      this.roadKey = key
      this.roadSet = roads
    }
    for (let x0 = 0; x0 < COLS; x0 += STRIP) {
      const x1 = Math.min(COLS, x0 + STRIP)
      if (Math.abs(((x0 + x1) / 2) * X - this.cx) > range + (STRIP / 2) * X) continue
      const k = 'roads' + this.roadGen + '_' + x0
      if (!this.textures.exists(k)) {
        const cells = tw.road.map((c) => cellXY(c)).filter(([x]) => x >= x0 && x < x1)
        const tex = this.textures.addCanvas(k, roadStrip(x0, x1, ROW1 + 1, isRoad, cells))
        if (tex) this.roadTex.set(x0, tex)
        this.roadStrips.push(k)
      }
      this.image(k, x0 * X + ((x1 - x0) * X + 8) / 2, ((ROW1 + 1) * Y + 8) / 2, (x1 - x0) * X + 8, (ROW1 + 1) * Y + 8, -4)
    }
    // Cells just laid pop up over the strip for a moment (1.22.0).
    for (const [c, at] of this.roadPops) {
      const age = this.seconds - at
      if (age > 0.3 || s.motion) {
        if (age > 0.3) this.roadPops.delete(c)
        continue
      }
      if (age < 0) continue
      const [x, y] = cellXY(c)
      const k = 1 + Math.sin((age / 0.3) * Math.PI) * 0.18
      const mask = roadMask(x, y, isRoad)
      this.image('road' + mask, (x + 0.5) * X, (y + 0.5) * Y, (X + 8) * k, (Y + 8) * k, -3.9, () => roadTile(mask)).setAlpha(1 - age / 0.3)
    }
    if (this.selRoad >= 0) {
      const [x, y] = cellXY(this.selRoad)
      this.image('foot1', (x + 0.5) * X, (y + 0.5) * Y, X, Y, -3.4, () => footCell(true))
    }
    const lit = this.shadeAlpha > 0.22
    const bob = s.motion ? 0 : Math.sin(this.seconds * 4) * 4
    // (With the road tool out the buildings are see-through, so the roads behind them show, 1.22.0.)
    const see = this.buildOn && this.roadMode ? 0.42 : 1
    for (const b of tw.b) {
      if (g && g.moving === b.i) continue
      const d = townDef[b.k]
      const [w, h] = townSize(d, b.r)
      const cx = (b.x + w / 2) * X,
        by = (b.y + h) * Y
      if (Math.abs(cx - this.cx) > range + w * X) continue
      // A bounce when it has just been built or moved.
      let k = 1
      for (const a of this.fx) if (a.kind === 'built' && a.g === b.i && this.seconds - a.start < 0.7 && !s.motion) k = 1 + Math.sin((this.seconds - a.start) * 9) * 0.18 * (1 - (this.seconds - a.start) / 0.7)
      const W = w * X + 90,
        H = h * Y + 250
      if (b.p < 1) {
        // A building site (1.19.0): the scaffolding, the building showing through as it goes up, how far
        // along it is, and sparks while the builder works on it.
        this.image('tb_' + b.k + '_' + b.r + '_0_' + (b.i % 6), cx, by - (H / 2 - 12), W, H, by - 0.5, () => townBuilding(b.k, b.r, w, h, false, b.i)).setAlpha((0.15 + 0.6 * b.p) * see)
        this.image('site' + w + 'x' + h, cx, by - (H / 2 - 12), W, H, by, () => townSite(w, h)).setAlpha(see)
        this.text(t('ui.town.site', { n: Math.floor(b.p * 100) }), cx, by - h * Y - 110, true, b.p, by + 2)
        const hb = s.hands['z.build']
        if (hb && Math.hypot(hb.x - cx / X, hb.y - (b.y + h + 0.45)) < 0.5 && !s.motion)
          for (let j = 0; j < 3; j++) this.icon('spark', cx - 30 + ((this.seconds * 90 + j * 37) % 60), by - 40 - ((this.seconds * 140 + j * 50) % 50), 0.5, by + 3)
      } else this.image('tb_' + b.k + '_' + b.r + '_' + (lit ? 1 : 0) + '_' + (b.i % 6), cx, by - (H / 2 - 12) * k, W * (2 - k), H * k, by, () => townBuilding(b.k, b.r, w, h, lit, b.i)).setAlpha(see)
      if (b.k === 'fountain' && b.p >= 1 && !s.motion) for (let j = 0; j < 3; j++) this.icon('spark', cx - 20 + j * 20, by - 80 - ((this.seconds * 60 + j * 21) % 30), 0.35, by + 1)
      if (this.selB === b.i) for (let yy = b.y; yy < b.y + h; yy++) for (let xx = b.x; xx < b.x + w; xx++) this.image('foot1', (xx + 0.5) * X, (yy + 0.5) * Y, X, Y, -3.4, () => footCell(true))
      // A building no road joins to the square: a sign above it (1.22.0), bobbing; its name in build mode.
      if (!d.deco && !m.townHasRoad(b)) {
        const top = by - h * Y - 150 + bob
        const pulse = s.motion ? 1 : 1 + Math.sin(this.seconds * 5) * 0.06
        this.image('noroad', cx, top, 64 * pulse, 64 * pulse, 900, () => noRoadIcon())
        if (this.buildOn) this.text(t('ui.noroad'), cx, top + 48, true, -1, 901)
      } else if (this.buildOn && d.home && b.p >= 1) this.text(t('ui.town.home', { n: b.n, max: d.home, joy: m.homeJoys.get(b.i) ?? tw.joy }), cx, by - h * Y - 120, false, -1, by + 2)
    }
    // Litter on the roads (1.19.0).
    for (const c of tw.litter) {
      const [x, y] = cellXY(c)
      if (Math.abs((x + 0.5) * X - this.cx) > range) continue
      this.image('litter' + (c % 5), (x + 0.5) * X, (y + 0.55) * Y, 60, 40, -3.2, () => litterArt(c % 5))
    }
    // The residents' wishes, on a board above the notice board (1.19.0).
    if (tw.wish.length && Math.abs(4 * X - this.cx) < range) {
      const rows = tw.wish.length
      this.image('wishboard' + rows, 3.75 * X, 5.55 * Y + (46 + rows * 37 + 12) / 2 - 18, 200, 46 + rows * 37 + 12, 829, () => noteBoard(rows))
      this.text(t('ui.town.wish'), 4 * X, 5.7 * Y, true, -1, 830)
      tw.wish.forEach((w, k) => {
        this.icon(String(w.g), 2.9 * X, (6.5 + k * 0.85) * Y, 0.62, 831)
        this.text(w.got + '/' + w.n, 4.4 * X, (6.5 + k * 0.85) * Y, false, w.got / w.n, 831)
      })
    }
    if (!this.buildOn) return
    // The grid over the area the town may use at its level.
    const right = AREA[Math.min(tw.lv, AREA.length - 1)] + 1
    this.image('tgrid' + right, ((1 + right) / 2) * X, ((ROW0 + ROW1) / 2) * Y, (right - 1) * X, (ROW1 - ROW0) * Y, -3.6, () => townGrid(right - 1, ROW1 - ROW0)).setAlpha(0.7)
    this.drawRoadDraft(roads)
    if (!g) return
    const d = townDef[g.k]
    {
      const [w, h] = townSize(d, g.r)
      const cx = (g.x + w / 2) * X,
        by = (g.y + h) * Y
      for (let yy = g.y; yy < g.y + h; yy++)
        for (let xx = g.x; xx < g.x + w; xx++) this.image(g.ok ? 'foot1' : 'foot0', (xx + 0.5) * X, (yy + 0.5) * Y, X, Y, -3.4, () => footCell(g.ok))
      // How far a decoration's happiness reaches.
      if (d.deco) {
        const c = townMiddle(g)
        this.image('reach' + d.reach, c.x * X, c.y * Y, d.reach * 2 * X + 8, d.reach * 2 * Y + 8, -3.3, () => reachRing(d.reach))
      }
      const W = w * X + 90,
        H = h * Y + 250
      this.image('tb_' + g.k + '_' + g.r + '_0_' + (tw.next % 6), cx, by - H / 2 + 12, W, H, 960, () => townBuilding(g.k, g.r, w, h, false, tw.next)).setAlpha(0.78).setTint(g.ok ? 0xb8ffc4 : 0xff9a8a)
    }
    // The big handle to drag the ghost with (above it).
    const hd = this.handleCell()!
    this.image('drag', hd.x * X, hd.y * Y + bob, 84, 84, 965, () => dragHandle())
  }
  // The road tool's stroke, or 自动连路's plan (1.22.0): each cell as the road it will be, joined to the
  // roads and the square around it and to the rest of the stroke (the existing roads it meets are drawn
  // joined too), popping up as it appears; green where it goes, red where it cannot, amber past what the
  // coins cover; for the eraser, the road to take up in red.
  private drawRoadDraft(roads: Set<number>) {
    const dr = this.roadDraft
    if (!dr) return
    const s = this.market.s
    const cost = townDef.road.cost
    const can = Math.floor(s.cash / cost)
    const adds = new Set(dr.erase ? [] : dr.cells.filter((c) => dr.state.get(c) === 'new'))
    const gone = new Set(dr.erase ? dr.cells.filter((c) => dr.state.get(c) === 'del') : [])
    const isRoad = (x: number, y: number) => {
      const c = cell(x, y)
      return x >= 0 && x < COLS && !gone.has(c) && (roads.has(c) || isSquare(c) || adds.has(c))
    }
    let n = 0
    const touched = new Set<number>()
    for (const c of dr.cells) {
      const st = dr.state.get(c)
      if (st === 'skip') continue
      const [x, y] = cellXY(c)
      const age = this.seconds - (dr.born.get(c) ?? -9)
      if (age < 0) continue
      const pop = s.motion || age > 0.18 ? 1 : 0.6 + Math.sin((age / 0.18) * Math.PI * 0.75) * 0.55
      const px = (x + 0.5) * X,
        py = (y + 0.5) * Y
      if (st === 'del') {
        this.image('foot0', px, py, X * pop, Y * pop, -3.3, () => footCell(false)).setAlpha(0.95)
        this.icon('dust', px, py - 6, 0.35, -3.2).setAlpha(0.6)
        continue
      }
      if (st === 'new') {
        n++
        const mask = roadMask(x, y, isRoad)
        this.image('road' + mask, px, py, (X + 8) * pop, (Y + 8) * pop, -3.5, () => roadTile(mask)).setAlpha(dr.plan ? 0.9 : 1)
        const ok = n <= can
        this.image(ok ? 'foot1' : 'footpoor', px, py, X, Y, -3.4, () => (ok ? footCell(true) : footPoor())).setAlpha(ok ? 0.55 : 0.85)
        for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) touched.add(cell(x + dx, y + dy))
      } else if (st === 'bad') this.image('foot0', px, py, X * pop, Y * pop, -3.4, () => footCell(false)).setAlpha(0.9)
    }
    // Roads the stroke meets, joined to it.
    for (const c of touched)
      if (roads.has(c) && !adds.has(c)) {
        const [x, y] = cellXY(c)
        const mask = roadMask(x, y, isRoad)
        this.image('road' + mask, (x + 0.5) * X, (y + 0.5) * Y, X + 8, Y + 8, -3.6, () => roadTile(mask))
      }
  }
  // 守护田园 (1.20.0): the defenses, the watchdogs, the pests (hopping rabbits, crows flapping, those that
  // run off), and in build mode the grid off the paths, each defense's reach and the ghost.
  private drawGuard(range: number) {
    const m = this.market,
      s = m.s,
      gd = s.guard
    const g = this.ghost
    const bob = s.motion ? 0 : Math.sin(this.seconds * 4) * 4
    for (const b of gd.d) {
      if (g && g.moving === b.i) continue
      const d = guardDef[b.k]
      const [w, h] = gsize(d, b.r)
      const cx = (b.x + w / 2) * X,
        by = (b.y + h) * Y
      if (Math.abs(cx - this.cx) > range) continue
      let k = 1
      for (const a of this.fx) if (a.kind === 'built' && a.g === b.i && this.seconds - a.start < 0.7 && !s.motion) k = 1 + Math.sin((this.seconds - a.start) * 9) * 0.18 * (1 - (this.seconds - a.start) / 0.7)
      const W = w * X + 60,
        H = h * Y + 150
      for (const a of this.fx) if (a.kind === 'upgraded' && a.pos.x === gmiddle(b).x && this.seconds - a.start < 0.7 && !s.motion) k = 1 + Math.sin((this.seconds - a.start) * 12) * 0.22 * (1 - (this.seconds - a.start) / 0.7)
      // (A net trap that has caught its fill lies sprung, faded, until it is set again.)
      const net = d.onPath ? m.nets.get(b.i) : undefined
      const img = this.image('gp_' + b.k + '_' + b.lv, cx, by - (H / 2 - 10) * k, W * (2 - k), H * k, d.onPath ? by - 40 : by, () => guardPiece(b.k, w, h, b.lv))
      if (net && net.left <= 0) img.setAlpha(0.45)
      // A sprinkler at work sprays, a hive's bees buzz out, a wind chime sways while a wave is on.
      if (m.waveOn && !s.motion) {
        if (b.k === 'sprinkler') for (let j = 0; j < 4; j++) this.icon('ripple', cx + Math.cos(this.seconds * 3 + j * 1.6) * 40, by - 20 + Math.sin(this.seconds * 3 + j * 1.6) * 20, 0.6, by - 1).setAlpha(0.5)
        if (b.k === 'hive') {
          const reach = reachOf(d, b.lv) * 0.7
          for (let j = 0; j < 3 + b.lv * 2; j++) {
            const a = this.seconds * (1.5 + j * 0.13) + j * 2.1
            this.icon('spark', cx + Math.cos(a) * reach * X * 0.8, by - 40 + Math.sin(a * 1.3) * reach * Y * 0.6, 0.28, by + 2)
          }
        }
        if (b.k === 'chime') img.setRotation(Math.sin(this.seconds * 3 + b.i) * 0.04)
      }
      if (this.buildOn || this.selB === b.i) {
        const c = gmiddle(b),
          reach = reachOf(d, b.lv)
        this.image('reach' + reach.toFixed(2), c.x * X, c.y * Y, reach * 2 * X + 8, reach * 2 * Y + 8, -3.3, () => reachRing(reach)).setAlpha(this.selB === b.i ? 1 : 0.35)
      }
      if (this.selB === b.i) for (let yy = b.y; yy < b.y + h; yy++) for (let xx = b.x; xx < b.x + w; xx++) this.image('foot1', (xx + 0.5) * X, (yy + 0.5) * Y, X, Y, -3.4, () => footCell(true))
    }
    // Watchdogs and cats.
    for (const [, dog] of m.dogs) {
      const moving = dog.target >= 0
      const frame = moving && !s.motion ? Math.round(this.seconds * 10) % 2 : 0
      const sz = dog.k === 'cat' ? 0.85 : 1
      this.image('crit' + dog.k + frame, dog.x * X, dog.y * Y - 30 * sz, 80 * sz, 70 * sz, dog.y * Y, () => critter(dog.k, frame))
    }
    // Pests.
    for (const p of m.pests) {
      const x = p.x * X
      if (Math.abs(x - this.cx) > range) continue
      const fly = p.k === 'crow',
        small = p.k === 'mouse' ? 0.7 : 1
      // (A mole is a mound moving along the path, its nose popping out now and then.)
      const frame = s.motion ? 0 : p.k === 'mole' ? Number(p.hop % 2.4 < 0.6 || p.st !== 'go') : Math.round(p.hop * (fly ? 8 : p.k === 'mouse' ? 10 : 6)) % 2
      const lift = fly ? 46 + Math.sin(p.hop * 3) * 6 : frame && p.k !== 'mole' ? 6 * small : 0
      const img = this.image('crit' + p.k + frame, x, p.y * Y - 36 * small - lift, 96 * small, 84 * small, p.y * Y + (fly ? 200 : 0), () => critter(p.k, frame))
      // Heading back west (frightened, or off with a pumpkin): turned round, a little ! above.
      img.setFlipX(p.st !== 'go')
      if (p.st === 'flee') {
        const q = this.text('!', x + 26, p.y * Y - 84 - lift, true, -1, p.y * Y + 201)
        q.setDisplaySize(q.displayWidth * 0.65, q.displayHeight * 0.65)
      }
      else if (p.f > 0) {
        const fr = p.f / pestDefs[p.k].fright
        this.image('foot1', x, p.y * Y + 6, 40 * Math.min(1, fr), 6, p.y * Y + 1, () => footCell(true)).setAlpha(0.9)
      }
    }
    if (!this.buildOn) return
    // The grid west of the field, the path cells marked as off limits.
    const cols = FIELD_X - 2
    this.image('ggrid' + cols, ((2 + FIELD_X - 1) / 2) * X, ((GROW0 + GROW1) / 2) * Y, (cols - 1) * X, (GROW1 - GROW0) * Y, -3.6, () => townGrid(cols - 1, GROW1 - GROW0)).setAlpha(0.6)
    // (With a net trap out, the other way round: the path cells are where it may go.)
    const onPath = !!g && guardDef[g.k].onPath
    for (const c of pathCells) {
      const x = c % GCOLS,
        y = Math.floor(c / GCOLS)
      if (Math.abs((x + 0.5) * X - this.cx) > range || x >= FIELD_X - 1 || x < 2) continue
      this.image(onPath ? 'foot1' : 'foot0', (x + 0.5) * X, (y + 0.5) * Y, X, Y, -3.45, () => footCell(onPath)).setAlpha(onPath ? 0.3 : 0.25)
    }
    if (!g) return
    const d = guardDef[g.k]
    const [w, h] = gsize(d, g.r)
    const cx = (g.x + w / 2) * X,
      by = (g.y + h) * Y
    for (let yy = g.y; yy < g.y + h; yy++) for (let xx = g.x; xx < g.x + w; xx++) this.image(g.ok ? 'foot1' : 'foot0', (xx + 0.5) * X, (yy + 0.5) * Y, X, Y, -3.4, () => footCell(g.ok))
    const c = gmiddle(g),
      reach = reachOf(d, 1)
    this.image('reach' + reach.toFixed(2), c.x * X, c.y * Y, reach * 2 * X + 8, reach * 2 * Y + 8, -3.3, () => reachRing(reach))
    const W = w * X + 60,
      H = h * Y + 150
    this.image('gp_' + g.k + '_1', cx, by - H / 2 + 10, W, H, 960, () => guardPiece(g.k, w, h, 1)).setAlpha(0.8).setTint(g.ok ? 0xb8ffc4 : 0xff9a8a)
    const hd = this.handleCell()!
    this.image('drag', hd.x * X, hd.y * Y + bob, 84, 84, 965, () => dragHandle())
  }
  // Where the middle of the ghost's footprint is on screen (canvas pixels), for the tests.
  ghostMiddle() {
    const g = this.ghost
    if (!g) return null
    const [w, h] = this.market.s.region === GUARD ? gsize(guardDef[g.k], g.r) : townSize(townDef[g.k], g.r)
    return this.screenOf({ x: g.x + w / 2, y: g.y + h / 2 })
  }
  // Where the ghost's drag handle is on screen (canvas pixels), for the build mode and the tests.
  // Where the ghost's drag handle is, in cells: above it (a road's just above its cell); a defense in the
  // valley's top rows has it below instead, so it never goes off the top of the screen.
  handleCell() {
    const g = this.ghost
    if (!g) return null
    const guard = this.market.s.region === GUARD
    const [w, h] = guard ? gsize(guardDef[g.k], g.r) : townSize(townDef[g.k], g.r)
    if (guard) return { x: g.x + w / 2, y: g.y < 7 ? g.y + h + 0.3 + 40 / Y : g.y - 0.2 - 130 / Y }
    return { x: g.x + w / 2, y: g.y - (g.k === 'road' ? 0.4 : 0.2) - (g.k === 'road' ? 40 : 170) / Y }
  }
  ghostHandle() {
    const c = this.handleCell()
    return c ? this.screenOf(c) : null
  }
  atPoint(x: number, y: number) {
    const p = this.cameras.main.getWorldPoint(x, y)
    return { x: p.x / X, y: p.y / Y }
  }
  // Screen position (canvas pixels) of a world point; used by the tests to tap stations.
  // (1.22.0: Phaser zooms about the middle of the view, so the zoom applies around it, not around scroll.)
  screenOf(p: { x: number; y: number }) {
    const cam = this.cameras.main
    const mx = cam.scrollX + cam.width / 2,
      my = cam.scrollY + cam.height / 2
    return { x: (p.x * X - mx) * cam.zoom + cam.width / 2, y: (p.y * Y - my) * cam.zoom + cam.height / 2 }
  }
  private image(key: string, x: number, y: number, w: number, h: number, depth: number, make?: () => HTMLCanvasElement) {
    if (!this.textures.exists(key)) this.textures.addCanvas(key, make ? make() : makeSprite(key))
    let obj = this.pool[this.next]
    if (!obj) {
      obj = this.add.image(x, y, key)
      this.pool.push(obj)
    }
    this.next++
    if (obj.texture.key !== key) obj.setTexture(key)
    obj.setVisible(true).setOrigin(0.5, 0.5).setPosition(x, y).setDisplaySize(w, h).setDepth(depth).setAlpha(1).setFlipX(false).setRotation(0)
    return obj
  }
  private icon(key: string, x: number, y: number, z = 1, depth = 900) {
    return this.image(key, x, y, 88 * z, 88 * z, depth)
  }
  private text(l: string, x: number, y: number, glow = false, bar = -1, depth = 800) {
    const n = Math.round(bar * 12),
      key = 'label' + l + '_' + Number(glow) + '_' + n
    const q = this.image(key, x, y, 1, 1, depth, () => tag(l, glow, n / 12))
    q.setDisplaySize(q.frame.width / 1.6, 44)
    return q
  }
  private actor(k: number, x: number, y: number, walking: boolean, scale = 1, guest = false, phase = 0, lift = 0) {
    const frame = walking && !this.market.s.motion ? Math.round(Math.sin(this.seconds * 14 + phase)) : 0
    const key = (guest ? 'guest' : 'person') + k + ':' + frame
    return this.image(key, x, y - 50 * scale - lift, 104 * scale, 120 * scale, y, () => person(k, (lift ? 0 : frame), guest))
  }
  // A stack of items carried on someone's back.
  private stack(items: number[], x: number, y: number, side: number, scale = 1, depth = 0) {
    const n = items.length
    if (!n) return
    const shown = Math.min(n, 40),
      step = n > 24 ? 4.5 : n > 12 ? 6 : 8
    const m = this.market,
      lean = m.vel ? -m.vel.x * 0.9 : 0
    for (let i = 0; i < shown; i++) {
      const sway = this.market.s.motion ? 0 : Math.sin(this.seconds * 6 + i * 0.5) * Math.min(4, i * 0.3) + lean * i * 0.12
      this.icon('' + items[i], x + side * 20 * scale + sway, y - (42 + step * i) * scale, 0.78 * scale, depth + y + 1 + i * 0.01)
    }
    if (n > shown) this.text('×' + n, x + side * 20 * scale, y - (54 + step * shown) * scale, false, -1, depth + y + 2)
  }
  private pile(item: number, n: number, x: number, y: number, scale = 0.7, depth = 0, max = 8) {
    const shown = Math.min(n, max)
    for (let i = 0; i < shown; i++) this.icon('' + item, x, y - 7 * i, scale, depth + i * 0.01)
    if (n > max) this.text('×' + n, x, y - 7 * shown - 24, false, -1, depth + 1)
  }
  // Warning badge above a station whose request cannot be filled, with the reason.
  // Hire pads a warning points at this frame (1.14.2); drawn with a bobbing marker after the stations.
  private wanted = new Set<string>()
  private warn(p: Station, x: number, y: number, pulse: number) {
    const m = this.market
    const order = m.takesList(p).map((g) => ({ g, why: m.why(p, g) }))
    const rank = (k: string) => (k === 'hire' || k === 'abroad' ? 0 : k === 'busy' || k === 'unlock' ? 1 : 2)
    order.sort((a, b) => rank(a.why.kind) - rank(b.why.kind))
    for (const { g, why } of order) {
      if (!why.kind) continue
      const line = m.needText(p, g)
      this.icon('bang', x - 70 - line.length * 3, y - 2 + pulse * 2, 0.8, 803)
      this.text(line, x + 12, y, why.kind === 'hire', -1, 803)
      // 需要雇佣: an arrow beside the line points toward the hire pad, which gets a marker.
      const pad = why.kind === 'hire' && why.job ? m.padOf(why.job) : undefined
      if (pad && pad.r === p.r && m.exists(pad)) {
        const side = pad.x * X >= x ? 1 : -1
        this.icon('arrow', x + 12 + side * (line.length * 8 + 40) + (this.market.s.motion ? 0 : pulse * 4 * side), y, 0.62, 804).setFlipX(side < 0)
        this.wanted.add(pad.id)
      }
      return
    }
  }
  // Pan to a helper (or any point) for a moment and highlight it.
  overview = false // debug: frame the whole scene (1.12.0 screenshots)
  // A small picture of the current scene's terrain for the minimap and the full map (1.13.0), and a
  // counter that changes whenever it is repainted.
  mapThumb: HTMLCanvasElement | null = null
  mapVersion = 0
  private landKey = ''
  private terrainGen = 0 // repaints of the same scene use new texture names, so nothing points at a removed one
  private shade?: Phaser.GameObjects.Rectangle
  shadeAlpha = 0 // how strong the day/night and rain tint is right now (for tests)
  // Town build mode (1.18.0): the camera follows `buildFocus` instead of the player; `ghost` is the
  // building being placed or moved, `selB`/`selRoad` what is selected.
  // 1.22.0: `buildFocus` is the middle of the view in cells (y NaN: the usual height), `buildZoom` the
  // pinch zoom, `buildDirect` set while a finger moves the view (it then follows the finger exactly),
  // `buildBar` the height of the build bar (canvas px); the road tool's stroke or 自动连路 plan is
  // `roadDraft`, and `roadMode` shows the buildings see-through so the roads behind them show.
  buildOn = false
  private roadKey = ''
  private roadGen = 0
  private roadStrips: string[] = []
  private roadTex = new Map<number, Phaser.Textures.CanvasTexture>() // strip start → its picture
  private roadSet = new Set<number>() // the roads the strips show
  private roadPops = new Map<number, number>() // cells just laid → when (a little pop)
  buildFocus: { x: number; y: number } | null = null
  buildZoom = 1
  buildDirect = false
  buildBar = 0
  roadMode = false
  roadDraft: { cells: number[]; state: Map<number, string>; erase: boolean; plan: boolean; born: Map<number, number> } | null = null
  ghost: { k: string; x: number; y: number; r: number; ok: boolean; cells: number[]; moving: number } | null = null
  selB = -1
  selRoad = -1
  private gbirds: { x: number; y: number; fly: number; home: { x: number; y: number }; back: number }[] = []
  private gbirdRegion = -1
  // The zoom with no pinch, and the size of the view (canvas px).
  baseZoom() {
    return Math.min(this.scale.width / 1110, this.scale.height / 660)
  }
  viewSize(): [number, number] {
    return [this.scale.width, this.scale.height]
  }
  // Cells just laid pop up for a moment.
  popRoads(cells: number[]) {
    for (const [k, c] of cells.entries()) this.roadPops.set(c, this.seconds + Math.min(0.4, k * 0.012))
  }
  focusOn(p: { x: number; y: number }, id = '', seconds = 2.5) {
    this.focus = { x: p.x, y: p.y, until: this.seconds + seconds, id }
  }
  sail(to: number) {
    if (this.voyage) return
    this.voyage = { from: this.market.s.region, to, t: 0, done: false }
    this.banners = []
  }
  private stationState(p: Station) {
    const m = this.market,
      s = m.s
    if (p.kind === 'room') return m.sta(p.id).t
    if (p.kind === 'gate') return m.regionOpen(p.to) ? 1 : 0
    if (p.kind === 'deco') return s.open.includes(p.id) ? 1 : 0
    return 0
  }
  private pad(p: Station, focus: string, half: number) {
    if (p.kind === 'scenery') return
    const x = p.x * X,
      y = p.y * Y,
      m = this.market,
      s = m.s,
      f = p.id === focus,
      st = m.sta(p.id)
    const pulse = s.motion ? 0 : Math.sin(this.seconds * 5)
    const active = m.target === p.id
    const flat = p.kind === 'hire' || p.kind === 'build' || p.kind === 'gate' || p.kind === 'plot' || (p.kind === 'deco' && !s.open.includes(p.id))
    if (flat) {
      const ring = this.image(active ? 'glow' : 'pad', x, y + 3, 110 + (f ? 6 * pulse : 0), 70, 1)
      if (!m.canBuy(p) && p.kind === 'gate') ring.setAlpha(0.5)
    } else if (p.kind !== 'deco')
      this.image(f || active ? 'glow' : 'ring', x, y + 3, 104 + (f ? 6 * pulse : 0), 68, 1)
    const state = this.stationState(p)
    let bounce = 1
    const born = this.born.get(p.id)
    if (born !== undefined) {
      const age = this.seconds - born
      if (age < 0.7 && !s.motion) bounce = 1 + Math.sin(age * 9) * 0.22 * (1 - age / 0.7)
      else this.born.delete(p.id)
    }
    // (A town shop's counter and till are painted into its building, 1.18.0.)
    if (!(p.r === TOWN && (p.kind === 'shelf' || p.kind === 'till'))) this.image('pad' + p.id + ':' + state, x, y - 76 * bounce, 218 * bounce, 190 * bounce, p.sweep ? y - 150 : y - 18, () => station(p, state))
    let l = t(p.key),
      bar = -1,
      dy = 122,
      hide = false
    // Walkable fields sit under their plants and the player; everything else sorts by its foot.
    const depth = p.sweep ? y - 150 : y
    if (p.kind === 'source') {
      l += '  ' + st.n
      dy = p.id === 'h.osm' ? 196 : 135
      if (st.n && !p.sweep) this.pile(p.item, st.n, x + 70, y - 34, 0.56, depth + 0.5, 6)
      if (p.sweep) this.field(p, st.m || 0)
      if (p.tide) {
        const left = Math.max(0, p.tide - st.p)
        bar = st.p / p.tide
        l = t(p.key) + '  ' + st.n + ' · ' + (st.p < 3 ? t('ui.tideNow') : t('ui.tide', { n: Math.ceil(left) }))
      }
      if (p.water) {
        const dry = st.w < 0.25
        if (dry) l = t('ui.dry') + ' · ' + t(p.key) + '  ' + st.n
        bar = st.w
        const sprinkler = machines.find((q) => q.kind === 'sprinkler' && q.to.includes(p.id) && s.mach[q.id])
        if (sprinkler && !s.motion) for (let j = 0; j < 3; j++) this.icon('drip', x - 40 + j * 40, y - 100 - ((this.seconds * 60 + j * 23) % 50), 0.4, 820).setAlpha(0.7)
      }
      // Sign: where this harvest goes and how (belt, cable car, helper or you), when the player is near.
      if (p.item >= 0 && distance(s.player, p) < 4.5) {
        const rt = m.routesOf(p)
        const parts = rt.local.slice(0, 2).map((l) => l.name + '（' + t(l.via) + '）')
        if (parts.length && !p.quiet) this.text(t('ui.sendto', { places: parts.join('  ') }), x, y - dy - 34, false, -1, 802)
      }
    } else if (p.kind === 'make') {
      l += '  ' + st.n
      dy = p.id === 'h.rack' || p.id === 'n.lamp' || p.id === 'h.stove' ? 150 : 130
      if (st.p > 0) {
        const boost = machines.find((q) => q.kind === 'boost' && q.at === p.id && s.mach[q.id])
        bar = 1 - st.p / (p.time / (boost ? 2 + 0.5 * s.mach[boost.id].lv : 1))
      }
      // Sign: where this product goes and how; shown when the player is close, to keep the view tidy.
      if (distance(s.player, p) < 4.5) {
        const rt = m.routesOf(p)
        const parts = rt.local.slice(0, 2).map((l) => l.name + '（' + t(l.via) + '）')
        if (rt.abroad.length) parts.push(rt.abroad.slice(0, 2).map((r) => t(regions[r].key)).join('·') + '（' + t('ui.via.boat') + '）')
        if (parts.length && !p.quiet) this.text(t('ui.sendto', { places: parts.slice(0, 2).join('  ') }), x, y - dy - 34, false, -1, 802)
      }
      if (p.wind) {
        const wf = windFactor(s)
        l = t(p.key) + '  ' + st.n + ' · ' + t('ui.wind', { n: wf.toFixed(1) })
        this.blade += (this.dt * wf * 1.6) / 1
        this.image('blades', x, y - 150, 150, 150, depth + 0.6, () => windmillBlades()).setRotation(this.blade)
      }
      const ins = slots(p)
      ins.forEach((g, k) => {
        if (st.i[k]) this.pile(g, st.i[k], x - 74 + k * 20, y - 32 - k * 4, 0.5, depth + 0.4, 6)
      })
      // A request that cannot be filled: a warning badge with the reason (missing ingredient, no carrier, no boat).
      if (!(distance(s.player, p) < 4.5)) this.warn(p, x, y - dy - 34, pulse)
      else if (st.p <= 0) this.warn(p, x, y - dy - 62, pulse)
      if (st.n) this.pile(p.item, st.n, x + 66, y - 40, 0.68, depth + 0.5)
      // A batch cooker (1.15.0): its loaded tiers stack up on the stove, a lid on top while it cooks,
      // and steam pours out.
      if (p.pull) {
        // The noodle pulling table (1.17.0): while a dough is on, its strands stretch between two hands and
        // double with every pull; the count shows in the label.
        const pulls = st.w && st.p > 0 ? st.m || 0 : -1
        if (pulls >= 0) {
          const n = 2 ** pulls,
            lines = Math.min(16, n),
            span = 0.35 + 0.1 * pulls,
            sway = s.motion ? 0 : Math.sin(this.seconds * 10) * 2
          if (pulls === 0) this.icon('46', x, y - 88, 1.1, depth + 0.6)
          else
            for (let k = 0; k < lines; k++) {
              const yy = y - 90 + (k - lines / 2) * (10 / Math.sqrt(lines)) + sway * (k % 2 ? 1 : -1)
              this.icon('strand', x, yy, 1, depth + 0.6 + k * 0.001).setScale(span, 1.4)
            }
          l = t(p.key) + '  ' + st.n + ' · ' + t('ui.strands', { n })
        }
      } else if (p.batch && p.id === 'h.kiln') {
        // The kiln (1.15.0): the loaded blanks sit in rows in its mouth; while it fires, flames flicker in
        // the mouth and smoke rises from the chimney.
        const n = st.m || 0,
          firing = st.p > 0
        for (let k = 0; k < n; k++) this.icon(firing ? 'flame' : '53', x - 27 + (k % 4) * 18, y - 40 - Math.floor(k / 4) * 16, firing ? 0.7 + 0.15 * Math.sin(this.seconds * 9 + k) : 0.55, depth + 0.6 + k * 0.01)
        if (firing && !s.motion)
          for (let j = 0; j < 4; j++) {
            const life = (this.seconds * 0.6 + j * 0.25) % 1
            this.icon('smoke', x + 49 + Math.sin(this.seconds * 2 + j) * 8 + life * 14, y - 160 - life * 80, 0.8 + life * 0.9, 905).setAlpha(0.8 * (1 - life))
          }
        if (n && !firing) l = t(p.key) + '  ' + st.n + ' · ' + t('ui.kiln', { n, max: p.batch })
      } else if (p.batch) {
        const tiers = st.m || 0,
          cooking = st.p > 0
        const shake = cooking && !s.motion ? Math.sin(this.seconds * 30) * 1.2 : 0
        for (let k = 0; k < tiers; k++) this.icon('steamtier', x + shake, y - 92 - k * 15, 1.05, depth + 0.6 + k * 0.01)
        if (cooking) this.icon('steamlid', x + shake, y - 100 - tiers * 15, 1.05, depth + 0.7)
        if (cooking && !s.motion)
          for (let j = 0; j < 4; j++) {
            const life = (this.seconds * 0.9 + j * 0.25) % 1
            this.icon('steam', x - 24 + j * 16 + Math.sin(this.seconds * 3 + j) * 6, y - 110 - tiers * 15 - life * 70, 0.8 + life * 0.6, 905).setAlpha(0.75 * (1 - life))
          }
        if (tiers && !cooking) l = t(p.key) + '  ' + st.n + ' · ' + t('ui.tiers', { n: tiers, max: p.batch })
      }
      if (p.id === 't.griddle' && st.p > 0 && !s.motion) {
        const flip = Math.max(0, 1 - Math.abs(st.p - p.time / 2) * 3)
        this.icon('10', x + 18, y - 75 - flip * 33, 1.14, y - 11).setRotation(flip * Math.PI)
      }
      if ((p.id === 'h.pot' || p.id === 'h.stove' || p.id === 'v.pot') && st.p > 0 && !s.motion)
        for (let j = 0; j < 2; j++) this.icon('steam', x - 10 + j * 22, y - 118 - ((this.seconds * 30 + j * 17) % 34), 0.5, 820).setAlpha(0.5)
    } else if (p.kind === 'shelf' || p.kind === 'ferry') {
      const total = st.i.reduce((a, b) => a + b, 0)
      l += '  ' + total
      dy = p.kind === 'shelf' ? 148 : 92
      const n = p.items.length,
        gap = n > 6 ? 24 : n > 4 ? 28 : 32
      p.items.forEach((g, j) => {
        if (st.i[j]) this.pile(g, st.i[j], x + (j - (n - 1) / 2) * gap, y - (p.kind === 'shelf' ? 70 : 58), n > 6 ? 0.5 : 0.6, depth + 0.5, 4)
      })
      if (p.kind === 'shelf' && m.automated(p.r) && p.id === (m.visible(p.r).find((q) => q.kind === 'shelf') || p).id) {
        this.icon('badge', x - 92, y - 150 + pulse * 2, 0.6, 801)
        this.text(t('ui.auto'), x - 92, y - 118, true, -1, 801)
      }
      if (p.kind === 'ferry') {
        const period = boatPeriod(s.boat.lv),
          left = Math.max(0, s.boat.t)
        bar = 1 - left / period
        l = t(p.key) + '  ' + total + ' · ' + (left > period - 2.5 ? t('ui.boatdock') : t('ui.nextboat', { n: Math.ceil(left) }))
        // Goods the boat cannot take anywhere right now: say so instead of looking stuck.
        if (total && m.crateWait[p.r] > 8) this.text(t('ui.crateWait'), x, y - dy - 34, false, -1, 802)
      }
      // 1.14.2: a line that names whom to hire (here or in another scene), or a busy helper, comes before
      // the plain "缺货：需要某地的某物".
      const lack = p.kind === 'shelf' ? m.missing(p) : []
      const actionable = p.kind === 'shelf' && m.takesList(p).some((g) => ['hire', 'busy', 'abroad', 'unlock'].includes(m.why(p, g).kind))
      if (lack.length && !actionable) this.text(t('ui.missing', { place: t(regions[lack[0][1]].key), item: t(goods[lack[0][0]]) }), x, y - dy - 34, false, -1, 802)
      else if (p.kind === 'shelf') this.warn(p, x, y - dy - 34, pulse)
      if (p.kind === 'ferry' && distance(s.player, p) < 4.5) {
        const abroad = m.routesOf(p).abroad
        if (abroad.length) this.text(t('ui.sendto', { places: abroad.slice(0, 3).map((r) => t(regions[r].key)).join('·') + '（' + t('ui.via.boat') + '）' }), x, y - dy - 34, false, -1, 802)
      }
    } else if (p.kind === 'land') {
      const total = st.i.reduce((a, b) => a + b, 0)
      l = t(p.key) + '  ' + total
      dy = 96
      const n = p.items.length
      p.items.forEach((g, j) => {
        if (st.i[j]) this.pile(g, st.i[j], x + (j - (n - 1) / 2) * 30, y - 52, 0.6, depth + 0.5, 4)
      })
      const crane = machines.find((q) => q.kind === 'crane' && q.at === p.id && s.mach[q.id])
      if (crane) {
        const swing = s.motion ? 0 : Math.sin(this.seconds * 1.5) * 0.08
        this.image('crane', x + 84, y - 70, 107, 113, depth + 0.6, () => craneSprite()).setRotation(swing)
      }
      if (total && !s.motion) this.icon('point', x, y - 120 + pulse * 3, 0.7, 801)
      // Sign: which counters the arrivals go to and who carries them (crane, dock worker or the cart).
      if (distance(s.player, p) < 4.5 && !(total && !m.dockStaffed(p.r) && m.landWait[p.r] > LAND_WAIT)) {
        const places = m.landRoutes(p.r).slice(0, 2)
        if (places.length) this.text(t('ui.land.sendto', { places: places.join('·') + '（' + t(m.landVia(p.r)) + '）' }), x, y - dy - 34, false, -1, 802)
      }
      // The free dock hand (before a dock worker or crane): a small cart that bobs while it works, and
      // a gentle note once goods have waited a while.
      if (total && !m.dockStaffed(p.r)) {
        this.icon('cart', x + 78, y - 30 + (s.motion ? 0 : Math.sin(this.seconds * 5) * 2), 0.8, depth + 0.7)
        if (m.landWait[p.r] > LAND_WAIT) this.text(t('g.waiting', { item: t(goods[m.landing(p.r)[0]?.[0] ?? 0]), place: t(m.taker(p.r, m.landing(p.r)[0]?.[0] ?? 0)?.key || p.key) }), x, y - dy - 34, true, -1, 802)
        else this.text(t('ui.handtag'), x + 78, y - 64, false, -1, 802)
      }
    } else if (p.kind === 'till' || p.kind === 'desk') {
      dy = 148
      if (st.p) bar = st.p
      const line = s.guests.filter((g) => g.flow === p.id && (g.st === 2 || g.st === 3)).length
      if (line >= 3) {
        this.icon('crowd', x + 86, y - 150 + pulse * 2, 0.7, 801)
        this.text(t('ui.queue', { n: line }), x + 86, y - 116, false, -1, 801)
      }
      if (p.kind === 'desk') dy = 160
    } else if (p.kind === 'pass') {
      l += '  ' + st.n
      dy = 148
      if (st.p) bar = st.p
      if (st.n) this.pile(p.item, st.n, x - 60, y - 62, 0.72, depth + 0.5)
      const lack = m.missing(p)
      if (lack.length) this.text(t('ui.missing', { place: t(regions[lack[0][1]].key), item: t(goods[lack[0][0]]) }), x, y - dy - 34, false, -1, 802)
      const line = s.guests.filter((g) => g.flow === p.id && (g.st === 2 || g.st === 3)).length
      if (line >= 3) {
        this.icon('crowd', x + 86, y - 150 + pulse * 2, 0.7, 801)
        this.text(t('ui.queue', { n: line }), x + 86, y - 116, false, -1, 801)
      }
    } else if (p.kind === 'bath') {
      l += '  ' + st.n
      dy = 158
      if (st.n) this.pile(20, st.n, x + 60, y - 36, 0.55, depth + 0.5, 8)
      else {
        this.icon('bang', x, y - 150 + pulse * 3, 0.9, 801)
        l = t('msg.paper')
      }
    } else if (p.kind === 'laundry' || p.kind === 'spring') {
      l += '  ' + st.n
      dy = p.kind === 'laundry' ? 150 : 120
      if (st.n) this.pile(19, st.n, x + (p.kind === 'laundry' ? 62 : 90), y - (p.kind === 'laundry' ? 40 : 60), 0.6, depth + 0.5)
      if (p.kind === 'laundry' && st.p) bar = st.p
      if (p.kind === 'spring' && !s.motion) for (let j = 0; j < 3; j++) this.icon('steam', x - 40 + j * 40, y - 70 - ((this.seconds * 25 + j * 19) % 40), 0.7, 820).setAlpha(0.4)
    } else if (p.kind === 'room') {
      dy = 172
      if (st.t === 1) l = t('ui.stay')
      else if (st.t === 2) {
        l = t('ui.dirty')
        bar = st.p
        this.icon('mess', x - 20, y - 60 + pulse * 2, 0.9, y + 1)
      } else if (!st.w) l = t('ui.towel')
      else l = t('ui.clean')
      if (st.w) this.icon('19', x + 46, y - 110, 0.62, y + 1)
    } else if (p.kind === 'table') {
      dy = 106
      if (st.t === 2) {
        l = t('ui.eat')
        // (1.17.0: the diner's own dish, e.g. a bowl of noodles; burgers at the town's tables.)
        const diner = s.guests.find((g) => g.id === st.n)
        this.icon(diner && diner.it >= 0 ? String(diner.it) : '11', x, y - 61, 0.88, y - 9)
      } else if (st.t === 3) {
        l = t('ui.dirty')
        this.icon('dirty', x, y - 57, 0.95, y - 9)
        bar = st.p
      }
    } else if (p.kind === 'hire') {
      const j = jobById[p.job]
      l = t(j.key) + ' · ' + fmt(padCost(p))
      dy = 132
      if (st.paid) bar = st.paid / padCost(p)
      this.actor(j.look, x + 52, y - 10 + pulse * 1.5, false, 0.62)
    } else if (p.kind === 'build') {
      const mc = machineById[p.machine]
      l = t(mc.key) + ' · ' + fmt(mc.cost)
      dy = 132
      if (st.paid) bar = st.paid / mc.cost
    } else if (p.kind === 'plot') {
      dy = 132
      hide = !f
      if (st.paid) {
        bar = st.paid / p.cost
        hide = false
        l = t('info.paid', { n: fmt(st.paid), max: fmt(p.cost) })
      }
    } else if (p.kind === 'deco') {
      dy = 118
      if (s.open.includes(p.id)) hide = true
      else {
        l = t(p.key) + ' · ' + fmt(p.cost)
        if (st.paid) bar = st.paid / p.cost
      }
    } else if (p.kind === 'gate') {
      dy = 150
      if (m.regionOpen(p.to)) l = t('ui.dock')
      else {
        const r = regions[p.to]
        l = m.canBuy(p) ? t('ui.repair', { name: t(r.key) }) : t('ui.gatewait', { name: t('goal.' + r.goal.stat), n: statOf(s, p.r), max: r.goal.n })
        if (st.paid) bar = st.paid / p.cost
      }
    } else if (p.kind === 'dock') {
      dy = 150
    }
    if (!hide && !p.quiet) {
      const inTopRow = p.y < 6
      const tagY = inTopRow ? Math.max(y - dy, this.cy - this.scale.height / (2 * this.zoom) + 108) : y - dy
      this.text(l, x, tagY, active || f, bar, 800)
    }
    if (f && !active) this.icon('point', x, y - 10 + 5 * pulse, 0.98, 875)
    void half
  }
  private belts(r: number) {
    const s = this.market.s
    for (const mc of machines) {
      if (mc.r !== r || !s.mach[mc.id] || (mc.kind !== 'belt' && mc.kind !== 'rail' && mc.kind !== 'cable' && mc.kind !== 'sorter')) continue
      const rail = mc.kind === 'rail'
      if (mc.kind === 'sorter') {
        // Main line, a junction box, one spur per destination, and the items on whichever part they ride.
        const lines = [mc.path, ...mc.branches]
        for (const pts of lines)
          for (let k = 1; k < pts.length; k++) {
            const a = pts[k - 1],
              b = pts[k],
              vertical = Math.abs(b.x - a.x) < 0.01,
              n = Math.max(1, Math.round(distance(a, b) / 0.5))
            for (let j = 0; j <= n; j++) this.image('belt' + Number(vertical), (a.x + (b.x - a.x) * (j / n)) * X, (a.y + (b.y - a.y) * (j / n)) * Y, 30, 22, 2, () => beltTile(vertical))
          }
        const jn = mc.path[mc.path.length - 1]
        this.icon('junction', jn.x * X, jn.y * Y - 14, 0.9, 2.5)
        const st = s.mach[mc.id]
        const along = (pts: Point[], f: number) => {
          let total = 0
          for (let k = 1; k < pts.length; k++) total += distance(pts[k - 1], pts[k])
          let d = f * total
          for (let k = 1; k < pts.length; k++) {
            const a = pts[k - 1],
              b = pts[k],
              len = distance(a, b)
            if (d <= len || k === pts.length - 1) {
              const l = clamp(d / Math.max(len, 1e-6), 0, 1)
              return { x: (a.x + (b.x - a.x) * l) * X, y: (a.y + (b.y - a.y) * l) * Y }
            }
            d -= len
          }
          return { x: pts[0].x * X, y: pts[0].y * Y }
        }
        st.items.forEach((prog, i) => {
          const g = st.carry?.[i] ?? P[mc.from].item,
            k = st.dest?.[i] ?? 0
          const q = prog <= 1 ? along(mc.path, prog) : along(mc.branches[Math.min(k, mc.branches.length - 1)], prog - 1)
          this.icon('' + g, q.x, q.y - 10, 0.62, 3)
        })
        continue
      }
      if (mc.kind === 'cable') {
        // Towers at both ends, a wire between, gondolas riding it.
        const a = mc.path[0],
          b = mc.path[mc.path.length - 1]
        for (const q of [a, b]) this.image('tower', q.x * X, q.y * Y + 150, 40, 120, 2, () => cableTower())
        const len = distance(a, b) * X
        this.image('wire', ((a.x + b.x) / 2) * X, a.y * Y + 32, len, 5, 2, () => cableWire())
        const item = P[mc.from].item
        for (const prog of s.mach[mc.id].items) {
          const px = (a.x + (b.x - a.x) * prog) * X,
            py = a.y * Y + 34
          this.image('gondola', px, py + 20, 37, 43, 3, () => gondola())
          this.icon('' + item, px, py + 26, 0.55, 3.1)
        }
        continue
      }
      for (let k = 1; k < mc.path.length; k++) {
        const a = mc.path[k - 1],
          b = mc.path[k],
          vertical = Math.abs(b.x - a.x) < 0.01
        const len = distance(a, b),
          n = Math.max(1, Math.round(len / 0.5))
        for (let j = 0; j <= n; j++) {
          const l = j / n,
            px = (a.x + (b.x - a.x) * l) * X,
            py = (a.y + (b.y - a.y) * l) * Y
          if (rail) {
            this.image('rail', px, py - 60, 30, 22, 2, () => railTile())
            if (j % 4 === 0) this.image('rail', px, py - 60, 4, 60, 2, () => railTile()).setRotation(Math.PI / 2)
          } else this.image('belt' + Number(vertical), px, py, 30, 22, 2, () => beltTile(vertical))
        }
      }
      // Items riding the track.
      let total = 0
      for (let k = 1; k < mc.path.length; k++) total += distance(mc.path[k - 1], mc.path[k])
      const item = rail ? 19 : P[mc.from].item
      for (const prog of s.mach[mc.id].items) {
        let d = prog * total
        for (let k = 1; k < mc.path.length; k++) {
          const a = mc.path[k - 1],
            b = mc.path[k],
            len = distance(a, b)
          if (d <= len || k === mc.path.length - 1) {
            const l = clamp(d / len, 0, 1)
            this.icon('' + item, (a.x + (b.x - a.x) * l) * X, (a.y + (b.y - a.y) * l) * Y - (rail ? 50 : 10), 0.62, 3)
            break
          }
          d -= len
        }
      }
    }
  }
  private guest(g: Guest) {
    const x = g.x * X,
      y = g.y * Y
    const walking = g.st === 0 || g.st === 2 || g.st === 4 || g.st === 6 || g.st === 7
    const a = this.actor(g.k, x, y, walking, 0.8, true, g.id * 1.7)
    if (g.st === 5 && P[g.room]?.kind === 'room') a.setVisible(false)
    if (g.st === 8) a.setAlpha(0.6)
    if (g.it >= 0 && (g.st === 2 || g.st === 3 || g.st === 6) && g.mood !== 1) this.stack(Array(g.n).fill(g.it), x, y, -1, 0.72)
    const pulse = this.market.s.motion ? 0 : Math.sin(this.seconds * 4 + g.id)
    const bubble = (k: string) => {
      this.icon('bubble', x + 24, y - 118 + pulse * 2, 0.78, y + 2)
      this.icon(k, x + 24, y - 122 + pulse * 2, 0.5, y + 3)
    }
    if (g.mood === 1) bubble(g.w > 40 ? 'bang' : 'dots')
    else if (g.st === 1) bubble(g.want >= 0 ? '' + g.want : 'ask')
    else if (g.st === 0 && g.want >= 0 && g.id % 3 === 0) bubble('' + g.want)
    if (g.st === 6 && g.mood !== 1 && g.it >= 0) this.icon('bag', x - 22, y - 26, 0.55, y + 2)
    else if (g.mood === 2 && g.w < 2.2) bubble('heart')
    else if (g.tip && g.st <= 3) this.icon(g.tip === 1 ? 'crowd' : 'coin', x + 26, y - 112 + pulse * 2, 0.5, y + 3)
  }
  // Every plant slot of a walkable field: grown ones sway, regrown ones pop up, cut ones leave a stub.
  // A fully grown field with nothing growing in is one cached picture (1.12.0): the estate's meadow alone
  // would otherwise draw 240 plants a frame. Each plant keeps a fixed tilt; the swaying ones are the
  // patches being cut or regrowing, which are drawn plant by plant.
  private fullField(p: Station) {
    const key = 'patch' + p.id
    if (!this.textures.exists(key)) {
      const plant = 'plant' + p.item
      if (!this.textures.exists(plant)) this.textures.addCanvas(plant, makeSprite(plant))
      const src = this.textures.get(plant).getSourceImage() as HTMLCanvasElement,
        size = 88 * 0.72
      const pts = Array.from({ length: SLOTS }, (_, i) => slotPos(p, i))
      const x0 = Math.min(...pts.map((q) => q.x)) * X - size / 2,
        x1 = Math.max(...pts.map((q) => q.x)) * X + size / 2,
        y0 = Math.min(...pts.map((q) => q.y)) * Y + 14 - 18 - size / 2,
        y1 = Math.max(...pts.map((q) => q.y)) * Y + 14 - 18 + size / 2
      const c = document.createElement('canvas')
      c.width = Math.ceil(x1 - x0)
      c.height = Math.ceil(y1 - y0)
      const g = c.getContext('2d')!
      // Back rows first, so nearer plants overlap the ones behind them.
      for (const [i, q] of pts.map((q, i) => [i, q] as const).sort((a, b) => a[1].y - b[1].y)) {
        g.save()
        g.translate(q.x * X - x0, q.y * Y + 14 - 18 - y0)
        g.rotate(Math.sin(i * 2.1) * 0.05)
        g.drawImage(src, -size / 2, -size / 2, size, size)
        g.restore()
      }
      this.textures.addCanvas(key, c)
      this.patches.set(p.id, { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: c.width, h: c.height, depth: y1 + 24 })
    }
    const b = this.patches.get(p.id)!
    this.image(key, b.x, b.y, b.w, b.h, b.depth)
  }
  private field(p: Station, mask: number) {
    const s = this.market.s,
      last = this.masks.get(p.id) ?? mask
    this.masks.set(p.id, mask)
    const full = 2 ** Math.min(SLOTS, p.cap) - 1
    if (mask === full && last === full && !this.growing(p)) return this.fullField(p)
    const key = 'plant' + p.item
    for (let i = 0; i < SLOTS; i++) {
      const bit = 2 ** i,
        on = Math.floor(mask / bit) % 2 === 1,
        was = Math.floor(last / bit) % 2 === 1
      const sp = slotPos(p, i),
        sx = sp.x * X,
        sy = sp.y * Y + 14
      if (on && !was) this.grown.set(p.id + ':' + i, this.seconds)
      if (!on) {
        this.icon('stub', sx, sy - 6, 0.5, sy + 4)
        continue
      }
      const born = this.grown.get(p.id + ':' + i)
      let k = 1
      if (born !== undefined) {
        const a = this.seconds - born
        k = a < 0.35 ? 0.2 + 1.2 * Math.sin((a / 0.35) * Math.PI * 0.6) : 1
        if (a > 1) this.grown.delete(p.id + ':' + i)
      }
      const sway = s.motion || !s.fx ? 0 : Math.sin(this.seconds * 2.2 + i * 0.9) * 0.06
      this.icon(key, sx, sy - 18 * k, 0.72 * k, sy + 6).setRotation(sway)
    }
  }
  // The delivery boat comes in from the right, waits at the pier, then leaves to the left.
  private boat(r: number) {
    const s = this.market.s
    if (!s.open.includes('r1')) return
    const period = boatPeriod(s.boat.lv),
      left = s.boat.t,
      reg = regions[r]
    const px = (reg.pier + 1.4) * X,
      py = 16.45 * Y
    let bx = -1
    if (left <= 3) bx = px + 150 + (left / 3) * 900
    else if (left > period - 2.5) bx = px + 150
    else if (left > period - 6) bx = px + 150 - ((period - 2.5 - left) / 3.5) * 900
    if (bx < 0) return
    const bob = s.motion ? 0 : Math.sin(this.seconds * 2.6) * 4
    this.image('ferry' + (r === 0 ? 'T' : ''), bx, py + bob, 240, 120, 760, () => ferryBoat(r === 0)).setAlpha(1)
    this.stack(s.boat.cargo.slice(0, 12).map((c) => c.g), bx + 6, py - 30 + bob, -1, 0.7, 761)
    for (let i = 0; i < 4; i++) this.icon('ripple', bx - 110 + i * 70, py + 34 + (i % 2) * 10, 0.7, 759).setAlpha(0.5)
  }
  // Finds, hidden chests and the picnic blanket (1.13.0). Wildflowers twinkle now and then so they can
  // be spotted; a chest shows only as a glint until the player is close.
  private discoveries(r: number, range: number) {
    const m = this.market,
      s = m.s,
      sec = this.seconds,
      calm = s.motion
    for (const f of m.finds) {
      const x = f.x * X,
        y = f.y * Y
      if (Math.abs(x - this.cx) > range) continue
      const fade = Math.min(1, (f.life - f.age) / 3, f.age / 0.4)
      if (f.kind === 'fly') {
        const open = calm || Math.floor(sec * 10 + f.id) % 2 === 0
        this.icon(open ? 'fly0' : 'fly1', x, y - 40 + (calm ? 0 : Math.sin(sec * 3 + f.id) * 6), 0.42, y + 40).setAlpha(fade)
        continue
      }
      const drop = f.fall > 0 ? (f.fall / 0.6) * 90 : 0
      const key = f.kind === 'wild' ? 'wild' + f.sub : f.kind === 'shell' ? 'shell' + f.sub : f.kind === 'mush' ? 'mush' : 'apple'
      this.icon(key, x, y - 12 - drop, f.kind === 'apple' ? 0.42 : 0.5, y).setAlpha(fade)
      if (f.kind === 'wild' && !calm && (sec + f.id * 0.7) % 3 < 0.5) this.icon('spark', x + 8, y - 30, 0.35 + 0.2 * Math.sin(sec * 12), y + 1)
    }
    for (const sp of spots) {
      if (sp.r !== r || !m.isOpen(sp.group) || sp.kind !== 'chest') continue
      const x = sp.x * X,
        y = sp.y * Y,
        d = Math.hypot(sp.x - s.player.x, sp.y - s.player.y)
      if (Math.abs(x - this.cx) > range) continue
      if (s.chests.includes(sp.id)) this.icon('chestopen', x, y - 16, 0.62, y)
      else {
        if (d < 3.2) this.icon('chest', x, y - 16, 0.62, y).setAlpha(Math.min(1, (3.2 - d) / 1.2))
        if (d < 7 && !calm && sec % 2.4 < 0.4) this.icon('spark', x + 10, y - 36, 0.5, y + 1)
      }
    }
  }
  // Light: a gentle day and night tint over the world (not the labels), darker while it rains, with
  // lamps and fireflies at night; and the rain itself (1.13.0).
  private sky(r: number, half: number) {
    const s = this.market.s,
      shade = this.shade
    if (!shade) return
    const h = this.scale.height / this.zoom
    shade.setPosition(this.cx, this.cy).setSize(half * 2 + 40, h + 40)
    const t = dayPhase(this.market.now()),
      rain = this.market.rain()
    // Keyframes: dawn, day, day, dusk, night, night, dawn.
    const keys: [number, number[], number][] = [
      [0, [255, 179, 122], 0.14],
      [0.06, [255, 255, 255], 0],
      [0.55, [255, 255, 255], 0],
      [0.62, [255, 138, 91], 0.18],
      [0.68, [30, 42, 104], 0.34],
      [0.94, [30, 42, 104], 0.34],
      [1, [255, 179, 122], 0.14],
    ]
    let col = [255, 255, 255],
      alpha = 0
    if (s.daynight && r !== 4)
      for (let i = 0; i < keys.length - 1; i++)
        if (t >= keys[i][0] && t <= keys[i + 1][0]) {
          const k = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0] || 1)
          col = keys[i][1].map((v, j) => Math.round(v + (keys[i + 1][1][j] - v) * k))
          alpha = keys[i][2] + (keys[i + 1][2] - keys[i][2]) * k
        }
    if (rain > 0) {
      const g = [70, 90, 110]
      col = col.map((v, j) => Math.round(v + (g[j] - v) * (alpha ? 0.4 : 1)))
      alpha = Math.max(alpha, 0) + 0.16 * rain
    }
    shade.setFillStyle((col[0] << 16) | (col[1] << 8) | col[2], alpha)
    this.shadeAlpha = alpha
    const night = alpha > 0.15 && col[2] > col[0]
    if (night && !s.motion) {
      for (const p of this.market.visible(r))
        if (p.kind === 'deco' && s.open.includes(p.id) && (p.deco === 'lantern' || p.deco === 'lanterntree')) this.icon('lampglow', p.x * X, p.y * Y - 110, 2.2, 795).setAlpha(0.9)
      for (let i = 0; i < 14; i++) {
        const x = this.cx - half + ((i * 397 + this.seconds * 12) % (half * 2)),
          y = 300 + ((i * 131) % 300) + Math.sin(this.seconds * 1.3 + i) * 14
        this.icon('spark', x, y, 0.25, 796).setAlpha(0.5 + 0.5 * Math.sin(this.seconds * 3 + i * 2))
      }
    }
    if (rain > 0 && !s.motion) {
      const top = this.cy - h / 2,
        n = Math.round((s.fx === 2 ? 120 : s.fx ? 80 : 40) * rain)
      for (let i = 0; i < n; i++) {
        const life = (this.seconds * 1.6 + i * 0.137) % 1
        this.icon('rain', this.cx - half + ((i * 211 + this.seconds * 40) % (half * 2)), top + life * h, 0.9, 980).setAlpha(0.85).setRotation(0.18)
      }
      for (let i = 0; i < 6; i++) {
        const life = (this.seconds * 0.9 + i * 0.23) % 1
        this.icon('ripple', this.cx - half + ((i * 331) % (half * 2)), 700 + (i % 3) * 16, 0.3 + life * 0.8, 0).setAlpha(0.6 * (1 - life))
      }
    }
  }
  private ambient(r: number, half: number) {
    const s = this.market.s
    if (s.motion) return
    const left = this.cx - half,
      top = this.cy - this.scale.height / (2 * this.zoom),
      w = half * 2,
      h = this.scale.height / this.zoom
    const sec = this.seconds
    if (r === 0 || r === 3 || r === 1) {
      for (let i = 0; i < 20; i++) {
        const a = (i * 527 + sec * 8) % 2120,
          x = left + ((a + i * 97) % w)
        this.icon('spark', x, i % 2 ? 689 + (i % 5) * 15 : 49 - (i % 4) * 12, 0.45 + 0.28 * Math.sin(sec * 2 + i), 0)
      }
    }
    if (r === 0 || r === 2) {
      for (let i = 0; i < 12; i++) {
        const life = (sec * 0.11 + i * 0.37) % 1
        const x = left + ((i * 211 + sec * 28 + Math.sin(sec * 1.3 + i) * 30) % w),
          y = top + life * h
        this.icon(r === 0 ? 'pink' : 'petal', x, y, 0.5, 960).setRotation(sec * 2 + i).setAlpha(0.85)
      }
    }
    // Wind in the grass (1.13.0): blades in the open zones sway, and a gust rolls across now and then.
    for (const z of zones) {
      if (z.r !== r || !this.market.isOpen(z.group) || z.x1 * X < left || z.x0 * X > left + w) continue
      const n = Math.min(14, Math.round((z.x1 - z.x0) * 1.2))
      for (let i = 0; i < n; i++) {
        const x = (z.x0 + (((i * 0.618 + z.x0) % 1) * (z.x1 - z.x0))) * X,
          y = (z.y0 + (((i * 0.382 + z.y0 * 0.1) % 1) * (z.y1 - z.y0))) * Y
        if (x < left || x > left + w) continue
        const gust = Math.max(0, Math.sin(sec * 0.45 - x * 0.004))
        this.icon('blade', x, y - 10, 0.55, y - 1).setRotation(Math.sin(sec * 1.7 + x * 0.05) * 0.12 + gust * 0.35)
      }
    }
    // Ground birds in the open land peck about and fly off when the player comes near.
    if (r !== 4) {
      if (this.gbirdRegion !== r) {
        this.gbirdRegion = r
        this.gbirds = (perches[r] || []).map((p) => ({ x: p.x, y: p.y, fly: 0, home: p, back: 0 }))
      }
      const q = this.market.s.player
      for (const b of this.gbirds) {
        const bx = b.x * X
        if (bx < left - 60 || bx > left + w + 60) continue
        const z = zones.find((z) => z.r === r && b.home.x >= z.x0 - 1 && b.home.x <= z.x1 + 1)
        if (z && !this.market.isOpen(z.group)) continue
        if (!b.fly && Math.hypot(q.x - b.x, q.y - b.y) < 2) b.fly = 0.01
        if (b.fly) {
          b.fly += 1 / 60
          b.x += 0.12
          b.y -= 0.09
          if (b.fly > 2.5) {
            b.fly = 0
            b.back = sec + 15
            b.x = b.home.x
            b.y = b.home.y
          }
          this.icon('bird', bx, b.y * Y - 20, 0.6, 961).setRotation(Math.sin(sec * 14) * 0.3)
        } else if (sec > b.back) {
          const peck = Math.sin(sec * 3 + b.home.x) > 0.6 ? 0.4 : 0
          this.icon('gbird', bx, b.y * Y - 8, 0.5, b.y * Y).setRotation(peck).setFlipX(Math.sin(sec * 0.3 + b.home.x) < 0)
        }
      }
    }
    if (r === 1 || r === 0 || r === 6 || r === 7) {
      for (let i = 0; i < 5; i++) {
        const x = left + ((sec * 55 + i * 410) % (w + 200)) - 100,
          y = 30 + i * 18 + Math.sin(sec * 1.7 + i) * 10
        this.icon('bird', x, y, 0.7 + (i % 2) * 0.2, 960).setRotation(Math.sin(sec * 9 + i) * 0.25)
      }
    }
    if (r === 2) {
      for (let i = 0; i < 7; i++) {
        const life = (sec * 0.35 + i * 0.29) % 1
        this.icon('ripple', left + ((i * 331) % w), 690 + (i % 4) * 18, 0.4 + life * 1.1, 0).setAlpha(0.7 * (1 - life))
      }
    }
    if (r === 3) {
      const g = P['t.griddle']
      if (this.market.sta(g.id).p > 0) for (let j = 0; j < 3; j++) this.icon('steam', g.x * X - 30 + j * 30, g.y * Y - 110 - ((sec * 28 + j * 20) % 46), 0.55, 820).setAlpha(0.45)
    }
    if (r === 5) {
      const net = P['f.net'],
        st = this.market.sta(net.id)
      const until = net.tide - st.p
      // Two boats sail in from the right during the last seconds before the tide, then drift off.
      let k = -1
      if (until < 5) k = 1 - until / 5
      else if (st.p < 4) k = 1 + st.p / 4
      if (k >= 0)
        for (let i = 0; i < 2; i++) {
          const bx = net.x * X + 700 - k * 560 + i * 150,
            by = -120 + i * 70 + Math.sin(sec * 2 + i) * 5
          this.image('sail', bx, by, 96, 88, 1, () => sailboat(1)).setAlpha(k > 1.6 ? (2 - k) / 0.4 : 1)
        }
      for (let i = 0; i < 6; i++) {
        const x = left + ((sec * 70 + i * 390) % (w + 200)) - 100,
          y = 24 + i * 12 + Math.sin(sec * 1.5 + i) * 8
        this.icon('bird', x, y, 0.6 + (i % 2) * 0.2, 960).setRotation(Math.sin(sec * 8 + i) * 0.25)
      }
    }
    if (r === 6) {
      const wf = windFactor(s)
      for (let i = 0; i < 14; i++) {
        const x = left + ((i * 211 + sec * 90 * wf) % w),
          y = top + 60 + ((i * 131) % (h - 100)) + Math.sin(sec * 2 + i) * 12
        this.icon('petal', x, y, 0.35, 960).setRotation(sec * 3 + i).setAlpha(0.5)
      }
    }
    if (r === 7) {
      for (let i = 0; i < 6; i++) {
        const x = left + ((i * 331 + sec * 12) % (w + 300)) - 150,
          y = top + 40 + (i % 3) * 120
        this.icon('ring', x, y, 3 + (i % 2), 0).setAlpha(0.12)
      }
    }
    if (r === 4) {
      for (let i = 0; i < 18; i++) {
        const x = left + ((i * 173 + Math.sin(sec * 0.6 + i) * 60 + sec * 9) % w),
          y = top + 80 + ((i * 97) % (h - 120)) + Math.sin(sec * 1.1 + i * 2) * 25
        this.icon('fly', x, y, 0.45 + 0.3 * Math.sin(sec * 3 + i), 960).setAlpha(0.6 + 0.4 * Math.sin(sec * 2.5 + i))
      }
    }
  }
  private sailing(dt: number, W: number, H: number) {
    const v = this.voyage!
    v.t += dt / 2.4
    const cam = this.cameras.main
    const fade = clamp(Math.min(v.t / 0.12, (1 - v.t) / 0.12), 0, 1)
    const x = this.cx,
      y = this.cy,
      w = W / this.zoom + 20,
      h = H / this.zoom + 20
    const to = regions[v.to]
    this.image('sea' + v.to, x, y, w, h, 1000, () => {
      const a = document.createElement('canvas')
      a.width = a.height = 8
      const g = a.getContext('2d')!
      g.fillStyle = palettes[v.to].water
      g.fillRect(0, 0, 8, 8)
      return a
    }).setAlpha(fade)
    for (let i = 0; i < 16; i++) {
      const px = x - w / 2 + ((i * 173 + this.seconds * 40) % w),
        py = y - h / 2 + ((i * 97) % h)
      this.icon('ripple', px, py, 0.8 + (i % 3) * 0.3, 1001).setAlpha(fade * 0.6)
    }
    const bx = x - w / 2 + 100 + (w - 200) * clamp((v.t - 0.1) / 0.8, 0, 1),
      by = y + 40 + Math.sin(this.seconds * 3) * 6
    this.image('boatbig', bx, by, 300, 150, 1002, () => ferryBoat()).setAlpha(fade)
    this.actor(0, bx + 4, by - 44, false, 0.95).setDepth(1003).setAlpha(fade)
    this.stack(this.market.s.bag, bx + 4, by - 44, -1, 0.95, 1003)
    this.text(t('ui.sailing', { name: t(to.key) }), x, y - h / 2 + 120, true, -1, 1004).setAlpha(fade)
    for (let i = 0; i < 6; i++) this.icon('pink', bx - 60 - i * 30 + Math.sin(this.seconds * 2 + i) * 8, by + 20 + i * 4, 0.45, 1002).setAlpha(fade * 0.8)
    if (v.t >= 0.5 && !v.done) {
      v.done = true
      this.onMid(v.to)
      this.first = true
    }
    if (v.t >= 1) this.voyage = null
    void cam
  }
  draw(dt: number) {
    this.dt = dt
    const m = this.market,
      s = m.s,
      v = s.player,
      a = this.lastPlayer,
      r = s.region,
      reg = regions[r]
    const u =
      a && distance(v, a) < 0.35 ? { x: a.x + (v.x - a.x) * this.blend, y: a.y + (v.y - a.y) * this.blend } : v
    const cam = this.cameras.main,
      W = this.scale.width,
      H = this.scale.height
    this.next = 0
    // (In build mode two fingers or ＋/－ zoom, 1.22.0.)
    const zoom = this.overview ? Math.min(W / (reg.w * X + 120), H / (HEIGHT * Y + 40)) : Math.min(W / 1110, H / 660) * (this.buildOn ? this.buildZoom : 1)
    const half = W / zoom / 2
    const worldW = reg.w * X
    const leftEdge = Math.min(half - 40, half + 8)
    // Camera: a dead zone around the centre so small steps do not move the view, then an eased follow.
    const follow = this.buildOn && this.buildFocus ? this.buildFocus : this.focus && this.seconds < this.focus.until ? this.focus : u
    if (this.focus && this.seconds >= this.focus.until) this.focus = null
    const dest = this.overview ? worldW / 2 : clamp(follow.x * X, leftEdge, Math.max(leftEdge, worldW + 40 - half))
    const vertical = H / zoom / 2
    const high = Math.min(389, vertical - 37)
    const low = Math.max(high, HEIGHT * Y - vertical)
    // (In build mode the view sits low enough that every buildable row shows above the build bar; since
    // 1.22.0 a finger can move it up and down too, within the scene and the bar.)
    let destY = this.overview ? (HEIGHT * Y) / 2 : this.buildOn ? Math.max(high, Math.min(vertical + 150, 500)) : high + (low - high) * clamp((follow.y - 10) / 3, 0, 1)
    if (this.buildOn && this.buildFocus && !this.overview) {
      const usual = destY
      if (!isNaN(this.buildFocus.y)) destY = clamp(this.buildFocus.y * Y, Math.min(usual, vertical - 60), Math.max(usual, HEIGHT * Y - vertical + this.buildBar / zoom))
      // (What the view can reach is what the focus is: a pan past the edge does not have to come back.)
      this.buildFocus.x = dest / X
      if (!isNaN(this.buildFocus.y)) this.buildFocus.y = destY / Y
    }
    if (this.first || s.motion || (this.buildOn && this.buildDirect)) {
      this.cx = dest
      this.cy = destY
    } else {
      const ease = 1 - Math.exp(-dt * (this.buildOn ? 10 : 4)),
        deadX = this.buildOn ? 0 : 70,
        deadY = this.buildOn ? 0 : 30
      const dx = dest - this.cx,
        dy = destY - this.cy
      if (Math.abs(dx) > deadX) this.cx += (dx - Math.sign(dx) * deadX) * ease
      if (Math.abs(dy) > deadY) this.cy += (dy - Math.sign(dy) * deadY) * ease
    }
    this.first = false
    this.zoom = zoom
    if (this.shakeT > 0 && s.shake) {
      this.shakeT -= dt
      const k = this.shakeT / 0.22
      cam.setZoom(zoom).centerOn(this.cx + (Math.random() - 0.5) * 2 * this.shakeAmp * k, this.cy + (Math.random() - 0.5) * 2 * this.shakeAmp * k)
    } else cam.setZoom(zoom).centerOn(this.cx, this.cy)
    // Buying a parcel of land (1.13.0) repaints the terrain of the estate.
    // (1.15.0: an opened shop repaints its scene too, for its courtyard.)
    const landKey = [...(r === 0 ? ['v.l1', 'v.l2', 'v.l3'] : []), ...shops.filter((sh) => sh.r === r).map((sh) => sh.group)].filter((g) => s.open.includes(g)).join()
    if (this.lastRegion === r && landKey !== this.landKey) {
      for (let i = 0; i < this.chunkCount; i++) this.textures.remove('field' + r + '_' + this.terrainGen + '_' + i)
      this.chunkCount = 0
      this.terrainGen++
    }
    this.landKey = landKey
    if (this.lastRegion !== r) {
      if (this.lastRegion >= 0) {
        for (let i = 0; i < this.chunkCount; i++) this.textures.remove('field' + this.lastRegion + '_' + this.terrainGen + '_' + i)
      }
      this.lastRegion = r
      this.chunkCount = 0
      this.lastVisible = null
      this.born.clear()
      cam.setBackgroundColor(palettes[r].sky)
      this.routeKey = ''
    }
    // Terrain in chunks so only the part near the camera is drawn.
    const fullW = worldW + 600,
      fullH = HEIGHT * Y + 600
    if (!this.chunkCount) {
      const big = terrain(r, s.open)
      // The map picture: the land only (the terrain canvas has a 300 px margin of water all round).
      const thumb = document.createElement('canvas')
      thumb.width = 720
      thumb.height = Math.round((720 * HEIGHT * Y) / worldW)
      thumb.getContext('2d')!.drawImage(big, 300, 300, worldW, HEIGHT * Y, 0, 0, thumb.width, thumb.height)
      this.mapThumb = thumb
      this.mapVersion++
      this.chunkCount = Math.ceil(fullW / CHUNK)
      for (let i = 0; i < this.chunkCount; i++) {
        const cw = Math.min(CHUNK, fullW - i * CHUNK)
        const piece = document.createElement('canvas')
        piece.width = cw
        piece.height = fullH
        piece.getContext('2d')!.drawImage(big, i * CHUNK, 0, cw, fullH, 0, 0, cw, fullH)
        this.textures.addCanvas('field' + r + '_' + this.terrainGen + '_' + i, piece)
      }
    }
    for (let i = 0; i < this.chunkCount; i++) {
      const cw = Math.min(CHUNK, fullW - i * CHUNK),
        x0 = -300 + i * CHUNK + cw / 2
      if (Math.abs(x0 - this.cx) < half + cw / 2 + 10) this.image('field' + r + '_' + this.terrainGen + '_' + i, x0, -300 + fullH / 2, cw, fullH, -5)
    }
    // Newly appeared stations bounce.
    const vis = m.visible(r)
    if (vis !== this.lastVisible) {
      if (this.lastVisible) for (const p of vis) if (!this.lastVisible.includes(p)) this.born.set(p.id, this.seconds)
      this.lastVisible = vis
    }
    this.belts(r)
    if (r === TOWN) this.drawTown(half + 220)
    if (r === GUARD) this.drawGuard(half + 220)
    const focus = guide(m).id
    const range = half + 150
    this.wanted.clear()
    for (const p of vis) if (Math.abs(p.x * X - this.cx) < range) this.pad(p, focus, half)
    // Hire pads that a waiting station needs (1.14.2): a bobbing marker and a ring.
    for (const id of this.wanted) {
      const q = P[id]
      if (!q || id === focus) continue
      const bob = this.market.s.motion ? 0 : Math.sin(this.seconds * 5) * 5
      this.image('glow', q.x * X, q.y * Y + 3, 116, 72, 1)
      this.icon('point', q.x * X, q.y * Y - 150 + bob, 0.98, 875)
    }
    const f = P[focus]
    if (f && f.r === r && m.target !== focus && s.walked) {
      const key = [focus, r, Math.round(u.x * 2), Math.round(u.y * 2)].join(',')
      if (key !== this.routeKey) {
        this.routeKey = key
        this.trail = path(u, f, m.solids(r), reg.w)
      }
      let from = u,
        step = 1.05
      for (const point of this.trail) {
        const d = distance(from, point)
        for (; step < d; step += 0.65) {
          const l = step / d,
            x1 = from.x + (point.x - from.x) * l,
            y1 = from.y + (point.y - from.y) * l
          if (distance({ x: x1, y: y1 }, f) > 0.75 && Math.abs(x1 * X - this.cx) < range) this.icon('petal', x1 * X, y1 * Y, 0.78, 2).setAlpha(0.85)
        }
        from = point
        step -= d
      }
      // Off-screen goal: an arrow at the edge of the view.
      const gx = f.x * X
      if (Math.abs(gx - this.cx) > half - 60) {
        const side = gx > this.cx ? 1 : -1
        const ax = this.cx + side * (half - 70) + (s.motion ? 0 : Math.sin(this.seconds * 6) * 8)
        this.icon('arrow', ax, u.y * Y - 30, 1.1, 985).setFlipX(side < 0)
      }
    }
    this.drawn = 0
    for (const g of s.guests) {
      if (g.r !== r || Math.abs(g.x * X - this.cx) > range) continue
      this.guest(g)
      this.drawn++
    }
    for (const j of jobs) {
      const h = s.hands[j.id]
      if (j.r !== r || !s.hired[j.id] || !h || Math.abs(h.x * X - this.cx) > range) continue
      const x = h.x * X,
        y = h.y * Y - 2
      this.actor(j.look, x, y, h.ph === 1 || h.ph === 2 || (h.ph === 4 && distance(h, front(P[h.task])) > 0.3), 0.84, false, j.look).setFlipX(h.ph === 2 && P[h.to] && P[h.to].x < h.x)
      if (h.qty) this.stack(Array(h.qty).fill(h.cargo), x, y, -1, 0.74)
      // Job badge above the head, and the name when the option is on or the helper is being located.
      const bob = s.motion ? 0 : Math.sin(this.seconds * 3 + j.look) * 2
      const located = this.focus?.id === j.id
      this.icon('job-' + j.type, x - 2, y - 118 + bob, 0.5, y + 3)
      if (s.labels || located) this.text(t(j.who), x, y - 142 + bob, located, -1, y + 4)
      if (located) this.image('glow', x, y + 3, 120, 76, 1)
      if (h.ph === 4 || h.ph === 3) {
        const p = P[h.ph === 4 ? h.task : h.to]
        if (p && distance(h, front(p)) < 0.3 && !s.motion) this.icon('spark', x + 20, y - 90 - ((this.seconds * 40) % 20), 0.5, y + 2)
      }
    }
    // Animals (1.12.0): small actors that bob while walking, hop and call when they greet the player.
    for (const a of m.animals(r)) {
      const ax = a.x * X
      if (Math.abs(ax - this.cx) > range) continue
      const walking = a.wait <= 0 && !s.motion
      const bob = walking ? Math.abs(Math.sin(this.seconds * 9 + a.x * 3)) * 4 : 0
      const hop = a.hop > 0 && !s.motion ? Math.sin((a.hop / 0.5) * Math.PI) * 14 : 0
      const ay = a.y * Y,
        z = a.kind === 'duck' ? 0.62 : a.kind === 'cow' ? 1.0 : 0.82
      this.icon(a.kind, ax, ay - 24 * z - bob - hop, z, ay).setFlipX(a.face < 0)
      if (a.mood > 0.5 && !s.motion) this.text(t('a.say.' + a.kind), ax, ay - 74 * z - hop, false, -1, ay + 1)
    }
    const x = u.x * X,
      y = u.y * Y
    const moving = Math.abs(m.vel.x) + Math.abs(m.vel.y) > 1.5
    if (m.cuts) this.squash = Math.min(0.22, this.squash + 0.08)
    this.squash = Math.max(0, this.squash - dt * 1.1)
    // Riding (1.13.0): the bicycle or pony under the player, who sits a little higher.
    const riding = s.ride && s.mount > 0,
      lift = riding ? (s.mount === 2 ? 26 : 18) : 0
    if (riding) {
      const frame = moving && !s.motion ? Math.floor(this.seconds * 8) % 2 : 0
      const key = (s.mount === 2 ? 'pony' : 'bike') + frame
      this.icon(key, x, y - (s.mount === 2 ? 58 : 30), s.mount === 2 ? 1.5 : 1.25, y + 1).setFlipX(m.axis.x < 0)
    }
    const body = this.actor(0, x, y, !riding && !!(m.axis.x || m.axis.y), 1.12, false, 0, lift).setFlipX(m.axis.x < 0)
    if (this.squash > 0 && !s.motion && !riding) body.setDisplaySize(104 * 1.12 * (1 + this.squash), 120 * 1.12 * (1 - this.squash * 0.8))
    const side = m.axis.x < 0 ? 1 : -1
    this.stack(s.bag, x, y - lift, side, 1)
    // The harvest tool (1.10.0): shown only while the character is in a field by default (Settings →
    // 显示收割工具). Sickles and the scythe swing in the hand while cutting; the mower is pushed low in
    // front and the cart trails behind, both drawn small and behind the character, and faded when they
    // would cover a station or pile. Outside fields a held tool rides small on the back; pushed tools
    // are put away. None of it touches movement, collisions or taps. A ring shows the tool's reach.
    if (m.cuts) this.cutAt = this.seconds
    const cutting = m.cuts > 0 || this.seconds - this.cutAt < 0.35
    const tool = s.up[2] || 0,
      flip = m.axis.x < 0,
      inField = vis.some((p) => p.sweep && near(u, p)),
      showTool = !riding && (s.toolShow === 0 || (s.toolShow === 1 && inField)),
      z = (0.62 + tool * 0.05) * (showTool ? 1 : 0.55)
    // Fade a tool that would sit over a station's piles or tags, so nothing is hidden behind it.
    const covers = (tx: number, ty: number) => vis.some((p) => !p.sweep && p.kind !== 'plot' && Math.abs(p.x * X - tx) < 80 && ty > p.y * Y - 150 && ty < p.y * Y + 10)
    if (s.toolShow !== 2 && !riding) {
      if (pushed(tool)) {
        if (showTool) {
          // Mower: pushed low in front. Cart: trailing behind on the stack side. Both behind the character.
          const ahead = tool === 3
          const tx = ahead ? x - side * 30 * z : x + side * 34 * z,
            ty = y - 2 + (moving && !s.motion ? Math.sin(this.seconds * 16) * 1.2 : 0)
          const a = covers(tx, ty) ? 0.5 : 1
          this.icon('tool' + tool, tx, ty - 10 * z, z, y - 1).setFlipX(ahead ? flip : !flip).setAlpha(a)
          if (!s.motion) this.roll += (Math.abs(m.vel.x) + Math.abs(m.vel.y)) * dt * 2.6
          const w = toolWheels[tool]
          for (const dir of [-1, 1]) this.icon('wheel', tx + dir * w.x * z, ty - 10 * z + w.y * z, z * 0.36, y - 0.5).setRotation(this.roll * (flip ? -1 : 1)).setAlpha(a)
        }
      } else if (showTool) {
        this.swing = cutting && !s.motion ? this.swing + dt * 18 : this.swing * 0.8
        this.icon('tool' + tool, x - side * 24, y - 26 + Math.sin(this.swing) * 3, z, y + 2)
          .setRotation(cutting ? Math.sin(this.swing) * 0.9 - 0.3 : -0.2)
          .setFlipX(flip)
      } else if (s.toolShow === 1) {
        // Carried on the back, small, under the stack.
        this.icon('tool' + tool, x + side * 12, y - 44, z, y + 0.5).setRotation(side * 0.7).setFlipX(!flip).setAlpha(0.9)
      }
    }
    if (cutting && s.fx && !s.motion && showTool) {
      const rad = cutRadius(tool)
      // Depth: above the field's bed (drawn at its y − 150) but below the plants and the character.
      this.image('cutring' + tool, x, y + 2, rad * X * 2.1, rad * Y * 2.1, y - 60).setAlpha(0.22 + 0.06 * Math.sin(this.seconds * 9))
      // Higher tiers add a little magic: sparks off the blade, and the cart leaves a petal trail.
      if (tool >= 3 && this.seconds - this.sparkAt > 0.12) {
        this.sparkAt = this.seconds
        this.fx.push({ kind: 'sparkle', pos: { x: u.x - side * 0.5, y: u.y - 0.2 }, g: tool, start: this.seconds, r })
      }
    }
    if (tool >= 4 && moving && inField && showTool && s.fx && !s.motion && this.seconds - this.trailAt > 0.14) {
      this.trailAt = this.seconds
      this.fx.push({ kind: 'trail', pos: { x: u.x + side * 0.6, y: u.y + 0.15 }, g: tool, start: this.seconds, r })
    }
    if (moving && s.fx && !s.motion && this.seconds - this.dustAt > 0.1) {
      this.dustAt = this.seconds
      this.fx.push({ kind: 'dust', pos: { x: u.x + (Math.random() - 0.5) * 0.3, y: u.y + 0.1 }, g: -1, start: this.seconds, r })
    }
    this.discoveries(r, range)
    if (!this.voyage) {
      this.ambient(r, half)
      this.boat(r)
    }
    this.sky(r, half)
    for (const d of s.drops) if (d.r === r && Math.abs(d.x * X - this.cx) < range) this.icon('coin', d.x * X, d.y * Y - 9 - Math.abs(Math.sin(d.age * 4)) * 8, 1.3, 820)
    this.fx = this.fx.filter((a) => this.seconds - a.start < 1.3)
    if (this.fx.length > 400) this.fx.splice(0, this.fx.length - 400)
    const lv = s.motion ? 0 : s.fx,
      many = lv === 2 ? 2 : 1
    for (const a of this.fx) {
      if (a.r !== r) continue
      const age = this.seconds - a.start,
        rr = age / 0.72,
        X0 = a.pos.x * X,
        Y0 = a.pos.y * Y
      // A pull: the strand count pops up, bigger with every doubling.
      if (a.kind === 'pull') {
        if (rr < 1) this.text('×' + a.g, X0 + 70, Y0 - 60 - rr * 30, true, -1, 952).setScale(0.8 + Math.log2(a.g) * 0.12)
        for (let j = 0; j < 3 * many; j++) this.icon('dust', X0 - 50 + j * 50, Y0 - 80 - rr * 20, 0.8 + rr, 950).setAlpha(Math.max(0, 0.7 - rr))
        continue
      }
      if (a.kind === 'tier' && stationAt(a.pos) === 'w.npull') {
        if (rr < 0.5) this.icon('46', X0, Y0 - 96 - (1 - rr * 2) * 40, 0.9, 950).setAlpha(1 - rr)
        continue
      }
      if (a.kind === 'tier' && stationAt(a.pos) === 'h.kiln') {
        if (rr < 0.5) this.icon('53', X0 - 27 + ((a.g - 1) % 4) * 18, Y0 - 40 - Math.floor((a.g - 1) / 4) * 16 - (1 - rr * 2) * 40, 0.55, 950).setAlpha(1 - rr)
        continue
      }
      if (a.kind === 'steam' && stationAt(a.pos) === 'h.kiln') {
        for (let j = 0; j < 7 * many; j++) this.icon('flame', X0 - 40 + j * 13, Y0 - 50 - rr * 50, 1 + rr * 0.6, 950).setAlpha(Math.max(0, 0.9 - rr))
        continue
      }
      // The town (1.18.0): someone moves in (a heart and +1), a building comes down or a road is laid
      // (a puff of dust, the refund rising).
      if (a.kind === 'movein') {
        if (rr < 1.2) {
          this.icon('heart', X0, Y0 - 150 - rr * 50, 0.7, 952).setAlpha(Math.max(0, 1.2 - rr))
          this.text('+1', X0 + 34, Y0 - 160 - rr * 50, true, -1, 953)
        }
        continue
      }
      // 守护田园 (1.20.0): a pest frightened off (a puff, a squeak, its coins), a pumpkin stolen, a wave.
      if (a.kind === 'scared') {
        for (let j = 0; j < 5 * many; j++) this.icon('dust', X0 - 40 + j * 20, Y0 - 20 - rr * 50, 0.9 + rr, 950).setAlpha(Math.max(0, 0.9 - rr))
        if (rr < 1.1) {
          const q = this.text(t('ui.squeak'), X0 + 20, Y0 - 76 - rr * 30, true, -1, 952)
          q.setDisplaySize(q.displayWidth * 0.8, q.displayHeight * 0.8)
          for (let j = 0; j < 3; j++) this.icon('coin', X0 - 20 + j * 20, Y0 - 50 - Math.sin(rr * 3 + j) * 30, 0.5, 951).setAlpha(Math.max(0, 1.1 - rr))
        }
        continue
      }
      // 1.21.0: a pest caught in a net trap; a defense going up a level.
      if (a.kind === 'netted') {
        if (rr < 1) this.image('gp_net_1', X0, Y0 - 30 - rr * 10, 70, 70, 952, () => guardPiece('net', 1, 1, 1)).setAlpha(1 - rr * 0.6).setRotation(rr * 0.4)
        continue
      }
      if (a.kind === 'upgraded') {
        for (let j = 0; j < 10 * many; j++) {
          const h = j * 0.63
          this.icon(j % 2 ? 'spark' : 'star', X0 + Math.cos(h) * rr * 90, Y0 - 80 - Math.sin(h) * rr * 70 - rr * 30, 0.55 * (1 - rr * 0.4), 952).setAlpha(Math.max(0, 1.2 - rr))
        }
        continue
      }
      if (a.kind === 'stolen') {
        if (rr < 1.2) this.icon('62', X0, Y0 - 60 - rr * 60, 0.7, 952).setAlpha(Math.max(0, 1.2 - rr))
        continue
      }
      if (a.kind === 'waveclear') {
        for (let j = 0; j < 16 * many; j++) {
          const h = j * 0.39
          this.icon(j % 3 ? 'spark' : 'coin', this.cx + Math.cos(h) * rr * 300, Y0 - Math.sin(h) * rr * 200, 0.8 * (1 - rr * 0.4), 952).setAlpha(Math.max(0, 1.3 - rr))
        }
        continue
      }
      // A building a road has just reached (1.22.0): sparkles and 连上路啦.
      if (a.kind === 'linked') {
        for (let j = 0; j < 8 * many; j++) {
          const h = j * 0.79
          this.icon(j % 2 ? 'spark' : 'star', X0 + Math.cos(h) * rr * 90, Y0 - 110 - Math.sin(h) * rr * 60, 0.55 * (1 - rr * 0.4), 952).setAlpha(Math.max(0, 1.2 - rr))
        }
        if (rr < 1.3) this.text(t('ui.road.linked'), X0, Y0 - 170 - rr * 30, true, -1, 953)
        continue
      }
      if (a.kind === 'finish' || a.kind === 'wish') {
        for (let j = 0; j < 10 * many; j++) {
          const h = j * 0.63
          this.icon(j % 3 ? 'spark' : a.kind === 'wish' ? 'coin' : 'heart', X0 + Math.cos(h) * rr * 100, Y0 - 90 - Math.sin(h) * rr * 70, 0.6 * (1 - rr * 0.4), 952).setAlpha(Math.max(0, 1.2 - rr))
        }
        if (rr < 1.2) this.text(a.kind === 'wish' ? '+' + a.g : t('ui.town.done'), X0, Y0 - 150 - rr * 30, true, -1, 953)
        continue
      }
      if (a.kind === 'swept' || a.kind === 'rent') {
        if (a.kind === 'swept') for (let j = 0; j < 3 * many; j++) this.icon('dust', X0 - 24 + j * 24, Y0 - 10 - rr * 30, 0.7 + rr, 950).setAlpha(Math.max(0, 0.7 - rr))
        if (a.g > 0 && rr < 1.1) {
          this.icon('coin', X0, Y0 - 60 - rr * 40, 0.5, 951).setAlpha(Math.max(0, 1.1 - rr))
          this.text('+' + a.g, X0 + 30, Y0 - 66 - rr * 40, true, -1, 952)
        }
        continue
      }
      if (a.kind === 'razed' || a.kind === 'paved') {
        for (let j = 0; j < 6 * many; j++) this.icon('dust', X0 - 60 + j * 24, Y0 - 20 - rr * 40, 1 + rr, 950).setAlpha(Math.max(0, 0.8 - rr))
        if (a.kind === 'razed' && rr < 1.1) this.text('+' + a.g, X0, Y0 - 120 - rr * 30, true, -1, 952)
        continue
      }
      // A rare glaze out of the kiln: a shining vase rises, sparkles and coins burst around it.
      if (a.kind === 'glaze') {
        const rise = Math.min(1, rr * 2)
        this.icon('glazed', X0, Y0 - 40 - rise * 30, 1.5 + 0.2 * Math.sin(rr * 12), 953).setAlpha(Math.max(0, 1.6 - rr))
        for (let j = 0; j < 12 * many; j++) {
          const h = j * 0.52
          this.icon(j % 2 ? 'coin' : 'spark', X0 + Math.cos(h) * rr * 120, Y0 - 70 - Math.sin(h) * rr * 60, (j % 2 ? 0.9 : 0.7) * (1 - rr * 0.4), 952).setAlpha(Math.max(0, 1.3 - rr))
        }
        if (rr < 1.2) this.text(t('ui.glaze') + ' +' + a.g, X0 + 120, Y0 - 120 - rr * 16, true, -1, 954)
        continue
      }
      if (a.kind === 'tier') {
        if (rr < 0.5) this.icon('steamtier', X0, Y0 - 92 - (a.g - 1) * 15 - (1 - rr * 2) * 30, 1.05, 950).setAlpha(1 - rr)
        continue
      }
      if (a.kind === 'steam') {
        for (let j = 0; j < 6 * many; j++) this.icon('steam', X0 - 50 + j * 18, Y0 - 120 - rr * 90, 1 + rr, 950).setAlpha(Math.max(0, 0.8 - rr))
        continue
      }
      if (a.kind === 'batch') {
        const P0 = P[stationAt(a.pos)]
        const key = String(P0 ? P0.item : 49)
        for (let j = 0; j < Math.min(12, 4 + a.g / 3) * many; j++) {
          const h = j * 0.53 + 0.2
          this.icon(key, X0 + Math.cos(h) * rr * 110, Y0 - 120 - Math.sin(h) * rr * 70 - rr * 40, 0.7 * (1 - rr * 0.4), 951).setAlpha(Math.max(0, 1.2 - rr))
        }
        if (rr < 1) this.text('×' + a.g, X0, Y0 - 190 - rr * 30, true, -1, 952)
        continue
      }
      if (a.kind === 'find') {
        const k = findKinds[Math.floor(a.g / 10)],
          key = k === 'wild' ? 'wild' + (a.g % 10) : k === 'shell' ? 'shell' + (a.g % 10) : k === 'fly' ? 'fly0' : k === 'mush' ? 'mush' : 'apple'
        if (rr < 1) this.icon(key, X0, Y0 - 30 - rr * 60, 0.6 * (1 - rr * 0.4), 950).setAlpha(1 - rr * 0.8)
        for (let j = 0; j < 4 * many; j++) this.icon('spark', X0 + Math.cos(j * 1.6) * rr * 40, Y0 - 30 + Math.sin(j * 1.6) * rr * 26, 0.45 * (1 - rr * 0.6), 951).setAlpha(Math.max(0, 1 - rr))
        continue
      }
      if (a.kind === 'chest') {
        for (let j = 0; j < 10 * many; j++) {
          const h = j * 0.63
          this.icon(j % 3 ? 'coin' : 'spark', X0 + Math.cos(h) * rr * 90, Y0 - 40 - Math.sin(h) * rr * 70 - rr * 30, (j % 3 ? 0.9 : 0.6) * (1 - rr * 0.5), 952).setAlpha(Math.max(0, 1.2 - rr))
        }
        continue
      }
      if (a.kind === 'picnic') {
        for (let j = 0; j < 6; j++) this.icon('heart', X0 - 40 + j * 16 + Math.sin(rr * 6 + j) * 8, Y0 - 50 - rr * 80 - (j % 3) * 10, 0.55, 950).setAlpha(Math.max(0, 1 - rr))
        continue
      }
      if (a.kind === 'land') continue
      if (a.kind === 'pet') {
        for (let j = 0; j < 5; j++) this.icon('heart', X0 - 24 + j * 12 + Math.sin(rr * 6 + j) * 6, Y0 - 40 - rr * 70 - j * 8, 0.5 + 0.2 * (j % 2), 950).setAlpha(Math.max(0, 1 - rr))
        continue
      }
      if (a.kind === 'react') {
        this.icon('spark', X0 + Math.sin(rr * 8) * 18, Y0 - 56 - rr * 30, 0.5, 950).setAlpha(Math.max(0, 1 - rr))
        continue
      }
      if (a.kind === 'shake') {
        // Rare and light: only a very big sweep (20+ plants) nudges the view, by two pixels at most.
        if (lv && age < 0.05 && s.shake) {
          this.shakeT = 0.18
          this.shakeAmp = Math.min(2, 1 + a.g * 0.04)
        }
        continue
      }
      if (rr > 1) continue
      if (a.kind === 'cut') {
        // The plant bends and snaps, pieces and petals fly, the item arcs onto the stack.
        if (lv && rr < 0.5) {
          const k = rr / 0.5
          for (let j = 0; j < 2 * many; j++) {
            const h = -1.2 + j * 1.1
            this.icon(j % 2 ? 'petal' : 'piece', X0 + Math.cos(h) * k * 46, Y0 - 10 - Math.sin(h + 1) * k * 40 + k * k * 30, 0.5 * (1 - k * 0.5), 940).setRotation(k * 6 + j)
          }
        }
        if (rr < 0.45) {
          const k = rr / 0.45
          this.icon('' + a.g, X0 + (x - X0) * k, Y0 - 20 + (y - 50 - (Y0 - 20)) * k - Math.sin(k * Math.PI) * 60, 0.9, 945)
        }
        continue
      }
      if (a.kind === 'dust') {
        if (lv && rr < 0.5) this.icon('dust', X0, Y0 - 4 - rr * 10, 0.4 + rr * 0.9, 1).setAlpha(0.6 * (1 - rr * 2))
        continue
      }
      if (a.kind === 'sparkle') {
        if (lv && rr < 0.6) this.icon('spark', X0 + Math.sin(a.start * 7) * 14, Y0 - 30 - rr * 40, 0.7 * (1 - rr), 946).setAlpha(1 - rr * 1.5)
        continue
      }
      if (a.kind === 'trail') {
        if (lv) this.icon('pink', X0 + Math.sin(a.start * 5 + rr * 6) * 10, Y0 - 6 - rr * 18, 0.45 * (1 - rr * 0.5), 1.6).setRotation(rr * 5).setAlpha(0.8 * (1 - rr))
        continue
      }
      if (a.kind === 'toolup') {
        // A new tool: it rises above the character with a shine, sparks fly out, and the name floats up.
        const k = Math.min(1, age / 0.3)
        this.icon('tool' + a.g, x, y - 90 - k * 30 + Math.sin(age * 6) * 3, (1 + 0.2 * Math.sin(age * 10)) * (0.85 + a.g * 0.1), 958).setAlpha(1 - rr * 0.6)
        for (let j = 0; j < 10; j++) {
          const h = (j * 6.283) / 10
          this.icon(j % 2 ? 'spark' : 'pink', x + Math.cos(h) * rr * 120, y - 100 + Math.sin(h) * rr * 70, (1 - rr) * 1.1, 957)
        }
        this.text(t(toolNames[Math.min(a.g, toolNames.length - 1)]), x, y - 160 - rr * 20, true, -1, 959).setAlpha(1 - rr * rr)
        continue
      }
      if (a.kind === 'streak') {
        this.text(t('msg.streak', { n: m.streak || '', c: a.g }), X0, Y0 - 120 - rr * 30, true, -1, 955).setAlpha(1 - rr)
        if (lv) for (let j = 0; j < 8 * many; j++) this.icon('spark', X0 + Math.cos(j) * rr * 120, Y0 - 60 + Math.sin(j) * rr * 80, 1 - rr, 940)
        continue
      }
      if (a.kind === 'arrive') {
        // Arrival at the dock: a marker and a short 到货 ×n banner rising above the landing pile.
        if (rr < 1) this.icon('point', X0, Y0 - 110 - rr * 20, 0.8, 946).setAlpha(1 - rr)
        if (a.g > 0) this.text(t('ui.landing', { n: a.g }), X0, Y0 - 150 - rr * 26, true, -1, 955).setAlpha(1 - rr * rr)
        continue
      }
      if (a.kind === 'hand') {
        // The dock hand's cart trundles off the pile with the item on it.
        if (rr < 0.8) {
          const k = rr / 0.8
          this.icon('cart', X0 + 40 + k * 70, Y0 - 24 - Math.abs(Math.sin(k * 12)) * 3, 0.8, 947)
          this.icon('' + a.g, X0 + 40 + k * 70, Y0 - 52, 0.6, 948)
        }
        continue
      }
      if (a.kind === 'tide') {
        // The catch pours onto the dock in a stream.
        if (lv) for (let j = 0; j < 10 * many; j++) {
          const k = clamp((age - j * 0.06) / 0.5, 0, 1)
          if (k <= 0 || k >= 1) continue
          this.icon('' + a.g, X0 + 60 - j * 11 + k * 30, Y0 - 150 + k * k * 120, 0.7, 945).setRotation(k * 4 + j)
        }
        continue
      }
      if (a.kind === 'cash' || a.kind === 'tip' || a.kind === 'gold') {
        if (rr < 0.4 && lv) this.icon('coin', X0 + (x - X0) * (rr / 0.4), Y0 - 20 + (y - 60 - Y0) * (rr / 0.4) - Math.sin((rr / 0.4) * Math.PI) * 40, 0.9, 946)
        this.text(t('hud.gain', { n: a.g }), X0, Y0 - 70 - rr * 42, true, -1, 950).setAlpha(1 - rr * rr)
      }
      else if (lv && a.kind === 'pick' && rr < 0.34) this.icon('' + a.g, X0 + (x - X0) * rr * 3, Y0 - 42 + (y - 50 - (Y0 - 42)) * rr * 3 - Math.sin(rr * 9) * 40, 1, 941)
      else if (lv && a.kind === 'put' && rr < 0.3) this.icon('' + a.g, x + (X0 - x) * (rr / 0.3), y - 50 + (Y0 - 40 - (y - 50)) * (rr / 0.3) - Math.sin((rr / 0.3) * Math.PI) * 36, 0.9, 941)
      else if (!s.motion && a.kind === 'pay' && rr < 0.5) {
        const p = m.place
        if (p) this.icon('coin', X0 + (p.x * X - X0) * rr * 2, Y0 - 50 - Math.sin(rr * 6) * 30, 0.8, 941)
      } else if (!s.motion && (a.kind === 'unlock' || a.kind === 'hire' || a.kind === 'firsthire' || a.kind === 'build' || a.kind === 'firstmachine' || a.kind === 'auto' || a.kind === 'region' || a.kind === 'ready' || a.kind === 'rush')) {
        const big = a.kind !== 'ready' && a.kind !== 'unlock'
        for (let j = 0; j < (big ? 12 : 5); j++) {
          const h = (j * 6.283) / (big ? 12 : 5)
          this.icon(a.kind === 'ready' ? 'spark' : j % 2 ? 'petal' : 'pink', X0 + Math.cos(h) * rr * (big ? 140 : 78), Y0 - 49 + Math.sin(h) * rr * (big ? 110 : 58) - rr * 30, (1 - rr) * (big ? 1.3 : 1), 940)
        }
      } else if (a.kind === 'sad' && !s.motion) this.icon('bang', X0, Y0 - 100 - rr * 20, 0.8, 941).setAlpha(1 - rr)
    }
    // Banners (celebrations) pinned near the top of the view.
    this.banners = this.banners.filter((bn) => this.seconds - bn.start < 3)
    const bn = this.banners[0]
    if (bn) {
      const age = this.seconds - bn.start,
        k = clamp(Math.min(age / 0.25, (3 - age) / 0.4), 0, 1)
      const q = this.image('banner' + bn.text, this.cx, this.cy - H / (2 * zoom) + 150 - (1 - k) * 30, 1, 1, 990, () => banner(bn.text))
      q.setDisplaySize(q.frame.width / 1.6, 90).setAlpha(k)
    }
    if (this.voyage) this.sailing(dt, W, H)
    for (let j = this.next; j < this.pool.length; j++) this.pool[j].setVisible(false)
  }
  update(_: number, dt: number) {
    if (!this.ready) return
    const d = Math.min(0.125, dt / 1000)
    if (this.run(d, this.game.loop.actualFps)) this.seconds += d
    else if (this.voyage) this.seconds += d
    this.draw(d)
  }
}
void price
void queueSpot
void helperCarry
