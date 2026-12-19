// Build mode (1.18.0), for the town and, since 1.20.0, 守护田园's defenses: each scene brings a "board"
// below. A bar of cards at the bottom of the screen: tap a card and a ghost of that building appears in
// the middle of the view. Drag the ghost (anywhere on it, near it, or by its big handle) with one finger;
// it snaps to the grid, green where it fits and red where it does not, with its price on ✓. Only ✓ builds,
// and dragging anywhere else pans the view, so scrolling the map never places anything. Tap a building to
// select it: move it, turn it, or take it down (80 % back). ↶ / ↷ take back and redo the last actions.
//
// 1.22.0, the road tool (town only). Tapping 小路 enters road mode, which stays on until 退出: there one
// finger draws (every cell the finger passes over, filled in between samples however fast it moves), or
// with 直线 lays a straight road or one with a single corner from where it pressed to where it is, or with
// 橡皮 takes road up. While the finger is down the stroke shows as joined road tiles (green, red where they
// cannot go) with its price by the finger; lifting the finger lays it all as one action. 自动连路 plans the
// shortest roads from the square's network to every building no road reaches (or to the selected one) and
// shows them and their price first. In every build mode two fingers pan and pinch-zoom the map (and never
// place anything); ＋ / － zoom too.
import type { Market, RoadPlan } from './game'
import { t, X, Y, fmt, goods } from './data'
import { TOWN, townDefs, townDef, ROW0, ROW1, COLS, AREA, LEVELS, JOYS, why as townWhy, occupancy, isSquare, cellsAlong, lineCells } from './town'
import { GUARD, guardDefs, guardDef, GCOLS, GROW0, GROW1, FIELD_X, upCost, MAXLV, catchesOf, waveOf, pestDefs } from './guard'
import { townBuilding, roadTile, guardPiece } from './art'
import type { Island } from './scene'

type Def = { k: string; key: string; w: number; h: number; cost: number; lv: number; turn: boolean }
type Piece = { i: number; k: string; x: number; y: number; r: number }
// What a scene's build mode needs to know and do.
type Board = {
  cols: number
  row0: number
  row1: number
  x0: number
  defs: Def[]
  def: (k: string) => Def
  area: () => number
  lv: () => number
  items: () => Piece[]
  can: (k: string, x: number, y: number, r: number, ignore?: number) => string
  build: (k: string, x: number, y: number, r: number) => boolean
  move: (i: number, x: number, y: number, r: number) => boolean
  remove: (i: number) => boolean
  undo: () => boolean
  canUndo: () => boolean
  redo: () => boolean
  canRedo: () => boolean
  once: (k: string) => boolean
  thumb: (k: string) => HTMLCanvasElement
  status: () => string
  selText: (i: number) => string
  // (The town only.) A road cell, selected by a tap: take it up.
  road?: { has: (c: number) => boolean; remove: (c: number) => boolean }
  // (1.21.0) What selling gives back, and a defense's next level.
  refund?: (i: number) => number
  upgrade?: { label: (i: number) => string; why: (i: number) => string; run: (i: number) => boolean; whyText: (i: number) => string }
}
const fit = (d: Def, r: number): [number, number] => (d.turn && r % 2 ? [d.h, d.w] : [d.w, d.h])
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
type Deps = {
  m: Market
  scene: () => Island | undefined
  ratio: () => number
  toast: (key: string, v?: Record<string, string | number>) => void
  toast2: (text: string) => void // a message already in words
  sound: (key: string, pitch?: number) => void
  changed: () => void
}
type Mode = 'browse' | 'place' | 'edit' | 'road'
type Tool = 'draw' | 'line' | 'erase'
// A stroke of the road tool while the finger is down.
type Draft = { cells: number[]; set: Set<number>; path: number[]; start: [number, number]; last: { x: number; y: number }; axis: '' | 'x' | 'y'; occ: Map<number, number> }
export const ZOOM_MIN = 0.55,
  ZOOM_MAX = 1.8
export function buildMode(dep: Deps) {
  const { m } = dep
  const townBoard: Board = {
    cols: COLS,
    row0: ROW0,
    row1: ROW1,
    x0: 1,
    defs: townDefs,
    def: (k) => townDef[k],
    area: () => AREA[Math.min(m.s.town.lv, AREA.length - 1)],
    lv: () => m.s.town.lv,
    items: () => m.s.town.b,
    can: (k, x, y, r, i = -1) => m.townCan(k, x, y, r, i),
    build: (k, x, y, r) => m.townBuild(k, x, y, r),
    move: (i, x, y, r) => m.townMove(i, x, y, r),
    remove: (i) => m.townRemove(i),
    undo: () => m.townUndo(),
    canUndo: () => m.canUndo,
    redo: () => m.townRedo(),
    canRedo: () => m.canRedo,
    once: (k) => !!townDef[k].shop && m.s.town.b.some((q) => q.k === k),
    thumb: (k) => (k === 'road' ? roadTile(15) : townBuilding(k, 0, townDef[k].w, townDef[k].h, false, 2)),
    status: () => {
      const s = m.s
      let text = t('ui.town.sum', { lv: s.town.lv, n: s.town.b.reduce((a, b) => a + b.n, 0), cap: s.town.b.reduce((a, b) => a + townDef[b.k].home, 0), joy: s.town.joy })
      // What the next level needs (1.19.0: residents and happiness).
      if (s.town.lv < LEVELS.length - 1) text += ' · ' + t('ui.town.next', { n: LEVELS[s.town.lv + 1], joy: JOYS[s.town.lv + 1] })
      const loose = unlinked().length
      if (loose) text += ' · ' + t('ui.road.loose', { n: loose })
      return text
    },
    selText: (i) => {
      const b = m.s.town.b.find((q) => q.i === i)
      return b ? t(townDef[b.k].key) + (m.townHasRoad(b) ? '' : ' · ' + t('ui.noroad')) : t('tb.road')
    },
    road: {
      has: (c) => m.s.town.road.includes(c),
      remove: (c) => m.townUnroad(c),
    },
  }
  const guardBoard: Board = {
    cols: GCOLS,
    row0: GROW0,
    row1: GROW1,
    x0: 2,
    defs: guardDefs,
    def: (k) => guardDef[k],
    area: () => FIELD_X - 2,
    lv: () => 9,
    items: () => m.s.guard.d,
    can: (k, x, y, r, i = -1) => m.guardCan(k, x, y, r, i),
    build: (k, x, y, r) => m.guardBuild(k, x, y, r),
    move: (i, x, y, r) => m.guardMove(i, x, y, r),
    remove: (i) => m.guardRemove(i),
    undo: () => m.guardBack(),
    canUndo: () => m.guardCanUndo,
    redo: () => m.guardRedo(),
    canRedo: () => m.guardCanRedo,
    once: () => false,
    thumb: (k) => guardPiece(k, guardDef[k].w, guardDef[k].h),
    status: () => {
      // The next wave and what it brings (1.21.0).
      const n = m.s.guard.wave,
        count = new Map<string, number>()
      for (const q of waveOf(n)) count.set(q.k, (count.get(q.k) || 0) + 1)
      const list = [...count].map(([k, c]) => t('ui.guard.mixitem', { name: t(pestDefs[k as keyof typeof pestDefs].key), n: c })).join(' ')
      return t('ui.guard.sum', { n, c: m.s.guard.cleared }) + ' · ' + t('ui.guard.mix', { n, list })
    },
    selText: (i) => {
      const b = m.s.guard.d.find((q) => q.i === i)
      if (!b) return ''
      const d = guardDef[b.k]
      let text = t('ui.guard.sel', { name: t(d.key), lv: b.lv })
      if (d.catches) text += ' · ' + t('ui.guard.catches', { n: catchesOf(d, b.lv) })
      // The goods its next level wants, and how many the supply shed holds.
      if (b.lv < MAXLV) {
        const c = upCost(d, b.lv + 1)
        if (c.n) text += ' · ' + t('ui.guard.shed', { item: t(goods[c.item]), have: m.shedHas(c.item), need: c.n })
      }
      return text
    },
    refund: (i) => {
      const b = m.s.guard.d.find((q) => q.i === i)
      return b ? m.guardRefund(b) : 0
    },
    upgrade: {
      label: (i) => {
        const b = m.s.guard.d.find((q) => q.i === i)
        if (!b || b.lv >= MAXLV) return t('ui.build.upmax')
        const c = upCost(guardDef[b.k], b.lv + 1)
        return c.n ? t('ui.build.upgoods', { n: b.lv + 1, cash: fmt(c.cash), item: t(goods[c.item]), k: c.n }) : t('ui.build.up', { n: b.lv + 1, cash: fmt(c.cash) })
      },
      why: (i) => m.guardUpWhy(i),
      run: (i) => m.guardUpgrade(i),
      whyText: (i) => {
        const why = m.guardUpWhy(i)
        const b = m.s.guard.d.find((q) => q.i === i)
        if (why === 'goods' && b) {
          const c = upCost(guardDef[b.k], b.lv + 1)
          return t('ui.build.why.goods', { item: t(goods[c.item]), have: m.shedHas(c.item), need: c.n })
        }
        return t('ui.build.why.' + why)
      },
    },
  }
  const board = () => (m.s.region === GUARD ? guardBoard : townBoard)
  const cell = (x: number, y: number) => y * board().cols + x
  const cellXY = (c: number): [number, number] => [c % board().cols, Math.floor(c / board().cols)]
  const size = (d: Def, r: number) => fit(d, r)
  // Buildings (not decorations) no road joins to the square.
  const unlinked = () => m.s.town.b.filter((b) => !townDef[b.k].deco && !m.townHasRoad(b))
  const st = {
    on: false,
    mode: 'browse' as Mode,
    tool: 'draw' as Tool,
    sel: -1, // selected building
    road: -1, // selected road cell
    plan: null as RoadPlan | null, // 自动连路 waiting for ✓
    planBack: 'road' as Mode,
    drag: null as null | { kind: 'ghost' | 'pan'; ox: number; oy: number; sx: number; sy: number; fx: number; fy: number; gx: number; gy: number },
    finger: -1,
    moved: false,
    down: 0,
  }
  // Fingers on the map (client pixels), and what they are doing together.
  const touches = new Map<number, { x: number; y: number }>()
  let gesture: 'none' | 'one' | 'two' | 'spent' = 'none'
  let pinch: { d0: number; z0: number; wx: number; wy: number } | null = null
  let draft: Draft | null = null
  let tickAt = 0
  let last = { x: 0, y: 0 } // the moving finger (client pixels), for scrolling at the edge
  const $ = (id: string) => document.getElementById(id)!
  const el = (tag: string, id: string, cls = '') => {
    const e = document.createElement(tag)
    if (id) e.id = id
    if (cls) e.className = cls
    return e
  }
  const btn = el('button', 'build') as HTMLButtonElement
  btn.hidden = true
  $('actions').prepend(btn)
  const bar = el('div', 'buildbar')
  bar.hidden = true
  const info = el('div', 'binfo', 'binfo'),
    acts = el('div', '', 'bacts'),
    cards = el('div', '', 'bcards')
  bar.append(info, acts, cards)
  $('hud').append(bar)
  // Taps on the bar never reach the map underneath.
  bar.addEventListener('pointerdown', (e) => e.stopPropagation())
  // ＋ / － on the right, and the price of a road stroke by the finger (1.22.0).
  const zoomBox = el('div', 'bzoom')
  zoomBox.hidden = true
  const zin = el('button', 'zoomin') as HTMLButtonElement,
    zout = el('button', 'zoomout') as HTMLButtonElement
  zin.textContent = '＋'
  zout.textContent = '－'
  zin.onclick = () => zoomBy(1.25)
  zout.onclick = () => zoomBy(0.8)
  zoomBox.append(zin, zout)
  zoomBox.addEventListener('pointerdown', (e) => e.stopPropagation())
  $('hud').append(zoomBox)
  const tip = el('div', 'roadtip')
  tip.hidden = true
  $('hud').append(tip)
  const thumbs = new Map<string, string>()
  const thumb = (k: string) => {
    if (!thumbs.has(k)) thumbs.set(k, board().thumb(k).toDataURL())
    return thumbs.get(k)!
  }
  const scene = () => dep.scene()
  // The middle of the view, in cells.
  const centre = () => {
    const sc = scene()
    return sc ? { x: Math.round(sc.cx / X), y: Math.round(sc.cy / Y) } : { x: Math.round(m.s.player.x), y: 9 }
  }
  const area = () => board().area()
  function open() {
    if (m.s.region !== TOWN && m.s.region !== GUARD) return
    st.on = true
    st.mode = 'browse'
    const sc = scene()
    if (sc) {
      sc.buildOn = true
      sc.buildFocus = { x: Math.max(8, Math.min(m.s.player.x, area() - 4)), y: NaN }
    }
    dep.sound('pick')
    render()
  }
  function close() {
    dropDraft()
    st.on = false
    st.sel = st.road = -1
    st.plan = null
    st.mode = 'browse'
    const sc = scene()
    if (sc) {
      sc.buildOn = false
      sc.roadMode = false
      sc.ghost = null
      sc.roadDraft = null
      sc.selB = sc.selRoad = -1
      sc.buildZoom = 1
    }
    render()
  }
  // Start placing a new building of kind k (or pick up building `moving` to move it). 小路 is the road tool.
  function pick(k: string, moving = -1) {
    const sc = scene()
    if (!sc) return
    if (k === 'road') {
      roadMode()
      return
    }
    leaveRoad()
    const B = board()
    const d = B.def(k)
    const b = B.items().find((q) => q.i === moving)
    const c = centre()
    const [w, h] = size(d, b?.r || 0)
    const x = b ? b.x : Math.max(B.x0, Math.min(area() - w + 1, c.x - Math.floor(w / 2))),
      y = b ? b.y : Math.max(B.row0, Math.min(B.row1 - h, c.y - Math.floor(h / 2)))
    sc.ghost = { k, x, y, r: b?.r || 0, ok: false, cells: [], moving }
    st.mode = 'place'
    st.sel = moving
    sc.selB = -1
    check()
    dep.sound('pick')
    render()
  }
  // The road tool: stays on until 退出 (or another card).
  function roadMode() {
    const sc = scene()
    if (!sc || m.s.region !== TOWN) return
    sc.ghost = null
    sc.selB = sc.selRoad = -1
    st.sel = st.road = -1
    st.mode = 'road'
    sc.roadMode = true
    dep.sound('pick')
    render()
  }
  function leaveRoad() {
    dropDraft()
    st.plan = null
    const sc = scene()
    if (sc) {
      sc.roadMode = false
      sc.roadDraft = null
    }
    if (st.mode === 'road') st.mode = 'browse'
  }
  function setTool(k: Tool) {
    st.tool = k
    dep.sound('put')
    render()
  }
  // Whether the ghost fits where it is.
  function check() {
    const g = scene()?.ghost
    if (!g) return ''
    const B = board()
    let why = B.can(g.k, g.x, g.y, g.r, g.moving)
    if (!why && g.moving < 0 && m.s.cash < B.def(g.k).cost) why = 'cash'
    g.ok = !why
    return why
  }
  function confirm() {
    const sc = scene(),
      g = sc?.ghost
    if (!sc || !g) return
    const why = check()
    if (why) {
      dep.toast('ui.build.why.' + why)
      dep.sound('sad')
      return
    }
    const B = board()
    const ok = g.moving >= 0 ? B.move(g.moving, g.x, g.y, g.r) : B.build(g.k, g.x, g.y, g.r)
    if (!ok) return
    dep.sound('build')
    // Keep placing the same kind next to it: the ghost stays, a step further on.
    if (g.moving >= 0) {
      sc.ghost = null
      st.mode = 'browse'
    } else {
      const [w] = size(B.def(g.k), g.r)
      g.x = Math.min(area() - w + 1, g.x + w)
      check()
    }
    st.sel = -1
    dep.changed()
    render()
  }
  function upgrade(i: number) {
    const B = board()
    if (!B.upgrade) return
    if (B.upgrade.why(i)) {
      dep.toast2(B.upgrade.whyText(i))
      dep.sound('sad')
      return
    }
    if (!B.upgrade.run(i)) return
    dep.sound('tier')
    dep.changed()
    render()
  }
  function cancel() {
    const sc = scene()
    if (sc) {
      sc.ghost = null
      sc.selB = sc.selRoad = -1
    }
    st.mode = 'browse'
    st.sel = st.road = -1
    render()
  }
  function turn() {
    const sc = scene()
    const g = sc?.ghost
    const B = board()
    if (g) {
      const d = B.def(g.k)
      g.r = d.turn ? (g.r + 1) % 4 : g.r === 2 ? 0 : 2
      check()
    } else if (st.sel >= 0) {
      const b = B.items().find((q) => q.i === st.sel)
      if (!b) return
      const d = B.def(b.k)
      const r = d.turn ? (b.r + 1) % 4 : b.r === 2 ? 0 : 2
      if (!B.move(b.i, b.x, b.y, r)) {
        dep.toast('ui.build.why.' + (B.can(b.k, b.x, b.y, r, b.i) || 'taken'))
        dep.sound('sad')
        return
      }
      dep.changed()
    }
    dep.sound('put')
    render()
  }
  // Select the next defense that can still go up a level (ones that can afford it now first) and bring
  // it into view: the bar then shows its ⬆ button.
  let upTurn = 0
  function nextUpgrade() {
    const B = board(),
      sc = scene()
    if (!B.upgrade || !sc) return
    const all = B.items().filter((b) => B.upgrade!.why(b.i) !== 'max')
    const ready = all.filter((b) => !B.upgrade!.why(b.i))
    const list = ready.length ? ready : all
    if (!list.length) return
    const b = list[upTurn++ % list.length]
    const [w, h] = size(B.def(b.k), b.r)
    sc.buildFocus = { x: clamp(b.x + w / 2, 4, B.cols - 4), y: b.y + h / 2 }
    sc.selB = st.sel = b.i
    sc.selRoad = st.road = -1
    st.mode = 'edit'
    dep.sound('pick')
    render()
  }
  function remove() {
    const B = board()
    if (st.road >= 0 && B.road) {
      B.road.remove(st.road)
    } else if (st.sel >= 0) {
      B.remove(st.sel)
    }
    dep.sound('cash')
    dep.changed()
    cancel()
  }
  function undo() {
    if (!board().undo()) {
      dep.toast('ui.build.noundo')
      return
    }
    afterHistory()
  }
  function redo() {
    if (!board().redo()) {
      dep.toast('ui.build.noredo')
      return
    }
    afterHistory()
  }
  function afterHistory() {
    const sc = scene()
    if (sc) {
      sc.ghost = null
      // (Nothing stays highlighted on the map once the bar is back to the cards.)
      sc.selB = sc.selRoad = -1
    }
    // (The road tool stays on: undo is part of drawing roads.)
    if (st.mode !== 'road') st.mode = 'browse'
    st.sel = st.road = -1
    dep.sound('put')
    dep.changed()
    render()
  }
  // ---- Zoom (pinch, or ＋ / －) ---------------------------------------------------------------------
  function zoomBy(k: number) {
    const sc = scene()
    if (!sc) return
    sc.buildZoom = clamp(sc.buildZoom * k, ZOOM_MIN, ZOOM_MAX)
    dep.sound('put')
  }
  // ---- 自动连路 -------------------------------------------------------------------------------------
  function autoPlan(ids?: number[]) {
    const sc = scene()
    if (!sc || m.s.region !== TOWN) return
    const plan = m.townPlan(ids)
    if (!plan.cells.length) {
      dep.toast(plan.fail.length ? 'ui.road.nofit' : 'ui.road.allok')
      dep.sound(plan.fail.length ? 'sad' : 'put')
      return
    }
    dropDraft()
    st.planBack = st.mode === 'edit' ? 'browse' : st.mode
    st.plan = plan
    st.mode = 'road'
    sc.roadMode = true
    sc.selB = -1
    sc.roadDraft = { cells: plan.cells, state: new Map(plan.cells.map((c) => [c, 'new'])), erase: false, plan: true, born: new Map(plan.cells.map((c, k) => [c, sc.seconds + k * 0.02])) }
    dep.sound('pick')
    render()
  }
  function confirmPlan() {
    const plan = st.plan,
      sc = scene()
    if (!plan || !sc) return
    const cost = plan.cells.length * townDef.road.cost
    if (m.s.cash < cost) {
      dep.toast('ui.build.why.cash')
      dep.sound('sad')
      return
    }
    const n = m.townRoad(plan.cells)
    st.plan = null
    sc.roadDraft = null
    st.mode = st.planBack
    sc.roadMode = st.mode === 'road'
    if (n) {
      sc.popRoads(plan.cells)
    }
    dep.changed()
    render()
  }
  function cancelPlan() {
    const sc = scene()
    st.plan = null
    if (sc) sc.roadDraft = null
    st.mode = st.planBack
    if (sc) sc.roadMode = st.mode === 'road'
    render()
  }
  // ---- The road stroke under the finger ------------------------------------------------------------
  // What a cell of the stroke is: already road (or the square), new road, or a place road cannot go;
  // for the eraser, road to take up.
  function cellState(c: number, occ: Map<number, number>) {
    const t = m.s.town
    const has = occ.get(c) === -1 || isSquare(c)
    if (st.tool === 'erase') return occ.get(c) === -1 ? 'del' : 'skip'
    if (has) return 'have'
    return townWhy(t, 'road', c % COLS, Math.floor(c / COLS), 0, -1, occ) ? 'bad' : 'new'
  }
  const inGrid = (x: number, y: number): [number, number] => [clamp(x, 1, COLS - 2), clamp(y, ROW0, ROW1 - 1)]
  function startDraft(p: { x: number; y: number }) {
    const sc = scene()!
    const [x, y] = inGrid(Math.floor(p.x), Math.floor(p.y))
    draft = { cells: [], set: new Set(), path: [], start: [x, y], last: { x: clamp(p.x, 1, COLS - 1.01), y: clamp(p.y, ROW0, ROW1 - 0.01) }, axis: '', occ: occupancy(m.s.town) }
    sc.roadDraft = { cells: draft.cells, state: new Map(), erase: st.tool === 'erase', plan: false, born: new Map() }
    addCell(cell(x, y))
  }
  // A cell joins the stroke: it pops up with a soft tick (higher along the stroke).
  function addCell(c: number) {
    const d = draft!,
      sc = scene()!
    const view = sc.roadDraft!
    d.path.push(c)
    if (d.set.has(c)) return
    d.set.add(c)
    d.cells.push(c)
    const state = cellState(c, d.occ)
    view.state.set(c, state)
    if (state === 'new' || state === 'del') {
      view.born.set(c, sc.seconds)
      const now = performance.now()
      if (now - tickAt > 30) {
        tickAt = now
        const n = d.cells.filter((q) => view.state.get(q) === state).length
        dep.sound(state === 'del' ? 'erase' : 'tile', Math.min(14, n) * 0.5)
      }
    }
  }
  // Retracing: going back over the last cell takes it out again.
  function backCell() {
    const d = draft!,
      view = scene()!.roadDraft!
    const gone = d.path.pop()!
    if (gone === undefined || d.path.includes(gone)) return
    d.set.delete(gone)
    const k = d.cells.lastIndexOf(gone)
    if (k >= 0) d.cells.splice(k, 1)
    view.state.delete(gone)
    view.born.delete(gone)
  }
  function extendDraft(p: { x: number; y: number }) {
    const d = draft
    if (!d) return
    const q = { x: clamp(p.x, 1, COLS - 1.01), y: clamp(p.y, ROW0, ROW1 - 0.01) }
    if (st.tool === 'line') {
      // 直线: from where the finger pressed to the cell under it, straight or with one corner.
      const [sx, sy] = d.start
      const [ex, ey] = inGrid(Math.floor(q.x), Math.floor(q.y))
      if (ex === sx && ey === sy) d.axis = ''
      else if (!d.axis) d.axis = Math.abs(ex - sx) >= Math.abs(ey - sy) ? 'x' : 'y'
      const want = lineCells(sx, sy, ex, ey, d.axis || 'x').map(([x, y]) => cell(x, y))
      const keep = new Set(want)
      const view = scene()!.roadDraft!
      for (const c of [...d.cells]) if (!keep.has(c)) {
        d.set.delete(c)
        view.state.delete(c)
        view.born.delete(c)
      }
      d.cells.splice(0, d.cells.length, ...d.cells.filter((c) => keep.has(c)))
      d.path = d.cells.slice()
      for (const c of want) if (!d.set.has(c)) addCell(c)
      // (In the order of the road, start to end, for the price of each cell.)
      d.cells.sort((a, b) => want.indexOf(a) - want.indexOf(b))
      d.last = q
      return
    }
    // 画路 and 橡皮: every cell the finger passed over since the last sample.
    for (const [x, y] of cellsAlong(d.last.x, d.last.y, q.x, q.y).slice(1)) {
      const c = cell(...inGrid(x, y))
      const n = d.path.length
      if (n && d.path[n - 1] === c) continue
      if (n >= 2 && d.path[n - 2] === c && st.tool === 'draw') backCell()
      else addCell(c)
    }
    d.last = q
  }
  function dropDraft() {
    draft = null
    const sc = scene()
    if (sc && !st.plan) sc.roadDraft = null
    tip.hidden = true
  }
  // Lifting the finger lays the stroke (or takes up what the eraser went over): one action, one undo.
  function commitDraft() {
    const d = draft,
      sc = scene()
    const view = sc?.roadDraft
    dropDraft()
    if (!d || !sc || !view) return
    if (st.tool === 'erase') {
      const gone = d.cells.filter((c) => view.state.get(c) === 'del')
      if (!gone.length) return
      m.townUnroads(gone)
    } else {
      const fresh = d.cells.filter((c) => view.state.get(c) === 'new')
      if (!fresh.length) {
        const bad = d.cells.find((c) => view.state.get(c) === 'bad')
        if (bad !== undefined) {
          dep.toast('ui.build.why.' + (townWhy(m.s.town, 'road', bad % COLS, Math.floor(bad / COLS), 0) || 'taken'))
          dep.sound('sad')
        }
        return
      }
      const n = m.townRoad(fresh)
      if (!n) {
        dep.toast('ui.build.why.cash')
        dep.sound('sad')
        return
      }
      sc.popRoads(fresh.slice(0, n))
      if (n < fresh.length) dep.toast('ui.road.short', { n })
    }
    dep.changed()
    render()
  }
  // The price of the stroke so far, by the finger and on the info line (and whether it is a problem).
  function draftText(): [string, boolean] {
    const view = scene()?.roadDraft
    if (!view) return ['', false]
    const cost = townDef.road.cost
    if (view.erase) {
      const n = view.cells.filter((c) => view.state.get(c) === 'del').length
      return [n ? t('ui.road.erase', { n, cash: fmt(Math.round(cost * 0.8) * n) }) : t('ui.road.erasenone'), false]
    }
    const n = view.cells.filter((c) => view.state.get(c) === 'new').length
    const bad = view.cells.filter((c) => view.state.get(c) === 'bad').length
    if (!n) return bad ? [t('ui.road.blocked'), true] : [t('ui.road.free'), false]
    const poor = Math.floor(m.s.cash / cost) < n
    let text = poor ? t('ui.road.poor', { n, cash: fmt(n * cost), lack: fmt(n * cost - m.s.cash) }) : t('ui.road.cost', { n, cash: fmt(n * cost) })
    if (bad) text += ' · ' + t('ui.road.some', { n: bad })
    return [text, poor]
  }
  // ---- The bar --------------------------------------------------------------------------------------
  const button = (parent: HTMLElement, id: string, label: string, fn: () => void, cls = '') => {
    const b = el('button', id, cls) as HTMLButtonElement
    b.textContent = label
    b.onclick = fn
    parent.append(b)
    return b
  }
  let shown = '',
    lastHere = false,
    lastRegion = -1
  // Redraw the bar when what it shows changes.
  function render() {
    const s = m.s
    const here = s.region === TOWN || s.region === GUARD
    if (here !== lastHere || s.region !== lastRegion) {
      // (A different scene: its own cards.)
      if (st.on && s.region !== lastRegion) close()
      thumbs.clear()
      shown = ''
      lastHere = here
      lastRegion = s.region
    }
    btn.hidden = !here || st.on
    bar.hidden = !st.on
    zoomBox.hidden = !st.on
    // (While building, the top hint steps aside so the whole buildable land shows.)
    document.getElementById('shell')?.classList.toggle('building', st.on)
    const sc = scene()
    if (sc) sc.buildBar = st.on ? bar.offsetHeight * dep.ratio() : 0
    if (!st.on) return
    const g = sc?.ghost
    const B = board()
    // (Only what the bar shows: redrawing it as coins tick up would swap a button out from under a finger
    // between touching it and letting go, 1.21.0.)
    const up = st.mode === 'edit' && B.upgrade && st.sel >= 0 ? B.upgrade.why(st.sel) + B.upgrade.label(st.sel) : ''
    const price = g && g.moving < 0 ? B.def(g.k).cost : 0
    const linkSel = st.mode === 'edit' && s.region === TOWN && st.sel >= 0 && unlinked().some((b) => b.i === st.sel)
    const upsKey = s.region === GUARD && st.mode === 'browse' && B.upgrade ? B.items().map((b) => B.upgrade!.why(b.i)).join(',') : ''
    const key = [upsKey, s.region, st.mode, st.tool, st.plan?.cells.length ?? -1, st.sel, st.road, g?.k, g?.moving, price, B.lv(), B.canUndo(), B.canRedo(), linkSel, st.mode === 'edit' ? B.selText(st.sel) + up : ''].join('|')
    if (key === shown) return
    shown = key
    acts.replaceChildren()
    bar.classList.toggle('roadbar', st.mode === 'road')
    cards.hidden = st.mode === 'road'
    if (st.mode === 'road' && st.plan) {
      const cost = st.plan.cells.length * townDef.road.cost
      button(acts, 'bplan', '✓ ' + t('ui.road.lay', { cash: fmt(cost) }), confirmPlan, 'primary big')
      button(acts, 'bcancel', '✕ ' + t('ui.build.cancel'), cancelPlan)
    } else if (st.mode === 'road') {
      // The road tools, the history and the way out: big buttons.
      const tools = el('div', '', 'rtools')
      for (const [k, id, icon] of [
        ['draw', 'rdraw', '✏️'],
        ['line', 'rline', '📐'],
        ['erase', 'rerase', '🧽'],
      ] as [Tool, string, string][]) {
        const b = button(tools, id, icon + ' ' + t('ui.road.tool.' + k), () => setTool(k), st.tool === k ? 'on' : '')
        b.setAttribute('aria-pressed', String(st.tool === k))
      }
      acts.append(tools)
      button(acts, 'rauto', '🔗 ' + t('ui.road.auto'), () => autoPlan(), unlinked().length ? 'primary' : '')
      const u = button(acts, 'bundo', '↶ ' + t('ui.build.undo'), undo, 'big')
      u.disabled = !B.canUndo()
      const r = button(acts, 'bredo', '↷ ' + t('ui.build.redo'), redo, 'big')
      r.disabled = !B.canRedo()
      // (退出铺路 goes back to the cards, where 完成 is: one way out, and the bar stays one row.)
      button(acts, 'rexit', '✕ ' + t('ui.road.exit'), () => {
        leaveRoad()
        dep.sound('put')
        render()
      }, 'done')
      return
    } else if (st.mode === 'place' && g) {
      // (Its price on ✓, 1.22.0.)
      button(acts, 'bok', '✓ ' + t(g.moving >= 0 ? 'ui.build.here' : 'ui.build.ok') + (g.moving < 0 ? ' · ' + fmt(price) : ''), confirm, 'primary big')
      if (B.def(g.k).turn !== undefined && (B.def(g.k).turn || s.region === TOWN)) button(acts, 'brot', '⟳ ' + t('ui.build.turn'), turn)
      button(acts, 'bcancel', '✕ ' + t('ui.build.cancel'), cancel)
    } else if (st.mode === 'edit') {
      const b = B.items().find((q) => q.i === st.sel)
      if (b) {
        button(acts, 'bmove', '✥ ' + t('ui.build.move'), () => pick(b.k, b.i), 'primary')
        if (B.def(b.k).turn || s.region === TOWN) button(acts, 'brot', '⟳ ' + t('ui.build.turn'), turn)
        // (A building no road reaches: 自动连路 for it, 1.22.0.)
        if (linkSel) button(acts, 'bauto', '🔗 ' + t('ui.road.auto'), () => autoPlan([b.i]), 'primary')
      }
      const refund = b && B.refund ? B.refund(b.i) : Math.round((b ? B.def(b.k).cost : townDef.road.cost) * 0.8)
      // (A defense goes up a level here: coins and goods from the supply shed, 1.21.0.)
      if (b && B.upgrade) {
        const up = B.upgrade
        const u = button(acts, 'bup', '⬆ ' + up.label(b.i), () => upgrade(b.i), up.why(b.i) ? '' : 'primary')
        u.disabled = up.why(b.i) === 'max'
      }
      button(acts, 'bdel', '🗑 ' + t('ui.build.del', { n: fmt(refund) }), remove, 'warn')
      button(acts, 'bcancel', '✕ ' + t('ui.build.cancel'), cancel)
    }
    // (守护田园, 1.22.1: an entry for upgrading in the bar itself. Each tap picks the next placed defense
    // that can go up a level, so its upgrade button shows without knowing to tap it on the map.)
    if (st.mode === 'browse' && B.upgrade && s.region === GUARD) {
      const ups = B.items().filter((b) => B.upgrade!.why(b.i) !== 'max')
      if (ups.length) button(acts, 'bups', '⬆ ' + t('ui.guard.upall', { n: ups.length }), nextUpgrade, ups.some((b) => !B.upgrade!.why(b.i)) ? 'primary' : '')
    }
    const u = button(acts, 'bundo', '↶ ' + t('ui.build.undo'), undo)
    u.disabled = !B.canUndo()
    const r = button(acts, 'bredo', '↷ ' + t('ui.build.redo'), redo)
    r.disabled = !B.canRedo()
    button(acts, 'bdone', t('ui.build.done'), close, 'done')
    cards.replaceChildren()
    for (const d of B.defs) {
      const c = el('button', 'bk-' + d.k, 'bcard') as HTMLButtonElement
      const i = new Image()
      i.src = thumb(d.k)
      i.alt = ''
      i.draggable = false
      const name = el('b', '')
      name.textContent = t(d.key)
      const price = el('small', '')
      const once = B.once(d.k)
      price.textContent = d.lv > B.lv() ? t('ui.build.lv', { n: d.lv }) : once ? t('ui.build.built') : fmt(d.cost) + (d.k === 'road' ? t('ui.build.each') : '')
      c.append(i, name, price)
      c.disabled = d.lv > B.lv() || !!once
      c.classList.toggle('on', g?.k === d.k && g.moving < 0)
      c.onclick = () => pick(d.k)
      cards.append(c)
    }
  }
  // The info line: what is selected, the stroke's price, or the scene's numbers.
  function status() {
    if (!st.on) return
    const sc = scene()
    const g = sc?.ghost,
      B = board()
    let text = B.status()
    if (st.mode === 'road') {
      if (st.plan) {
        const p = st.plan
        text = t('ui.road.plan', { n: p.cells.length, cash: fmt(p.cells.length * townDef.road.cost), k: p.joins.length })
        if (p.fail.length) text += ' · ' + t('ui.road.planfail', { n: p.fail.length })
      } else if (sc?.roadDraft) text = draftText()[0]
      else {
        text = t('ui.road.hint.' + st.tool)
        const loose = unlinked().length
        if (loose) text += ' · ' + t('ui.road.loose', { n: loose })
      }
    } else if (g) {
      const why = check()
      text = why ? t('ui.build.why.' + why) : t('ui.build.drag')
    } else if (st.mode === 'edit') text = B.selText(st.sel)
    if (info.textContent !== text) info.textContent = text
    // (The price by the finger while a stroke is drawn.)
    if (draft && sc?.roadDraft) {
      const [text, bad] = draftText()
      if (tip.textContent !== text) tip.textContent = text
      tip.classList.toggle('bad', bad)
      tip.classList.toggle('erase', sc.roadDraft.erase)
    }
  }
  // ---- Pointers ------------------------------------------------------------------------------------
  const surface = () => $('play')
  const worldAt = (cx: number, cy: number) => {
    const r = surface().getBoundingClientRect()
    const k = dep.ratio()
    return scene()!.atPoint((cx - r.left) * k, (cy - r.top) * k)
  }
  function onGhost(p: { x: number; y: number }) {
    const g = scene()?.ghost
    if (!g) return false
    const [w, h] = size(board().def(g.k), g.r)
    // The footprint and a cell around it, the building above it and the handle all grab it (big targets
    // for a finger).
    const hd = scene()!.handleCell()
    if (hd && Math.abs(p.x - hd.x) <= 1.1 && Math.abs(p.y - hd.y) <= 1.2) return true
    return p.x >= g.x - 1 && p.x <= g.x + w + 1 && p.y >= g.y - 5.2 && p.y <= g.y + h + 1
  }
  function placeTip(x: number, y: number) {
    const r = surface().getBoundingClientRect()
    tip.hidden = false
    tip.style.left = clamp(x - r.left, 70, r.width - 70) + 'px'
    tip.style.top = Math.max(10, y - r.top - 96) + 'px'
  }
  function down(e: PointerEvent) {
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (touches.size >= 2) {
      startPinch()
      return
    }
    if (gesture === 'spent') return
    gesture = 'one'
    st.finger = e.pointerId
    st.moved = false
    st.down = performance.now()
    const p = worldAt(e.clientX, e.clientY)
    const sc = scene()!
    if (isNaN(sc.buildFocus?.y ?? NaN)) sc.buildFocus = { x: sc.cx / X, y: sc.cy / Y }
    const f = sc.buildFocus!
    // The road tool: one finger draws (no dead zone: the first cell is the one under the finger).
    if (st.mode === 'road' && !st.plan) {
      startDraft(p)
      placeTip(e.clientX, e.clientY)
      return
    }
    const g = sc.ghost
    last = { x: e.clientX, y: e.clientY }
    if (st.mode === 'place' && g && onGhost(p)) st.drag = { kind: 'ghost', ox: p.x - g.x, oy: p.y - g.y, sx: e.clientX, sy: e.clientY, fx: f.x, fy: f.y, gx: g.x, gy: g.y }
    else st.drag = { kind: 'pan', ox: 0, oy: 0, sx: e.clientX, sy: e.clientY, fx: f.x, fy: f.y, gx: 0, gy: 0 }
  }
  function move(e: PointerEvent) {
    if (!touches.has(e.pointerId)) return
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (gesture === 'two') {
      pinchMove()
      return
    }
    if (gesture !== 'one' || e.pointerId !== st.finger) return
    const sc = scene()!
    last = { x: e.clientX, y: e.clientY }
    const p = worldAt(e.clientX, e.clientY)
    if (draft) {
      st.moved = true
      extendDraft(p)
      placeTip(e.clientX, e.clientY)
      return
    }
    const d = st.drag
    if (!d) return
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) st.moved = true
    if (!st.moved) return
    if (d.kind === 'pan') {
      // One finger pans the view 1:1 with the finger (both ways).
      const k = dep.ratio() / sc.zoom
      sc.buildFocus = { x: d.fx - ((e.clientX - d.sx) * k) / X, y: d.fy - ((e.clientY - d.sy) * k) / Y }
      sc.buildDirect = true
      return
    }
    dragGhost(p)
  }
  function dragGhost(p: { x: number; y: number }) {
    const sc = scene()!,
      d = st.drag!
    const g = sc.ghost!
    const B = board()
    const [w, h] = size(B.def(g.k), g.r)
    g.x = Math.max(B.x0, Math.min(B.cols - 1 - w, Math.round(p.x - d.ox)))
    g.y = Math.max(B.row0, Math.min(B.row1 - h, Math.round(p.y - d.oy)))
    check()
  }
  // Every frame: with a finger dragging a ghost or drawing a road near the left or right edge, the view
  // moves on at a steady pace, and what is under the finger follows (1.22.0: by time, not by touch event).
  function tick(dt: number) {
    if (!st.on || gesture !== 'one' || !st.moved) return
    const ghost = st.drag?.kind === 'ghost'
    if (!draft && !ghost) return
    const sc = scene()
    if (!sc?.buildFocus) return
    const r = surface().getBoundingClientRect()
    const edge = last.x - r.left < 56 ? -1 : r.right - last.x < 56 ? 1 : 0
    if (!edge) return
    sc.buildFocus = { x: clamp(sc.buildFocus.x + edge * 8 * dt, 4, board().cols - 4), y: sc.buildFocus.y }
    const p = worldAt(last.x, last.y)
    if (draft) extendDraft(p)
    else dragGhost(p)
  }
  function up(e: PointerEvent) {
    if (!touches.has(e.pointerId)) return
    touches.delete(e.pointerId)
    if (gesture === 'two' || gesture === 'spent') {
      // (After two fingers, nothing happens until all of them are off the glass.)
      gesture = touches.size ? 'spent' : 'none'
      if (!touches.size) {
        const sc = scene()
        if (sc) sc.buildDirect = false
        pinch = null
      }
      return
    }
    if (e.pointerId !== st.finger) return
    st.finger = -1
    gesture = 'none'
    const sc = scene()!
    sc.buildDirect = false
    if (draft) {
      commitDraft()
      return
    }
    const tap = !st.moved && performance.now() - st.down < 450
    st.drag = null
    if (!tap) {
      render()
      return
    }
    const p = worldAt(e.clientX, e.clientY)
    if (st.mode === 'road') return
    if (st.mode === 'place' && sc.ghost) {
      // A tap puts the ghost there (it still waits for ✓).
      const g = sc.ghost
      const B = board()
      const [w, h] = size(B.def(g.k), g.r)
      g.x = Math.max(B.x0, Math.min(B.cols - 1 - w, Math.floor(p.x - w / 2 + 0.5)))
      g.y = Math.max(B.row0, Math.min(B.row1 - h, Math.floor(p.y - h / 2 + 0.5)))
      check()
      return
    }
    // Select what was tapped: a building (its footprint or the house above it), else a road cell.
    const B = board()
    const hit = [...B.items()].reverse().find((b) => {
      const [w, h] = size(B.def(b.k), b.r)
      return p.x >= b.x - 0.2 && p.x <= b.x + w + 0.2 && p.y >= b.y - 2.5 && p.y <= b.y + h + 0.2
    })
    const c = cell(Math.floor(p.x), Math.floor(p.y))
    sc.selB = hit ? hit.i : -1
    sc.selRoad = !hit && B.road?.has(c) ? c : -1
    st.sel = sc.selB
    st.road = sc.selRoad
    st.mode = hit || sc.selRoad >= 0 ? 'edit' : 'browse'
    if (hit || sc.selRoad >= 0) dep.sound('pick')
    render()
  }
  // A second finger: whatever the first one was doing is let go of (a stroke is dropped, a ghost goes back
  // where it was), and two fingers pan and pinch-zoom the view.
  function startPinch() {
    const sc = scene()
    if (!sc) return
    if (draft) dropDraft()
    if (st.drag?.kind === 'ghost' && sc.ghost) {
      sc.ghost.x = st.drag.gx
      sc.ghost.y = st.drag.gy
      check()
    }
    st.drag = null
    st.finger = -1
    gesture = 'two'
    const [a, b] = [...touches.values()]
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const w = worldAt(mid.x, mid.y)
    pinch = { d0: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), z0: sc.buildZoom, wx: w.x, wy: w.y }
    sc.buildDirect = true
  }
  function pinchMove() {
    const sc = scene()
    if (!sc || !pinch || touches.size < 2) return
    const [a, b] = [...touches.values()]
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    const z = clamp((pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d0, ZOOM_MIN, ZOOM_MAX)
    sc.buildZoom = z
    // Keep the spot that was between the fingers between them.
    const r = surface().getBoundingClientRect()
    const k = dep.ratio()
    const zoom = sc.baseZoom() * z
    const [W, H] = sc.viewSize()
    sc.buildFocus = { x: (pinch.wx * X - ((mid.x - r.left) * k - W / 2) / zoom) / X, y: (pinch.wy * Y - ((mid.y - r.top) * k - H / 2) / zoom) / Y }
  }
  function cancelPointer(e?: PointerEvent) {
    if (e) touches.delete(e.pointerId)
    else touches.clear()
    if (draft) dropDraft()
    st.finger = -1
    st.drag = null
    gesture = touches.size ? 'spent' : 'none'
    const sc = scene()
    if (sc && !touches.size) sc.buildDirect = false
  }
  btn.onclick = open
  return {
    cancelPointer,
    get on() {
      return st.on
    },
    get mode() {
      return st.mode
    },
    get tool() {
      return st.tool
    },
    get plan() {
      return st.plan
    },
    get drawing() {
      return !!draft
    },
    // (For the tests: the fingers it is following and what they are doing.)
    get fingers() {
      return touches.size + ':' + gesture
    },
    open,
    close,
    pick,
    confirm,
    turn,
    remove,
    undo,
    redo,
    autoPlan,
    confirmPlan,
    setTool,
    zoomBy,
    down,
    move,
    up,
    tick,
    frame() {
      render()
      status()
    },
    label() {
      btn.replaceChildren(t('ui.buildmode'))
    },
  }
}
