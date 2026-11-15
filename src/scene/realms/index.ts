/** Realm registry: scene component, cultivator spot (local coords) and accent per realm index. */
import type { ComponentType } from 'react'
import { MortalValley, mortalSpot } from './MortalValley'
import { QiCondensation, qiSpot } from './QiCondensation'
import { Foundation, foundationSpot } from './Foundation'
import { GoldenCore, goldenCoreSpot } from './GoldenCore'
import { NascentSoul, nascentSoulSpot } from './NascentSoul'
import { ImmortalSummit, summitSpot } from './ImmortalSummit'
import { PALETTES } from './palettes'

export interface RealmScene {
  Component: ComponentType
  spot: () => [number, number, number]
  accent: string
}

export const REALM_SCENES: RealmScene[] = [
  { Component: MortalValley, spot: mortalSpot, accent: PALETTES[0].accent },
  { Component: QiCondensation, spot: qiSpot, accent: PALETTES[1].accent },
  { Component: Foundation, spot: foundationSpot, accent: PALETTES[2].accent },
  { Component: GoldenCore, spot: goldenCoreSpot, accent: PALETTES[3].accent },
  { Component: NascentSoul, spot: nascentSoulSpot, accent: PALETTES[4].accent },
  { Component: ImmortalSummit, spot: summitSpot, accent: PALETTES[5].accent },
]
