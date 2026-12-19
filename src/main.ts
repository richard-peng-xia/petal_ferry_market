import Phaser from 'phaser'
import { Market, fresh, settle, padCost, slots, statOf, rep, dayPhase, DAY, type State } from './game'
import type { Machine } from './data'
import { boatPeriod, boatCap, boatUpCost, shipTargets, importsOf, fmt, toolNames, cutRadius, ECON, importPremium, demandWave, landOf, crateOf, madeIn } from './data'
import {
  t,
  byId as P,
  type Station,
  goods,
  price,
  prices,
  regions,
  jobs,
  jobById,
  machines,
  machineById,
  stations,
  jobUpCost,
  machineUpCost,
  helperWalk,
  helperCarry,
  helperWork,
  upKinds,
  maxLevel,
  capacity,
  walkSpeed,
  clamp,
  type Job,
  shops,
  HEIGHT,
  mounts,
  pens,
  spots,
  X,
  Y,
} from './data'
import { Archive, encode, decode } from './save'
import stamp from './version.json'
import { Island } from './scene'
import { Sound } from './audio'
import { glyph, makeSprite, person } from './art'
import { guide } from './guide'
import { buildMode } from './buildmode'
import { TOWN, townDef, residents as townResidents } from './town'
import { GUARD, guardDef } from './guard'
import './style.css'

const $ = (id: string) => document.getElementById(id)!
const m = new Market(fresh()),
  store = new Archive(),
  audio = new Sound()
const gameRoot = $('shell'),
  surface = $('play'),
  shade = $('shade'),
  content = $('content'),
  stick = $('stick')
const icons = new Map<string, string>()
// Data URL of a world sprite (tools, wheels) for the menus.
function spriteUrl(key: string) {
  const k = 'sprite:' + key
  if (!icons.has(k)) icons.set(k, makeSprite(key).toDataURL())
  return icons.get(k)!
}
function img(name: string) {
  if (!icons.has(name)) icons.set(name, glyph(name).toDataURL())
  const a = new Image()
  a.src = icons.get(name)!
  a.alt = ''
  a.draggable = false
  return a
}
const bind = (id: string, fn: () => void) => {
  $(id).onclick = fn
}
let message = 0,
  fast = false,
  fps = false,
  mutedAt = 0,
  hidden = document.hidden,
  pausedSize = false,
  busy = false,
  launched = false
function toast(key: string, v: Record<string, string | number> = {}) {
  say(t(key, v))
}
function say(text: string) {
  $('message').textContent = text
  clearTimeout(message)
  message = window.setTimeout(() => ($('message').textContent = ''), 2700)
}
m.notice = toast
function playSound() {
  audio.unlock()
  if (audio.started) audio.setMusic(regions[m.s.region].music)
}
document.addEventListener('pointerup', playSound, { capture: true })
document.addEventListener('click', playSound, { capture: true })
function style() {
  document.documentElement.classList.toggle('large', m.s.large)
  $('actions').classList.toggle('mirror', m.s.left)
  stick.classList.toggle('mirror', m.s.left)
  audio.setVolumes(m.s.music, m.s.sfx)
  audio.setMuted(m.s.mute)
  $('sound').replaceChildren(img(m.s.mute ? 'mute' : 'speaker'))
  $('sound').setAttribute('aria-label', t(m.s.mute ? 'audio.unmute' : 'audio.mute'))
}
function button(parent: HTMLElement, label: string, action: () => void, cls = 'primary', disabled = false, id = '') {
  const a = document.createElement('button')
  a.textContent = label
  a.disabled = disabled
  a.className = cls
  a.onclick = action
  if (id) a.id = id
  parent.append(a)
  return a
}
// Rows register updaters here so prices and affordability stay current without rebuilding the list.
const live: (() => void)[] = []
function refreshLive() {
  for (const f of live) f()
}
function panel(title: string, keep = false) {
  stop()
  shade.hidden = false
  $('panel').classList.remove('wide')
  const y = keep && $('heading').textContent === title ? content.scrollTop : 0
  $('heading').textContent = title
  content.replaceChildren()
  live.length = 0
  content.scrollTop = 0
  if (y) requestAnimationFrame(() => (content.scrollTop = y))
}
// A purchase button that updates in place and repeats on a long press (a scroll cancels it).
let holdStop: (() => void) | null = null
document.addEventListener('pointerup', () => holdStop?.())
document.addEventListener('pointercancel', () => holdStop?.())
function priceButton(parent: HTMLElement, cost: () => number, label: (c: number) => string, buy: () => boolean, id: string, cls = 'primary') {
  const b = button(parent, '', () => {}, cls, true, id)
  const rowEl = parent.closest('.row') || parent
  const update = () => {
    const c = cost()
    b.textContent = label(c)
    b.disabled = !c || c > m.s.cash
    rowEl.classList.toggle('afford', !!c && c <= m.s.cash)
  }
  update()
  live.push(update)
  let timer = 0,
    repeat = 0,
    held = false,
    sx = 0,
    sy = 0
  const stopHold = () => {
    clearTimeout(timer)
    clearInterval(repeat)
    timer = repeat = 0
    if (holdStop === stopHold) holdStop = null
  }
  const tick = () => {
    if (!buy()) stopHold()
    refreshLive()
    updateHUD()
  }
  b.onclick = () => {
    if (held) {
      held = false
      return
    }
    tick()
  }
  b.addEventListener('pointerdown', (ev) => {
    sx = ev.clientX
    sy = ev.clientY
    held = false
    stopHold()
    holdStop = stopHold
    timer = window.setTimeout(() => {
      held = true
      tick()
      repeat = window.setInterval(tick, 230)
    }, 420)
  })
  b.addEventListener('pointermove', (ev) => {
    if (timer && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 10) stopHold()
  })
  b.addEventListener('pointerleave', stopHold)
  return b
}
function chips(items: [string, string][], current: string, pick: (v: string) => void) {
  const box = document.createElement('div')
  box.className = 'tabs'
  for (const [v, label] of items) button(box, label, () => pick(v), 'chip' + (v === current ? ' on' : ''), false, 'tab-' + v)
  content.append(box)
  return box
}
function text(str: string, cls = '') {
  const a = document.createElement('p')
  a.textContent = str
  if (cls) a.className = cls
  content.append(a)
  return a
}
function row(label: string, detail = '', icon = '', iconUrl = '') {
  const a = document.createElement('div')
  a.className = 'row'
  const left = document.createElement('div'),
    wrap = document.createElement('span'),
    name = document.createElement('strong')
  name.textContent = label
  wrap.append(name)
  if (detail) {
    const sub = document.createElement('small')
    sub.textContent = detail
    wrap.append(sub)
  }
  if (icon) left.append(img(icon))
  if (iconUrl) {
    const i = new Image()
    i.src = iconUrl
    i.alt = ''
    left.append(i)
  }
  left.append(wrap)
  a.append(left)
  content.append(a)
  return a
}
function heading(str: string) {
  const a = document.createElement('h3')
  a.textContent = str
  content.append(a)
}
const wide = (key: string, run: () => void, id = '', cls = 'primary') => button(content, t(key), run, 'wide ' + cls, false, id)
function close() {
  shade.hidden = true
  content.replaceChildren()
  stop()
  updateHUD()
}
bind('close', close)
shade.addEventListener('pointerdown', (ev) => {
  if (ev.target === shade && !busy) {
    ev.preventDefault()
    close()
  }
})
function changeOption(k: 'eco' | 'mute' | 'tutorial' | 'left' | 'motion' | 'large') {
  m.s[k] = !m.s[k]
  style()
  void save()
}
function slider(label: string, key: 'music' | 'sfx') {
  const r = row(label, '', key === 'music' ? 'music' : 'speaker')
  const a = document.createElement('input')
  a.type = 'range'
  a.min = '0'
  a.max = '100'
  a.value = String(Math.round(m.s[key] * 100))
  a.id = 'vol-' + key
  a.setAttribute('aria-label', label)
  a.oninput = () => {
    m.s[key] = +a.value / 100
    audio.setVolumes(m.s.music, m.s.sfx)
  }
  a.onchange = () => {
    void save()
    if (key === 'sfx') audio.play('pick')
  }
  r.append(a)
}
function settings(keep = false) {
  panel(t('nav.settings'), keep)
  slider(t('opt.music'), 'music')
  slider(t('opt.sound'), 'sfx')
  for (const [k, label] of [
    ['mute', 'audio.mute'],
    ['tutorial', 'ui.tips'],
    ['large', 'opt.size'],
    ['motion', 'opt.motion'],
    ['left', 'opt.left'],
    ['eco', 'opt.eco'],
  ] as const) {
    button(
      row(t(label)),
      t(m.s[k] ? 'opt.on' : 'opt.off'),
      () => {
        changeOption(k)
        settings(true)
      },
      m.s[k] ? 'primary' : '',
      false,
      'opt-' + k,
    )
  }
  button(row(t('opt.fx')), t('opt.fx' + m.s.fx), () => {
    m.s.fx = (m.s.fx + 1) % 3
    void save()
    settings(true)
  }, m.s.fx ? 'primary' : '', false, 'opt-fx')
  button(row(t('opt.pace')), t('opt.pace' + m.s.pace), () => {
    m.s.pace = (m.s.pace + 1) % 3
    void save()
    settings(true)
  }, m.s.pace === 1 ? '' : 'primary', false, 'opt-pace')
  button(row(t('opt.shake')), t(m.s.shake ? 'opt.on' : 'opt.off'), () => {
    m.s.shake = !m.s.shake
    void save()
    settings(true)
  }, m.s.shake ? 'primary' : '', false, 'opt-shake')
  button(row(t('opt.labels')), t(m.s.labels ? 'opt.on' : 'opt.off'), () => {
    m.s.labels = !m.s.labels
    void save()
    settings(true)
  }, m.s.labels ? 'primary' : '', false, 'opt-labels')
  button(row(t('opt.toolshow')), t('opt.toolshow' + m.s.toolShow), () => {
    m.s.toolShow = (m.s.toolShow + 1) % 3
    void save()
    settings(true)
  }, m.s.toolShow === 1 ? '' : 'primary', false, 'opt-toolshow')
  // 1.13.0: day and night, weather (rain also waters the herbs) and the minimap.
  for (const k of ['daynight', 'weather', 'minimap'] as const)
    button(row(t('opt.' + k), t('opt.' + k + '.d')), t(m.s[k] ? 'opt.on' : 'opt.off'), () => {
      m.s[k] = !m.s[k]
      void save()
      drawMinimap(true)
      settings(true)
    }, m.s[k] ? 'primary' : '', false, 'opt-' + k)
  wide('save.menu', backup, 'backups')
  text(backupAge(), 'dim')
  text(t('opt.version', { v: stamp.version, d: stamp.built }), 'dim')
}
function backupAge() {
  const at = m.s.exported
  if (!at) return t('save.never')
  const days = Math.floor((Date.now() - at) / 864e5)
  return days <= 0 ? t('save.today') : t('save.last', { n: days })
}
function debug(keep = false) {
  panel(t('ui.debug'), keep)
  const status = text('')
  const refresh = () => (status.textContent = t('hud.cash') + '  ' + m.s.cash + '　' + t('hud.rep', { n: rep(m.s) }))
  refresh()
  const give = (n: number, id: string) =>
    wide(
      n === 500 ? 'ui.add' : 'ui.add5k',
      () => {
        m.s.cash = Math.min(999999000, m.s.cash + n)
        refresh()
        audio.play('cash')
        void save()
        updateHUD()
      },
      id,
    )
  give(500, 'give')
  give(5000, 'give5k')
  wide(
    'ui.unlockall',
    () => {
      m.unlockAll()
      toast('msg.saved')
      refresh()
    },
    'unlockall',
    '',
  )
  wide(
    'ui.spawn20',
    () => {
      m.spawnMany(20)
      close()
    },
    'spawn20',
    '',
  )
  wide(
    'ui.allmach',
    () => {
      m.giveMachines()
      toast('msg.saved')
      refresh()
    },
    'allmach',
    '',
  )
  // 1.13.0: rain now, and skip a sixteenth of a day, one minute (screenshots and checks of the light).
  wide(
    'ui.dbgrain',
    () => {
      m.forceRain = !m.forceRain
      close()
    },
    'dbgrain',
    '',
  )
  wide(
    'ui.dbgtime',
    () => {
      const now = m.now
      m.now = () => now() + DAY * 62.5
      close()
    },
    'dbgtime',
    '',
  )
  wide(
    'ui.overview',
    () => {
      scene.overview = !scene.overview
      close()
    },
    'overview',
    '',
  )
  wide(
    'ui.offline1h',
    () => {
      const c = m.offline(1)
      toast('msg.offline', { n: 1, c })
      refresh()
      void save()
    },
    'offline1h',
    '',
  )
  button(row(t('ui.fast')), t(fast ? 'opt.on' : 'opt.off'), () => {
    fast = !fast
    debug(true)
  }, fast ? 'primary' : '', false, 'speed5')
  button(row(t('ui.fps')), t(fps ? 'opt.on' : 'opt.off'), () => {
    fps = !fps
    debug(true)
  }, fps ? 'primary' : '', false, 'showfps')
  wide(
    'ui.reset',
    () => {
      panel(t('ui.reset'))
      text(t('ui.sure'))
      wide('act.cancel', debug)
      wide(
        'ui.erase',
        async () => {
          if (busy) return
          busy = true
          fast = fps = false
          m.replace(fresh())
          style()
          scene.fx = []
          scene.first = true
          const ok = await save(undefined, true)
          busy = false
          close()
          if (ok) toast('msg.saved')
        },
        'erase',
        'danger',
      )
    },
    'reset',
    'danger',
  )
}
let taps: number[] = []
surface.addEventListener(
  'pointerup',
  (e) => {
    const time = performance.now(),
      rc = $('cash').getBoundingClientRect()
    if (e.clientX <= rc.right + 4 && e.clientY <= rc.bottom + 5) {
      taps = taps.filter((ts) => time - ts < 2400)
      taps.push(time)
      if (taps.length >= 5) {
        taps = []
        debug()
      }
    } else taps = []
  },
  true,
)
function priceLabel(n: number, key: string) {
  return m.s.cash < n ? t('plot.need', { n: fmt(n - m.s.cash) }) : t(key, { n: fmt(n) })
}
let upTab = 'all',
  upScene = '-1',
  upSort = false
function upgrades(keep = false) {
  panel(t('nav.up'), keep)
  const s = m.s
  const cashLine = text('')
  live.push(() => (cashLine.textContent = t('hud.cash') + '  ' + fmt(s.cash) + '　' + t('ui.holdTip')))
  refreshLive()
  chips(
    [
      ['all', t('ui.tab.all')],
      ['me', t('ui.tab.me')],
      ['staff', t('ui.tab.staff')],
      ['mach', t('ui.tab.mach')],
    ],
    upTab,
    (v) => {
      upTab = v
      upgrades(true)
    },
  )
  const openRegions = regions.filter((r) => m.regionOpen(r.id))
  if (openRegions.length > 1)
    chips([['-1', t('ui.tab.scene')], ...openRegions.map((r) => [String(r.id), t(r.key)] as [string, string])], upScene, (v) => {
      upScene = v
      upgrades(true)
    })
  const sortRow = row(t('ui.sortAfford'))
  button(sortRow, t(upSort ? 'opt.on' : 'opt.off'), () => {
    upSort = !upSort
    upgrades(true)
  }, upSort ? 'primary' : '', false, 'sortafford')
  type Entry = { kind: 'me' | 'staff' | 'mach'; r: number; cost: number; build: () => void }
  const entries: Entry[] = []
  const effects = [
    (l: number) => t('info.bag', { n: capacity(l) }),
    (l: number) => t('info.pace', { n: +walkSpeed(l).toFixed(1) }),
    (l: number) => t('info.tool', { name: t(toolNames[Math.min(l, 3)]), n: cutRadius(l) }),
  ]
  for (const [i, k] of ['bag', 'walk', 'tool'].entries()) {
    const costOf = () => prices[i][s.up[i]] || 0
    entries.push({
      kind: 'me',
      r: -1,
      cost: costOf(),
      build: () => {
        const r = row('', '', i === 2 ? '' : ['bag', 'upgrade', 'tool'][i])
        const name = r.querySelector('strong')!,
          sub = document.createElement('small')
        name.after(sub)
        // The harvest tool row previews the next tool beside the current one.
        let cur: HTMLImageElement | undefined, next: HTMLImageElement | undefined, arrow: HTMLSpanElement | undefined
        if (i === 2) {
          const left = r.firstElementChild as HTMLElement
          const box = document.createElement('span')
          box.className = 'tools'
          cur = new Image()
          next = new Image()
          arrow = document.createElement('span')
          arrow.textContent = '→'
          cur.alt = next.alt = ''
          cur.className = 'tool'
          next.className = 'tool next'
          box.append(cur, arrow, next)
          left.prepend(box)
        }
        live.push(() => {
          const l = s.up[i],
            p = prices[i][l]
          name.textContent = t('up.' + k) + '  ' + t('up.lvl', { n: l })
          sub.textContent = p ? t('up.change', { old: effects[i](l), new: effects[i](l + 1) }) : effects[i](l)
          if (cur && next && arrow) {
            cur.src = spriteUrl('tool' + l)
            next.src = spriteUrl('tool' + Math.min(l + 1, toolNames.length - 1))
            next.hidden = arrow.hidden = !p
            if (p) next.title = t('ui.toolnext', { name: t(toolNames[l + 1]) })
          }
        })
        priceButton(r, costOf, (c) => (c ? priceLabel(c, 'up.buy') : t('up.max')), () => {
          const before = s.up[i]
          const ok = m.upgradePlayer(i)
          if (ok && i === 2) toolBought(before + 1)
          return ok
        }, 'up' + i)
      },
    })
  }
  // Travel mount (1.13.0): a bicycle, later a pony. Offered once the first ferry route is open.
  if (s.open.includes('r1'))
    entries.push({
      kind: 'me',
      r: -1,
      cost: mounts[s.mount + 1]?.cost || 0,
      build: () => {
        const r = row(t('up.mount'), '', '', spriteUrl(s.mount >= 1 ? 'pony0' : 'bike0'))
        const name = r.querySelector('strong')!,
          sub = document.createElement('small')
        name.after(sub)
        live.push(() => {
          const next = mounts[s.mount + 1]
          name.textContent = t('up.mount') + '  ' + t(mounts[s.mount].key)
          sub.textContent = next ? t('up.mount.next', { name: t(next.key), n: next.speed }) : t('up.mount.max')
        })
        priceButton(r, () => mounts[s.mount + 1]?.cost || 0, (c) => (c ? priceLabel(c, 'up.buy') : t('up.max')), () => {
          const ok = m.buyMount()
          updateRide()
          return ok
        }, 'upmount')
      },
    })
  if (s.open.includes('r1')) {
    const costOf = () => boatUpCost[s.boat.lv] || 0
    entries.push({
      kind: 'mach',
      r: -1,
      cost: costOf(),
      build: () => {
        const r = row('', '', 'boat')
        const name = r.querySelector('strong')!,
          sub = document.createElement('small')
        name.after(sub)
        live.push(() => {
          name.textContent = t('up.boat') + '  ' + t('mach.lv', { n: s.boat.lv + 1 })
          sub.textContent = t('up.boatd', { p: boatPeriod(s.boat.lv), n: boatCap(s.boat.lv) })
        })
        priceButton(r, costOf, (c) => (c ? priceLabel(c, 'mach.up') : t('mach.max')), () => m.upgradeBoat(), 'boatup')
      },
    })
  }
  for (const mc of machines) {
    if (!s.mach[mc.id]) continue
    const costOf = () => (s.mach[mc.id].lv < 2 ? machineUpCost(mc, s.mach[mc.id].lv) : 0)
    entries.push({
      kind: 'mach',
      r: mc.r,
      cost: costOf(),
      build: () => {
        const r = row('', '', 'gear')
        const name = r.querySelector('strong')!,
          sub = document.createElement('small')
        name.after(sub)
        live.push(() => {
          name.textContent = t(mc.key) + ' · ' + t(regions[mc.r].key)
          sub.textContent = t('mach.lv', { n: s.mach[mc.id].lv + 1 }) + ' · ' + t('mach.d.' + mc.kind, { from: mc.from ? t(P[mc.from].key) : '', to: mc.to[0] ? t(P[mc.to[0]].key) : '' })
        })
        priceButton(r, costOf, (c) => (c ? priceLabel(c, 'mach.up') : t('mach.max')), () => m.upgradeMachine(mc.id), 'mach-' + mc.id)
      },
    })
  }
  for (const j of jobs) {
    if (!s.hired[j.id]) continue
    const costs = upKinds.map((_, i) => () => (s.hired[j.id].lv[i] < maxLevel ? jobUpCost(j, s.hired[j.id].lv[i]) : 0))
    entries.push({
      kind: 'staff',
      r: j.r,
      cost: Math.min(...costs.map((c) => c() || 1e9)),
      build: () => helperRow(j, costs),
    })
  }
  let shown = entries.filter((e) => (upTab === 'all' || e.kind === upTab) && (upScene === '-1' || e.r === -1 || String(e.r) === upScene))
  if (upSort) shown = [...shown].sort((a, b) => Number(!(a.cost && a.cost <= s.cash)) - Number(!(b.cost && b.cost <= s.cash)) || a.cost - b.cost)
  let last = ''
  for (const e of shown) {
    const head = e.kind === 'me' ? t('ui.player') : e.kind === 'staff' ? t('nav.team') : t('ui.machines')
    if (!upSort && head !== last) {
      heading(head)
      last = head
    }
    e.build()
  }
  if (!shown.length) text(t('ui.nohire'))
}
// A new harvest tool: celebrate, then send the player to the nearest field to try it.
function toolBought(level: number) {
  const s = m.s
  close()
  scene.fx.push({ kind: 'toolup', pos: { ...s.player }, g: level, start: scene.seconds, r: s.region })
  scene.banners.push({ text: t('msg.tool', { name: t(toolNames[Math.min(level, toolNames.length - 1)]) }), start: scene.seconds })
  audio.play('unlock')
  const fields = m.active.filter((p) => p.kind === 'source' && p.sweep)
  fields.sort((a, b) => Math.hypot(a.x - s.player.x, a.y - s.player.y) - Math.hypot(b.x - s.player.x, b.y - s.player.y))
  if (fields[0]) m.pin = fields[0].id
}
// Pan the camera to a helper; sail there first if they work in another scene.
let pendingFocus = ''
function locate(id: string) {
  const j = jobById[id],
    h = m.s.hands[id]
  if (!h) return
  if (j.r === m.s.region) {
    close()
    scene.focusOn(h, id, 3)
  } else {
    pendingFocus = id
    toast('msg.focus', { name: t(j.who), place: t(regions[j.r].key) })
    sail(j.r)
  }
}
// One helper with three in-place upgrade buttons.
// What a helper carries, from where to where (1.14.2), e.g. 搬：面包 面包炉→面包铺、果酱面包台 · ...
function carryText(j: Job) {
  const groups = new Map<string, string[]>()
  for (const [a, b] of m.jobRoutes(j)) {
    const from = P[a],
      to = P[b]
    if (!from || !to) continue
    const items = from.kind === 'land' ? from.items.filter((g) => m.takesList(to).includes(g)) : [m.cargoOf(from)]
    const allowed = m.s.staffCfg[j.id]?.items
    const shown = items.filter((g) => g >= 0 && (!allowed?.length || allowed.includes(g)))
    if (!shown.length) continue
    const key = shown.map((g) => t(goods[g])).join('/') + ' ' + t(from.key)
    groups.set(key, [...(groups.get(key) || []), t(to.key)])
  }
  const parts = [...groups].map(([k, to]) => k + '→' + [...new Set(to)].join('、'))
  if (j.at && P[j.at]) parts.push(t('ui.staff.at', { place: t(P[j.at].key) }))
  if (j.targets.length) parts.push(t('ui.staff.tend'))
  return parts.length ? t('ui.staff.carries', { list: parts.join(' · ') }) : ''
}
function helperRow(j: Job, costs: (() => number)[]) {
  const s = m.s
  const r1 = row(t(j.who) + ' · ' + t(j.key), '', '', icons.get('p' + j.look) || personIcon(j.look))
  const sub = document.createElement('small')
  r1.querySelector('strong')!.after(sub)
  const what = carryText(j)
  if (what) {
    const line = document.createElement('small')
    line.className = 'carries'
    line.textContent = what
    sub.after(line)
  }
  live.push(() => {
    const lv = s.hired[j.id].lv
    const stat = [helperWalk(lv[0]).toFixed(1), helperCarry(lv[1]), helperWork(lv[2]).toFixed(2)]
    sub.textContent = t(regions[j.r].key) + ' · ' + upKinds.map((k, i) => t('up.h' + k) + ' ' + t('info.lv', { n: lv[i] }) + ' (' + stat[i] + ')').join(' · ')
  })
  const box = document.createElement('div')
  box.className = 'ups'
  r1.append(box)
  for (const [i, k] of upKinds.entries()) priceButton(box, costs[i], (c) => t('up.h' + k) + (c ? ' ' + c : ' ' + t('up.max')), () => m.upgradeHelper(j.id, i), 'hup-' + j.id + '-' + i, 'primary small')
  return r1
}
function team(keep = false) {
  panel(t('nav.team'), keep)
  const s = m.s
  const cashLine = text('')
  live.push(() => (cashLine.textContent = t('hud.cash') + '  ' + fmt(s.cash) + '　' + t('ui.earn')))
  refreshLive()
  const hired = jobs.filter((j) => s.hired[j.id])
  if (!hired.length) text(t('ui.nohire'))
  for (const r of regions) {
    const mine = hired.filter((j) => j.r === r.id)
    if (!mine.length) continue
    heading(t(r.key))
    for (const j of mine) {
      const r1 = helperRow(j, upKinds.map((_, i) => () => (s.hired[j.id].lv[i] < maxLevel ? jobUpCost(j, s.hired[j.id].lv[i]) : 0)))
      button(r1.querySelector('.ups') as HTMLElement, t('act.locate'), () => locate(j.id), 'small', false, 'find-' + j.id)
      if (j.kind === 'carry' || j.routes.length) button(r1.querySelector('.ups') as HTMLElement, t('ui.staff.cfg'), () => staffPanel(j), 'small', false, 'cfg-' + j.id)
      // Tapping anywhere on the row (not a button) also finds the helper.
      r1.classList.add('tap')
      r1.addEventListener('click', (ev) => {
        if (!(ev.target as HTMLElement).closest('button')) locate(j.id)
      })
    }
  }
  const open = jobs.filter((j) => !s.hired[j.id] && m.regionOpen(j.r) && m.isOpen(j.need))
  if (open.length) {
    heading(t('ui.walkto'))
    for (const j of open) {
      const pad = m.active.find((p) => p.kind === 'hire' && p.job === j.id)
      const r1 = row(t(j.who) + ' · ' + t(j.key), t(regions[j.r].key) + ' · ' + t('up.hire', { n: j.cost }) + (carryText(j) ? ' · ' + carryText(j) : ''), '', personIcon(j.look))
      if (pad) button(r1, t('act.find'), () => pin(pad), '')
    }
  }
}
function personIcon(k: number) {
  const key = 'p' + k
  if (!icons.has(key)) {
    const c = document.createElement('canvas')
    c.width = c.height = 80
    const g = c.getContext('2d')!
    // (1.15.0: drawn right away; the portrait used to be read out before the drawing, so it stayed blank.)
    g.drawImage(person(k, 0), -12, -40, 104, 120)
    icons.set(key, c.toDataURL())
    return icons.get(key)!
  }
  return icons.get(key)!
}
function pin(p: Station) {
  m.pin = p.id
  close()
}
function sail(to: number) {
  if (!m.regionOpen(to) || to === m.s.region || scene.voyage) return
  close()
  audio.play('sail')
  scene.sail(to)
}
function map() {
  panel(t('nav.map'))
  const s = m.s
  text([t('ui.counter', { n: s.orders }), t('ui.checkins', { n: s.checkins }), t('ui.burgers', { n: s.served }), t('hud.rep', { n: rep(s) })].join('　'))
  if (m.pin)
    wide('ui.stop', () => {
      m.pin = ''
      close()
    })
  wide('map.fullbtn', fullMap, 'fullmap', '')
  if (s.open.includes('r1')) wide('nav.logistics', logisticsPanel, 'logistics', '')
  for (const r of regions) {
    const open = m.regionOpen(r.id),
      here = r.id === s.region
    let detail = t('map.desc' + (r.id + 1))
    if (here) detail = t('map.here') + ' · ' + detail
    else if (!open) {
      // (The scene whose ferry leads here: 守护田园's is in the windmill village.)
      const via = stations.find((p) => p.kind === 'gate' && p.to === r.id)
      const prev = regions[via ? via.r : r.id - 1]
      const prevOpen = m.regionOpen(prev.id)
      const got = prevOpen ? statOf(s, prev.id) : 0
      detail = (got >= r.goal.n && prevOpen ? t('map.ready', { n: r.cost }) : t('map.goal', { name: t('goal.' + r.goal.stat), n: got, max: r.goal.n }) + ' ' + t('map.fee', { n: r.cost })) + ' · ' + t(prev.key)
    } else if (m.automated(r.id)) detail = t('ui.auto') + ' · ' + detail
    // New shops (1.15.0): open, or a goal to save up for, or still to come.
    for (const sh of shops.filter((x) => x.r === r.id)) {
      const cost = P[sh.plot].cost
      detail += ' · ' + (m.isOpen(sh.group) ? t('map.shop.open', { name: t(sh.key) }) : t(open ? 'map.shop.goal' : 'map.shop.later', { name: t(sh.key), n: fmt(cost) }))
    }
    const r1 = row(t(r.key) + (open ? '' : ' · ' + t('map.locked')), detail, open ? (here ? 'map' : 'boat') : 'lock')
    if (open && !here) button(r1, t('act.sail'), () => sail(r.id), 'primary', false, 'sail' + r.id)
    else if (!open && r.id > 0 && m.regionOpen(r.id - 1)) {
      const gate = stations.find((p) => p.kind === 'gate' && p.to === r.id)
      if (gate && gate.r === s.region) button(r1, t('act.find'), () => pin(gate), '')
    }
  }
}
function inventory() {
  const s = m.s
  panel(t('hud.bag'))
  text(t('hud.count', { used: s.bag.length, max: m.max }))
  const counts = goods.map((_, i) => s.bag.filter((g) => g === i).length)
  if (!counts.some(Boolean)) text(t('ui.empty'))
  counts.forEach((n, i) => {
    if (!n) return
    const r = row(t(goods[i]) + ' × ' + n, price[i] ? t('info.price', { n: price[i] }) : '', 'i' + i)
    button(r, t('act.detail'), () => itemCard(i), 'small', false, 'detail-' + i)
    const options = m.active.filter((p) => {
      if (p.kind === 'make') return slots(p).includes(i)
      if (p.kind === 'shelf' || p.kind === 'ferry') return p.items.includes(i)
      if (p.kind === 'pass') return i === 11
      if (p.kind === 'bath' || p.kind === 'spring') return p.items[0] === i
      if (p.kind === 'room') return i === 19
      if (p.kind === 'source') return p.water && i === 18
      return false
    })
    for (const p of options.slice(0, 3)) button(r, t(p.key), () => pin(p), '')
  })
}
// Shipping crate: contents, what the next boat takes, what is on the boat, and per-item routing.
const limitSteps = [-1, 0, 5, 10, 20]
function crateSettings(p: Station, keep = false) {
  const s = m.s,
    st = m.sta(p.id)
  panel(t(p.key), keep)
  text(t('ui.ship.how'))
  const period = boatPeriod(s.boat.lv)
  const countdown = text('')
  live.push(() => (countdown.textContent = s.boat.t > period - 2.5 ? t('ui.boatdock') : t('ui.nextboat', { n: Math.ceil(Math.max(0, s.boat.t)) })))
  if (!p.items.length) text(t('ui.crate.info'))
  for (const [k, g] of p.items.entries()) {
    const rule = m.rule(p.id, g)
    const r = row(t(goods[g]), '', 'i' + g)
    const sub = document.createElement('small')
    r.querySelector('strong')!.after(sub)
    live.push(() => {
      const best = m.destinations(g, p.r)[0]
      sub.textContent = t('info.stock', { n: st.i[k], max: p.cap }) + (best ? ' · ' + t('ui.wanted', { place: t(regions[best.r].key) }) : '')
    })
    const box = document.createElement('div')
    box.className = 'ups'
    r.append(box)
    button(box, t('act.detail'), () => itemCard(g), 'small', false, 'detail-' + g)
    if (!m.takers(g, p.r).length) text(t('ui.nodest'), 'dim')
    const limitLabel = (lim: number) => (lim < 0 ? t('ui.ship.auto') : lim === 0 ? t('ui.ship.off') : t('ui.ship.n', { n: lim }))
    button(box, limitLabel(rule.limit), () => {
      const i = limitSteps.indexOf(rule.limit)
      m.setRule(p.id, g, { limit: limitSteps[(i + 1) % limitSteps.length] })
      void save()
      crateSettings(p, true)
    }, rule.limit === 0 ? 'small' : 'primary small', false, 'ship-' + p.id + '-' + g)
    // Destination (1.11.0): every product has one or two fitting places, so the choice is simply
    // auto (where it is asked for) → each open destination → do not ship.
    const places = regions.filter((reg) => reg.id !== p.r && m.regionOpen(reg.id) && shipTargets(g, p.r).some((q) => q.r === reg.id && m.isOpen(q.group)))
    const chosen = rule.limit === 0 ? -2 : rule.mode === 'manual' ? +(Object.keys(rule.split).find((k) => rule.split[k] > 0) ?? -1) : -1
    const label = chosen === -2 ? t('ui.dest.off') : chosen >= 0 ? t('ui.dest', { place: t(regions[chosen].key) + (demandWave(chosen) > 1.15 ? ' ↑' : '') }) : t('ui.dest.auto')
    button(box, label, () => {
      const order = [-1, ...places.map((reg) => reg.id), -2]
      const next = order[(order.indexOf(chosen) + 1) % order.length]
      if (next === -2) m.setRule(p.id, g, { limit: 0 })
      else if (next === -1) m.setRule(p.id, g, { limit: rule.limit === 0 ? -1 : rule.limit, mode: 'auto', split: {} })
      else m.setRule(p.id, g, { limit: rule.limit === 0 ? -1 : rule.limit, mode: 'manual', split: { [next]: 1 } })
      void save()
      crateSettings(p, true)
    }, chosen === -1 ? 'small' : 'primary small', false, 'mode-' + p.id + '-' + g)
  }
  heading(t('ui.nextload'))
  const next = text('')
  live.push(() => {
    const load = m.nextLoad(p.r)
    next.textContent = load.length ? load.map(([g, n, to]) => t(goods[g]) + ' ×' + n + ' → ' + t(regions[to].key)).join('　') : t('ui.nextloadNone')
  })
  heading(t('ui.cargo'))
  const cargo = text('')
  live.push(() => {
    const counts = new Map<string, number>()
    for (const c of s.boat.cargo) counts.set(c.g + '>' + c.to, (counts.get(c.g + '>' + c.to) || 0) + 1)
    cargo.textContent = counts.size
      ? [...counts].map(([key, n]) => t(goods[+key.split('>')[0]]) + ' ×' + n + (+key.split('>')[1] >= 0 ? ' → ' + t(regions[+key.split('>')[1]].key) : '')).join('　')
      : t('ui.cargoEmpty')
  })
  wide('nav.logistics', logisticsPanel, 'logistics', '')
  text(t('ui.clerkTip'), 'dim')
  refreshLive()
  if (p.id !== m.target) wide('act.find', () => pin(p))
}
// Product info card: what it is, where it is made, used and sold, and who wants it now.
function itemCard(g: number) {
  panel(t(goods[g]))
  row(t(goods[g]), price[g] ? t('info.price', { n: price[g] }) : '', 'i' + g)
  const made = stations.filter((q) => (q.kind === 'make' || q.kind === 'source') && q.item === g && m.exists(q)).map((q) => t(regions[q.r].key) + '·' + t(q.key))
  if (made.length) text(t('ui.item.made', { places: [...new Set(made)].join('、') }))
  const used = stations.filter((q) => q.kind === 'make' && q.recipe.includes(g) && m.regionOpen(q.r) && m.isOpen(q.group)).map((q) => t(regions[q.r].key) + '·' + t(q.key) + '→' + t(goods[q.item]))
  if (used.length) text(t('ui.item.used', { places: [...new Set(used)].join('、') }))
  const sold = stations.filter((q) => ((q.kind === 'shelf' && !q.store) || q.kind === 'pass') && (q.kind === 'pass' ? q.item === g : q.items.includes(g)) && m.regionOpen(q.r) && m.isOpen(q.group))
  if (sold.length) text(t('ui.item.sold', { places: sold.map((q) => t(regions[q.r].key) + '·' + t(q.key)).join('、') }))
  // How it travels: conveyors or cable cars that carry it, helpers whose routes include it, the boat, you.
  const ways: string[] = []
  const carriers = machines.filter((mc) => (mc.kind === 'belt' || mc.kind === 'cable') && mc.from && P[mc.from]?.item === g && m.regionOpen(mc.r))
  if (carriers.some((mc) => mc.kind === 'belt')) ways.push(t('ui.item.viabelt'))
  if (carriers.some((mc) => mc.kind === 'cable')) ways.push(t('ui.item.viacable'))
  if (jobs.some((j) => m.regionOpen(j.r) && j.routes.some(([a]) => P[a]?.item === g))) ways.push(t('ui.item.viastaff'))
  const abroad = [...new Set(regions.filter((reg) => m.regionOpen(reg.id) && crateOf(reg.id)?.items.includes(g)).flatMap((reg) => m.takers(g, reg.id)))]
  if (abroad.length) ways.push(t('ui.item.viaboat', { places: abroad.map((r) => t(regions[r].key)).join('·') }), t('ui.item.vialand'))
  ways.push(t('ui.item.viayou'))
  text(t('ui.item.via', { ways: ways.join('，') }))
  heading(t('ui.item.demand'))
  const takers = stations
    .filter((q) => (q.kind === 'shelf' || q.kind === 'pass' || q.kind === 'make') && m.regionOpen(q.r) && m.isOpen(q.group) && (q.kind === 'make' ? q.recipe.includes(g) : q.kind === 'pass' ? q.item === g : q.items.includes(g)))
    .map((q) => ({ q, room: m.room(q, g), local: madeIn(q.r).includes(g) }))
    .sort((a, b) => b.room - a.room)
  if (!takers.length) text(t('ui.item.none'))
  for (const { q, room: n, local } of takers.slice(0, 10)) {
    const unit = q.kind === 'make' ? '—' : fmt(Math.round(price[g] * (local ? 1 : importPremium[q.r])))
    const wave = demandWave(q.r)
    row(t(regions[q.r].key) + '·' + t(q.key) + (wave > 1.15 ? ' ↑' : wave < 0.85 ? ' ↓' : ''), t('ui.item.room', { place: t(regions[q.r].key), n, price: unit }), q.kind === 'make' ? 'gear' : 'boat')
  }
  wide('act.close', close)
}
// Logistics overview: every scene on one map with animated routes, flow per minute and shortages.
function logisticsPanel() {
  panel(t('nav.logistics'))
  const s = m.s
  const svgNS = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(svgNS, 'svg')
  svg.setAttribute('viewBox', '0 0 540 320')
  svg.setAttribute('class', 'logi')
  // Four scenes to a row (1.18.0: a third row for the town and what comes after it).
  const pos = (r: number) => ({ x: 75 + (r % 4) * 130, y: 55 + Math.floor(r / 4) * 105 })
  const rates = m.flowRates()
  const planned = regions.filter((r) => m.regionOpen(r.id)).flatMap((r) => m.nextLoad(r.id).map(([g, n, to]) => ({ from: r.id, to, g, perMin: 0, n })))
  const pairs = new Map<string, { from: number; to: number; perMin: number; items: Set<number>; planned: boolean }>()
  for (const f of rates) {
    const key = f.from + '>' + f.to,
      row = pairs.get(key) || { from: f.from, to: f.to, perMin: 0, items: new Set<number>(), planned: false }
    row.perMin += f.perMin
    row.items.add(f.g)
    pairs.set(key, row)
  }
  for (const f of planned) {
    const key = f.from + '>' + f.to
    if (!pairs.has(key)) pairs.set(key, { from: f.from, to: f.to, perMin: 0, items: new Set([f.g]), planned: true })
    else pairs.get(key)!.items.add(f.g)
  }
  for (const route of pairs.values()) {
    const a = pos(route.from),
      b = pos(route.to)
    const mx = (a.x + b.x) / 2,
      my = (a.y + b.y) / 2 - (route.from < route.to ? 34 : -34)
    const d = 'M' + a.x + ',' + a.y + ' Q' + mx + ',' + my + ' ' + b.x + ',' + b.y
    const path = document.createElementNS(svgNS, 'path')
    path.setAttribute('d', d)
    path.setAttribute('class', 'route' + (route.planned ? ' planned' : ''))
    path.setAttribute('stroke-width', String(route.planned ? 2 : Math.min(8, 2 + route.perMin / 4)))
    svg.append(path)
    // A marker travels along every live route, so the flow direction is obvious at a glance.
    if (!route.planned && !s.motion) {
      const dot = document.createElementNS(svgNS, 'circle')
      dot.setAttribute('r', '5')
      dot.setAttribute('class', 'dot')
      const mo = document.createElementNS(svgNS, 'animateMotion')
      mo.setAttribute('dur', (2.2 + ((route.from * 7 + route.to) % 5) * 0.3).toFixed(1) + 's')
      mo.setAttribute('repeatCount', 'indefinite')
      mo.setAttribute('path', d)
      dot.append(mo)
      svg.append(dot)
    }
    const label = document.createElementNS(svgNS, 'text')
    label.setAttribute('x', String(mx))
    label.setAttribute('y', String((a.y + my * 2 + b.y) / 4 - 6))
    label.setAttribute('class', 'flow')
    label.textContent = [...route.items].slice(0, 3).map((g) => t(goods[g])).join('·') + (route.planned ? '' : ' ' + t('ui.flow.rate', { n: Math.round(route.perMin * 10) / 10 }))
    svg.append(label)
  }
  for (const r of regions) {
    const p = pos(r.id),
      open = m.regionOpen(r.id)
    const node = document.createElementNS(svgNS, 'circle')
    node.setAttribute('cx', String(p.x))
    node.setAttribute('cy', String(p.y))
    node.setAttribute('r', '26')
    node.setAttribute('class', 'node' + (open ? '' : ' closed') + (r.id === s.region ? ' here' : ''))
    svg.append(node)
    const name = document.createElementNS(svgNS, 'text')
    name.setAttribute('x', String(p.x))
    name.setAttribute('y', String(p.y + 46))
    name.setAttribute('class', 'name' + (open ? '' : ' closed'))
    name.textContent = t(r.key)
    svg.append(name)
    const wave = demandWave(r.id)
    if (open && wave > 1.15) {
      const up = document.createElementNS(svgNS, 'text')
      up.setAttribute('x', String(p.x))
      up.setAttribute('y', String(p.y + 6))
      up.setAttribute('class', 'up')
      up.textContent = '↑'
      svg.append(up)
    }
  }
  content.append(svg)
  text(t('ui.flow.legend'), 'dim')
  const nextStop = regions.find((r) => m.regionOpen(r.id) && s.boat.cargo.some((c) => c.to === r.id))
  text(nextStop ? t('ui.flow.boat', { place: t(nextStop.key), n: Math.ceil(Math.max(0, s.boat.t)) }) : t('ui.nextboat', { n: Math.ceil(Math.max(0, s.boat.t)) }), 'dim')
  heading(t('ui.flow.routes'))
  if (!rates.length) text(t('ui.flow.none'))
  for (const f of rates.sort((a, b) => b.perMin - a.perMin).slice(0, 12)) row(t(goods[f.g]) + '  ' + t(regions[f.from].key) + ' → ' + t(regions[f.to].key), t('ui.flow.rate', { n: Math.round(f.perMin * 10) / 10 }), 'i' + f.g)
  heading(t('ui.flow.short'))
  let shortages = 0
  for (const r of regions) {
    if (!m.regionOpen(r.id)) continue
    for (const q of m.visible(r.id)) {
      for (const [g, from] of m.missing(q)) {
        shortages++
        row(t(r.key) + '·' + t(q.key), t('ui.missing', { place: t(regions[from].key), item: t(goods[g]) }), 'i' + g)
      }
    }
  }
  if (!shortages) text(t('ui.flow.shortNone'))
  // Surplus: goods with nowhere to go right now, so the player can see where stock is piling up.
  heading(t('ui.flow.surplus'))
  let surplus = 0
  for (const r of regions) {
    if (!m.regionOpen(r.id)) continue
    const crate = crateOf(r.id),
      cs = m.sta(crate.id)
    for (const [k, g] of crate.items.entries())
      if (cs.i[k] > 0 && !m.destinations(g, r.id).length) {
        surplus++
        row(t(r.key) + '·' + t(crate.key) + '  ' + t(goods[g]) + ' ×' + cs.i[k], t(m.takers(g, r.id).length ? 'ui.crateWait' : 'ui.surplus.nodest'), 'i' + g)
      }
    for (const [g, n] of m.landing(r.id))
      if (!m.taker(r.id, g)) {
        surplus++
        row(t(r.key) + '·' + t(landOf(r.id).key) + '  ' + t(goods[g]) + ' ×' + n, t('ui.surplus.full'), 'i' + g)
      }
    for (const q of m.visible(r.id))
      if (q.kind === 'make' && m.sta(q.id).n >= q.cap * 0.8) {
        surplus++
        row(t(r.key) + '·' + t(q.key) + '  ' + t(goods[q.item]) + ' ×' + m.sta(q.id).n, t('ui.surplus.pile'), 'i' + q.item)
      }
  }
  if (!surplus) text(t('ui.flow.surplusNone'))
}
// Requests a station has open, with a warning for any that cannot be filled.
function requestRows(p: Station) {
  heading(t('ui.reqs'))
  const reqs = m.requests(p.r).filter((q) => q.p.id === p.id)
  if (!reqs.length) text(t('ui.reqsNone'))
  for (const q of reqs) {
    const why = m.blocker(p, q.g)
    row(t('ui.req', { item: t(goods[q.g]), n: q.n }), why ? '⚠ ' + m.needText(q.p, q.g) : '', 'i' + q.g)
  }
}
// Per-product choices of a counter or workshop: accept or not, and a target stock (10 / 20 / all).
function acceptRow(p: Station, g: number, r1: HTMLElement) {
  const box = document.createElement('div')
  box.className = 'ups'
  r1.append(box)
  button(box, t('act.detail'), () => itemCard(g), 'small', false, 'detail-' + g)
  const on = m.accepts(p, g)
  button(box, t(on ? 'ui.accept.on' : 'ui.accept.off'), () => {
    const all = m.takesList(p),
      cur = all.filter((x) => m.accepts(p, x))
    m.setCfg(p.id, { accept: on ? cur.filter((x) => x !== g) : [...cur, g] })
    inspect(p, true)
  }, on ? 'primary small' : 'small', false, 'accept-' + p.id + '-' + g)
  const tg = m.targetOf(p, g),
    def = m.defaultTarget(p, g)
  const steps = [...new Set([def, 10, 20, p.cap])]
  button(box, t('ui.target', { n: tg }), () => {
    const next = steps[(steps.indexOf(tg) + 1) % steps.length]
    const target = { ...(m.s.cfg[p.id]?.target || {}) }
    if (next === def) delete target[g]
    else target[g] = next
    m.setCfg(p.id, { target })
    inspect(p, true)
  }, tg === def ? 'small' : 'primary small', false, 'target-' + p.id + '-' + g)
}
// A helper's assignment: product filter and routes.
function staffPanel(j: Job, keep = false) {
  const s = m.s
  panel(t(j.who) + ' · ' + t(j.key), keep)
  const cfg = s.staffCfg[j.id] || {}
  text(cfg.items?.length ? t('ui.staff.items') : t('ui.staff.any'))
  text(t('ui.staff.hint'), 'dim')
  const pairs: [string, string][] = cfg.routes?.length ? cfg.routes : [...j.routes, ...m.gapRoutes(j.r)]
  const items = [...new Set(pairs.flatMap(([a]) => (P[a] ? (P[a].kind === 'land' ? P[a].items : [m.cargoOf(P[a])]) : [])))].filter((g) => g >= 0)
  for (const g of items) {
    const on = !cfg.items?.length || cfg.items.includes(g)
    const r1 = row(t(goods[g]), '', 'i' + g)
    button(r1, t(on ? 'ui.staff.on' : 'ui.staff.off'), () => {
      const cur = cfg.items?.length ? cfg.items : items
      m.setStaffCfg(j.id, { items: on ? cur.filter((x) => x !== g) : [...cur, g] })
      staffPanel(j, true)
    }, on ? 'primary small' : 'small', false, 'sitem-' + j.id + '-' + g)
  }
  heading(t('ui.staff.routes'))
  const all: [string, string][] = [...j.routes, ...m.gapRoutes(j.r)]
  for (const [a, b] of all) {
    if (!P[a] || !P[b]) continue
    const on = !cfg.routes?.length || cfg.routes.some(([x, y]) => x === a && y === b)
    const r1 = row(t(P[a].key) + ' → ' + t(P[b].key), j.routes.some(([x, y]) => x === a && y === b) ? '' : t('ui.gap'), P[b].kind === 'ferry' ? 'boat' : 'gear')
    button(r1, t(on ? 'opt.on' : 'opt.off'), () => {
      const cur = cfg.routes?.length ? cfg.routes : all
      m.setStaffCfg(j.id, { routes: on ? cur.filter(([x, y]) => !(x === a && y === b)) : [...cur, [a, b]] })
      staffPanel(j, true)
    }, on ? 'primary small' : 'small', false, 'sroute-' + j.id + '-' + a + '-' + b)
  }
  button(content, t('act.locate'), () => locate(j.id), 'wide', false, 'find-' + j.id)
}
// A conveyor, sorter, rail or cable car: what it carries, where, the items riding it, and its filter.
function beltPanel(mc: Machine, keep = false) {
  const s = m.s
  panel(t(mc.key) + ' · ' + t(regions[mc.r].key), keep)
  const st = s.mach[mc.id]
  const from = P[mc.from]
  text(mc.kind === 'sorter' ? t('mach.d.sorter', { from: t(from.key), to: mc.to.map((id) => t(P[id].key)).join('、') }) : t('ui.belt.route', { from: t(from.key), to: mc.to.map((id) => t(P[id].key)).join('、') }))
  const carried = m.beltItems(mc)
  text(t('ui.belt.carry', { items: carried.length ? carried.map((g) => t(goods[g])).join('、') : '—' }) + ' · ' + t('ui.belt.track', { n: st?.items.length || 0 }))
  const all = from.kind === 'land' ? from.items : mc.kind === 'rail' ? [19] : [from.item]
  if (all.length > 1 || from.kind === 'land') text(t('ui.belt.filter'), 'dim')
  for (const g of all) {
    const on = carried.includes(g)
    const r1 = row(t(goods[g]), '', 'i' + g)
    button(r1, t('act.detail'), () => itemCard(g), 'small', false, 'detail-' + g)
    button(r1, t(on ? 'ui.belt.on' : 'ui.belt.off'), () => {
      m.setBeltCfg(mc.id, { items: on ? carried.filter((x) => x !== g) : [...carried, g] })
      beltPanel(mc, true)
    }, on ? 'primary small' : 'small', false, 'bitem-' + mc.id + '-' + g)
  }
  if (mc.kind === 'sorter') mc.to.forEach((id, k) => text(t('ui.belt.spur', { n: k + 1, to: t(P[id].key) })))
  heading(t('ui.reqs'))
  const reqs = m.requests(mc.r).filter((q) => mc.to.includes(q.p.id) && all.includes(q.g))
  if (!reqs.length) text(t('ui.reqsNone'))
  for (const q of reqs) {
    const why = m.blocker(q.p, q.g)
    row(t(q.p.key) + '：' + t('ui.req', { item: t(goods[q.g]), n: q.n }), why ? '⚠ ' + m.needText(q.p, q.g) : '', 'i' + q.g)
  }
}
function inspect(p: Station, keep = false) {
  const s = m.s,
    st = m.sta(p.id)
  if (p.kind === 'ferry') return crateSettings(p, keep)
  panel(t(p.key), keep)
  if (p.kind === 'land') {
    text(t('ui.land.info'))
    for (const [k, g] of p.items.entries()) {
      const dest = m.visible(p.r).find((q) => q.kind !== 'land' && importsOf(q).includes(g))
      const r1 = row(t(goods[g]), t('info.stock', { n: st.i[k], max: p.cap }) + (dest ? ' · ' + t('ui.goesto', { place: t(dest.key) }) : ''), 'i' + g)
      button(r1, t('act.detail'), () => itemCard(g), 'small', false, 'detail-' + g)
    }
    text(t(m.dockStaffed(p.r) ? 'ui.clerkTip' : 'ui.dockhand'), 'dim')
  } else if (p.kind === 'make') {
    const r0 = row(t(goods[p.item]), t('info.time', { n: p.time }) + ' · ' + t('info.stock', { n: st.n, max: p.cap }), 'i' + p.item)
    button(r0, t('act.detail'), () => itemCard(p.item), 'small', false, 'detail-' + p.item)
    const rt = m.routesOf(p)
    const parts = rt.local.map((l) => l.name + '（' + t(l.via) + '）')
    if (rt.abroad.length) parts.push(rt.abroad.map((r) => t(regions[r].key)).join('·') + '（' + t('ui.via.boat') + '）')
    if (parts.length) text(t('ui.sendto', { places: parts.join(' ') }))
    slots(p).forEach((a, k) => {
      const ri = row(t('info.needs', { item: t(goods[a]), n: p.recipe.filter((z) => z === a).length }), t('info.stock', { n: st.i[k], max: p.cap }), 'i' + a)
      acceptRow(p, a, ri)
    })
    if (price[p.item]) text(t('info.price', { n: price[p.item] }))
    requestRows(p)
  } else if (p.kind === 'source') {
    const r0 = row(t(goods[p.item]), t('info.stock', { n: st.n, max: p.cap }) + ' · ' + t('info.time', { n: p.time }) + (p.water ? ' · ' + t('info.water', { n: Math.round(st.w * 100) }) : ''), 'i' + p.item)
    button(r0, t('act.detail'), () => itemCard(p.item), 'small', false, 'detail-' + p.item)
    const rt = m.routesOf(p)
    if (rt.local.length) text(t('ui.sendto', { places: rt.local.map((l) => l.name + '（' + t(l.via) + '）').join(' ') }))
    text(t(p.id === 'h.well' ? 'ui.well.info' : 'ui.source'))
  } else if (p.kind === 'shelf') {
    text(t('ui.shop.theme', { items: p.items.map((g) => t(goods[g])).join('、') }))
    text(t('ui.shop.hint'), 'dim')
    const local = (g: number) => madeIn(p.r).includes(g)
    p.items.forEach((g, j) => {
      const r1 = row(t(goods[g]), t('info.stock', { n: st.i[j], max: p.cap }) + ' · ' + t(local(g) ? 'info.price' : 'info.ship', { n: Math.round(price[g] * (local(g) ? 1 : importPremium[p.r])) }), 'i' + g)
      acceptRow(p, g, r1)
    })
    requestRows(p)
  } else if (p.kind === 'plot') {
    text(t('plot.stand'))
    text(t('info.buy', { n: p.cost, cash: s.cash }))
    button(content, priceLabel(p.cost - st.paid, 'plot.buy'), () => {
      if (m.buyPad(p)) close()
    }, 'wide primary', s.cash < p.cost - st.paid)
    return
  } else if (p.kind === 'hire') {
    const j = jobById[p.job]
    row(t(j.who) + ' · ' + t(j.key), t('up.hire', { n: j.cost }), '', personIcon(j.look))
    text(t('plot.stand'))
    button(content, priceLabel(j.cost - st.paid, 'up.hire'), () => {
      if (m.buyPad(p)) close()
    }, 'wide primary', s.cash < j.cost - st.paid)
    return
  } else if (p.kind === 'build') {
    const mc = machineById[p.machine]
    row(t(mc.key), t('mach.d.' + mc.kind, { from: mc.from ? t(P[mc.from].key) : '', to: mc.to[0] ? t(P[mc.to[0]].key) : '' }), 'gear')
    text(t('plot.stand'))
    button(content, priceLabel(mc.cost - st.paid, 'plot.buy'), () => {
      if (m.buyPad(p)) close()
    }, 'wide primary', s.cash < mc.cost - st.paid)
    return
  } else if (p.kind === 'deco' && !s.open.includes(p.id)) {
    text(t('plot.stand'))
    button(content, priceLabel(p.cost - st.paid, 'plot.buy'), () => {
      if (m.buyPad(p)) close()
    }, 'wide primary', s.cash < p.cost - st.paid)
    return
  } else if (p.kind === 'gate' || p.kind === 'dock') {
    if (p.kind === 'gate' && !m.regionOpen(p.to)) {
      const r = regions[p.to]
      text(t('map.goal', { name: t('goal.' + r.goal.stat), n: statOf(s, p.r), max: r.goal.n }))
      if (m.canBuy(p)) button(content, priceLabel(p.cost - st.paid, 'plot.buy'), () => {
        if (m.buyPad(p)) close()
      }, 'wide primary', s.cash < p.cost - st.paid)
      else text(t('map.fee', { n: p.cost }))
    } else {
      text(t('ui.travel'))
      for (const r of regions) if (m.regionOpen(r.id) && r.id !== s.region) wide('act.visit', () => sail(r.id), 'sail' + r.id).textContent = t('act.visit', { name: t(r.key) })
    }
    return
  } else if (p.kind === 'till') text(t('ui.till') + ' ' + t('ui.orders', { n: s.guests.filter((g) => g.flow === p.id && g.st === 3).length }))
  else if (p.kind === 'pass') {
    text(t('ui.bell') + ' ' + t('ui.orders', { n: s.guests.filter((g) => g.flow === p.id && g.st === 3).length }))
    const r0 = row(t(goods[p.item]), t('info.stock', { n: st.n, max: p.cap }), 'i' + p.item)
    acceptRow(p, p.item, r0)
    requestRows(p)
  }
  else if (p.kind === 'desk') text(t('ui.desk.info') + ' ' + t('ui.orders', { n: s.guests.filter((g) => g.flow === p.id && g.st === 3).length }))
  else if (p.kind === 'room') text(t('ui.room.info') + ' ' + t(st.t === 1 ? 'ui.stay' : st.t === 2 ? 'ui.dirty' : st.w ? 'ui.clean' : 'ui.towel'))
  else if (p.kind === 'bath') text(t('ui.bath.info') + ' ' + t('info.stock', { n: st.n, max: p.cap }))
  else if (p.kind === 'laundry') text(t('ui.laundry.info') + ' ' + t('info.stock', { n: st.n, max: p.cap }))
  else if (p.kind === 'spring') text(t('ui.spring.info') + ' ' + t('info.stock', { n: st.n, max: p.cap }))
  else if (p.kind === 'table') text(t('ui.wipe'))
  else if (p.kind === 'deco') text(t(p.key))
  if (p.id !== m.target) wide('act.find', () => pin(p))
}
// What the last migration did with goods that had been sent where nothing could use them.
function tidyPanel() {
  const s = m.s
  if (!s.tidy.length) return
  panel(t('save.tidy'))
  text(t('save.tidyInfo'))
  const place = (id: string) => (id === 'boat' ? t('tidy.boat') : P[id] ? t(regions[P[id].r].key) + '·' + t(P[id].key) : id)
  let refunded = 0
  for (const a of s.tidy) {
    refunded += a.cash
    row(t(a.to ? 'tidy.home' : 'tidy.cash', { item: t(goods[a.g]), n: a.n, from: place(a.from), to: a.to ? place(a.to) : '', c: fmt(a.cash) }), '', 'i' + a.g)
  }
  if (refunded) text(t('hud.gain', { n: fmt(refunded) }), 'dim')
  wide('act.close', () => {
    s.tidy = []
    void save()
    close()
  }, 'tidyclose')
}
async function backup() {
  panel(t('save.menu'))
  text(t('web.why'))
  text(t('web.copyTip'))
  wide('save.out', exportCode, 'export')
  wide('save.in', importCode, 'import', '')
  const old = await store.read(true).catch(() => undefined)
  if (old && $('heading').textContent === t('save.menu')) wide('save.old', () => confirmImport(old, true), 'undo', '')
  if ($('heading').textContent === t('save.menu')) wide('save.auto', autoBackups, 'autos', '')
}
// The rolling automatic snapshots (and any older save kept aside), newest first: pick one to restore.
async function autoBackups() {
  panel(t('save.auto'))
  text(t('save.autoTip'))
  const list = await store.recoverable().catch(() => [])
  if ($('heading').textContent !== t('save.auto')) return
  if (!list.length) text(t('save.autoNone'), 'dim')
  list.forEach((a, k) => {
    const when = new Date(a.at || a.s.at).toLocaleString('zh-CN')
    button(row(when, t('save.preview', { place: t(regions[a.s.region].key), n: Math.round(a.s.cash) })), t('save.pick'), () => confirmImport(a.s, false, 'save.auto'), '', false, 'auto-' + k)
  })
  wide('act.back', backup, 'autoback')
}
function area() {
  const a = document.createElement('textarea')
  a.id = 'code'
  a.spellcheck = false
  a.autocapitalize = 'none'
  a.setAttribute('autocorrect', 'off')
  a.setAttribute('aria-label', t('save.code'))
  content.append(a)
  a.onfocus = () =>
    setTimeout(() => {
      if (a.isConnected) a.scrollIntoView({ block: 'nearest' })
    }, 300)
  return a
}
function exportCode() {
  panel(t('save.out'))
  m.s.exported = Date.now()
  void save()
  const a = area()
  a.value = encode(m.s)
  a.readOnly = true
  const caption = text(t('web.copyTip'))
  wide(
    'save.file',
    () => {
      const d = new Date(),
        pad2 = (n: number) => String(n).padStart(2, '0')
      const name = 'huadu-save-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json'
      const body = JSON.stringify({ game: 'petal-ferry-market', version: stamp.version, savedAt: d.toISOString(), cash: m.s.cash, region: m.s.region, code: a.value }, null, 1)
      const url = URL.createObjectURL(new Blob([body], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = name
      document.body.append(link)
      link.click()
      link.remove()
      setTimeout(() => URL.revokeObjectURL(url), 30000)
      caption.textContent = t('save.fileDone')
    },
    'download',
  )
  wide(
    'save.copy',
    async () => {
      try {
        await navigator.clipboard.writeText(a.value)
        caption.textContent = t('save.copied')
      } catch {
        a.focus()
        a.select()
        a.setSelectionRange(0, a.value.length)
        caption.textContent = t('save.manual')
      }
    },
    'copy',
  )
}
function importCode() {
  panel(t('save.in'))
  const a = area()
  a.placeholder = t('save.paste')
  const error = text('')
  const file = document.createElement('input')
  file.type = 'file'
  file.accept = '.json,.txt,application/json,text/plain'
  file.id = 'file'
  file.hidden = true
  content.append(file)
  file.onchange = async () => {
    const f = file.files?.[0]
    if (!f) return
    try {
      const raw = await f.text()
      let code = raw.trim()
      if (code.startsWith('{')) code = String(JSON.parse(code).code || '')
      a.value = code
      confirmImport(decode(code), false)
    } catch {
      error.textContent = t('save.fileBad')
    }
  }
  wide('save.fromFile', () => file.click(), 'fromfile', '')
  wide(
    'save.check',
    () => {
      try {
        const s = decode(a.value)
        a.blur()
        confirmImport(s, false)
      } catch {
        error.textContent = t(/^PFM(?:[3-9]|\d\d)\./.test(a.value.trim()) ? 'save.new' : 'save.bad')
      }
    },
    'verify',
  )
}
function confirmImport(s: State, undo: boolean, title = '') {
  panel(t(title || (undo ? 'save.old' : 'save.in')))
  text(t('save.preview', { place: t(regions[s.region].key), n: s.cash }))
  text(t('save.time', { time: new Date(s.at).toLocaleString('zh-CN') }))
  text(t(undo ? 'save.undo' : 'save.warn'))
  wide('act.cancel', close)
  wide(
    'save.confirm',
    async () => {
      if (busy) return
      busy = true
      const before = m.s
      s.at = Date.now()
      m.replace(s)
      scene.first = true
      scene.fx = []
      const ok = await save(before)
      busy = false
      if (!ok && store.db) {
        m.replace(before)
        close()
        toast('web.space')
        return
      }
      style()
      close()
      toast(ok ? (undo ? 'save.done' : 'save.ok') : 'web.space')
    },
    'confirm',
    'danger',
  )
}
let saver = 0
async function save(before?: State, reset = false) {
  if (!launched) return false
  m.s.at = Math.max(Date.now(), m.s.at)
  try {
    await store.write(m.s, before, reset)
    return true
  } catch {
    if (store.conflict) {
      if ($('heading').textContent !== t('web.other')) {
        panel(t('web.other'))
        wide('web.switch', async () => {
          const current = await store.read()
          if (current) {
            m.replace(current)
            style()
            close()
          }
        })
        wide('save.out', exportCode)
      }
    } else if (Date.now() - mutedAt > 12000) {
      mutedAt = Date.now()
      toast('web.space')
    }
    return false
  }
}
// Minimap and full map (1.13.0) ---------------------------------------------------
// A small picture of the scene in the top-left corner: shops, docks, helpers, animals, the visible area
// and the player. Tapping it opens the full map with points of interest; tapping one of those shows the
// way there with the usual petal trail.
const minimap = document.createElement('button')
minimap.id = 'minimap'
minimap.hidden = true
const miniCanvas = document.createElement('canvas')
minimap.append(miniCanvas)
$('hud').append(minimap)
minimap.addEventListener('click', () => fullMap())
let miniAt = 0,
  needsAt = 0
function drawMinimap(force = false) {
  const s = m.s,
    thumb = scene?.mapThumb
  const show = !!s.minimap && !!thumb && !scene?.voyage && launched
  minimap.hidden = !show
  if (!show || !thumb) return
  const now = performance.now()
  if (!force && now - miniAt < 240) return
  miniAt = now
  minimap.setAttribute('aria-label', t('map.mini', { name: t(regions[s.region].key) }))
  const w = 232,
    h = Math.round((w * thumb.height) / thumb.width),
    dpr = Math.min(2, devicePixelRatio || 1)
  if (miniCanvas.width !== Math.round(w * dpr)) {
    miniCanvas.width = Math.round(w * dpr)
    miniCanvas.height = Math.round(h * dpr)
    miniCanvas.style.width = w + 'px'
    miniCanvas.style.height = h + 'px'
  }
  const g = miniCanvas.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.drawImage(thumb, 0, 0, w, h)
  const reg = regions[s.region],
    kx = w / reg.w,
    ky = h / HEIGHT
  const dot = (x: number, y: number, r: number, fill: string, stroke = '') => {
    g.beginPath()
    g.arc(x * kx, y * ky, r, 0, Math.PI * 2)
    g.fillStyle = fill
    g.fill()
    if (stroke) {
      g.lineWidth = 1.5
      g.strokeStyle = stroke
      g.stroke()
    }
  }
  for (const p of m.active) {
    if (p.kind === 'shelf' || p.kind === 'pass' || p.kind === 'desk') dot(p.x, p.y - 1, 3, '#ffcf4a', '#7a4a1a')
    else if (p.kind === 'gate' || p.kind === 'dock' || p.kind === 'ferry') dot(p.x, p.y - 0.5, 3, '#4fa8e0', '#1a4a6a')
    else if (p.kind === 'plot' && p.opens.startsWith('v.l')) dot(p.x, p.y - 0.5, 3.2, '#9be28a', '#2f6a3a')
  }
  for (const a of m.animals(s.region)) dot(a.x, a.y, 1.8, '#ffffff')
  for (const j of jobs) {
    const hh = s.hands[j.id]
    if (j.r === s.region && s.hired[j.id] && hh) dot(hh.x, hh.y, 1.8, '#3f9a5a')
  }
  // The visible part of the scene.
  const half = (scene.scale.width / scene.zoom / 2) / X
  g.strokeStyle = '#fffbe8'
  g.lineWidth = 1.5
  g.strokeRect((scene.cx / X - half) * kx, 1, half * 2 * kx, h - 2)
  dot(s.player.x, s.player.y, 4, '#ff7a3a', '#ffffff')
}
function fullMap() {
  const s = m.s,
    thumb = scene?.mapThumb
  panel(t('map.full', { name: t(regions[s.region].key) }))
  $('panel').classList.add('wide')
  if (!thumb) return
  const f = s.found
  text(t('map.found', { wild: f.wild || 0, mush: f.mush || 0, fly: f.fly || 0, apple: f.apple || 0, shell: f.shell || 0, chest: s.chests.length, all: spots.filter((sp) => sp.kind === 'chest').length }), 'dim')
  const box = document.createElement('div')
  box.className = 'fullmap'
  const cv = document.createElement('canvas')
  box.append(cv)
  content.append(box)
  const w = Math.max(320, Math.min(content.clientWidth - 8, 1100)),
    h = Math.round((w * thumb.height) / thumb.width),
    dpr = Math.min(2, devicePixelRatio || 1)
  cv.width = Math.round(w * dpr)
  cv.height = Math.round(h * dpr)
  cv.style.width = w + 'px'
  cv.style.height = h + 'px'
  box.style.height = h + 'px'
  const g = cv.getContext('2d')!
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.drawImage(thumb, 0, 0, w, h)
  const reg = regions[s.region],
    kx = w / reg.w,
    ky = h / HEIGHT
  // Points of interest: shops, fields, docks, animals, land for sale, the picnic spot.
  const pois: { id: string; name: string; x: number; y: number; kind: string }[] = []
  for (const p of m.active) {
    if (p.kind === 'shelf' || p.kind === 'pass' || p.kind === 'desk') pois.push({ id: p.id, name: t(p.key), x: p.x, y: p.y, kind: 'shop' })
    else if (p.kind === 'source' && p.sweep && !p.quiet) pois.push({ id: p.id, name: t(p.key), x: p.x, y: p.y, kind: 'field' })
    else if (p.kind === 'gate' || p.kind === 'dock') pois.push({ id: p.id, name: t(p.kind === 'dock' || m.regionOpen(p.to) ? 'ui.dock' : 'ui.gate'), x: p.x, y: p.y, kind: 'dock' })
    else if (p.kind === 'ferry') pois.push({ id: p.id, name: t(p.key), x: p.x, y: p.y, kind: 'dock' })
    else if (p.kind === 'plot' && p.opens.startsWith('v.l')) pois.push({ id: p.id, name: t(p.key) + ' · ' + fmt(p.cost), x: p.x, y: p.y, kind: 'land' })
  }
  const pen = { duck: 'v.nest', cow: 'v.pail', sheep: 'v.wool' }
  for (const pe of pens) if (pe.r === s.region && m.isOpen(pe.group) && P[pen[pe.kind]]) pois.push({ id: pen[pe.kind], name: t('a.' + pe.kind) + ' · ' + t(P[pen[pe.kind]].key), x: (pe.x0 + pe.x1) / 2, y: (pe.y0 + pe.y1) / 2 + 0.6, kind: 'animal' })
  for (const sp of spots) if (sp.r === s.region && sp.kind === 'picnic' && m.isOpen(sp.group)) pois.push({ id: '', name: t(sp.r ? 'map.rest' : 'map.picnic'), x: sp.x, y: sp.y, kind: 'picnic' })
  pois.forEach((q, i) => {
    const b = document.createElement('button')
    b.className = 'poi ' + q.kind + (i % 2 ? ' low' : '')
    b.textContent = q.name
    b.style.left = q.x * kx + 'px'
    b.style.top = (q.y - 1) * ky + 'px'
    if (q.id) {
      b.id = 'poi-' + q.id
      b.onclick = () => {
        m.pin = q.id
        close()
        toast('map.pinned', { name: q.name })
      }
    } else b.disabled = true
    box.append(b)
  })
  const me = document.createElement('span')
  me.className = 'me'
  me.style.left = s.player.x * kx + 'px'
  me.style.top = s.player.y * ky + 'px'
  box.append(me)
  wide('nav.map', map, 'travelmap', '')
}
// Town build mode (1.18.0): the 建造 button above 伙伴 in the town, the build bar, one-finger placing.
const build = buildMode({
  m,
  scene: () => scene,
  ratio: () => ratio,
  toast,
  toast2: say,
  sound: (k, p) => audio.play(k, p || 0),
  changed: () => {
    updateHUD()
    m.commit()
  },
})
// The ride button above 伙伴: get on or off the bicycle or pony.
const rideBtn = document.createElement('button')
rideBtn.id = 'ride'
rideBtn.hidden = true
$('actions').prepend(rideBtn)
rideBtn.onclick = () => {
  m.setRide(!m.s.ride)
  updateRide(true)
}
// 守护田园 (1.20.0): the big 下一波 button. While a wave is on it shows how it is going.
const waveBtn = document.createElement('button')
waveBtn.id = 'nextwave'
waveBtn.hidden = true
$('actions').prepend(waveBtn)
waveBtn.onclick = () => {
  if (m.waveOn) return
  if (build.on) build.close()
  m.startWave()
  updateHUD()
}
// (1.21.0) 自动来波: a small switch under it; while it is on, the button counts down to the next wave.
const autoBtn = document.createElement('button')
autoBtn.id = 'autowave'
autoBtn.hidden = true
waveBtn.after(autoBtn)
autoBtn.onclick = () => {
  const on = !m.s.guard.auto
  m.setAutoWave(on)
  toast(on ? 'msg.autoon' : 'msg.autooff')
  audio.play(on ? 'tip' : 'put')
  updateHUD()
}
let waveKey = ''
function updateWave() {
  const s = m.s,
    here = s.region === GUARD && !scene?.voyage && launched
  waveBtn.hidden = autoBtn.hidden = !here
  if (!here) return
  const on = m.waveOn
  const key = on
    ? t('ui.wave.run', { n: s.guard.wave, a: m.waveScared + m.waveLost, b: m.waveTotal })
    : s.guard.auto
      ? t('ui.wave.soon', { n: s.guard.wave, s: Math.max(1, Math.ceil(m.autoIn)) })
      : t('ui.wave.next', { n: s.guard.wave })
  const auto = t(s.guard.auto ? 'ui.wave.auto' : 'ui.wave.manual')
  if (key + auto === waveKey) return
  waveKey = key + auto
  waveBtn.replaceChildren(key)
  waveBtn.classList.toggle('on', on)
  autoBtn.replaceChildren(auto)
  autoBtn.classList.toggle('on', s.guard.auto)
}
let rideKey = ''
function updateRide(force = false) {
  const s = m.s,
    key = s.mount + ':' + s.ride
  if (!force && key === rideKey) return
  rideKey = key
  rideBtn.hidden = !s.mount
  if (!s.mount) return
  const i = new Image()
  i.src = spriteUrl(s.mount === 2 ? 'pony0' : 'bike0')
  i.alt = ''
  rideBtn.replaceChildren(i, t(s.ride ? 'ride.off' : s.mount === 2 ? 'ride.pony' : 'ride.bike'))
  rideBtn.classList.toggle('on', s.ride)
}
// (1.22.0: a burst of changes, as a road stroke laid with the buildings it joins up, is saved once, a
// moment later, off the frame the finger lifts in. Leaving the page still saves at once.)
let saveTimer = 0
m.commit = () => {
  clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => void save(), 250)
}
bind('upgrade', upgrades)
bind('team', team)
bind('settings', settings)
bind('map', map)
bind('bag', () => inventory())
bind('sound', () => {
  changeOption('mute')
  if (!m.s.mute) {
    audio.unlock()
    audio.play('pick')
  }
})
bind('cash', () => {
  if (shade.hidden) toast('ui.counter', { n: m.s.orders })
})
bind('hint', () => {
  const a = guide(m)
  if (a.id && P[a.id]) inspect(P[a.id])
  else map()
})
bind('buy', () => {
  const p = m.place
  if (!p) return
  if (m.atDock) {
    inspect(p)
    return
  }
  if (m.canBuy(p)) m.buyPad(p)
  updateHUD()
})
for (const [id, ic, key] of [
  ['team', 'team', 'nav.team'],
  ['upgrade', 'upgrade', 'nav.up'],
  ['settings', 'settings', 'nav.settings'],
  ['map', 'map', 'nav.map'],
  ['close', 'close', 'act.close'],
]) {
  $(id).replaceChildren(img(ic))
  $(id).setAttribute('aria-label', t(key))
  if (['team', 'upgrade'].includes(id)) $(id).append(t(key))
}
build.label()
for (const [id, ic] of [
  ['cash', 'money'],
  ['bag', 'bag'],
  ['hint', 'star'],
])
  $(id).replaceChildren(img(ic), document.createElement('span'))
function caption(id: string, v: string) {
  const a = $(id).lastElementChild!
  if (a.textContent !== v) a.textContent = v
}
let shownCash = -1
function updateHUD() {
  if (!shade.hidden) refreshLive()
  const s = m.s
  // The counter rolls toward the real amount instead of jumping.
  if (shownCash < 0 || Math.abs(s.cash - shownCash) > 1e6) shownCash = s.cash
  else shownCash += (s.cash - shownCash) * 0.35
  if (Math.abs(s.cash - shownCash) < 1) shownCash = s.cash
  caption('cash', fmt(shownCash))
  caption('bag', t('hud.count', { used: s.bag.length, max: m.max }))
  $('cash').setAttribute('aria-label', t('hud.cash') + s.cash)
  $('bag').setAttribute('aria-label', t('hud.bag') + s.bag.length)
  const a = guide(m)
  caption('hint', a.text)
  $('hint').hidden = !a.text || !!scene?.voyage
  const p = m.place,
    btn = $('buy') as HTMLButtonElement
  btn.hidden = true
  if (p && m.hold > 0.3 && !scene?.voyage) {
    if (m.atDock) {
      btn.hidden = false
      btn.disabled = false
      btn.textContent = t('act.sail')
    } else if (m.canBuy(p)) {
      const left = padCost(p) - m.sta(p.id).paid
      btn.hidden = false
      btn.disabled = left > s.cash
      const name = p.kind === 'hire' ? t(jobById[p.job].key) : p.kind === 'build' ? t(machineById[p.machine].key) : p.kind === 'gate' ? t(regions[p.to].key) : t(p.key)
      btn.textContent = name + ' · ' + priceLabel(left, p.kind === 'hire' ? 'up.hire' : 'plot.buy')
    }
  }
  const rushEl = $('rush')
  if (s.rushLeft > 0) {
    rushEl.hidden = false
    rushEl.textContent = t('hud.rush', { n: Math.ceil(s.rushLeft) })
  } else if (m.streak >= 5) {
    rushEl.hidden = false
    rushEl.textContent = t('hud.streak', { n: m.streak })
  } else rushEl.hidden = true
}
let finger: number | null = null,
  origin = [0, 0],
  first = [0, 0],
  moved = false,
  down = 0
function stop() {
  const f = finger
  finger = null
  if (f !== null && surface.hasPointerCapture(f)) surface.releasePointerCapture(f)
  m.resetInput()
  stick.classList.remove('live')
  stick.style.left = stick.style.top = ''
  stick.firstElementChild!.removeAttribute('style')
  stick.hidden = m.s.walked
}
function local(e: PointerEvent) {
  const r = surface.getBoundingClientRect()
  return [e.clientX - r.left, e.clientY - r.top]
}
function drawStick(dx: number, dy: number) {
  stick.style.left = origin[0] + 'px'
  stick.style.top = origin[1] + 'px'
  const k = Math.min(1, 36 / (Math.hypot(dx, dy) || 1))
  ;(stick.firstElementChild as HTMLElement).style.transform = 'translate(' + dx * k + 'px,' + dy * k + 'px)'
}
surface.addEventListener('pointerdown', (e) => {
  // In build mode one finger drags the ghost or pans the view instead of walking.
  if (build.on && !(e.target as HTMLElement).closest('button') && shade.hidden && launched) {
    e.preventDefault()
    surface.setPointerCapture(e.pointerId)
    build.down(e)
    return
  }
  if ((e.target as HTMLElement).closest('button') || e.button !== 0 || finger !== null || !shade.hidden || pausedSize || !launched || scene?.voyage) return
  e.preventDefault()
  finger = e.pointerId
  surface.setPointerCapture(finger)
  first = local(e)
  origin = [...first]
  moved = false
  down = performance.now()
  stick.hidden = false
  stick.classList.add('live')
  drawStick(0, 0)
})
surface.addEventListener('pointermove', (e) => {
  if (build.on) build.move(e)
  if (e.pointerId !== finger) return
  const [x, y] = local(e),
    dx = x - origin[0],
    dy = y - origin[1],
    d = Math.hypot(dx, dy)
  if (d > 7) moved = true
  if (d > 70) origin = [x - (dx / d) * 70, y - (dy / d) * 70]
  const v = clamp((d - 7) / 39, 0, 1) / (d || 1)
  m.axis = { x: dx * v, y: dy * v }
  drawStick(dx, dy)
})
surface.addEventListener('pointercancel', (e) => build.cancelPointer(e))
surface.addEventListener('pointerup', (e) => {
  if (build.on) build.up(e)
  if (e.pointerId !== finger) return
  stop()
  if (moved || performance.now() - down > 280 || !shade.hidden) return
  const point = scene.atPoint(first[0] * ratio, first[1] * ratio)
  // Helpers first, then stations, then conveyors and sorters (their track, which ends at a station).
  const helper = jobs.find((j) => j.r === m.s.region && m.s.hands[j.id] && Math.abs(point.x - m.s.hands[j.id].x) <= 0.7 && point.y <= m.s.hands[j.id].y + 0.3 && point.y >= m.s.hands[j.id].y - 2.4)
  const segNear = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      l2 = dx * dx + dy * dy || 1e-6
    const u = clamp(((point.x - a.x) * dx + (point.y - a.y) * dy) / l2, 0, 1)
    return Math.hypot(point.x - (a.x + dx * u), point.y - (a.y + dy * u)) < 0.75
  }
  const belt = machines.find((mc) => mc.r === m.s.region && m.s.mach[mc.id] && (mc.kind === 'belt' || mc.kind === 'sorter' || mc.kind === 'cable' || mc.kind === 'rail') && [mc.path, ...mc.branches].some((pts) => pts.some((q, k) => k > 0 && segNear(pts[k - 1], q))))
  const hit = m.active.find((p) => p.kind !== 'scenery' && Math.abs(point.x - p.x) <= 1.35 && point.y <= p.y + 0.5 && point.y >= p.y - 3.55)
  // An animal (1.12.0) is petted from close by; the tap does nothing else.
  const animal = m.animals(m.s.region).find((a) => Math.abs(point.x - a.x) <= 0.8 && point.y <= a.y + 0.35 && point.y >= a.y - 1.3)
  // A helper in front of a station must not hide it: one passing through or working there yields to
  // the station, one standing idle wins only when the tap is nearer to them.
  let who = helper
  if (helper && hit) {
    const hh = m.s.hands[helper.id]
    const busy = hh.ph === 1 || hh.ph === 2 || hh.ph === 4
    if (busy || Math.hypot(point.x - hh.x, point.y - (hh.y - 1)) > Math.hypot(point.x - hit.x, point.y - (hit.y - 1.2))) who = undefined
  }
  if (animal || who || belt || hit)
    setTimeout(() => {
      if (!(shade.hidden && finger === null)) return
      if (animal) {
        const got = m.pet(animal)
        if (got > 0) toast('ui.pet', { name: t('a.' + animal.kind), n: got })
        else toast(got < 0 ? 'ui.petfar' : 'ui.petlater', { name: t('a.' + animal.kind) })
      } else if (who) staffPanel(who)
      else if (hit) inspect(hit)
      else if (belt) beltPanel(belt)
    }, 30)
})
for (const k of ['lostpointercapture', 'pointercancel'])
  surface.addEventListener(k, (e) => {
    if ((e as PointerEvent).pointerId === finger) stop()
  })
for (const k of ['gesturestart', 'gesturechange', 'gestureend', 'contextmenu', 'dragstart', 'selectstart', 'dblclick', 'touchmove'])
  surface.addEventListener(
    k,
    (e) => {
      if (e.cancelable) e.preventDefault()
    },
    { passive: false },
  )
window.addEventListener('blur', stop)
let game: Phaser.Game,
  scene: Island,
  ratio = 1,
  last = '',
  raf = 0
function resize() {
  const v = window.visualViewport,
    w = Math.round(v?.width || innerWidth),
    h = Math.round(v?.height || innerHeight)
  gameRoot.style.width = w + 'px'
  gameRoot.style.height = h + 'px'
  gameRoot.style.left = (v?.offsetLeft || 0) + 'px'
  gameRoot.style.top = (v?.offsetTop || 0) + 'px'
  if (document.activeElement instanceof HTMLTextAreaElement) return
  const sig = w + ' ' + h
  if (last === sig) return
  last = sig
  stop()
  const warn = $('rotate')
  pausedSize = h > w || w < 640 || h < 420
  warn.classList.toggle('show', pausedSize)
  if (pausedSize) {
    warn.textContent = t(h > w ? 'web.rotate' : 'web.narrow')
    button(warn, t('save.menu'), backup)
  }
  ratio = clamp(window.devicePixelRatio || 1, 1, 1.5)
  if (game?.scale) game.scale.resize(Math.round(w * ratio), Math.round(h * ratio))
}
function queueResize() {
  cancelAnimationFrame(raf)
  raf = requestAnimationFrame(resize)
}
window.addEventListener('resize', queueResize)
window.addEventListener('orientationchange', () => {
  queueResize()
  setTimeout(queueResize, 250)
})
window.visualViewport?.addEventListener('resize', queueResize)
window.visualViewport?.addEventListener('scroll', queueResize)
document.addEventListener('focusout', () => setTimeout(queueResize, 300))
let accum = 0,
  hudTime = 0,
  frames = 0,
  windowStart = performance.now(),
  measured = 0,
  lastInput = performance.now()
document.addEventListener(
  'pointerdown',
  () => {
    lastInput = performance.now()
  },
  { capture: true },
)
function run(dt: number, rate: number) {
  const now = performance.now()
  // (A wave running in front of the player counts as play: the battery saver below waits until it is over,
  // so a wave watched without touching the screen, as with 自动来波, stays smooth, 1.21.0.)
  if (m.axis.x || m.axis.y || (m.waveOn && m.s.region === GUARD)) lastInput = now
  // Phaser 3.90's limiter takes milliseconds. Keep 60 Hz panels on every vsync.
  const loop = game.loop as unknown as { _limitRate: number }
  loop._limitRate = m.s.eco || now - lastInput > 45000 || !shade.hidden ? 32 : 15.7
  frames++
  if (now - windowStart >= 700) {
    measured = (frames * 1000) / (now - windowStart)
    frames = 0
    windowStart = now
  }
  // (Build mode's edge scrolling runs every frame, 1.22.0.)
  if (build.on) build.tick(dt)
  const active = launched && shade.hidden && !pausedSize && !hidden && !busy && !store.conflict && !scene.voyage
  if (active) {
    accum += dt * (fast ? 5 : 1)
    let steps = 0
    while (accum >= 1 / 30 && steps < 12) {
      scene.lastPlayer = { ...m.s.player }
      m.step(1 / 30)
      accum -= 1 / 30
      steps++
    }
    if (accum > 1) accum = 0
    scene.blend = accum * 30
  }
  hudTime -= dt
  saver += dt
  if (hudTime <= 0) {
    hudTime = 0.08
    updateHUD()
    $('fps').textContent = fps ? t('ui.rate', { n: Math.round(measured || rate), g: scene.drawn }) : ''
    // Read-only position and progress for the production smoke test.
    const d = surface.dataset,
      s = m.s
    d.x = s.player.x.toFixed(3)
    d.y = s.player.y.toFixed(3)
    d.place = m.target
    d.region = String(s.region)
    // The town and build mode (1.18.0).
    build.frame()
    const gh = scene.ghost
    d.build = build.on ? (gh ? 'place' : scene.selB >= 0 || scene.selRoad >= 0 ? 'edit' : 'browse') : ''
    d.ghost = gh ? [gh.k, gh.x, gh.y, gh.r, gh.ok ? 1 : 0, gh.cells.length].join(',') : ''
    const hd = scene.ghostHandle()
    d.handle = hd ? Math.round(hd.x / ratio) + ',' + Math.round(hd.y / ratio) : ''
    d.cell = ((X * scene.zoom) / ratio).toFixed(2) + ',' + ((Y * scene.zoom) / ratio).toFixed(2)
    const gm = scene.ghostMiddle()
    d.middle = gm ? Math.round(gm.x / ratio) + ',' + Math.round(gm.y / ratio) : ''
    updateWave()
    d.wave = s.region === GUARD || s.guard.d.length ? ['w' + s.guard.wave, 'd' + s.guard.d.length, 'on' + Number(m.waveOn), 'p' + m.pests.length, 's' + m.waveScared, 'l' + m.waveLost, 'c' + s.guard.cleared, 'u' + s.guard.d.reduce((a, b) => a + b.lv, 0), 'a' + Number(s.guard.auto), 'n' + s.guard.d.filter((b) => b.k === 'net').length].join(',') : ''
    // The road tool (1.22.0): mode, tool, the stroke (cells, new ones), the plan, zoom, buildings no road reaches.
    const dr = scene.roadDraft
    d.road = build.on ? [build.mode, build.tool, dr ? dr.cells.length : 0, dr ? dr.cells.filter((c) => dr.state.get(c) === 'new' || dr.state.get(c) === 'del').length : 0, build.plan ? build.plan.cells.length : -1, build.fingers].join(',') : ''
    d.zoom = scene.buildZoom.toFixed(2)
    d.focus = scene.buildFocus ? scene.buildFocus.x.toFixed(2) + ',' + (isNaN(scene.buildFocus.y) ? 'nan' : scene.buildFocus.y.toFixed(2)) : ''
    d.unlinked = String(s.town.b.filter((b) => !townDef[b.k].deco && !m.townHasRoad(b)).length)
    d.town = s.region === TOWN || s.town.b.length ? ['b' + s.town.b.length, 'road' + s.town.road.length, 'res' + townResidents(s.town), 'lv' + s.town.lv, 'next' + s.town.next].join(',') : ''
    d.bag = s.bag.join(',')
    d.orders = String(s.orders)
    d.cash = String(s.cash)
    d.guests = String(s.guests.filter((g) => g.r === s.region).length)
    d.queue = String(s.guests.filter((g) => g.r === s.region && g.st === 3).length)
    d.hired = Object.keys(s.hired).join(',')
    d.mach = Object.keys(s.mach).join(',')
    d.open = s.open.join(',')
    d.sold = s.sold.join(',')
    d.checkins = String(s.checkins)
    d.served = String(s.served)
    d.washes = String(s.washes)
    d.music = audio.playing ? '1' : '0'
    d.fps = String(Math.round(measured || rate))
    d.voyage = scene.voyage ? '1' : '0'
    d.boat = s.boat.lv + '|' + s.boat.t.toFixed(1) + '|' + s.boat.cargo.map((c) => c.g + '>' + c.to).join('.')
    d.exported = String(s.exported)
    if (m.place) {
      const sc = scene.screenOf({ x: m.place.x, y: m.place.y - 1 })
      d.tap = Math.round(sc.x / ratio) + ',' + Math.round(sc.y / ratio)
    } else d.tap = ''
    d.held = s.guests.filter((g) => g.r === s.region && g.it >= 0 && g.st >= 2 && g.st <= 6).map((g) => g.it).join(',')
    // Compact station states of the current region: id=n|inputs|water|state
    d.st = m.active
      .filter((p) => ['source', 'make', 'shelf', 'room', 'bath', 'laundry', 'pass', 'table', 'spring', 'ferry', 'land'].includes(p.kind))
      .map((p) => {
        const a = m.sta(p.id)
        return p.id + '=' + a.n + '|' + a.i.join('.') + '|' + a.w + '|' + a.t
      })
      .join(' ')
    d.belt = machines
      .filter((mc) => s.mach[mc.id] && (mc.kind === 'belt' || mc.kind === 'rail' || mc.kind === 'cable'))
      .map((mc) => mc.id + ':' + s.mach[mc.id].items.length)
      .join(',')
    // Screen position of each built track in this scene (a sorter's junction), so a test can tap it.
    d.machs = machines
      .filter((mc) => mc.r === s.region && s.mach[mc.id] && mc.path.length > 1)
      .map((mc) => {
        const q = mc.kind === 'sorter' ? mc.path[mc.path.length - 1] : mc.path[Math.floor(mc.path.length / 2)]
        const sc = scene.screenOf(q)
        return mc.id + ':' + Math.round(sc.x / ratio) + ',' + Math.round(sc.y / ratio)
      })
      .join(' ')
    // Finds near the player, the mount, the minimap, the day and the rain (1.13.0).
    d.finds = m.finds
      .map((f) => {
        const sc = scene.screenOf({ x: f.x, y: f.y })
        return f.kind + ':' + Math.round(sc.x / ratio) + ',' + Math.round(sc.y / ratio) + ':' + f.x.toFixed(2) + ',' + f.y.toFixed(2)
      })
      .join(' ')
    d.mount = String(s.mount)
    d.ride = s.ride ? '1' : '0'
    d.minimap = minimap.hidden ? '0' : '1'
    d.day = dayPhase(m.now()).toFixed(3)
    d.rain = m.rain().toFixed(2)
    d.shade = scene.shadeAlpha.toFixed(3)
    d.chests = s.chests.join(',')
    d.banner = scene.banners.length ? scene.banners[scene.banners.length - 1].text : ''
    // The warning line above every waiting station of this scene (1.14.2), refreshed twice a second.
    if (performance.now() - needsAt > 500) {
      needsAt = performance.now()
      const lines: string[] = []
      for (const p of m.active) {
        if (p.kind !== 'make' && p.kind !== 'shelf' && p.kind !== 'pass') continue
        const rank = (k: string) => (k === 'hire' || k === 'abroad' ? 0 : k === 'busy' || k === 'unlock' ? 1 : k ? 2 : 3)
        const first = [...m.takesList(p)].sort((a, b) => rank(m.why(p, a).kind) - rank(m.why(p, b).kind))[0]
        const line = first === undefined ? '' : m.needText(p, first)
        if (line) lines.push(p.id + '=' + line)
      }
      d.needs = lines.join('|')
    }
    drawMinimap()
    updateRide()
    // Screen position of every animal in this scene, so a test can pet one.
    d.animals = m
      .animals(s.region)
      .map((a) => {
        const sc = scene.screenOf({ x: a.x, y: a.y - 0.5 })
        return a.id + ':' + Math.round(sc.x / ratio) + ',' + Math.round(sc.y / ratio) + ':' + a.x.toFixed(2) + ',' + a.y.toFixed(2)
      })
      .join(' ')
  }
  if (saver >= 5 && launched && !hidden && !busy) {
    saver = 0
    void save()
  }
  // Rolling snapshots: every two minutes of play, plus shortly after any purchase.
  snapTimer += dt
  if (launched && !hidden && !busy && (snapTimer >= 120 || (snapAsked && snapTimer >= 20))) {
    snapTimer = 0
    snapAsked = false
    void store.snapshot(m.s)
  }
  return active
}
let snapTimer = 0,
  snapAsked = false
function hide() {
  if (hidden || !launched) return
  stop()
  hidden = true
  audio.ctx?.suspend().catch(() => {})
  void save()
  game.loop.sleep()
}
function show() {
  queueResize()
  if (!hidden || !launched) return
  hidden = false
  const v = settle(m.s)
  accum = 0
  game.loop.wake()
  audio.ctx?.resume().catch(() => {})
  void save().then((ok) => {
    if (v && ok) toast('msg.away', { n: v })
  })
  void checkUpdate()
}
document.addEventListener('visibilitychange', () => (document.hidden ? hide() : show()))
window.addEventListener('pagehide', hide)
document.addEventListener('freeze', hide)
window.addEventListener('blur', () => {
  if (launched && !hidden) void save()
})
// A newer build on the server: save first, then offer a reload instead of forcing one.
let checkedAt = 0
async function checkUpdate() {
  if (Date.now() - checkedAt < 300000) return
  checkedAt = Date.now()
  try {
    const res = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' })
    if (!res.ok) return
    const v = (await res.json()) as { version?: string; built?: string }
    if (v.built && v.built !== stamp.built) {
      await save()
      $('update').hidden = false
    }
  } catch {
    // Offline or blocked: try again later.
  }
}
$('update').onclick = async () => {
  await save()
  location.reload()
}
window.addEventListener('pageshow', show)
async function launch() {
  let award = 0
  try {
    const s = await store.init()
    if (s) {
      m.replace(s)
      award = settle(s)
    }
  } catch {
    toast('web.space')
  }
  resize()
  style()
  stop()
  updateHUD()
  scene = new Island(m, run)
  scene.onMid = (to) => {
    m.travel(to)
    audio.setMusic(regions[to].music)
    updateHUD()
    if (pendingFocus && m.s.hands[pendingFocus]) {
      const id = pendingFocus
      pendingFocus = ''
      setTimeout(() => scene.focusOn(m.s.hands[id], id, 3.5), 1600)
    }
  }
  m.effect = (kind, p, g, r) => {
    if (['firsthire', 'hire', 'firstmachine', 'build', 'unlock', 'region'].includes(kind)) snapAsked = true
    scene.fx.push({ kind, pos: { ...p }, g, start: scene.seconds, r: r ?? m.s.region })
    const banner = (key: string, v: Record<string, string | number> = {}) => scene.banners.push({ text: t(key, v), start: scene.seconds })
    if (kind === 'firsthire') banner('msg.first')
    else if (kind === 'firstmachine') banner('msg.machine')
    else if (kind === 'region') banner('msg.region', { name: t(regions[g].key) })
    else if (kind === 'auto') banner('msg.auto', { name: t(regions[r ?? m.s.region].key) })
    else if (kind === 'rush') banner('msg.rush')
    else if (kind === 'shop') banner('msg.shop', { name: t(shops[g].key) })
    else if (kind === 'townlv') banner('msg.townlv', { n: g })
    else if (kind === 'wish') banner('msg.wishbanner')
    // (Waves may run while the player is elsewhere, 1.21.0: their banners show only in the valley.)
    else if (kind === 'wave' && r === m.s.region) banner('msg.wave', { n: g })
    else if (kind === 'waveclear' && r === m.s.region) banner('msg.waveclearbanner')
    else if (kind === 'upgraded') {
      const b = m.s.guard.d.find((q) => q.i === m.lastUp)
      banner('msg.upgraded', { name: b ? t(guardDef[b.k].key) : '', n: g })
    }
    else if (kind === 'land') {
      banner('msg.land')
      scene.focusOn(p, '', 3.2)
    }
    const sound: Record<string, string> = { scared: 'squeak', stolen: '', waveclear: 'gold', waveend: 'put', wave: 'wave', upgraded: 'tier', netted: 'pick', netset: '', finish: 'build', swept: 'pick', wish: 'gold', rent: '', built: 'build', movein: 'tip', razed: 'cash', paved: 'pave', linked: 'link', undo: 'put', townlv: 'region', tier: 'tier', steam: 'steam', batch: 'gold', shop: 'shop', glaze: 'shop', pull: 'tier', find: 'pick', chest: 'gold', picnic: 'tip', land: 'region', pet: 'pick', react: '', firsthire: 'hire', hire: 'hire', firstmachine: 'build', build: 'build', auto: 'region', region: 'region', hpick: '', hput: '', hand: '', cut: 'pick', shake: '', dust: '', streak: 'gold', tide: 'ship' }
    const key = kind in sound ? sound[kind] : kind
    // Pops climb in pitch during a pickup streak.
    if (key && (r === undefined || r === m.s.region)) audio.play(key, key === 'pick' ? Math.min(16, m.streak) * 0.5 : 0)
  }
  game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: 'world',
    width: Math.round(gameRoot.clientWidth * ratio),
    height: Math.round(gameRoot.clientHeight * ratio),
    banner: false,
    audio: { noAudio: true },
    input: { mouse: false, touch: false, keyboard: false, gamepad: false },
    fps: { target: 60, limit: 63, smoothStep: false },
    render: { antialias: true },
    scene: [scene],
    callbacks: {
      postBoot: () => {
        launched = true
        $('load').remove()
      },
    },
  })
  // Read-only handles for the browser tests (latency of drawing a road under the finger, 1.22.0).
  ;(window as unknown as { __pfm: unknown }).__pfm = { m, scene, build, game }
  const ok = await store
    .write(m.s)
    .then(() => true)
    .catch(() => false)
  if (ok && award) toast('msg.away', { n: award })
  if (ok && store.restored) toast(store.restored === 'auto' || store.restored === 'backup' ? 'msg.restoreAuto' : 'msg.restore')
  if (ok && store.migrated) toast('msg.migrated')
  if (ok && m.s.seen.includes('econ5') && !m.s.seen.includes('econ5told')) {
    m.s.seen.push('econ5told')
    setTimeout(() => toast('msg.converted', { k: ECON }), 2500)
  }
  // A migration that moved or refunded stranded goods explains itself once, then forgets the list.
  if (ok && m.s.tidy.length) setTimeout(tidyPanel, 1200)
  if (!ok) toast('web.space')
  if (ok && navigator.storage?.persist) navigator.storage.persist().catch(() => {})
  // Gentle backup reminder once there is something worth keeping.
  const days = m.s.exported ? Math.floor((Date.now() - m.s.exported) / 864e5) : m.s.orders > 20 ? 99 : 0
  if (ok && days > 3 && (m.s.orders > 20 || m.s.cash > 200)) setTimeout(() => toast('save.remind', { n: Math.min(days, 99) }), 6000)
  setTimeout(() => void checkUpdate(), 4000)
}
launch().catch((err) => {
  if ($('load')) $('load').textContent = t('web.failed')
  console.error(err)
})
