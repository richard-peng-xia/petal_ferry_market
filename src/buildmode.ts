// Town build mode (1.18.0). A bar of building cards at the bottom of the screen: tap a card and a ghost
// of that building appears in the middle of the view. Drag the ghost (or the big handle above it) with
// one finger; it snaps to the grid, green where it fits and red where it does not. Only the ✓ button
// builds, and dragging anywhere else pans the view, so scrolling the map never places anything. For a
// road, dragging paints a stroke of road cells. Tap a building to select it: move it, turn it, or take
// it down (80 % back). ↶ takes back the last action.
// (1.20.0: the same build mode places 守护田园's defenses; each scene brings a "board" below.)
import type { Market } from './game'
import { t, X, fmt, goods } from './data'
import { TOWN, townDefs, townDef, ROW0, ROW1, COLS, AREA, LEVELS, JOYS } from './town'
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
  once: (k: string) => boolean
  thumb: (k: string) => HTMLCanvasElement
  status: () => string
  selText: (i: number) => string
  road?: { cost: number; can: (c: number) => string; lay: (cells: number[]) => number; has: (c: number) => boolean; remove: (c: number) => boolean }
  // (1.21.0) What selling gives back, and a defense's next level.
  refund?: (i: number) => number
  upgrade?: { label: (i: number) => string; why: (i: number) => string; run: (i: number) => boolean; whyText: (i: number) => string }
}
const fit = (d: Def, r: number): [number, number] => (d.turn && r % 2 ? [d.h, d.w] : [d.w, d.h])

type Deps = {
  m: Market
  scene: () => Island | undefined
  ratio: () => number
  toast: (key: string, v?: Record<string, string | number>) => void
  toast2: (text: string) => void // a message already in words
  sound: (key: string) => void
  changed: () => void
}
type Mode = 'browse' | 'place' | 'edit'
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
    once: (k) => !!townDef[k].shop && m.s.town.b.some((q) => q.k === k),
    thumb: (k) => (k === 'road' ? roadTile(15) : townBuilding(k, 0, townDef[k].w, townDef[k].h, false, 2)),
    status: () => {
      const s = m.s
      let text = t('ui.town.sum', { lv: s.town.lv, n: s.town.b.reduce((a, b) => a + b.n, 0), cap: s.town.b.reduce((a, b) => a + townDef[b.k].home, 0), joy: s.town.joy })
      // What the next level needs (1.19.0: residents and happiness).
      if (s.town.lv < LEVELS.length - 1) text += ' · ' + t('ui.town.next', { n: LEVELS[s.town.lv + 1], joy: JOYS[s.town.lv + 1] })
      return text
    },
    selText: (i) => {
      const b = m.s.town.b.find((q) => q.i === i)
      return b ? t(townDef[b.k].key) + (m.townHasRoad(b) ? '' : ' · ' + t('ui.noroad')) : t('tb.road')
    },
    road: {
      cost: townDef.road.cost,
      can: (c) => m.townCan('road', c % COLS, Math.floor(c / COLS), 0),
      lay: (cells) => m.townRoad(cells),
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
  const st = {
    on: false,
    mode: 'browse' as Mode,
    sel: -1, // selected building
    road: -1, // selected road cell
    drag: null as null | { kind: 'ghost' | 'pan'; ox: number; oy: number; sx: number; sy: number; fx: number; fy: number; last: number },
    finger: -1,
    moved: false,
    down: 0,
  }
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
  const thumbs = new Map<string, string>()
  const thumb = (k: string) => {
    if (!thumbs.has(k)) thumbs.set(k, board().thumb(k).toDataURL())
    return thumbs.get(k)!
  }
  const scene = () => dep.scene()
  // The middle of the view, in cells.
  const centre = () => {
    const sc = scene()
    const f = sc?.buildFocus || m.s.player
    return { x: Math.round(f.x), y: Math.round(f.y) }
  }
  const area = () => board().area()
  function open() {
    if (m.s.region !== TOWN && m.s.region !== GUARD) return
    st.on = true
    st.mode = 'browse'
    const sc = scene()
    if (sc) {
      sc.buildOn = true
      sc.buildFocus = { x: Math.max(8, Math.min(m.s.player.x, area() - 4)), y: 9 }
    }
    dep.sound('pick')
    render()
  }
  function close() {
    st.on = false
    st.sel = st.road = -1
    const sc = scene()
    if (sc) {
      sc.buildOn = false
      sc.ghost = null
      sc.selB = sc.selRoad = -1
    }
    render()
  }
  // Start placing a new building of kind k (or pick up building `moving` to move it).
  function pick(k: string, moving = -1) {
    const sc = scene()
    if (!sc) return
    const B = board()
    const d = B.def(k)
    const b = B.items().find((q) => q.i === moving)
    const c = centre()
    const [w, h] = size(d, b?.r || 0)
    const x = b ? b.x : Math.max(B.x0, Math.min(area() - w + 1, c.x - Math.floor(w / 2))),
      y = b ? b.y : Math.max(B.row0, Math.min(B.row1 - h, c.y - Math.floor(h / 2)))
    sc.ghost = { k, x, y, r: b?.r || 0, ok: false, cells: k === 'road' ? [cell(x, y)] : [], moving }
    st.mode = 'place'
    st.sel = moving
    sc.selB = -1
    check()
    dep.sound('pick')
    render()
  }
  // Whether the ghost fits where it is.
  function check() {
    const g = scene()?.ghost
    if (!g) return ''
    let why = ''
    const B = board()
    if (g.k === 'road' && B.road) {
      const free = g.cells.filter((c) => !B.road!.can(c))
      why = free.length ? '' : B.road.can(cell(g.x, g.y))
      if (!why && m.s.cash < B.road.cost * free.length) why = 'cash'
    } else {
      why = B.can(g.k, g.x, g.y, g.r, g.moving)
      if (!why && g.moving < 0 && m.s.cash < B.def(g.k).cost) why = 'cash'
    }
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
    let ok = false
    const B = board()
    if (g.k === 'road' && B.road) ok = B.road.lay(g.cells) > 0
    else if (g.moving >= 0) ok = B.move(g.moving, g.x, g.y, g.r)
    else ok = B.build(g.k, g.x, g.y, g.r)
    if (!ok) return
    dep.sound('build')
    // Keep placing the same kind next to it: the ghost stays, a step further on (roads start afresh).
    if (g.k === 'road' || g.moving >= 0) {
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
    const sc = scene()
    if (sc) {
      sc.ghost = null
      // (Nothing stays highlighted on the map once the bar is back to the cards.)
      sc.selB = sc.selRoad = -1
    }
    st.mode = 'browse'
    st.sel = st.road = -1
    dep.sound('put')
    dep.changed()
    render()
  }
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
    // (While building, the top hint steps aside so the whole buildable land shows.)
    document.getElementById('shell')?.classList.toggle('building', st.on)
    if (!st.on) return
    const g = scene()?.ghost
    const B = board()
    // (Only what the bar shows: redrawing it as coins tick up would swap a button out from under a finger
    // between touching it and letting go, 1.21.0.)
    const up = st.mode === 'edit' && B.upgrade && st.sel >= 0 ? B.upgrade.why(st.sel) + B.upgrade.label(st.sel) : ''
    const key = [s.region, st.mode, st.sel, st.road, g?.k, g?.moving, B.lv(), B.canUndo(), st.mode === 'edit' ? B.selText(st.sel) + up : ''].join('|')
    if (key === shown) return
    shown = key
    acts.replaceChildren()
    if (st.mode === 'place' && g) {
      button(acts, 'bok', '✓ ' + t(g.moving >= 0 ? 'ui.build.here' : 'ui.build.ok'), confirm, 'primary big')
      if (g.k !== 'road' && B.def(g.k).turn !== undefined && (B.def(g.k).turn || s.region === TOWN)) button(acts, 'brot', '⟳ ' + t('ui.build.turn'), turn)
      button(acts, 'bcancel', '✕ ' + t('ui.build.cancel'), cancel)
    } else if (st.mode === 'edit') {
      const b = B.items().find((q) => q.i === st.sel)
      if (b) {
        button(acts, 'bmove', '✥ ' + t('ui.build.move'), () => pick(b.k, b.i), 'primary')
        if (B.def(b.k).turn || s.region === TOWN) button(acts, 'brot', '⟳ ' + t('ui.build.turn'), turn)
      }
      const refund = b && B.refund ? B.refund(b.i) : Math.round((b ? B.def(b.k).cost : B.road?.cost || 0) * 0.8)
      // (A defense goes up a level here: coins and goods from the supply shed, 1.21.0.)
      if (b && B.upgrade) {
        const up = B.upgrade
        const u = button(acts, 'bup', '⬆ ' + up.label(b.i), () => upgrade(b.i), up.why(b.i) ? '' : 'primary')
        u.disabled = up.why(b.i) === 'max'
      }
      button(acts, 'bdel', '🗑 ' + t('ui.build.del', { n: fmt(refund) }), remove, 'warn')
      button(acts, 'bcancel', '✕ ' + t('ui.build.cancel'), cancel)
    }
    const u = button(acts, 'bundo', '↶ ' + t('ui.build.undo'), undo)
    u.disabled = !B.canUndo()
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
  // The info line: what is selected, or the town's numbers.
  function status() {
    if (!st.on) return
    const g = scene()?.ghost,
      B = board()
    let text = B.status()
    if (g) {
      const why = check()
      text = why ? t('ui.build.why.' + why) : g.k === 'road' ? t('ui.build.road', { n: g.cells.length }) : t('ui.build.drag')
    } else if (st.mode === 'edit') text = B.selText(st.sel)
    if (info.textContent !== text) info.textContent = text
  }
  // Pointer handling while build mode is on (called by main for the play surface).
  const world = (e: PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const k = dep.ratio()
    return scene()!.atPoint((e.clientX - r.left) * k, (e.clientY - r.top) * k)
  }
  function onGhost(p: { x: number; y: number }) {
    const g = scene()?.ghost
    if (!g) return false
    const [w, h] = size(board().def(g.k), g.r)
    // The footprint, the building above it and the handle all grab it (big targets for a finger).
    const top = g.y - (g.k === 'road' ? 1.6 : 5.2)
    if (g.k === 'road') return g.cells.some((c) => {
      const [x, y] = cellXY(c)
      return p.x >= x - 0.6 && p.x <= x + 1.6 && p.y >= y - 1.6 && p.y <= y + 1.6
    })
    // (The handle too, wherever it is: in the valley's top rows it hangs below.)
    const hd = scene()!.handleCell()
    if (hd && Math.abs(p.x - hd.x) <= 1 && Math.abs(p.y - hd.y) <= 1.1) return true
    return p.x >= g.x - 0.5 && p.x <= g.x + w + 0.5 && p.y >= top && p.y <= g.y + h + 0.5
  }
  function down(e: PointerEvent) {
    // One finger at a time; a new touch takes over (a lost pointerup never locks build mode).
    st.finger = e.pointerId
    st.moved = false
    st.down = performance.now()
    const p = world(e)
    const sc = scene()!
    const f = sc.buildFocus || { x: m.s.player.x, y: 9 }
    if (st.mode === 'place' && onGhost(p)) {
      const g = sc.ghost!
      // (A road paints from the cell it starts on, however far above it the finger grabbed the handle.)
      const ox = g.k === 'road' ? p.x - (g.x + 0.5) : p.x - g.x,
        oy = g.k === 'road' ? p.y - (g.y + 0.5) : p.y - g.y
      st.drag = { kind: 'ghost', ox, oy, sx: e.clientX, sy: e.clientY, fx: f.x, fy: f.y, last: cell(g.x, g.y) }
      if (g.k === 'road') g.cells = [cell(g.x, g.y)]
    } else st.drag = { kind: 'pan', ox: 0, oy: 0, sx: e.clientX, sy: e.clientY, fx: f.x, fy: f.y, last: -1 }
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== st.finger || !st.drag) return
    const d = st.drag
    if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 8) st.moved = true
    if (!st.moved) return
    const sc = scene()!
    if (d.kind === 'pan') {
      const k = dep.ratio() / sc.zoom / X
      sc.buildFocus = { x: Math.max(4, Math.min(board().cols - 4, d.fx - (e.clientX - d.sx) * k)), y: d.fy }
      return
    }
    const g = sc.ghost!
    const p = world(e)
    if (g.k === 'road') {
      // Paint: every cell the finger passes over joins the stroke (filling gaps between samples).
      const c = cell(Math.max(1, Math.min(COLS - 2, Math.floor(p.x - d.ox))), Math.max(ROW0, Math.min(ROW1 - 1, Math.floor(p.y - d.oy))))  // (only the town has roads)
      const [x0, y0] = cellXY(d.last),
        [x1, y1] = cellXY(c)
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))
      for (let k = 1; k <= n; k++) {
        const x = Math.round(x0 + ((x1 - x0) * k) / n),
          y = Math.round(y0 + ((y1 - y0) * k) / n)
        // (Steps stay on the grid's sides, never diagonal, so the stroke is one connected road.)
        const prev = g.cells[g.cells.length - 1]
        const [px, py] = cellXY(prev)
        if (px !== x && py !== y && !g.cells.includes(cell(x, py))) g.cells.push(cell(x, py))
        if (!g.cells.includes(cell(x, y))) g.cells.push(cell(x, y))
      }
      d.last = c
      ;[g.x, g.y] = cellXY(c)
    } else {
      const B = board()
      const [w, h] = size(B.def(g.k), g.r)
      g.x = Math.max(B.x0, Math.min(B.cols - 1 - w, Math.round(p.x - d.ox)))
      g.y = Math.max(B.row0, Math.min(B.row1 - h, Math.round(p.y - d.oy)))
    }
    // Near the edge of the view, the view follows the finger.
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const edge = e.clientX - r.left < 70 ? -1 : r.right - e.clientX < 70 ? 1 : 0
    if (edge && sc.buildFocus) sc.buildFocus.x = Math.max(4, Math.min(board().cols - 4, sc.buildFocus.x + edge * 0.15))
    check()
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== st.finger) return
    st.finger = -1
    const tap = !st.moved && performance.now() - st.down < 400
    const was = st.drag
    st.drag = null
    if (!tap) {
      render()
      return
    }
    const p = world(e)
    const sc = scene()!
    if (st.mode === 'place' && sc.ghost) {
      // A tap puts the ghost there (it still waits for ✓).
      const g = sc.ghost
      const B = board()
      const [w, h] = size(B.def(g.k), g.r)
      g.x = Math.max(B.x0, Math.min(B.cols - 1 - w, Math.floor(p.x - w / 2 + 0.5)))
      g.y = Math.max(B.row0, Math.min(B.row1 - h, Math.floor(p.y - h / 2 + 0.5)))
      if (g.k === 'road') g.cells = [cell(g.x, g.y)]
      check()
      return
    }
    void was
    // Select what was tapped: a building (its footprint or the house above it), else a road cell.
    const B = board()
    const hit = [...B.items()].reverse().find((b) => {
      const [w, h] = size(B.def(b.k), b.r)
      return p.x >= b.x && p.x <= b.x + w && p.y >= b.y - 2.5 && p.y <= b.y + h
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
  btn.onclick = open
  return {
    cancelPointer() {
      st.finger = -1
      st.drag = null
    },
    get on() {
      return st.on
    },
    open,
    close,
    pick,
    confirm,
    turn,
    remove,
    undo,
    down,
    move,
    up,
    frame() {
      render()
      status()
    },
    label() {
      btn.replaceChildren(t('ui.buildmode'))
    },
  }
}
