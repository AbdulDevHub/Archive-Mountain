/** UI state shared by the 3D world and the overlay (zustand). Persistent data lives in Dexie, not here. */
import { create } from 'zustand'
import { MAX_REALM } from './logic/cultivation'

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
  /** Bumped when a habit is completed, so the aura can pulse. */
  pulse: number
  /** 0..1 how much qi is dispersing (missed days). */
  dispersal: number
  /** 0..1 progress to the next realm (drives the cultivator aura). */
  progress: number
  cultivatorRealm: number
  setView: (realm: number) => void
  step: (dir: 1 | -1) => void
  setMaxView: (realm: number) => void
  startBreakthrough: (from: number, to: number) => void
  endBreakthrough: () => void
  setQuality: (q: Quality) => void
  bumpPulse: () => void
  setWorld: (w: { dispersal: number; progress: number; cultivatorRealm: number }) => void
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
  pulse: 0,
  dispersal: 0,
  progress: 0,
  cultivatorRealm: 0,
  setView: (realm) => {
    if (get().breakthrough) return
    set({ viewRealm: Math.max(0, Math.min(get().maxView, realm)) })
  },
  step: (dir) => get().setView(get().viewRealm + dir),
  setMaxView: (realm) => set({ maxView: Math.min(MAX_REALM, realm), viewRealm: Math.min(get().viewRealm, realm) }),
  startBreakthrough: (from, to) => set({ breakthrough: { from, to, startedAt: performance.now() }, viewRealm: from, cultivatorRealm: from }),
  endBreakthrough: () => {
    const b = get().breakthrough
    if (!b) return
    set({ breakthrough: null, viewRealm: b.to, maxView: b.to, cultivatorRealm: b.to })
  },
  setQuality: (quality) => set({ quality }),
  bumpPulse: () => set({ pulse: get().pulse + 1 }),
  setWorld: (w) => set(w),
}))

export const useQuality = () => useUI((s) => s.quality)
