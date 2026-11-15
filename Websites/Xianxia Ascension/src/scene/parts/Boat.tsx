/** Small sailing boat (junk-style sail) that bobs and drifts slowly on a circle. */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { toon } from '../materials'
import { BOX, ROOF } from './Instanced'

const HULL = (() => {
  // Boat-shaped hull: a box whose bottom narrows and whose ends rise.
  const g = new THREE.BoxGeometry(1, 1, 1, 6, 1, 1)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const end = Math.abs(x) * 2 // 0 mid, 1 ends
    if (y < 0) p.setZ(i, p.getZ(i) * (0.35 + 0.4 * (1 - end)))
    else p.setZ(i, p.getZ(i) * (1 - end * end * 0.65))
    if (y > 0) p.setY(i, y + end * end * 0.45)
  }
  g.computeVertexNormals()
  return g
})()

const SAIL = (() => {
  const g = new THREE.PlaneGeometry(1, 1, 1, 5)
  const p = g.attributes.position
  // Fan the top edge out a little, like a junk sail.
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.8 + (p.getY(i) + 0.5) * 0.4))
  return g
})()

export function Boat({
  center,
  radius = 0,
  speed = 0.02,
  phase = 0,
  scale = 1,
  hull = '#5a3a26',
  sail = '#c4472c',
  lamp,
}: {
  center: [number, number, number]
  /** Radius of its slow drifting circle (0 = anchored). */
  radius?: number
  speed?: number
  phase?: number
  scale?: number
  hull?: string
  sail?: string
  lamp?: string
}) {
  const ref = useRef<THREE.Group>(null)
  const hullM = toon(hull)
  const sailM = useMemo(() => toon(sail, { side: THREE.DoubleSide }), [sail])
  const dark = toon('#2a1d16')
  const lampM = lamp ? toon(lamp, { emissive: new THREE.Color(lamp), emissiveIntensity: 3, toneMapped: false }) : null

  useFrame((state) => {
    const g = ref.current
    if (!g) return
    const t = state.clock.elapsedTime
    const a = phase + t * speed
    g.position.set(center[0] + Math.cos(a) * radius, center[1] + Math.sin(t * 1.3 + phase) * 0.12, center[2] + Math.sin(a) * radius)
    g.rotation.set(Math.sin(t * 0.9 + phase) * 0.03, radius > 0 ? -a - Math.PI / 2 : phase, Math.sin(t * 1.1 + phase) * 0.04)
  })

  return (
    <group ref={ref} scale={scale}>
      <mesh geometry={HULL} material={hullM} position={[0, 0.25, 0]} scale={[7, 1, 2]} />
      {/* cabin roof */}
      <mesh geometry={ROOF} material={dark} position={[-1.2, 1.25, 0]} scale={[1.5, 0.5, 1.1]} />
      <mesh geometry={BOX} material={hullM} position={[-1.2, 0.95, 0]} scale={[2.2, 0.6, 1.3]} />
      {/* mast and sail */}
      <mesh geometry={BOX} material={dark} position={[1, 3, 0]} scale={[0.15, 5.2, 0.15]} />
      <mesh geometry={SAIL} material={sailM} position={[0.9, 3.4, 0.05]} rotation={[0, -0.25, 0]} scale={[3, 4, 1]} />
      {[2.0, 3.0, 4.0, 5.0].map((y) => (
        <mesh key={y} geometry={BOX} material={dark} position={[0.9, y, 0.08]} rotation={[0, -0.25, 0]} scale={[2.5 + (y - 2) * 0.25, 0.06, 0.06]} />
      ))}
      {lampM && <mesh geometry={BOX} material={lampM} position={[-3.2, 1.3, 0]} scale={0.35} />}
    </group>
  )
}
