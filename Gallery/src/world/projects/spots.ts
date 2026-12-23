/**
 * Where each project's object stands. Every landmark has a list of slots
 * around it, and a section's projects take them in the order of
 * projects.json. No three.js here, so the tests can check every slot.
 */
import { PROJECTS, projectsIn, type Project } from "../../data/projects.ts"
import { SECTIONS, type LandmarkKind, type Section } from "../../data/sections.ts"
import { heightAt, LANDMARK_AT, valleyPoint } from "../terrain.ts"

/** [sideways, towards the sea], in units from the landmark */
type Slot = readonly [number, number]

export const SLOTS: Record<LandmarkKind, readonly Slot[]> = {
  village: [[-6.6, 9], [-1.9, 9.9], [2.9, 9.7], [7.5, 9], [-9, 13.6], [-4.3, 14.2], [0.5, 14.6], [5.2, 14], [9.7, 13.4], [-6.6, 18.4], [-1.8, 19], [3, 18.7], [7.7, 18]],
  windmill: [[-2.7, 9.8], [2.7, 9.8], [-6.6, 13], [0, 14.4], [6.4, 13.2], [-3.8, 18], [3.6, 18.2], [9.4, 16.6]],
  castle: [[-4.4, 8.8], [4, 9.2], [-6.4, 13.6], [0, 12.8], [6, 13.8], [-3.4, 17.6], [3.2, 17.8], [8.6, 17.4]],
  lighthouse: [[-7.8, 0.2], [7.4, -0.6], [-8.9, -5], [10.1, -5], [-4.2, -5.4], [0.7, -5.2], [5.4, -4.9], [0, -12.8], [-10.2, -11]],
}

export interface Spot {
  project: Project
  section: Section
  x: number
  y: number
  z: number
  /** Turn that makes the object face the sea, where the camera comes from */
  facing: number
}

export function slotPosition(section: Section, [side, out]: Slot) {
  const anchor = valleyPoint(section.angle, LANDMARK_AT[section.landmark])
  const facing = Math.PI / 2 - section.angle
  const x = anchor.x + side * Math.cos(facing) + out * Math.sin(facing)
  const z = anchor.z - side * Math.sin(facing) + out * Math.cos(facing)
  return { x, y: heightAt(x, z), z, facing }
}

export const SPOTS: readonly Spot[] = SECTIONS.flatMap((section) =>
  projectsIn(section.id, PROJECTS)
    .slice(0, SLOTS[section.landmark].length)
    .map((project, i) => ({ project, section, ...slotPosition(section, SLOTS[section.landmark][i]) })),
)

/** Trees keep away from every object, and out of the view of it from the sea */
export const SPOT_CLEARINGS = SPOTS.flatMap(({ x, z, facing }) => [
  { x, z, radius: 3.6 },
  { x: x + Math.sin(facing) * 4, z: z + Math.cos(facing) * 4, radius: 3 },
])

export const spotFor = (slug: string) => SPOTS.find((s) => s.project.slug === slug)
