// Town build mode (1.18.0). A bar of building cards at the bottom of the screen: tap a card and a ghost
// of that building appears in the middle of the view. Drag the ghost (or the big handle above it) with
// one finger; it snaps to the grid, green where it fits and red where it does not. Only the ✓ button
// builds, and dragging anywhere else pans the view, so scrolling the map never places anything. For a
// road, dragging paints a stroke of road cells. Tap a building to select it: move it, turn it, or take
// it down (80 % back). ↶ takes back the last action.
import type { Market } from './game'
import { t, X, fmt } from './data'
import { TOWN, townDefs, townDef, size, cell, cellXY, ROW0, ROW1, COLS, AREA, LEVELS, JOYS } from './town'
import { townBuilding, roadTile } from './art'
import type { Island } from './scene'

type Deps = {
  m: Market
  scene: () => Island | undefined
  ratio: () => number
  toast: (key: string, v?: Record<string, string | number>) => void
  sound: (key: string) => void
  changed: () => void
}
type Mode = 'browse' | 'place' | 'edit'
export function buildMode(dep: Deps) {
  const { m } = dep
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
    if (!thumbs.has(k)) {
      const d = townDef[k]
      thumbs.set(k, (k === 'road' ? roadTile(15) : townBuilding(k, 0, d.w, d.h, false, 2)).toDataURL())
    }
    return thumbs.get(k)!
  }
  const scene = () => dep.scene()
  // The middle of the view, in cells.
  const centre = () => {
    const sc = scene()
    const f = sc?.buildFocus || m.s.player
    return { x: Math.round(f.x), y: Math.round(f.y) }
  }
  const area = () => AREA[Math.min(m.s.town.lv, AREA.length - 1)]
  function open() {
    if (m.s.region !== TOWN) return
    st.on = true
    st.mode = 'browse'
    const sc = scene()
    if (sc) {
      sc.buildOn = true
      sc.buildFocus = { x: Math.min(m.s.player.x, area() - 4), y: 9 }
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
    const d = townDef[k]
    const b = m.s.town.b.find((q) => q.i === moving)
    const c = centre()
    const [w, h] = size(d, b?.r || 0)
    const x = b ? b.x : Math.max(1, Math.min(area() - w + 1, c.x - Math.floor(w / 2))),
      y = b ? b.y : Math.max(ROW0, Math.min(ROW1 - h, c.y - Math.floor(h / 2)))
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
    if (g.k === 'road') {
      const free = g.cells.filter((c) => !m.townCan('road', c % COLS, Math.floor(c / COLS), 0))
      why = free.length ? '' : m.townCan('road', g.x, g.y, 0)
      if (!why && m.s.cash < townDef.road.cost * free.length) why = 'cash'
    } else {
      why = m.townCan(g.k, g.x, g.y, g.r, g.moving)
      if (!why && g.moving < 0 && m.s.cash < townDef[g.k].cost) why = 'cash'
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
    if (g.k === 'road') ok = m.townRoad(g.cells) > 0
    else if (g.moving >= 0) ok = m.townMove(g.moving, g.x, g.y, g.r)
    else ok = m.townBuild(g.k, g.x, g.y, g.r)
    if (!ok) return
    dep.sound('build')
    // Keep placing the same kind next to it: the ghost stays, a step further on (roads start afresh).
    if (g.k === 'road' || g.moving >= 0) {
      sc.ghost = null
      st.mode = 'browse'
    } else {
      const [w] = size(townDef[g.k], g.r)
      g.x = Math.min(area() - w + 1, g.x + w)
      check()
    }
    st.sel = -1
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
    if (g) {
      const d = townDef[g.k]
      g.r = d.turn ? (g.r + 1) % 4 : g.r === 2 ? 0 : 2
      check()
    } else if (st.sel >= 0) {
      const b = m.s.town.b.find((q) => q.i === st.sel)
      if (!b) return
      const d = townDef[b.k]
      const r = d.turn ? (b.r + 1) % 4 : b.r === 2 ? 0 : 2
      if (!m.townMove(b.i, b.x, b.y, r)) {
        dep.toast('ui.build.why.' + (m.townCan(b.k, b.x, b.y, r, b.i) || 'taken'))
        dep.sound('sad')
        return
      }
      dep.changed()
    }
    dep.sound('put')
    render()
  }
  function remove() {
    if (st.road >= 0) {
      m.townUnroad(st.road)
    } else if (st.sel >= 0) {
      m.townRemove(st.sel)
    }
    dep.sound('cash')
    dep.changed()
    cancel()
  }
  function undo() {
    if (!m.townUndo()) {
      dep.toast('ui.build.noundo')
      return
    }
    const sc = scene()
    if (sc) sc.ghost = null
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
  let shown = ''
  // Redraw the bar when what it shows changes.
  function render() {
    const s = m.s
    const inTown = s.region === TOWN
    btn.hidden = !inTown || st.on
    if (!inTown && st.on) close()
    bar.hidden = !st.on
    // (While building, the top hint steps aside so the whole buildable land shows.)
    document.getElementById('shell')?.classList.toggle('building', st.on)
    if (!st.on) return
    const g = scene()?.ghost
    const key = [st.mode, st.sel, st.road, g?.k, g?.moving, s.town.lv, m.canUndo, Math.floor(s.cash / 50)].join('|')
    if (key === shown) return
    shown = key
    acts.replaceChildren()
    if (st.mode === 'place' && g) {
      button(acts, 'bok', '✓ ' + t(g.moving >= 0 ? 'ui.build.here' : 'ui.build.ok'), confirm, 'primary big')
      if (g.k !== 'road') button(acts, 'brot', '⟳ ' + t('ui.build.turn'), turn)
      button(acts, 'bcancel', '✕ ' + t('ui.build.cancel'), cancel)
    } else if (st.mode === 'edit') {
      const b = s.town.b.find((q) => q.i === st.sel)
      if (b) {
        button(acts, 'bmove', '✥ ' + t('ui.build.move'), () => pick(b.k, b.i), 'primary')
        button(acts, 'brot', '⟳ ' + t('ui.build.turn'), turn)
      }
      const refund = Math.round((b ? townDef[b.k].cost : townDef.road.cost) * 0.8)
      button(acts, 'bdel', '🗑 ' + t('ui.build.del', { n: fmt(refund) }), remove, 'warn')
      button(acts, 'bcancel', '✕ ' + t('ui.build.cancel'), cancel)
    }
    const u = button(acts, 'bundo', '↶ ' + t('ui.build.undo'), undo)
    u.disabled = !m.canUndo
    button(acts, 'bdone', t('ui.build.done'), close, 'done')
    cards.replaceChildren()
    for (const d of townDefs) {
      const c = el('button', 'bk-' + d.k, 'bcard') as HTMLButtonElement
      const i = new Image()
      i.src = thumb(d.k)
      i.alt = ''
      i.draggable = false
      const name = el('b', '')
      name.textContent = t(d.key)
      const price = el('small', '')
      const once = d.shop && s.town.b.some((q) => q.k === d.k)
      price.textContent = d.lv > s.town.lv ? t('ui.build.lv', { n: d.lv }) : once ? t('ui.build.built') : fmt(d.cost) + (d.k === 'road' ? t('ui.build.each') : '')
      c.append(i, name, price)
      c.disabled = d.lv > s.town.lv || !!once
      c.classList.toggle('on', g?.k === d.k && g.moving < 0)
      c.onclick = () => pick(d.k)
      cards.append(c)
    }
  }
  // The info line: what is selected, or the town's numbers.
  function status() {
    if (!st.on) return
    const s = m.s,
      g = scene()?.ghost
    let text = t('ui.town.sum', { lv: s.town.lv, n: s.town.b.reduce((a, b) => a + b.n, 0), cap: s.town.b.reduce((a, b) => a + townDef[b.k].home, 0), joy: s.town.joy })
    // What the next level needs (1.19.0: residents and happiness).
    if (s.town.lv < LEVELS.length - 1) text += ' · ' + t('ui.town.next', { n: LEVELS[s.town.lv + 1], joy: JOYS[s.town.lv + 1] })
    if (g) {
      const why = check()
      text = why ? t('ui.build.why.' + why) : g.k === 'road' ? t('ui.build.road', { n: g.cells.length }) : t('ui.build.drag')
    } else if (st.mode === 'edit') {
      const b = s.town.b.find((q) => q.i === st.sel)
      text = b ? t(townDef[b.k].key) + (m.townWorks(b) ? '' : ' · ' + t('ui.noroad')) : t('tb.road')
    }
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
    const [w, h] = size(townDef[g.k], g.r)
    // The footprint, the building above it and the handle all grab it (big targets for a finger).
    const top = g.y - (g.k === 'road' ? 1.6 : 5.2)
    if (g.k === 'road') return g.cells.some((c) => {
      const [x, y] = cellXY(c)
      return p.x >= x - 0.6 && p.x <= x + 1.6 && p.y >= y - 1.6 && p.y <= y + 1.6
    })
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
      sc.buildFocus = { x: Math.max(4, Math.min(COLS - 4, d.fx - (e.clientX - d.sx) * k)), y: d.fy }
      return
    }
    const g = sc.ghost!
    const p = world(e)
    if (g.k === 'road') {
      // Paint: every cell the finger passes over joins the stroke (filling gaps between samples).
      const c = cell(Math.max(1, Math.min(COLS - 2, Math.floor(p.x - d.ox))), Math.max(ROW0, Math.min(ROW1 - 1, Math.floor(p.y - d.oy))))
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
      const [w, h] = size(townDef[g.k], g.r)
      g.x = Math.max(1, Math.min(COLS - 1 - w, Math.round(p.x - d.ox)))
      g.y = Math.max(ROW0, Math.min(ROW1 - h, Math.round(p.y - d.oy)))
    }
    // Near the edge of the view, the view follows the finger.
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const edge = e.clientX - r.left < 70 ? -1 : r.right - e.clientX < 70 ? 1 : 0
    if (edge && sc.buildFocus) sc.buildFocus.x = Math.max(4, Math.min(COLS - 4, sc.buildFocus.x + edge * 0.15))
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
      const [w, h] = size(townDef[g.k], g.r)
      g.x = Math.max(1, Math.min(COLS - 1 - w, Math.floor(p.x - w / 2 + 0.5)))
      g.y = Math.max(ROW0, Math.min(ROW1 - h, Math.floor(p.y - h / 2 + 0.5)))
      if (g.k === 'road') g.cells = [cell(g.x, g.y)]
      check()
      return
    }
    void was
    // Select what was tapped: a building (its footprint or the house above it), else a road cell.
    const hit = [...m.s.town.b].reverse().find((b) => {
      const [w, h] = size(townDef[b.k], b.r)
      return p.x >= b.x && p.x <= b.x + w && p.y >= b.y - 2.5 && p.y <= b.y + h
    })
    const c = cell(Math.floor(p.x), Math.floor(p.y))
    sc.selB = hit ? hit.i : -1
    sc.selRoad = !hit && m.s.town.road.includes(c) ? c : -1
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
