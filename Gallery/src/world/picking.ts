/**
 * Turning a pointer ray into "which part of the island is this?".
 * Pure maths against `heightAt`, so it is cheap (no triangle raycasting
 * over ~100k faces) and unit-testable.
 */
import { SECTIONS, type SectionId } from "../data/sections.ts"
import { angleDiff } from "../utils/math.ts"
import { SPOTS, type Spot } from "./projects/spots.ts"
import { CAVE_ANGLE, CAVE_RADIUS, CAVE_T, coastRadius, heightAt, SUMMIT_RADIUS, valleyPoint } from "./terrain.ts"

export type IslandPart = { kind: "summit" } | { kind: "valley"; id: SectionId } | { kind: "project"; slug: string } | { kind: "cave" } | { kind: "sea" }

type Vec3 = { x: number; y: number; z: number }

const CAVE = valleyPoint(CAVE_ANGLE, CAVE_T)

/** Which section's wedge a ground position falls in */
export function partAt(x: number, z: number): IslandPart {
  const r = Math.hypot(x, z)
  if (r < SUMMIT_RADIUS) return { kind: "summit" }
  if (Math.hypot(x - CAVE.x, z - CAVE.z) < CAVE_RADIUS) return { kind: "cave" }
  const theta = Math.atan2(z, x)
  if (r > coastRadius(theta) * 1.12) return { kind: "sea" }
  let nearest = SECTIONS[0]
  for (const s of SECTIONS) {
    if (Math.abs(angleDiff(theta, s.angle)) < Math.abs(angleDiff(theta, nearest.angle))) nearest = s
  }
  return { kind: "valley", id: nearest.id }
}

/** Centre height above the ground, and radius, of the ball that stands in for a project object */
const SPOT_HEIGHT = 2.1
const SPOT_RADIUS = 2.3

/**
 * The nearest project object a ray passes through, unless the ground at
 * `groundDistance` hides it. `dir` must have length 1.
 */
export function spotOnRay(origin: Vec3, dir: Vec3, groundDistance: number, spots: readonly Spot[] = SPOTS): Spot | null {
  let best: Spot | null = null
  let bestAlong = groundDistance + SPOT_RADIUS
  for (const spot of spots) {
    const to = { x: spot.x - origin.x, y: spot.y + SPOT_HEIGHT - origin.y, z: spot.z - origin.z }
    const along = to.x * dir.x + to.y * dir.y + to.z * dir.z
    if (along < 0 || along > bestAlong) continue
    const missSquared = to.x ** 2 + to.y ** 2 + to.z ** 2 - along ** 2
    if (missSquared < SPOT_RADIUS ** 2) {
      best = spot
      bestAlong = along
    }
  }
  return best
}

/**
 * March along a ray until it dips below the terrain, then refine with a few
 * bisection steps. Returns the hit point, or null if the ray misses the island.
 */
export function intersectTerrain(origin: Vec3, dir: Vec3, maxDistance = 400): Vec3 | null {
  const at = (d: number) => ({ x: origin.x + dir.x * d, y: origin.y + dir.y * d, z: origin.z + dir.z * d })
  const below = (p: Vec3) => p.y <= Math.max(heightAt(p.x, p.z), 0)
  const step = 0.75
  // Nothing on the island is taller than this, so skip the empty sky above it
  const ceiling = 45
  let prev = origin.y > ceiling && dir.y < 0 ? (origin.y - ceiling) / -dir.y : 0
  for (let d = prev + step; d <= maxDistance; d += step) {
    const p = at(d)
    if (below(p)) {
      let lo = prev
      let hi = d
      for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2
        if (below(at(mid))) hi = mid
        else lo = mid
      }
      return at(hi)
    }
    prev = d
    if (p.y < -5) return null
  }
  return null
}
