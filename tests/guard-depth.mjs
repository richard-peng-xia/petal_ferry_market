// 守护田园 in depth (1.21.0), pure simulation on the 240-minute bot save (and tests/fixtures/my-ipad.txt
// when present) with the scene opened:
//  1. later waves bring little swarms of field mice (from wave 3) and moles (from wave 4)
//  2. moles dig under the path: scarecrows, sprinklers and hives cannot reach them and they get through;
//     cats and net traps catch them, and the same wave is then cleared
//  3. a net trap goes on a path (never beside it), catches three, lies sprung, and is set again
//  4. a wind chime slows everything in its reach without frightening it
//  5. upgrades: coins and goods from the supply shed (refused without the goods); the goods come by boat
//     to the shed and the dock worker brings them in; a level raises reach and fright; undo gives back
//     coins and goods; selling gives back 80 % of everything spent
//  6. 自动来波: waves come on their own after a pause and run while the player is in another scene
//  7. a big wave (wave 15, about 70 pests) costs little to simulate
//  8. levels and the auto switch survive a save and load
import fs from 'node:fs'
import { G, tick, assert, log } from './sim.mjs'
const { Market, jobById, regions } = G
const { GUARD, guardDef, PATHS, pathCells, waveOf, gwhy, reachOf, powerOf, MAXLV, upCost, HONEY } = G.D
const saves = ['v9-bot240.txt', 'my-ipad.txt'].filter((f) => fs.existsSync('tests/fixtures/' + f))
const load = (f) => G.decode(fs.readFileSync('tests/fixtures/' + f, 'utf8').trim())
const hire = (s, id) => {
  const j = jobById[id]
  s.hired[id] ||= { lv: [1, 1, 1] }
  s.hands[id] ||= { x: j.home.x, y: j.home.y, ph: 0, from: '', to: '', cargo: -1, qty: 0, delay: 0, task: '' }
}
function scene(f) {
  const s = load(f)
  for (const r of [6, GUARD]) if (!s.open.includes('r' + r)) s.open.push('r' + r)
  s.region = GUARD
  s.player = { ...regions[GUARD].arrive }
  s.cash = 1e6
  const m = new Market(s)
  m.sta('g.field').n = 150
  return { s, m }
}
// Run the running wave to its end; count which kinds reached the field.
function finish(m) {
  const got = {}
  const prev = m.effect
  m.effect = (k, p, g, r) => {
    if (k === 'stolen') {
      const q = m.pests.find((x) => x.x === p.x && x.y === p.y)
      if (q) got[q.k] = (got[q.k] || 0) + 1
    }
  }
  for (let k = 0; k < 240 * 30 && m.waveOn; k++) m.step(1 / 30)
  m.effect = prev
  assert(!m.waveOn, 'the wave ended')
  return got
}
// A free cell beside path p near column x for a defense of kind k (or on it, for a net trap).
function spot(m, k, x, p) {
  const pt = PATHS[p].reduce((best, q) => (Math.abs(q.x - x) < Math.abs(best.x - x) ? q : best))
  for (const dx of [0, 1, -1, 2, -2, 3, -3])
    for (const dy of [0, -1, 1, -2, 2, -3, 3]) {
      const cx = Math.round(x) + dx,
        cy = Math.floor(pt.y) + dy
      if (!m.guardCan(k, cx, cy, 0)) return [cx, cy]
    }
  throw Error('no room for ' + k + ' by path ' + p + ' at ' + x)
}
// Everything but cats and net traps, thickly along all three paths.
function strong(m) {
  for (const p of [0, 1, 2]) {
    for (const x of [6, 10, 14, 18, 22]) m.guardBuild('scarecrow', ...spot(m, 'scarecrow', x, p), 0)
    for (const x of [8, 16]) m.guardBuild('hive', ...spot(m, 'hive', x, p), 0)
    m.guardBuild('sprinkler', ...spot(m, 'sprinkler', 12, p), 0)
  }
}
for (const f of saves) {
  // 1. The mix.
  {
    const kinds = (n) => waveOf(n).reduce((a, q) => ((a[q.k] = (a[q.k] || 0) + 1), a), {})
    assert(!kinds(2).mouse && !kinds(2).mole && kinds(2).crow, 'wave 2: rabbits and crows')
    assert(kinds(3).mouse >= 3 && kinds(3).mouse % 3 === 0 && !kinds(3).mole, 'wave 3: mice in threes')
    assert(kinds(4).mole >= 1, 'wave 4: moles')
    assert(waveOf(10).length > waveOf(5).length, 'waves grow')
    log(f + ': wave 3 ' + JSON.stringify(kinds(3)) + ' · wave 6 ' + JSON.stringify(kinds(6)) + ' · wave 10 ' + JSON.stringify(kinds(10)) + ' (' + waveOf(10).length + ')')
    log(f + ': PASS mice come in threes from wave 3, moles from wave 4, waves grow')
  }
  // 2. Moles.
  {
    const { s, m } = scene(f)
    strong(m)
    s.guard.wave = 6
    m.startWave()
    const got = finish(m)
    log(f + ': wave 6 with ' + s.guard.d.length + ' scarecrows, hives and sprinklers: ' + m.waveScared + ' frightened off, ' + m.waveLost + ' got through ' + JSON.stringify(got))
    assert(got.mole >= 1 && (got.mole || 0) === m.waveLost, 'only the moles get through: nothing above ground reaches them')
    // Cats and net traps by each path.
    for (const p of [0, 1, 2]) {
      m.guardBuild('cat', ...spot(m, 'cat', 26, p), 0)
      m.guardBuild('net', ...spot(m, 'net', 30, p), 0)
      m.guardBuild('net', ...spot(m, 'net', 36, p), 0)
    }
    s.guard.wave = 6
    m.startWave()
    const got2 = finish(m)
    log(f + ': the same wave with 3 cats and 6 net traps as well: ' + m.waveScared + ' frightened off, ' + m.waveLost + ' got through ' + JSON.stringify(got2))
    assert(!got2.mole, 'cats and net traps catch the moles')
    assert(m.waveLost === 0, 'the wave is cleared')
    log(f + ': PASS moles pass under scarecrows, hives and sprinklers; cats and net traps catch them')
  }
  // 3. A net trap.
  {
    const { s, m } = scene(f)
    const beside = spot(m, 'scarecrow', 10, 1)
    assert.equal(m.guardCan('net', ...beside, 0), 'offpath', 'a net trap does not go beside a path')
    const [nx, ny] = spot(m, 'net', 10, 1)
    assert(pathCells.has(G.D.gcell(nx, ny)) && m.guardBuild('net', nx, ny, 0), 'a net trap goes on the path')
    const net = s.guard.d.at(-1)
    m.startWave()
    let caught = 0,
      sprung = false,
      reset = false
    m.effect = (k, p, g) => {
      if (k === 'netted') caught++
      if (k === 'netset') reset = true
    }
    for (let k = 0; k < 60 * 30 && m.waveOn; k++) {
      m.step(1 / 30)
      const n = m.nets.get(net.i)
      if (n && n.left === 0) sprung = true
    }
    log(f + ': a net trap on the middle path: caught ' + caught + ', sprung ' + sprung + ', set again ' + reset)
    assert(caught >= 3 && sprung && reset, 'it catches three, lies sprung and is set again')
    log(f + ': PASS a net trap goes on a path, catches three, then is set again')
  }
  // 4. A wind chime.
  {
    const { s, m } = scene(f)
    m.guardBuild('chime', ...spot(m, 'chime', 8, 1), 0)
    m.startWave()
    let slowed = 0,
      fright = 0
    for (let k = 0; k < 20 * 30; k++) {
      m.step(1 / 30)
      for (const p of m.pests) {
        slowed = Math.max(slowed, p.slow)
        fright = Math.max(fright, p.f)
      }
    }
    log(f + ': a wind chime: pests slowed by ' + Math.round(slowed * 100) + ' %, fright ' + fright)
    assert(Math.abs(slowed - 0.35) < 0.01 && fright === 0, 'it slows without frightening')
    log(f + ': PASS a wind chime slows everything near it without frightening it')
  }
  // 5. Upgrades and the supply shed.
  {
    const { s, m } = scene(f)
    assert(G.shipTargets(HONEY, 0).some((p) => p.id === 'g.shed'), 'honey jars ship to the supply shed')
    const [hx, hy] = spot(m, 'hive', 10, 1)
    m.guardBuild('hive', hx, hy, 0)
    const hive = s.guard.d.at(-1)
    const shed = () => m.shedHas(HONEY)
    m.sta('g.shed').i = m.sta('g.shed').i.map(() => 0)
    assert.equal(m.guardUpWhy(hive.i), 'goods', 'no honey, no upgrade')
    assert(!m.guardUpgrade(hive.i))
    // The boat brings honey from the village; the valley's dock worker carries it into the shed.
    hire(s, 'g.dock')
    s.region = 0
    s.player = { ...regions[0].arrive }
    let t = 0
    for (; t < 10 * 60 && shed() < upCost(guardDef.hive, 3).n; t += 5) tick(m, 5)
    log(f + ': honey jars in the supply shed after ' + t + ' s: ' + shed() + ' (scarves ' + m.shedHas(44) + ', dried fish ' + m.shedHas(34) + ', grilled fish ' + m.shedHas(29) + ', yarn ' + m.shedHas(43) + ', cups ' + m.shedHas(54) + ')')
    assert(shed() >= upCost(guardDef.hive, 2).n, 'honey reached the shed by boat')
    s.region = GUARD
    const c0 = s.cash,
      h0 = shed(),
      p1 = powerOf(guardDef.hive, 1),
      r1 = reachOf(guardDef.hive, 1)
    assert(m.guardUpgrade(hive.i) && hive.lv === 2, 'up to level 2')
    const c = upCost(guardDef.hive, 2)
    assert(c0 - s.cash === c.cash && h0 - shed() === c.n, 'it cost ' + c.cash + ' coins and ' + c.n + ' honey jars')
    assert(powerOf(guardDef.hive, 2) > p1 * 1.5 && reachOf(guardDef.hive, 2) > r1, 'level 2 frightens more and reaches further')
    assert(m.guardBack() && hive.lv === 1 && s.cash === c0 && shed() === h0, 'undo gives back the coins and the honey')
    assert(m.guardUpgrade(hive.i))
    m.sta('g.shed').i[m.sta('g.shed').i.length - 1] = 0
    m.sta('g.shed').i[1] = 20
    assert(m.guardUpgrade(hive.i) && hive.lv === 3 && m.guardUpWhy(hive.i) === 'max', 'level 3 is the top')
    const spent = guardDef.hive.cost * 4
    const c1 = s.cash
    assert(m.guardRemove(hive.i) && s.cash - c1 === Math.round(spent * 0.8), 'selling gives back 80 % of everything spent')
    // A sprinkler goes up for coins alone.
    m.guardBuild('sprinkler', ...spot(m, 'sprinkler', 14, 0), 0)
    assert.equal(m.guardUpWhy(s.guard.d.at(-1).i), '', 'a sprinkler needs only coins')
    log(f + ': PASS upgrades take coins and shed goods brought by boat; levels are stronger; undo and selling give back')
  }
  // 6. 自动来波.
  {
    const { s, m } = scene(f)
    strong(m)
    for (const p of [0, 1, 2]) {
      m.guardBuild('cat', ...spot(m, 'cat', 26, p), 0)
      m.guardBuild('net', ...spot(m, 'net', 30, p), 0)
    }
    m.setAutoWave(true)
    assert(!m.waveOn)
    tick(m, G.AUTO_GAP + 1)
    assert(m.waveOn, 'a wave came on its own')
    // Off to the village: waves keep coming and are frightened off without the player.
    s.region = 0
    s.player = { ...regions[0].arrive }
    const w0 = s.guard.wave,
      c0 = s.guard.cleared
    tick(m, 4 * 60)
    log(f + ': four minutes in the village with 自动来波 on: waves ' + w0 + ' → ' + s.guard.wave + ', clean ' + (s.guard.cleared - c0))
    assert(s.guard.wave >= w0 + 3 && s.guard.cleared > c0, 'waves come and are cleared while away')
    m.setAutoWave(false)
    s.region = GUARD
    if (m.waveOn) finish(m)
    const w1 = s.guard.wave
    tick(m, 40)
    assert(!m.waveOn && s.guard.wave === w1, 'with it off, waves wait for 下一波')
    log(f + ': PASS 自动来波: waves come on their own and run while the player is away; off, they wait')
  }
  // 7. A big wave.
  {
    const { s, m } = scene(f)
    strong(m)
    s.guard.wave = 15
    m.startWave()
    let most = 0,
      t0 = performance.now(),
      steps = 0
    for (; steps < 60 * 30 && m.waveOn; steps++) {
      m.step(1 / 30)
      most = Math.max(most, m.pests.length)
    }
    const ms = (performance.now() - t0) / steps
    log(f + ': wave 15 (' + waveOf(15).length + ' pests, ' + most + ' at once, ' + s.guard.d.length + ' defenses): ' + ms.toFixed(2) + ' ms a step for the whole island')
    assert(waveOf(15).length >= 60 && ms < 8, 'a big wave is cheap to simulate')
    log(f + ': PASS a big wave costs little')
  }
  // 8. Save and load.
  {
    const { s, m } = scene(f)
    m.guardBuild('net', ...spot(m, 'net', 12, 2), 0)
    m.guardBuild('cat', ...spot(m, 'cat', 12, 0), 0)
    s.guard.d.at(-1).lv = 3
    m.setAutoWave(true)
    const back = G.decode(G.encode(s))
    assert(G.valid(back) && JSON.stringify(back.guard) === JSON.stringify(s.guard), 'levels, net traps and the auto switch survive a save and load')
    const bad = structuredClone(back)
    const net = bad.guard.d.find((d) => d.k === 'net')
    Object.assign(net, spot(m, 'scarecrow', 40, 1).reduce((a, v, k) => ((a[k ? 'y' : 'x'] = v), a), {}))
    assert(!G.valid(bad), 'a net trap beside the path is not a valid save')
    log(f + ': PASS levels, net traps and 自动来波 survive a save and load')
  }
}
log('PASS guard-depth.mjs')
