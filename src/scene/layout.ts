/**
 * World layout: where each realm sits and the path the camera travels between them.
 * Ground realms (valley → gorge → lake) are laid out forward along -Z and reached by a low glide
 * through a misty pass; the sky realms (pillars → isles → summit) are stacked up on Y and reached
 * by rising through cloud. The camera's position on this path is a fractional realm index ("travel").
 */

/** Height between stacked realms. */
export const REALM_SPACING = 160
/** Ground distance between realms joined by a forward journey. */
export const FORWARD_SPACING = 640
/** FORWARD[i]: the transition from realm i to i+1 is a forward journey (else a rise). */
const FORWARD = [true, true, false, false, false]
export const isForward = (i: number) => FORWARD[i] ?? false
/** How far the camera dips (glides low) in the middle of a forward journey. */
const GLIDE_DIP = 11

/** Camera offset from a realm's origin. */
export const CAMERA_OFFSET = { y: 20, z: 64 }
export const LOOK_OFFSET = { y: 7, z: -24 }

export type Vec3 = [number, number, number]

const ORIGINS: Vec3[] = (() => {
  const out: Vec3[] = [[0, 0, 0]]
  for (let i = 0; i < 5; i++) {
    const [x, y, z] = out[i]
    out.push(isForward(i) ? [x, y, z - FORWARD_SPACING] : [x, y + REALM_SPACING, z])
  }
  return out
})()

/** World position of realm i's local origin. */
export const realmOrigin = (i: number): Vec3 => ORIGINS[Math.max(0, Math.min(ORIGINS.length - 1, i))]

const clampTravel = (t: number) => Math.max(0, Math.min(ORIGINS.length - 1, t))

/** The point on the realm path at fractional realm index `travel` (before camera offsets). */
export function pathPoint(travel: number, out: Vec3 = [0, 0, 0]): Vec3 {
  const t = clampTravel(travel)
  const i = Math.min(ORIGINS.length - 2, Math.floor(t))
  const f = t - i
  const a = ORIGINS[i]
  const b = ORIGINS[i + 1]
  out[0] = a[0] + (b[0] - a[0]) * f
  out[1] = a[1] + (b[1] - a[1]) * f - (isForward(i) ? GLIDE_DIP * Math.sin(Math.PI * f) : 0)
  out[2] = a[2] + (b[2] - a[2]) * f
  return out
}

/** 0..1 thickness of the mist in a forward journey's pass (peaks halfway; 0 inside a realm or when rising). */
export function travelMist(travel: number): number {
  const t = clampTravel(travel)
  const i = Math.min(ORIGINS.length - 2, Math.floor(t))
  if (!isForward(i)) return 0
  return Math.pow(Math.sin(Math.PI * (t - i)), 1.5)
}

/** Seconds the breakthrough cinematic spends on the transition from realm i to i+1. */
export const segmentSeconds = (i: number) => (isForward(i) ? 5.5 : 3.4)

/** Written by the camera rig every frame; read by the sky, sound and realm mounting. */
export const cameraState = { travel: 0, ready: false }
