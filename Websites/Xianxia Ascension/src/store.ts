/** UI state shared by the 3D world and the overlay (zustand). Persistent data lives in Dexie, not here. */
import { create } from 'zustand'
import { MAX_REALM } from './logic/curriculum'
import { segmentSeconds } from './scene/layout'

export type Quality = 'high' | 'low'

export interface Breakthrough {
  from: number
  to: number
  startedAt: number
}

/** Timeline of the breakthrough cinematic, in seconds from its start. */
export function breakthroughTimeline(from: number, to: number) {
  const stormEnd = 2.4
  // The journey: the first transition at full length, any further ones (e.g. a restored backup) at half.
  let journey = 0
  for (let i = from; i < to; i++) journey += segmentSeconds(i) * (i === from ? 1 : 0.5)
  const riseEnd = stormEnd + Math.max(journey, 1)
  return { strikeAt: 1.0, flashAt: 2.1, stormEnd, riseEnd, end: riseEnd + 3.2 }
}

/**
 * Timeline of the ascension ending (after the final Tribulation), in seconds from its start.
 * Storm fields match `breakthroughTimeline` so the lightning and sky can share them.
 */
export const ASCENSION = { strikeAt: 1.0, flashAt: 2.3, stormEnd: 2.7, beamAt: 2.6, liftStart: 3.4, liftEnd: 10, cardAt: 9.2 } as const
/** How far the cultivator floats up during the ascension (world units). */
export const ASCENSION_LIFT = 48

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Seconds since the ascension started, or null when it isn't playing. */
export function ascensionElapsed(s: { ascension: Ascension | null } = useUI.getState()): number | null {
  return s.ascension ? (performance.now() - s.ascension.startedAt) / 1000 : null
}

/** 0..1 phases of the ascension at `e` seconds: beam glow, lift and golden sky. */
export function ascensionPhase(e: number) {
  return {
    // Dims a little once the ending card is up so the card stays the focus.
    beam: smooth(ASCENSION.beamAt, ASCENSION.beamAt + 1.2, e) * (1 - 0.45 * smooth(ASCENSION.cardAt, ASCENSION.cardAt + 1.5, e)),
    lift: smooth(ASCENSION.liftStart, ASCENSION.liftEnd, e),
    glory: smooth(ASCENSION.stormEnd, ASCENSION.stormEnd + 4, e),
    // 1 once the ending card is up: scene accents near the card fade so its text stays clean.
    card: smooth(ASCENSION.cardAt - 0.6, ASCENSION.cardAt + 0.6, e),
  }
}

/** The storm currently playing (breakthrough or ascension), with seconds elapsed, or null. */
export function activeStorm(s: Pick<UIState, 'breakthrough' | 'ascension'> = useUI.getState()) {
  if (s.breakthrough) return { e: (performance.now() - s.breakthrough.startedAt) / 1000, ...breakthroughTimeline(s.breakthrough.from, s.breakthrough.to) }
  if (s.ascension) return { e: (performance.now() - s.ascension.startedAt) / 1000, ...ASCENSION }
  return null
}

export interface Ascension {
  startedAt: number
}

interface UIState {
  viewRealm: number
  /** Highest realm the camera may visit (realms above stay locked in cloud). */
  maxView: number
  breakthrough: Breakthrough | null
  /** The ending after the final Tribulation; stays set until the ending card is closed. */
  ascension: Ascension | null
  quality: Quality
  /** A lesson is in progress: the world dims and travel keys are disabled. */
  typing: boolean
  /** Bumped on every correct key (qi spark) and every mistake (aura flicker). */
  sparks: number
  flickers: number
  /** Bumped when a lesson finishes, so the aura can flare. */
  pulse: number
  /** 0..1 progress through the current realm (drives the cultivator aura). */
  progress: number
  cultivatorRealm: number
  setView: (realm: number) => void
  step: (dir: 1 | -1) => void
  setMaxView: (realm: number) => void
  startBreakthrough: (from: number, to: number) => void
  endBreakthrough: () => void
  startAscension: () => void
  /** Jumps the cinematic straight to its ending card. */
  skipAscension: () => void
  endAscension: () => void
  setQuality: (q: Quality) => void
  setTyping: (typing: boolean) => void
  spark: () => void
  flicker: () => void
  bumpPulse: () => void
}

function initialQuality(): Quality {
  if (typeof window === 'undefined') return 'high'
  const params = new URLSearchParams(window.location.search)
  if (params.get('quality') === 'low' || params.get('quality') === 'high') return params.get('quality') as Quality
  const small = window.matchMedia?.('(max-width: 720px)').matches
  const weak = (navigator.hardwareConcurrency ?? 8) <= 4
  return small || weak ? 'low' : 'high'
}

export const useUI = create<UIState>((set, get) => ({
  viewRealm: 0,
  maxView: 0,
  breakthrough: null,
  ascension: null,
  quality: initialQuality(),
  typing: false,
  sparks: 0,
  flickers: 0,
  pulse: 0,
  progress: 0,
  cultivatorRealm: 0,
  setView: (realm) => {
    if (get().breakthrough || get().ascension || get().typing) return
    set({ viewRealm: Math.max(0, Math.min(get().maxView, realm)) })
  },
  step: (dir) => get().setView(get().viewRealm + dir),
  setMaxView: (realm) => set({ maxView: Math.min(MAX_REALM, realm), viewRealm: Math.min(get().viewRealm, realm) }),
  startBreakthrough: (from, to) => set({ breakthrough: { from, to, startedAt: performance.now() }, viewRealm: from, cultivatorRealm: from, typing: false }),
  endBreakthrough: () => {
    const b = get().breakthrough
    if (!b) return
    set({ breakthrough: null, viewRealm: b.to, maxView: b.to, cultivatorRealm: b.to })
  },
  startAscension: () => set({ ascension: { startedAt: performance.now() }, viewRealm: MAX_REALM, maxView: MAX_REALM, cultivatorRealm: MAX_REALM, typing: false }),
  skipAscension: () => {
    if (get().ascension) set({ ascension: { startedAt: performance.now() - ASCENSION.liftEnd * 1000 } })
  },
  endAscension: () => set({ ascension: null }),
  setQuality: (quality) => set({ quality }),
  setTyping: (typing) => set({ typing }),
  spark: () => set({ sparks: get().sparks + 1 }),
  flicker: () => set({ flickers: get().flickers + 1 }),
  bumpPulse: () => set({ pulse: get().pulse + 1 }),
}))

export const useQuality = () => useUI((s) => s.quality)
