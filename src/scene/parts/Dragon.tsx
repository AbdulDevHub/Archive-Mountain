/**
 * A stylised serpent dragon that winds around a pillar on a closed, wavy loop, chasing a glowing pearl.
 * Body = instanced segments placed along the loop each frame; head = a few boxes and horn cones.
 */
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { toon } from '../materials'
import { BOX } from './Instanced'
import { useQuality } from '../../store'

const SEG = new THREE.IcosahedronGeometry(1, 1)
const FIN = (() => {
  const g = new THREE.ConeGeometry(0.5, 1, 4)
  g.translate(0, 0.5, 0)
  return g
})()
const HORN = (() => {
  const g = new THREE.ConeGeometry(0.18, 1.4, 5)
  g.translate(0, 0.7, 0)
  return g
})()

const m4 = new THREE.Matrix4()
const look = new THREE.Matrix4()
const q = new THREE.Quaternion()
const p = new THREE.Vector3()
const p2 = new THREE.Vector3()
const tan = new THREE.Vector3()
const up = new THREE.Vector3(0, 1, 0)
const yAxis = new THREE.Vector3()
const scl = new THREE.Vector3()

export function Dragon({
  center,
  radius = 18,
  height = 26,
  speed = 0.05,
  scale = 1,
  body = '#2f8a72',
  belly = '#5fbf96',
  fin = '#e8b45a',
  pearl = '#fff1c4',
}: {
  center: [number, number, number]
  radius?: number
  /** Vertical sweep of the loop. */
  height?: number
  /** Radians of the loop travelled per second. */
  speed?: number
  scale?: number
  body?: string
  belly?: string
  fin?: string
  pearl?: string
}) {
  const low = useQuality() === 'low'
  const n = low ? 36 : 64
  const segs = useRef<THREE.InstancedMesh>(null)
  const fins = useRef<THREE.InstancedMesh>(null)
  const head = useRef<THREE.Group>(null)
  const orb = useRef<THREE.Mesh>(null)
  const whiskers = useRef<THREE.Group>(null)

  /** A point on the loop at angle a (local to `center`). */
  const at = useMemo(
    () => (a: number, out: THREE.Vector3) => {
      const r = radius * (1 + 0.12 * Math.sin(2 * a + 1))
      return out.set(Math.cos(a) * r, Math.sin(a) * height * 0.5 + Math.sin(3 * a) * height * 0.12, Math.sin(a) * r)
    },
    [radius, height],
  )

  const bodyM = useMemo(() => toon('#ffffff'), [])
  const finM = toon(fin)
  const headM = toon(body)
  const hornM = toon('#f2dfb0')
  const eyeM = useMemo(() => toon('#ffd27a', { emissive: new THREE.Color('#ffd27a'), emissiveIntensity: 3, toneMapped: false }), [])
  const pearlM = useMemo(() => toon(pearl, { emissive: new THREE.Color(pearl), emissiveIntensity: 3.5, toneMapped: false }), [pearl])
  const colors = useMemo(() => [new THREE.Color(body), new THREE.Color(belly)], [body, belly])
  const finCount = Math.floor(n / 3)

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const headA = t * speed
    const span = Math.PI * 2 * 0.58 // the body covers just over half the loop
    const S = segs.current
    const F = fins.current
    if (!S || !F) return
    let f = 0
    for (let k = 0; k < n; k++) {
      const a = headA - (k / n) * span
      at(a, p)
      at(a + 0.01, p2)
      tan.subVectors(p2, p).normalize()
      look.lookAt(p, p2.copy(p).sub(tan), up)
      q.setFromRotationMatrix(look)
      const u = k / (n - 1)
      // neck swells behind the head, then the body tapers to a thin tail
      const thick = scale * (u < 0.08 ? 1.0 + u * 2 : 1.16 * (1 - Math.pow(u, 1.4) * 0.86))
      // gentle side-to-side slither
      p.x += Math.sin(t * 2 - k * 0.35) * 0.25 * scale
      m4.compose(p, q, scl.set(thick, thick * 0.85, ((span * radius) / n) * 0.8 + thick * 0.3))
      S.setMatrixAt(k, m4)
      if (k % 3 === 1 && f < finCount) {
        yAxis.set(0, 1, 0).applyQuaternion(q)
        m4.compose(p2.copy(p).addScaledVector(yAxis, thick * 0.75), q, scl.set(thick * 0.35, thick * 0.9, thick * 0.6))
        F.setMatrixAt(f++, m4)
      }
    }
    S.instanceMatrix.needsUpdate = true
    F.instanceMatrix.needsUpdate = true

    if (head.current) {
      at(headA + 0.02, p)
      at(headA + 0.03, p2)
      tan.subVectors(p2, p).normalize()
      head.current.position.copy(p)
      look.lookAt(p, p2.copy(p).sub(tan), up)
      head.current.quaternion.setFromRotationMatrix(look)
    }
    if (whiskers.current) whiskers.current.rotation.y = Math.sin(t * 1.7) * 0.25
    if (orb.current) {
      at(headA + 0.32, p)
      orb.current.position.copy(p)
      orb.current.position.y += Math.sin(t * 2.2) * 0.8
    }
  })

  // Colour the segments once: a darker back with paler bands.
  useLayoutEffect(() => {
    const mesh = segs.current
    if (!mesh) return
    for (let k = 0; k < n; k++) mesh.setColorAt(k, colors[k % 4 === 0 ? 1 : 0])
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [n, colors])

  return (
    <group position={center}>
      <instancedMesh key={n} ref={segs} args={[SEG, bodyM, n]} frustumCulled={false} />
      <instancedMesh key={`f${n}`} ref={fins} args={[FIN, finM, finCount]} frustumCulled={false} />
      <group ref={head} scale={scale}>
        {/* skull, snout and jaw; +Z is forward */}
        <mesh geometry={BOX} material={headM} position={[0, 0.1, 0.2]} scale={[1.5, 1.1, 1.8]} />
        <mesh geometry={BOX} material={headM} position={[0, 0, 1.5]} scale={[1.1, 0.65, 1.4]} />
        <mesh geometry={BOX} material={finM} position={[0, -0.5, 1.2]} rotation={[0.18, 0, 0]} scale={[1.0, 0.25, 1.4]} />
        <mesh geometry={BOX} material={eyeM} position={[0.62, 0.35, 0.8]} scale={0.18} />
        <mesh geometry={BOX} material={eyeM} position={[-0.62, 0.35, 0.8]} scale={0.18} />
        {/* horns sweep back */}
        <mesh geometry={HORN} material={hornM} position={[0.45, 0.6, -0.3]} rotation={[-1.1, 0, -0.25]} />
        <mesh geometry={HORN} material={hornM} position={[-0.45, 0.6, -0.3]} rotation={[-1.1, 0, 0.25]} />
        {/* whiskers trail from the snout */}
        <group ref={whiskers} position={[0, -0.05, 2.6]}>
          <mesh geometry={BOX} material={finM} position={[0.9, 0, -1.2]} rotation={[0, 0.5, 0]} scale={[0.07, 0.07, 2.8]} />
          <mesh geometry={BOX} material={finM} position={[-0.9, 0, -1.2]} rotation={[0, -0.5, 0]} scale={[0.07, 0.07, 2.8]} />
        </group>
      </group>
      <mesh ref={orb} material={pearlM}>
        <sphereGeometry args={[1.1 * scale, 16, 12]} />
      </mesh>
    </group>
  )
}
