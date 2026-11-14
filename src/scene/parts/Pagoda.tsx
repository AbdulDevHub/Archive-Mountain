import { useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../materials'

export interface PagodaProps {
  position?: [number, number, number]
  rotation?: number
  scale?: number
  tiers?: number
  /** Footprint width of the first tier. */
  width?: number
  /** Stretch along X (1 = square pagoda, 2+ = long hall). */
  stretch?: number
  wall?: string
  roof?: string
  trim?: string
  glow?: string
}

const roofGeo = new THREE.ConeGeometry(1, 1, 4, 1)
roofGeo.rotateY(Math.PI / 4)
const boxGeo = new THREE.BoxGeometry(1, 1, 1)
const finialGeo = new THREE.CylinderGeometry(0.06, 0.12, 1, 6)
const orbGeo = new THREE.SphereGeometry(1, 10, 8)

/** Stacked-tier pagoda or long hall with flared roofs, a stone base and lit windows. */
export function Pagoda({ position, rotation = 0, scale = 1, tiers = 3, width = 6, stretch = 1, wall = '#9c3b2a', roof = '#2f3b44', trim = '#d9b45a', glow }: PagodaProps) {
  const levels = useMemo(() => {
    const out: { y: number; w: number; h: number }[] = []
    let y = 1.2
    for (let i = 0; i < tiers; i++) {
      const w = width * (1 - i * (0.5 / Math.max(tiers, 2)))
      const h = i === 0 ? width * 0.42 : width * 0.3
      out.push({ y, w, h })
      y += h + w * 0.28
    }
    return { list: out, top: y }
  }, [tiers, width])

  const wallM = toon(wall)
  const roofM = toon(roof)
  const trimM = toon(trim)
  const baseM = toon('#8d877c')
  const glowM = glow ? toon(glow, { emissive: new THREE.Color(glow), emissiveIntensity: 2.2, toneMapped: false }) : null

  return (
    <group position={position} rotation={[0, rotation, 0]} scale={scale}>
      {/* stone base */}
      <mesh geometry={boxGeo} material={baseM} position={[0, 0.6, 0]} scale={[width * stretch * 1.25, 1.2, width * 1.25]} />
      {levels.list.map(({ y, w, h }, i) => (
        <group key={i} position={[0, y, 0]}>
          <mesh geometry={boxGeo} material={wallM} position={[0, h / 2, 0]} scale={[w * stretch * 0.82, h, w * 0.82]} />
          {glowM && (
            <mesh geometry={boxGeo} material={glowM} position={[0, h * 0.5, 0]} scale={[w * stretch * 0.84, h * 0.28, w * 0.84]} />
          )}
          {/* balcony trim */}
          <mesh geometry={boxGeo} material={trimM} position={[0, h + 0.05, 0]} scale={[w * stretch * 0.95, 0.12, w * 0.95]} />
          {/* flared roof: wide flat cone + steeper cap */}
          <mesh geometry={roofGeo} material={roofM} position={[0, h + w * 0.1, 0]} scale={[w * stretch * 0.95, w * 0.22, w * 0.95]} />
          <mesh geometry={roofGeo} material={roofM} position={[0, h + w * 0.22, 0]} scale={[w * stretch * 0.62, w * 0.2, w * 0.62]} />
        </group>
      ))}
      <mesh geometry={finialGeo} material={trimM} position={[0, levels.top + 0.6, 0]} scale={[1, width * 0.35, 1]} />
      <mesh geometry={orbGeo} material={trimM} position={[0, levels.top + 0.6 + width * 0.18, 0]} scale={0.22} />
    </group>
  )
}

/** Small glowing lantern on a post. */
export function Lantern({ position, color = '#ffb35c', height = 3 }: { position: [number, number, number]; color?: string; height?: number }) {
  const post = toon('#3a2b22')
  const light = toon(color, { emissive: new THREE.Color(color), emissiveIntensity: 3, toneMapped: false })
  return (
    <group position={position}>
      <mesh geometry={boxGeo} material={post} position={[0, height / 2, 0]} scale={[0.18, height, 0.18]} />
      <mesh geometry={boxGeo} material={light} position={[0, height + 0.35, 0]} scale={[0.6, 0.7, 0.6]} />
      <mesh geometry={roofGeo} material={post} position={[0, height + 0.85, 0]} scale={[0.6, 0.35, 0.6]} />
    </group>
  )
}
