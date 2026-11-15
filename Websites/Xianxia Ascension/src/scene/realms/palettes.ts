/** Per-realm sky, fog and light palettes (mirrors context/UI_TOKENS.md). Blended by the camera's place on the realm path. */
import * as THREE from 'three'
import { smoothstep } from '../noise'

export interface Palette {
  skyTop: string
  horizon: string
  fog: string
  sun: string
  sunDir: [number, number, number]
  light: string
  lightIntensity: number
  hemiSky: string
  hemiGround: string
  fogNear: number
  fogFar: number
  stars: number
  accent: string
}

export const PALETTES: Palette[] = [
  // 0 Mortal Valley: golden dusk
  { skyTop: '#3b2a1e', horizon: '#f2a65a', fog: '#8a6a4c', sun: '#ffd08a', sunDir: [-0.25, 0.12, -1], light: '#ffc98a', lightIntensity: 2.4, hemiSky: '#ffd7a8', hemiGround: '#2b2216', fogNear: 60, fogFar: 330, stars: 0, accent: '#ffcf7a' },
  // 1 Qi Condensation: blossom gorge
  { skyTop: '#2b2f5a', horizon: '#e6d3ee', fog: '#a597c0', sun: '#fff1f7', sunDir: [0.3, 0.45, -1], light: '#ffe9f2', lightIntensity: 2.0, hemiSky: '#e8dcff', hemiGround: '#24302a', fogNear: 50, fogFar: 300, stars: 0, accent: '#f29ac2' },
  // 2 Foundation: misty lake palace
  { skyTop: '#2f5a6b', horizon: '#cfe7ea', fog: '#9cc3c6', sun: '#f4fbff', sunDir: [0.1, 0.5, -1], light: '#e8f6ff', lightIntensity: 1.9, hemiSky: '#d5f0f2', hemiGround: '#20363a', fogNear: 70, fogFar: 360, stars: 0, accent: '#ffb35c' },
  // 3 Golden Core: pillars over a sea of clouds
  { skyTop: '#3d6fd1', horizon: '#dfeefb', fog: '#cfe2f5', sun: '#fffaf0', sunDir: [0.4, 0.6, -0.8], light: '#fff6e6', lightIntensity: 2.6, hemiSky: '#cfe6ff', hemiGround: '#3a4a5a', fogNear: 80, fogFar: 420, stars: 0, accent: '#e8b45a' },
  // 4 Nascent Soul: floating isles
  { skyTop: '#5a52c7', horizon: '#f1eefe', fog: '#e2ddfa', sun: '#ffffff', sunDir: [0.0, 0.7, -0.7], light: '#fbf7ff', lightIntensity: 2.6, hemiSky: '#ece8ff', hemiGround: '#5a5480', fogNear: 80, fogFar: 420, stars: 0, accent: '#9fe8ff' },
  // 5 Immortal Summit: black and gold
  { skyTop: '#030205', horizon: '#3a1d08', fog: '#140b05', sun: '#ff9a2e', sunDir: [0.0, 0.086, -1], light: '#ffb060', lightIntensity: 1.6, hemiSky: '#5a3010', hemiGround: '#050302', fogNear: 60, fogFar: 380, stars: 1, accent: '#ff9a2e' },
]

export interface BlendedPalette {
  skyTop: THREE.Color
  horizon: THREE.Color
  fog: THREE.Color
  sun: THREE.Color
  sunDir: THREE.Vector3
  light: THREE.Color
  lightIntensity: number
  hemiSky: THREE.Color
  hemiGround: THREE.Color
  fogNear: number
  fogFar: number
  stars: number
}

const colorKeys = ['skyTop', 'horizon', 'fog', 'sun', 'light', 'hemiSky', 'hemiGround'] as const
const cache = PALETTES.map((p) => ({
  ...Object.fromEntries(colorKeys.map((k) => [k, new THREE.Color(p[k])])),
  sunDir: new THREE.Vector3(...p.sunDir).normalize(),
})) as unknown as Array<Record<(typeof colorKeys)[number], THREE.Color> & { sunDir: THREE.Vector3 }>

export function createBlended(): BlendedPalette {
  return {
    skyTop: new THREE.Color(),
    horizon: new THREE.Color(),
    fog: new THREE.Color(),
    sun: new THREE.Color(),
    sunDir: new THREE.Vector3(),
    light: new THREE.Color(),
    lightIntensity: 1,
    hemiSky: new THREE.Color(),
    hemiGround: new THREE.Color(),
    fogNear: 50,
    fogFar: 300,
    stars: 0,
  }
}

/** Blends the two palettes around fractional realm index `travel` into `out`. The switch happens mid-transition (in the cloud band or the misty pass). */
export function paletteAt(travel: number, out: BlendedPalette): BlendedPalette {
  const t = Math.min(PALETTES.length - 1, Math.max(0, travel))
  const i = Math.min(PALETTES.length - 2, Math.floor(t))
  const f = smoothstep(0.3, 0.7, t - i)
  const a = cache[i]
  const b = cache[i + 1]
  for (const k of colorKeys) out[k].copy(a[k]).lerp(b[k], f)
  out.sunDir.copy(a.sunDir).lerp(b.sunDir, f).normalize()
  const pa = PALETTES[i]
  const pb = PALETTES[i + 1]
  out.lightIntensity = pa.lightIntensity + (pb.lightIntensity - pa.lightIntensity) * f
  out.fogNear = pa.fogNear + (pb.fogNear - pa.fogNear) * f
  out.fogFar = pa.fogFar + (pb.fogFar - pa.fogFar) * f
  out.stars = pa.stars + (pb.stars - pa.stars) * f
  return out
}
