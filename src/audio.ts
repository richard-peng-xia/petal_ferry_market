// Sound effects and background music, all generated with the Web Audio API.
// Drop files into /audio to replace any of them (see README): music-<track>.mp3
// and sfx-<name>.mp3 are picked up on the first tap when they exist.
export const trackNames = ['village', 'hill', 'inn', 'town', 'night', 'pier', 'wind', 'tea', 'hometown', 'guard']
const sfxNames = ['pick', 'put', 'cash', 'unlock', 'gold', 'ready', 'hire', 'build', 'sail', 'pay', 'sad', 'rush', 'tip', 'region', 'ship']
type Track = {
  bpm: number
  beats: number
  chords: number[][]
  melody: number[] // one entry per 8th step: midi note or -1 (rest)
  arp: boolean
  drums: boolean
  waltz: boolean
  wave: OscillatorType
  padCut: number
}
function rng(seed: number) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
// Compose a fixed phrase per track so the loop is always identical and seamless.
function compose(name: string): Track {
  const defs: Record<string, { bpm: number; beats: number; root: number; chords: number[][]; scale: number[]; arp: boolean; drums: boolean; wave: OscillatorType; padCut: number; seed: number }> = {
    village: { bpm: 84, beats: 4, root: 60, chords: [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], scale: [0, 2, 4, 7, 9, 12, 14, 16], arp: false, drums: false, wave: 'triangle', padCut: 1200, seed: 11 },
    hill: { bpm: 76, beats: 4, root: 62, chords: [[0, 3, 7], [3, 7, 10], [-2, 2, 5], [5, 8, 12]], scale: [0, 3, 5, 7, 10, 12, 15, 17], arp: true, drums: false, wave: 'sine', padCut: 900, seed: 23 },
    inn: { bpm: 70, beats: 3, root: 65, chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], scale: [0, 2, 4, 7, 9, 12, 14, 16], arp: false, drums: false, wave: 'sine', padCut: 800, seed: 37 },
    town: { bpm: 104, beats: 4, root: 67, chords: [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]], scale: [0, 2, 4, 7, 9, 12, 14, 16], arp: false, drums: true, wave: 'triangle', padCut: 1500, seed: 41 },
    night: { bpm: 66, beats: 4, root: 57, chords: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], scale: [0, 3, 5, 7, 10, 12, 15, 17], arp: true, drums: false, wave: 'sine', padCut: 700, seed: 59 },
    // Fishing pier: a rolling 6/8 feel with open fifths, like a slow sea shanty.
    pier: { bpm: 92, beats: 3, root: 55, chords: [[0, 7, 12], [5, 12, 17], [3, 10, 15], [7, 14, 19]], scale: [0, 2, 3, 5, 7, 10, 12, 14], arp: true, drums: true, wave: 'triangle', padCut: 1000, seed: 71 },
    // Windmill village: bright major with a light kick, a country waltz sped up.
    wind: { bpm: 112, beats: 4, root: 64, chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]], scale: [0, 2, 4, 5, 7, 9, 12, 14], arp: false, drums: true, wave: 'triangle', padCut: 1600, seed: 83 },
    // Tea terraces: pentatonic and airy, slow and high.
    tea: { bpm: 72, beats: 4, root: 69, chords: [[0, 4, 7], [-3, 0, 4], [-5, -1, 2], [0, 4, 7]], scale: [0, 2, 4, 7, 9, 12, 14, 16], arp: true, drums: false, wave: 'sine', padCut: 900, seed: 97 },
    // The town the player builds (1.18.0): a bouncy major tune with a walking bass and a light kick.
    hometown: { bpm: 96, beats: 4, root: 62, chords: [[0, 4, 7], [5, 9, 12], [-3, 0, 4], [7, 11, 14]], scale: [0, 2, 4, 5, 7, 9, 11, 12], arp: true, drums: true, wave: 'triangle', padCut: 1400, seed: 109 },
    // 守护田园 (1.20.0): a jaunty folk tune in a minor-ish mode, with drums for the waves.
    guard: { bpm: 108, beats: 4, root: 60, chords: [[0, 3, 7], [5, 8, 12], [7, 10, 14], [3, 7, 10]], scale: [0, 2, 3, 5, 7, 9, 10, 12], arp: true, drums: true, wave: 'triangle', padCut: 1300, seed: 131 },
  }
  const d = defs[name] || defs.village
  const r = rng(d.seed)
  const bars = 8,
    steps = bars * d.beats * 2
  const melody: number[] = []
  let last = 4
  for (let i = 0; i < steps; i++) {
    const bar = Math.floor(i / (d.beats * 2)),
      chord = d.chords[bar % d.chords.length]
    const onBeat = i % 2 === 0
    if (r() < (onBeat ? 0.72 : 0.42)) {
      // Step mostly by small intervals, land on chord tones at bar starts.
      let idx = last + Math.round((r() - 0.5) * 3)
      idx = Math.max(0, Math.min(d.scale.length - 1, idx))
      if (i % (d.beats * 2) === 0) {
        const tones = d.scale.map((v, k) => [v, k]).filter(([v]) => chord.some((c) => ((c % 12) + 12) % 12 === ((v % 12) + 12) % 12))
        if (tones.length) idx = tones[Math.floor(r() * tones.length)][1]
      }
      last = idx
      melody.push(d.root + 12 + d.scale[idx])
    } else melody.push(-1)
  }
  // The second half repeats the first with the ending resolved to the root.
  for (let i = steps / 2; i < steps; i++) melody[i] = melody[i - steps / 2]
  melody[steps - 2] = d.root + 12 + d.scale[0]
  melody[steps - 1] = -1
  return { bpm: d.bpm, beats: d.beats, chords: d.chords.map((c) => c.map((n) => d.root - 12 + n)), melody, arp: d.arp, drums: d.drums, waltz: d.beats === 3, wave: d.wave, padCut: d.padCut }
}
const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)
class Player {
  gain: GainNode
  step = 0
  nextTime = 0
  timer = 0
  stopped = false
  source?: AudioBufferSourceNode
  constructor(
    private ctx: AudioContext,
    out: GainNode,
    private track: Track,
    buffer?: AudioBuffer,
  ) {
    this.gain = ctx.createGain()
    this.gain.gain.value = 0
    this.gain.connect(out)
    if (buffer) {
      this.source = ctx.createBufferSource()
      this.source.buffer = buffer
      this.source.loop = true
      this.source.connect(this.gain)
      this.source.start()
      return
    }
    this.nextTime = ctx.currentTime + 0.1
    this.tick()
    this.timer = window.setInterval(() => this.tick(), 120)
  }
  private note(f: number, start: number, len: number, vol: number, type: OscillatorType, cut = 0) {
    const c = this.ctx,
      o = c.createOscillator(),
      g = c.createGain()
    o.type = type
    o.frequency.value = f
    g.gain.setValueAtTime(0, start)
    g.gain.linearRampToValueAtTime(vol, start + Math.min(0.04, len * 0.3))
    g.gain.setTargetAtTime(0.0001, start + len * 0.7, len * 0.25 + 0.02)
    let node: AudioNode = o
    if (cut) {
      const lp = c.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = cut
      o.connect(lp)
      node = lp
    }
    node.connect(g)
    g.connect(this.gain)
    o.start(start)
    o.stop(start + len + 0.6)
  }
  private hat(start: number, vol: number) {
    const c = this.ctx,
      n = c.sampleRate * 0.06,
      buf = c.createBuffer(1, n, c.sampleRate),
      d = buf.getChannelData(0)
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n)
    const s = c.createBufferSource(),
      g = c.createGain(),
      hp = c.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 6000
    s.buffer = buf
    g.gain.value = vol
    s.connect(hp)
    hp.connect(g)
    g.connect(this.gain)
    s.start(start)
  }
  private kick(start: number, vol: number) {
    const c = this.ctx,
      o = c.createOscillator(),
      g = c.createGain()
    o.frequency.setValueAtTime(150, start)
    o.frequency.exponentialRampToValueAtTime(45, start + 0.12)
    g.gain.setValueAtTime(vol, start)
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.2)
    o.connect(g)
    g.connect(this.gain)
    o.start(start)
    o.stop(start + 0.25)
  }
  private tick() {
    if (this.stopped) return
    const t = this.track,
      c = this.ctx,
      eighth = 60 / t.bpm / 2
    while (this.nextTime < c.currentTime + 0.6) {
      const i = this.step % t.melody.length,
        when = this.nextTime,
        perBar = t.beats * 2,
        bar = Math.floor(i / perBar),
        inBar = i % perBar,
        chord = t.chords[bar % t.chords.length]
      if (inBar === 0) {
        for (const [k, n] of chord.entries()) this.note(hz(n), when + k * 0.02, eighth * perBar * 0.95, 0.045, t.wave, t.padCut)
        this.note(hz(chord[0] - 12), when, eighth * 2.2, 0.11, 'sine')
      }
      if (t.waltz && (inBar === 2 || inBar === 4)) this.note(hz(chord[1 + (inBar === 4 ? 1 : 0)] - 12), when, eighth * 1.2, 0.05, 'triangle')
      if (!t.waltz && inBar === t.beats) this.note(hz(chord[0] - 12), when, eighth * 1.6, 0.08, 'sine')
      if (t.arp) this.note(hz(chord[i % 3] + 12), when, eighth * 0.9, 0.028, 'triangle')
      const m = t.melody[i]
      if (m >= 0) {
        const len = t.melody[(i + 1) % t.melody.length] < 0 ? eighth * 1.9 : eighth * 0.95
        this.note(hz(m), when, len, 0.07, 'sine')
        this.note(hz(m) * 2, when, len * 0.8, 0.012, 'sine')
      }
      if (t.drums) {
        if (inBar % 4 === 0) this.kick(when, 0.12)
        if (inBar % 2 === 1) this.hat(when, 0.05)
      } else if (inBar % 2 === 1 && bar % 2 === 1) this.hat(when, 0.015)
      this.step++
      this.nextTime += eighth
    }
  }
  fade(to: number, seconds: number) {
    const g = this.gain.gain,
      now = this.ctx.currentTime
    g.cancelScheduledValues(now)
    g.setValueAtTime(g.value, now)
    g.linearRampToValueAtTime(to, now + seconds)
  }
  stop() {
    this.stopped = true
    clearInterval(this.timer)
    try {
      this.source?.stop()
    } catch {}
    setTimeout(() => this.gain.disconnect(), 100)
  }
}
export class Sound {
  ctx?: AudioContext
  muted = false
  music = 0.7
  sfx = 0.9
  last = 0
  private musicGain?: GainNode
  private sfxGain?: GainNode
  private players = new Map<string, Player>()
  private current = ''
  private files = new Map<string, AudioBuffer>()
  private probed = false
  unlock() {
    if (this.muted) return
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext()
        this.musicGain = this.ctx.createGain()
        this.sfxGain = this.ctx.createGain()
        this.musicGain.connect(this.ctx.destination)
        this.sfxGain.connect(this.ctx.destination)
        this.applyVolume()
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
      if (this.current) this.setMusic(this.current)
      void this.probe()
    } catch {}
  }
  get started() {
    return !!this.ctx
  }
  // Look for custom files once. audio/audio.json lists the names to load;
  // with "probe": true every known name is tried instead.
  private async probe() {
    if (this.probed || !this.ctx) return
    this.probed = true
    let names: string[] = []
    try {
      const res = await fetch('./audio/audio.json')
      if (!res.ok) return
      const cfg = await res.json()
      names = Array.isArray(cfg.files) ? cfg.files.filter((n: unknown) => typeof n === 'string' && /^(music|sfx)-[a-z]+$/.test(n)) : []
      if (cfg.probe) names = [...trackNames.map((n) => 'music-' + n), ...sfxNames.map((n) => 'sfx-' + n)]
    } catch {
      return
    }
    await Promise.all(
      names.map(async (n) => {
        try {
          const res = await fetch('./audio/' + n + '.mp3')
          if (!res.ok) return
          const buf = await this.ctx!.decodeAudioData(await res.arrayBuffer())
          this.files.set(n, buf)
          if (n === 'music-' + this.current) {
            const p = this.players.get(this.current)
            if (p && !p.source) {
              p.stop()
              this.players.delete(this.current)
              const name = this.current
              this.current = ''
              this.setMusic(name)
            }
          }
        } catch {}
      }),
    )
  }
  applyVolume() {
    if (!this.ctx) return
    this.musicGain!.gain.value = this.muted ? 0 : this.music * 0.9
    this.sfxGain!.gain.value = this.muted ? 0 : this.sfx
  }
  setVolumes(music: number, sfx: number) {
    this.music = music
    this.sfx = sfx
    this.applyVolume()
  }
  setMuted(v: boolean) {
    this.muted = v
    this.applyVolume()
  }
  setMusic(name: string) {
    this.current = name
    if (!this.ctx || !this.musicGain) return
    if (this.players.has(name)) {
      for (const [k, p] of this.players) {
        if (k !== name) {
          p.fade(0, 1.4)
          setTimeout(() => {
            if (this.players.get(k) === p) {
              p.stop()
              this.players.delete(k)
            }
          }, 1600)
        }
      }
      this.players.get(name)!.fade(1, 1.4)
      return
    }
    for (const [k, p] of this.players) {
      p.fade(0, 1.4)
      setTimeout(() => {
        if (this.players.get(k) === p) {
          p.stop()
          this.players.delete(k)
        }
      }, 1600)
    }
    const p = new Player(this.ctx, this.musicGain, compose(name), this.files.get('music-' + name))
    this.players.set(name, p)
    p.fade(1, 1.6)
  }
  get playing() {
    return this.players.size > 0 && this.ctx?.state === 'running'
  }
  // pitch: semitones up, used for the rising pop of a harvest streak.
  play(key: string, pitch = 0) {
    const c = this.ctx
    if (!c || this.muted || c.state !== 'running' || document.hidden || !this.sfxGain) return
    // (Quick repeated pops, and the road tool's tile ticks, 1.22.0, never pile up.)
    const quick = key === 'pick' || key === 'put' || key === 'pay' || key === 'tile' || key === 'erase'
    if (quick && c.currentTime - this.last < 0.035) return
    if (quick) this.last = c.currentTime
    const file = this.files.get('sfx-' + key)
    if (file) {
      const s = c.createBufferSource()
      s.buffer = file
      s.connect(this.sfxGain)
      s.start()
      return
    }
    const notes: Record<string, number[]> = {
      pick: [659, 880],
      put: [392],
      cash: [880, 1318],
      unlock: [523, 659, 784, 1046],
      gold: [784, 1046, 1318],
      ready: [523],
      hire: [523, 659, 784, 1046, 1318],
      build: [330, 392, 494, 659],
      sail: [392, 494, 587, 784],
      pay: [1046],
      sad: [440, 349],
      rush: [784, 988, 1175, 988, 1175],
      tip: [1046, 1318, 1568],
      region: [523, 659, 784, 1046, 1318, 1568],
      ship: [587, 784],
      squeak: [1760, 2349],
      wave: [392, 523, 392, 523],
      steam: [784, 659, 523, 392],
      tier: [659],
      shop: [523, 659, 784, 1046, 1318, 1568, 2093],
      // The road tool (1.22.0): a soft tick per tile (rising along a stroke), a lower one for the eraser,
      // the stroke laid, and a little chime when a building is joined up.
      tile: [880],
      erase: [440],
      pave: [523, 784],
      link: [659, 880, 1175, 1568],
    }
    const seq = (notes[key] || []).map((hz) => hz * Math.pow(2, pitch / 12))
    if (!seq.length) return
    const type: OscillatorType = key === 'build' ? 'square' : key === 'pay' || key === 'tile' || key === 'erase' ? 'triangle' : 'sine'
    const soft = key === 'tile' || key === 'erase'
    seq.forEach((hz, i) => {
      const a = c.createOscillator(),
        v = c.createGain(),
        time = c.currentTime + 0.078 * i
      a.type = type
      a.frequency.value = hz
      v.gain.setValueAtTime(0, time)
      v.gain.linearRampToValueAtTime(key === 'build' ? 0.03 : key === 'pay' ? 0.04 : soft ? 0.035 : 0.065, time + (soft ? 0.006 : 0.014))
      v.gain.exponentialRampToValueAtTime(0.0001, time + (soft ? 0.12 : 0.28))
      a.connect(v)
      v.connect(this.sfxGain!)
      a.start(time)
      a.stop(time + 0.32)
    })
  }
}
