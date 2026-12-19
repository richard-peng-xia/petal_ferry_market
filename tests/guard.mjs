// 守护田园, the cozy defense (1.20.0), pure simulation on the 240-minute bot save (and
// tests/fixtures/my-ipad.txt when present) with the scene opened:
//  1. defenses go beside the paths: never on a path, on another defense or in the field; move, sell
//     (80 % back) and undo as in the town
//  2. a wave with no defenses: every pest reaches the field and takes pumpkins; the wave still ends and
//     the next one is ready (nothing but pumpkins is lost)
//  3. the same wave with scarecrows, sprinklers and a watchdog along the paths: every pest is frightened
//     off (coins for each), nothing is lost, and the clean wave pays a bonus and a cartful of pumpkins
//  4. crows (from wave 2) fly straight in, and scarecrows frighten them too
//  5. leaving the scene in the middle of a wave ends it quietly
//  6. the field's pumpkins ship by boat to the town's breakfast shop
//  7. the layout and the wave counter survive a save and load; a 1.19.0 save (schema 15) gets the scene empty
import fs from 'node:fs'
import { G, tick, assert, log } from './sim.mjs'
const { Market, jobById, regions } = G
const { GUARD, guardDef, PATHS, pathCells, gcell, waveOf } = G.D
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
  m.sta('g.field').n = 100
  return { s, m }
}
// Run the running wave to its end (at most 3 minutes).
function finish(m) {
  for (let k = 0; k < 180 * 30 && m.waveOn; k++) m.step(1 / 30)
  assert(!m.waveOn, 'the wave ended')
}
// A free cell next to path p at about x.
function beside(m, k, x, p) {
  const pt = PATHS[p].reduce((best, q) => (Math.abs(q.x - x) < Math.abs(best.x - x) ? q : best))
  for (const dy of [-2, 2, -3, 3, -1, 1, -4, 4])
    for (const dx of [0, 1, -1, 2, -2]) {
      const cx = Math.round(x) + dx,
        cy = Math.round(pt.y) + dy
      if (!m.guardCan(k, cx, cy, 0)) return [cx, cy]
    }
}
for (const f of saves) {
  // 1. Placing.
  {
    const { s, m } = scene(f)
    const onPath = [...pathCells][40]
    assert.equal(m.guardCan('scarecrow', onPath % 74, Math.floor(onPath / 74), 0), 'path', 'not on a path')
    assert.equal(m.guardCan('scarecrow', 62, 6, 0), 'field', 'not in the field')
    const [x, y] = beside(m, 'scarecrow', 20, 0)
    const c0 = s.cash
    assert(m.guardBuild('scarecrow', x, y, 0) && s.cash === c0 - guardDef.scarecrow.cost, 'a scarecrow beside the top path')
    assert.equal(m.guardCan('scarecrow', x, y, 0), 'taken', 'not on another defense')
    const b = s.guard.d[0]
    const [x2, y2] = beside(m, 'scarecrow', 30, 1)
    assert(m.guardMove(b.i, x2, y2, 0) && b.x === x2, 'moved')
    assert(m.guardBack() && b.x === x, 'undo the move')
    assert(m.guardRemove(b.i) && s.cash === c0 - guardDef.scarecrow.cost + Math.round(guardDef.scarecrow.cost * 0.8), 'sold for 80 %')
    assert(m.guardBack() && s.guard.d.length === 1, 'undo the sale')
    log(f + ': PASS defenses go beside the paths, never on them, in the field or on each other; move, sell (80 %), undo')
  }
  // 2. A wave with no defenses.
  {
    const { s, m } = scene(f)
    let stolen = 0
    m.effect = (k, pos, g) => {
      if (k === 'stolen') stolen += g
    }
    assert(m.startWave(), 'wave 1 starts')
    finish(m)
    log(f + ': wave 1 with no defenses: ' + m.waveScared + ' frightened off, ' + m.waveLost + ' reached the field and took ' + stolen + ' pumpkins')
    assert(m.waveLost === waveOf(1).length && stolen >= 2 * waveOf(1).length, 'every pest reaches the field and takes pumpkins')
    assert.equal(s.guard.wave, 2, 'the next wave is ready')
    assert.equal(s.guard.cleared, 0)
    log(f + ': PASS a wave with no defenses is lost: only pumpkins go')
  }
  // 3. The same wave defended.
  {
    const { s, m } = scene(f)
    for (const p of [0, 1, 2])
      for (const x of [10, 18, 26]) {
        const [a, b] = beside(m, 'scarecrow', x, p)
        m.guardBuild('scarecrow', a, b, 0)
      }
    for (const p of [0, 1, 2]) {
      const [a, b] = beside(m, 'sprinkler', 14, p)
      m.guardBuild('sprinkler', a, b, 0)
    }
    const [dx, dy] = beside(m, 'dog', 40, 1)
    assert(m.guardBuild('dog', dx, dy, 0), 'a watchdog by the middle path')
    const c0 = s.cash,
      p0 = m.sta('g.field').n
    m.startWave()
    finish(m)
    log(f + ': wave 1 defended (' + s.guard.d.length + ' defenses): ' + m.waveScared + ' frightened off, ' + m.waveLost + ' reached the field; coins +' + (s.cash - c0) + ', pumpkins ' + p0 + ' → ' + m.sta('g.field').n)
    assert(m.waveLost === 0 && m.waveScared === waveOf(1).length, 'every pest frightened off')
    assert(s.cash - c0 >= waveOf(1).length * 5 + 40, 'coins for each and the clean-wave bonus')
    assert(m.sta('g.field').n > p0, 'a cartful of pumpkins for the clean wave')
    assert.equal(s.guard.cleared, 1)
    // The last ones still running off after the wave finish their run and are gone.
    for (let k = 0; k < 30 * 30 && m.pests.length; k++) m.step(1 / 30)
    assert.equal(m.pests.length, 0, 'the stragglers ran off after the wave')
    // 4. Wave 2: crows too; still clean with the same defenses.
    m.startWave()
    let crows = 0
    for (let k = 0; k < 180 * 30 && m.waveOn; k++) {
      m.step(1 / 30)
      crows = Math.max(crows, m.pests.filter((p) => p.k === 'crow').length)
    }
    log(f + ': wave 2 (crows flying in, up to ' + crows + ' at once): ' + m.waveScared + ' frightened off, ' + m.waveLost + ' reached the field')
    assert(crows > 0 && m.waveLost <= 1, 'crows come and are frightened off too')
    log(f + ': PASS defended waves are cleared: coins for each pest, a bonus and pumpkins for a clean wave')
    // 5. Leaving in the middle of a wave.
    const field = m.sta('g.field').n
    m.startWave()
    tick(m, 3)
    s.region = 6
    tick(m, 1)
    assert(!m.waveOn && !m.pests.length && m.sta('g.field').n >= field, 'leaving ends the wave quietly')
    log(f + ': PASS leaving in the middle of a wave ends it, nothing lost')
    // 7. Save and load.
    const back = G.decode(G.encode(s))
    assert(G.valid(back) && JSON.stringify(back.guard) === JSON.stringify(s.guard), 'the layout and the wave counter survive a save and load')
    const bad = structuredClone(back)
    bad.guard.d.push({ ...bad.guard.d[0], i: bad.guard.next++ })
    assert(!G.valid(bad), 'two defenses on one cell is not a valid save')
    log(f + ': PASS the defenses and the wave counter survive a save and load')
  }
  // 6. Pumpkins to the town.
  {
    const { s, m } = scene(f)
    if (!s.open.includes('r8')) s.open.push('r8')
    m.townRoad(Array.from({ length: 20 }, (_, k) => G.T.cell(8 + k, 10)))
    m.townBuild('bakery', 18, 8, 0)
    tick(m, 10)
    for (const id of ['g.clerk', 'z.dock']) hire(s, id)
    s.region = 0
    s.player = { ...regions[0].arrive }
    let got = 0
    m.effect = (k, pos, g, r) => {
      if (k === 'hput' && r === 8 && g === 62) got++
    }
    tick(m, 8 * 60)
    log(f + ': in 8 minutes ' + got + ' pumpkins reached the town\'s breakfast counter')
    assert(got > 5, 'pumpkins ship to the town')
    log(f + ': PASS the field\'s pumpkins ship to the town\'s breakfast shop')
  }
}
{
  const s = load('v9-bot90.txt')
  assert.deepEqual(s.guard, G.D.freshGuard(), 'an older save gets the scene empty')
  assert.equal(s.sold.length, regions.length)
  log('PASS an older save loads with 守护田园 empty')
}
log('PASS guard.mjs')
