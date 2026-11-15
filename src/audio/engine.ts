/**
 * Procedural sound (Web Audio, no audio files): per-realm ambience beds plus one-shot effects.
 * Ambience = looped noise through filters (wind, water) and a low drone, mixed by the camera's
 * position on the realm path, plus random events (birds, chimes, plips, embers, rumbles).
 * The AudioContext starts on the first key or pointer press (browser autoplay rules).
 */
import { AMBIENCE, type Ambience } from './recipes'

const PREFS_KEY = 'ascension-sound'

export interface SoundPrefs {
  enabled: boolean
  volume: number
}

function loadPrefs(): SoundPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<SoundPrefs>
      return { enabled: p.enabled ?? true, volume: typeof p.volume === 'number' ? Math.min(1, Math.max(0, p.volume)) : 0.6 }
    }
  } catch {
    // storage blocked or corrupt: fall back to defaults
  }
  return { enabled: true, volume: 0.6 }
}

interface Bed {
  filter: BiquadFilterNode
  gain: GainNode
}

interface Drone {
  oscs: OscillatorNode[]
  gain: GainNode
}

class SoundEngine {
  prefs: SoundPrefs = loadPrefs()
  private ctx: AudioContext | null = null
  private master!: GainNode
  private sfx!: GainNode
  private amb!: GainNode
  private noise!: AudioBuffer
  private wind!: Bed
  private water!: Bed
  private drone!: Drone
  private listeners = new Set<() => void>()
  /** Weighted ambience recipe currently playing (for the random events). */
  private mix: Ambience = AMBIENCE[0]
  private duck = 1
  /** Wind gust multiplier, eased toward a new random target now and then. */
  private gust = 1
  private gustTarget = 1
  private hidden = false

  /** Creates or resumes the context; call from a user gesture. */
  unlock() {
    if (!this.prefs.enabled) return
    if (!this.ctx) this.build()
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume()
  }

  /** "running", "suspended" or "none" (debug and tests). */
  get contextState() {
    return this.ctx?.state ?? 'none'
  }

  /** Ambience events need a running context; one-shot effects may be queued while it is still starting. */
  get ready() {
    return !!this.ctx && this.ctx.state === 'running' && this.prefs.enabled
  }

  private get canPlay() {
    return !!this.ctx && this.ctx.state !== 'closed' && this.prefs.enabled && !this.hidden
  }

  /** Pauses everything while the tab is hidden and resumes when it is shown again. */
  setHidden(hidden: boolean) {
    this.hidden = hidden
    if (!this.ctx) return
    if (hidden) void this.ctx.suspend()
    else if (this.prefs.enabled) void this.ctx.resume()
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  setPrefs(next: Partial<SoundPrefs>) {
    this.prefs = { ...this.prefs, ...next }
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(this.prefs))
    } catch {
      // ignore: the preference just won't persist
    }
    if (this.ctx) {
      this.master.gain.setTargetAtTime(this.prefs.enabled ? this.prefs.volume : 0, this.ctx.currentTime, 0.08)
      if (this.prefs.enabled && this.ctx.state === 'suspended') void this.ctx.resume()
    } else if (this.prefs.enabled) {
      this.build()
    }
    this.listeners.forEach((fn) => fn())
  }

  private build() {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return
    const ctx = new AC()
    this.ctx = ctx
    this.master = ctx.createGain()
    this.master.gain.value = this.prefs.enabled ? this.prefs.volume : 0
    // A gentle limiter keeps stacked thunder and chimes from clipping.
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.ratio.value = 6
    this.master.connect(comp).connect(ctx.destination)
    this.sfx = ctx.createGain()
    this.sfx.gain.value = 0.9
    this.sfx.connect(this.master)
    this.amb = ctx.createGain()
    this.amb.gain.value = 0.55
    this.amb.connect(this.master)

    // 3 s of pink-ish noise, looped by the beds and sliced by one-shots.
    const len = ctx.sampleRate * 3
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = this.noise.getChannelData(0)
    let b0 = 0
    let b1 = 0
    let b2 = 0
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1
      b0 = 0.99765 * b0 + w * 0.099046
      b1 = 0.963 * b1 + w * 0.2965164
      b2 = 0.57 * b2 + w * 1.0526913
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2
    }

    this.wind = this.bed('bandpass')
    this.water = this.bed('lowpass')
    this.drone = this.makeDrone()
    // The engine lives for the whole page, so this interval is never cleared.
    setInterval(() => this.tickEvents(), 250)
  }

  private bed(type: BiquadFilterType): Bed {
    const ctx = this.ctx!
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    src.loop = true
    // Start at a random offset so the two beds don't share a waveform.
    src.start(0, Math.random() * 2.5)
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = 600
    filter.Q.value = 0.7
    const gain = ctx.createGain()
    gain.gain.value = 0
    src.connect(filter).connect(gain).connect(this.amb)
    return { filter, gain }
  }

  private makeDrone(): Drone {
    const ctx = this.ctx!
    const gain = ctx.createGain()
    gain.gain.value = 0
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 220
    gain.connect(lp).connect(this.amb)
    const oscs = [55, 55.4, 82.6].map((f) => {
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      o.connect(gain)
      o.start()
      return o
    })
    return { oscs, gain }
  }

  /** Sets the ambience from realm weights (index → 0..1, summing to ~1). `focus` ducks it while typing. */
  setAmbience(weights: number[], typing: boolean) {
    if (!this.ctx) return
    const blend = (pick: (a: Ambience) => number) => weights.reduce((s, w, i) => s + w * pick(AMBIENCE[i]), 0)
    const t = this.ctx.currentTime
    this.duck = typing ? 0.6 : 1
    // gusts: the wind level breathes around its base
    this.gust += (this.gustTarget - this.gust) * 0.08
    const windLevel = blend((a) => a.wind.level) * this.duck * this.gust
    this.wind.gain.gain.setTargetAtTime(windLevel, t, 0.6)
    this.wind.filter.frequency.setTargetAtTime(blend((a) => a.wind.freq), t, 0.6)
    this.wind.filter.Q.setTargetAtTime(blend((a) => a.wind.q), t, 0.6)
    this.water.gain.gain.setTargetAtTime(blend((a) => a.water.level) * this.duck, t, 0.6)
    this.water.filter.frequency.setTargetAtTime(blend((a) => a.water.freq), t, 0.6)
    this.drone.gain.gain.setTargetAtTime(blend((a) => a.drone) * this.duck, t, 1.2)
    // Random events follow whichever realm dominates.
    let best = 0
    weights.forEach((w, i) => {
      if (w > weights[best]) best = i
    })
    this.mix = AMBIENCE[best]
  }

  /** Gusts: the wind breathes; plus each realm's random events. */
  private tickEvents() {
    if (!this.ready) return
    const a = this.mix
    if (Math.random() < 0.08) this.gustTarget = 0.55 + Math.random() * 0.9
    for (const ev of a.events) {
      if (Math.random() < ev.chance) this.event(ev.kind)
    }
  }

  private event(kind: Ambience['events'][number]['kind']) {
    switch (kind) {
      case 'bird':
        return this.bird()
      case 'chime':
        return this.chime()
      case 'plip':
        return this.plip()
      case 'ember':
        return this.ember()
      case 'rumble':
        return this.noiseShot({ dur: 3.5, type: 'lowpass', freq: 90, q: 0.8, gain: 0.5, attack: 1.2, bus: 'amb' })
      case 'crane':
        return this.crane()
      case 'thunder':
        return this.thunder(0.35, true)
    }
  }

  // ---------- primitives ----------

  private tone({ freq, to, type = 'sine', dur, gain, attack = 0.005, when = 0, bus = 'sfx', detune = 0 }: { freq: number; to?: number; type?: OscillatorType; dur: number; gain: number; attack?: number; when?: number; bus?: 'sfx' | 'amb'; detune?: number }) {
    if (!this.canPlay) return
    const ctx = this.ctx!
    const t = ctx.currentTime + when
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    o.detune.value = detune
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(bus === 'sfx' ? this.sfx : this.amb)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  private noiseShot({ dur, type, freq, to, q = 1, gain, attack = 0.005, when = 0, bus = 'sfx' }: { dur: number; type: BiquadFilterType; freq: number; to?: number; q?: number; gain: number; attack?: number; when?: number; bus?: 'sfx' | 'amb' }) {
    if (!this.canPlay) return
    const ctx = this.ctx!
    const t = ctx.currentTime + when
    const src = ctx.createBufferSource()
    src.buffer = this.noise
    const f = ctx.createBiquadFilter()
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(freq, t)
    if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(f).connect(g).connect(bus === 'sfx' ? this.sfx : this.amb)
    src.start(t, Math.random() * 2)
    src.stop(t + dur + 0.05)
  }

  // ---------- ambience events ----------

  private bird() {
    const base = 2600 + Math.random() * 1600
    const n = 2 + Math.floor(Math.random() * 3)
    for (let i = 0; i < n; i++) this.tone({ freq: base * (1 + Math.random() * 0.15), to: base * (1.3 + Math.random() * 0.3), dur: 0.09, gain: 0.05, when: i * 0.13, bus: 'amb' })
  }

  private chime() {
    // A wind chime: a few inharmonic partials with a long ring.
    const notes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]
    const f = notes[Math.floor(Math.random() * notes.length)]
    for (const [mult, g] of [[1, 0.05], [2.76, 0.022], [5.4, 0.01]] as const) this.tone({ freq: f * mult, dur: 2.6, gain: g, attack: 0.004, bus: 'amb' })
  }

  private plip() {
    const f = 700 + Math.random() * 500
    this.tone({ freq: f, to: f * 1.9, dur: 0.12, gain: 0.05, bus: 'amb' })
  }

  private ember() {
    const n = 1 + Math.floor(Math.random() * 4)
    for (let i = 0; i < n; i++) this.noiseShot({ dur: 0.04, type: 'highpass', freq: 2500 + Math.random() * 3000, gain: 0.12, when: i * (0.03 + Math.random() * 0.12), bus: 'amb' })
  }

  private crane() {
    const f = 900 + Math.random() * 200
    this.tone({ freq: f, to: f * 0.8, type: 'triangle', dur: 0.45, gain: 0.035, attack: 0.04, bus: 'amb' })
    this.tone({ freq: f * 1.05, to: f * 0.85, type: 'triangle', dur: 0.4, gain: 0.03, attack: 0.04, when: 0.55, bus: 'amb' })
  }

  // ---------- effects ----------

  /** A soft wooden tick for a correct key. */
  key() {
    const f = 1700 + Math.random() * 300
    this.tone({ freq: f, to: f * 0.6, type: 'triangle', dur: 0.05, gain: 0.07 })
    this.noiseShot({ dur: 0.03, type: 'bandpass', freq: 3200, q: 2, gain: 0.05 })
  }

  /** A muffled low knock for a mistake. */
  miss() {
    this.tone({ freq: 140, to: 70, dur: 0.16, gain: 0.22 })
    this.noiseShot({ dur: 0.1, type: 'lowpass', freq: 500, gain: 0.08 })
  }

  /** A temple bell when a lesson finishes. */
  bell(bright = false) {
    const f = bright ? 784 : 587.33
    for (const [mult, g, dur] of [[1, 0.16, 3.2], [2.0, 0.06, 2.2], [2.76, 0.05, 1.8], [5.4, 0.02, 1.0]] as const) this.tone({ freq: f * mult, dur, gain: g, attack: 0.006 })
  }

  /** One rising pip per star, timed with the star animation (120 ms apart). */
  stars(n: number) {
    for (let i = 0; i < n; i++) this.tone({ freq: 880 * Math.pow(1.122, i), dur: 0.35, gain: 0.07, when: 0.12 * (i + 1) })
  }

  /** A crack and a long rumble. `far` = softer, darker. */
  thunder(level = 1, far = false) {
    if (!far) this.noiseShot({ dur: 0.35, type: 'highpass', freq: 1200, gain: 0.5 * level })
    this.noiseShot({ dur: far ? 4 : 3.2, type: 'lowpass', freq: far ? 160 : 320, to: 60, q: 0.7, gain: 0.9 * level, attack: far ? 0.6 : 0.02, when: far ? 0 : 0.05 })
  }

  /** Air rushing past as the camera rises or travels to a new realm. */
  whoosh(dur = 3) {
    this.noiseShot({ dur, type: 'bandpass', freq: 250, to: 1400, q: 0.8, gain: 0.35, attack: dur * 0.45 })
  }

  /** A deep gong for a realm title or the ascension card. */
  gong() {
    for (const [f, g] of [[98, 0.3], [147.8, 0.12], [233, 0.08], [311, 0.05]] as const) this.tone({ freq: f, to: f * 0.985, dur: 5, gain: g, attack: 0.01 })
  }

  /** A rising shimmer of light (ascension beam, breakthrough flash). */
  shimmer(dur = 4) {
    this.noiseShot({ dur, type: 'bandpass', freq: 2000, to: 7000, q: 4, gain: 0.12, attack: dur * 0.5 })
    for (let i = 0; i < 6; i++) this.tone({ freq: 1046.5 * Math.pow(1.5, i % 3) * (1 + i * 0.002), dur: dur * 0.8, gain: 0.025, attack: dur * 0.4, when: i * 0.25 })
  }
}

export const sound = new SoundEngine()
