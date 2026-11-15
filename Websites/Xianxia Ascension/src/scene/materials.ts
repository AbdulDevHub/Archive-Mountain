/** Shared painterly toon look: stepped lighting + per-vertex colour jitter for a brushed feel. */
import * as THREE from 'three'
import { noise2 } from './noise'

let gradient: THREE.DataTexture | null = null

/** 4-step light ramp used by every toon material. */
export function toonGradient(): THREE.DataTexture {
  if (!gradient) {
    const data = new Uint8Array([90, 150, 205, 255])
    gradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat)
    gradient.minFilter = THREE.NearestFilter
    gradient.magFilter = THREE.NearestFilter
    gradient.generateMipmaps = false
    gradient.needsUpdate = true
  }
  return gradient
}

const materialCache = new Map<string, THREE.MeshToonMaterial>()

/** Cached toon material for a flat colour. */
export function toon(color: string, extra: Partial<THREE.MeshToonMaterialParameters> = {}): THREE.MeshToonMaterial {
  const key = color + JSON.stringify(extra)
  let m = materialCache.get(key)
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: toonGradient(), ...extra })
    materialCache.set(key, m)
  }
  return m
}

/** Toon material that reads vertex colours (for jittered geometry). */
export function toonVertex(): THREE.MeshToonMaterial {
  return toon('#ffffff', { vertexColors: true })
}

/**
 * Paints vertex colours: blends `low` → `high` by height, with brush-like noise.
 * `top` (optional) tints upward-facing faces, e.g. moss or snow.
 */
export function paintGeometry(
  geo: THREE.BufferGeometry,
  opts: { low: string; high: string; top?: string; topThreshold?: number; variance?: number; seed?: number },
): THREE.BufferGeometry {
  geo.computeVertexNormals()
  geo.computeBoundingBox()
  const box = geo.boundingBox!
  const pos = geo.attributes.position
  const nor = geo.attributes.normal
  const low = new THREE.Color(opts.low)
  const high = new THREE.Color(opts.high)
  const top = opts.top ? new THREE.Color(opts.top) : null
  const variance = opts.variance ?? 0.12
  const seed = opts.seed ?? 0
  const colors = new Float32Array(pos.count * 3)
  const c = new THREE.Color()
  const h = box.max.y - box.min.y || 1
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    c.copy(low).lerp(high, (y - box.min.y) / h)
    if (top && nor.getY(i) > (opts.topThreshold ?? 0.55)) c.lerp(top, 0.85)
    const n = (noise2(x * 0.35 + seed, z * 0.35 + y * 0.5) - 0.5) * 2 * variance
    c.offsetHSL(0, 0, n)
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geo
}
