/** UI state shared by the 3D world and the overlay (zustand). Persistent data lives in Dexie, not here. */
import { create } from 'zustand'
import { MAX_REALM } from './logic/curriculum'

export type Quality = 'high' | 'low'

export interface Breakthrough {
  from: number
  to: number
  startedAt: number
}

/** Timeline of the breakthrough cinematic, in seconds from its start. */
export function breakthroughTimeline(from: number, to: number) {
  const stormEnd = 2.4
  const riseEnd = stormEnd + 3.4 + 0.9 * Math.max(0, to - from - 1)
  return { strikeAt: 1.0, flashAt: 2.1, stormEnd, riseEnd, end: riseEnd + 3.2 }
}

interface UIState {
  viewRealm: number
  /** Highest realm the camera may visit (realms above stay locked in cloud). */
  maxView: number
  breakthrough: Breakthrough | null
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
  quality: initialQuality(),
  typing: false,
  sparks: 0,
  flickers: 0,
  pulse: 0,
  progress: 0,
  cultivatorRealm: 0,
  setView: (realm) => {
    if (get().breakthrough || get().typing) return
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
  setQuality: (quality) => set({ quality }),
  setTyping: (typing) => set({ typing }),
  spark: () => set({ sparks: get().sparks + 1 }),
  flicker: () => set({ flickers: get().flickers + 1 }),
  bumpPulse: () => set({ pulse: get().pulse + 1 }),
}))

export const useQuality = () => useUI((s) => s.quality)
