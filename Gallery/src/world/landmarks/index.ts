import type { LandmarkKind, Section } from "../../data/sections.ts"
import { LANDMARK_AT } from "../terrain.ts"
import type { Landmark } from "./kit.ts"
import { createCastle } from "./castle.ts"
import { createLighthouse } from "./lighthouse.ts"
import { createVillage } from "./village.ts"
import { createWindmill } from "./windmill.ts"

export type { Landmark } from "./kit.ts"

const BUILDERS: Record<LandmarkKind, (angle: number, t: number) => Landmark> = {
  village: createVillage,
  castle: createCastle,
  windmill: createWindmill,
  lighthouse: createLighthouse,
}

export const createLandmark = (section: Section): Landmark => BUILDERS[section.landmark](section.angle, LANDMARK_AT[section.landmark])
