/**
 * Light that follows the visitor's clock: pink dawn, bright noon, golden
 * sunset, blue dusk and a moonlit night. `daylightAt` is a pure lookup;
 * `createLights` turns it into lamps.
 */
import * as THREE from "three"
import { clamp, lerp } from "../utils/math.ts"

export interface Daylight {
  /** Where the main light (sun, or moon at night) shines from: degrees above the horizon */
  elevation: number
  /** Radians around the island; PI/2 is straight behind the default camera */
  azimuth: number
  sunColor: string
  sunIntensity: number
  skyTop: string
  skyHorizon: string
  /** Soft light from the sky and bounced off the ground, which fills the shadows */
  ambientSky: string
  ambientGround: string
  ambient: number
  /** Where the sun or moon is drawn: degrees above the horizon, and radians around it */
  discElevation: number
  discAzimuth: number
  /** 0 by day, 1 at night: windows, lamps, stars */
  night: number
}

const NIGHT: Daylight = {
  elevation: 44, azimuth: 0.36 * Math.PI, sunColor: "#b7cbff", sunIntensity: 1.05,
  skyTop: "#070d2a", skyHorizon: "#22386a", ambientSky: "#6f8bd6", ambientGround: "#2c3a56", ambient: 0.72,
  discElevation: 11, discAzimuth: -0.4 * Math.PI, night: 1,
}

const KEYFRAMES: readonly (readonly [hour: number, light: Daylight])[] = [
  [0, NIGHT],
  [5.2, NIGHT],
  [6.6, {
    elevation: 14, azimuth: 0.04 * Math.PI, sunColor: "#ffb893", sunIntensity: 2.3,
    skyTop: "#6d8fd2", skyHorizon: "#ffcdbb", ambientSky: "#d8cdec", ambientGround: "#93927f", ambient: 1.2,
    discElevation: 5, discAzimuth: -0.38 * Math.PI, night: 0.15,
  }],
  [8.5, {
    elevation: 32, azimuth: 0.3 * Math.PI, sunColor: "#ffe8c8", sunIntensity: 2.7,
    skyTop: "#5aa6ea", skyHorizon: "#dcefff", ambientSky: "#d6e9ff", ambientGround: "#93a87c", ambient: 1.35,
    discElevation: 32, discAzimuth: -0.3 * Math.PI, night: 0,
  }],
  [12.5, {
    elevation: 58, azimuth: 0.55 * Math.PI, sunColor: "#fff5e3", sunIntensity: 2.9,
    skyTop: "#4b9fe6", skyHorizon: "#d6eeff", ambientSky: "#d6eaff", ambientGround: "#93a87c", ambient: 1.4,
    discElevation: 58, discAzimuth: -0.5 * Math.PI, night: 0,
  }],
  [16.4, {
    elevation: 34, azimuth: 0.78 * Math.PI, sunColor: "#ffe2b0", sunIntensity: 2.8,
    skyTop: "#579fe0", skyHorizon: "#e6ecf0", ambientSky: "#d9e6f6", ambientGround: "#9aa27c", ambient: 1.35,
    discElevation: 34, discAzimuth: -0.7 * Math.PI, night: 0,
  }],
  [18.3, {
    elevation: 13, azimuth: 0.96 * Math.PI, sunColor: "#ff9d5c", sunIntensity: 2.9,
    skyTop: "#5b6fc2", skyHorizon: "#ffb37c", ambientSky: "#e0c3dc", ambientGround: "#a08a74", ambient: 1.2,
    discElevation: 4, discAzimuth: -0.6 * Math.PI, night: 0.25,
  }],
  [19.5, {
    elevation: 24, azimuth: 0.7 * Math.PI, sunColor: "#a9a4e6", sunIntensity: 1.1,
    skyTop: "#27357a", skyHorizon: "#b98aae", ambientSky: "#a3a5dc", ambientGround: "#5a5f7c", ambient: 1.15,
    discElevation: -8, discAzimuth: -0.55 * Math.PI, night: 0.8,
  }],
  [21, NIGHT],
  [24, NIGHT],
]

const mixColor = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()

/** Pure lookup from a sun hour (0-24, fractional) to the island's lighting */
export function daylightAt(hour: number): Daylight {
  const h = ((hour % 24) + 24) % 24
  const i = Math.max(1, KEYFRAMES.findIndex(([at]) => h <= at))
  const [from, a] = KEYFRAMES[i - 1]
  const [to, b] = KEYFRAMES[i]
  const t = clamp((h - from) / (to - from))
  const result: Record<string, number | string> = {}
  for (const key of Object.keys(a) as (keyof Daylight)[]) {
    const [x, y] = [a[key], b[key]]
    result[key] = typeof x === "number" ? lerp(x, y as number, t) : mixColor(x, y as string, t)
  }
  return result as unknown as Daylight
}

export function direction(elevation: number, azimuth: number, out = new THREE.Vector3()): THREE.Vector3 {
  const el = THREE.MathUtils.degToRad(elevation)
  return out.set(Math.cos(azimuth) * Math.cos(el), Math.sin(el), Math.sin(azimuth) * Math.cos(el))
}

/** The same values as a Daylight, but as colours that can be eased frame by frame */
export class LiveLight {
  elevation = 0
  azimuth = 0
  sunIntensity = 0
  ambient = 0
  discElevation = 0
  discAzimuth = 0
  night = 0
  readonly sunColor = new THREE.Color()
  readonly skyTop = new THREE.Color()
  readonly skyHorizon = new THREE.Color()
  readonly ambientSky = new THREE.Color()
  readonly ambientGround = new THREE.Color()
  private readonly goal = new THREE.Color()

  /** Move a fraction `k` of the way to a target; 1 jumps straight there */
  approach(target: Daylight, k: number) {
    for (const key of ["elevation", "azimuth", "sunIntensity", "ambient", "discElevation", "discAzimuth", "night"] as const) {
      this[key] = lerp(this[key], target[key], k)
    }
    for (const key of ["sunColor", "skyTop", "skyHorizon", "ambientSky", "ambientGround"] as const) {
      this[key].lerp(this.goal.set(target[key]), k)
    }
  }
}

export function createLights(shadowMapSize: number) {
  const group = new THREE.Group()
  const hemi = new THREE.HemisphereLight()
  const sun = new THREE.DirectionalLight()
  // A weak light from the viewer's side, so the shaded side of the island never goes black
  const fill = new THREE.DirectionalLight()
  group.add(hemi, sun, fill)

  if (shadowMapSize > 0) {
    sun.castShadow = true
    sun.shadow.mapSize.set(shadowMapSize, shadowMapSize)
    const cam = sun.shadow.camera
    cam.left = cam.bottom = -85
    cam.right = cam.top = 85
    cam.near = 10
    cam.far = 300
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.6
  }

  return {
    group,
    /** `turn` swings the light round with the camera, so the side you look at is the lit one */
    apply(light: LiveLight, turn: number) {
      hemi.color.copy(light.ambientSky)
      hemi.groundColor.copy(light.ambientGround)
      hemi.intensity = light.ambient
      sun.color.copy(light.sunColor)
      sun.intensity = light.sunIntensity
      direction(light.elevation, light.azimuth - turn, sun.position).multiplyScalar(120)
      fill.color.copy(light.ambientSky)
      fill.intensity = 0.55 - light.night * 0.3
      direction(35, Math.PI / 2 - turn, fill.position).multiplyScalar(120)
    },
  }
}
