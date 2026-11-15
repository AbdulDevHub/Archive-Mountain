/** Per-realm ambience recipes (levels are relative; the engine's ambience bus scales them). */

export type AmbienceEvent = 'bird' | 'chime' | 'plip' | 'ember' | 'rumble' | 'crane' | 'thunder'

export interface Ambience {
  /** Filtered noise: breeze to high-altitude gale. */
  wind: { level: number; freq: number; q: number }
  /** Low-passed noise: river, waterfalls, lapping lake (0 = none). */
  water: { level: number; freq: number }
  /** Low hum level (only the summit uses it). */
  drone: number
  /** Random events, each with a chance per 250 ms tick. */
  events: { kind: AmbienceEvent; chance: number }[]
}

export const AMBIENCE: Ambience[] = [
  // 0 Mortal Valley: evening breeze, the river, birds settling in
  { wind: { level: 0.25, freq: 500, q: 0.6 }, water: { level: 0.32, freq: 900 }, drone: 0, events: [{ kind: 'bird', chance: 0.04 }] },
  // 1 Qi Condensation: waterfalls fill the gorge, chimes from the temple
  { wind: { level: 0.18, freq: 700, q: 0.7 }, water: { level: 0.5, freq: 1600 }, drone: 0, events: [{ kind: 'chime', chance: 0.035 }, { kind: 'bird', chance: 0.015 }] },
  // 2 Foundation: still lake, soft lapping, distant chimes and water drops
  { wind: { level: 0.15, freq: 420, q: 0.6 }, water: { level: 0.2, freq: 500 }, drone: 0, events: [{ kind: 'plip', chance: 0.05 }, { kind: 'chime', chance: 0.015 }] },
  // 3 Golden Core: high wind over the clouds, cranes, the dragon's low rumble
  { wind: { level: 0.42, freq: 900, q: 0.9 }, water: { level: 0, freq: 600 }, drone: 0, events: [{ kind: 'crane', chance: 0.012 }, { kind: 'rumble', chance: 0.01 }] },
  // 4 Nascent Soul: airy wind, waterfalls falling into nothing, chimes
  { wind: { level: 0.32, freq: 1300, q: 1.2 }, water: { level: 0.14, freq: 1400 }, drone: 0, events: [{ kind: 'chime', chance: 0.025 }, { kind: 'crane', chance: 0.008 }] },
  // 5 Immortal Summit: a deep hum, embers crackling, far thunder
  { wind: { level: 0.2, freq: 220, q: 0.8 }, water: { level: 0, freq: 400 }, drone: 0.22, events: [{ kind: 'ember', chance: 0.12 }, { kind: 'thunder', chance: 0.006 }] },
]

/** Weight of each realm's ambience at a fractional position on the realm path (linear crossfade). */
export function realmWeights(travel: number, count = AMBIENCE.length): number[] {
  const t = Math.min(count - 1, Math.max(0, travel))
  return Array.from({ length: count }, (_, i) => Math.max(0, 1 - Math.abs(t - i)))
}
