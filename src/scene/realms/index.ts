/** Realm registry: scene component, cultivator spot (local coords) and accent per realm index. */
import type { ComponentType } from 'react'
import { MortalValley, mortalSpot } from './MortalValley'
import { QiCondensation, qiSpot } from './QiCondensation'
import { Foundation, GoldenCore, ImmortalSummit, NascentSoul } from './UpperRealms'
import { PALETTES } from './palettes'

export interface RealmScene {
  Component: ComponentType
  spot: () => [number, number, number]
  accent: string
}

export const REALM_SCENES: RealmScene[] = [
  { Component: MortalValley, spot: mortalSpot, accent: PALETTES[0].accent },
  { Component: QiCondensation, spot: qiSpot, accent: PALETTES[1].accent },
  { Component: Foundation, spot: () => [0, 1.3, -2], accent: PALETTES[2].accent },
  { Component: GoldenCore, spot: () => [10, 11, -38], accent: PALETTES[3].accent },
  { Component: NascentSoul, spot: () => [-6, 3.2, -28], accent: PALETTES[4].accent },
  { Component: ImmortalSummit, spot: () => [0, -1.6, 10], accent: PALETTES[5].accent },
]
