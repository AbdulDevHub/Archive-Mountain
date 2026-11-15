/** A loose flock of distant cranes gliding in wide circles, wings flapping slowly. Simple silhouettes. */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { toon } from '../materials'
import { rng } from '../noise'
import { useQuality } from '../../store'

const BODY = (() => {
  const g = new THREE.ConeGeometry(0.35, 3.2, 5)
  g.rotateX(Math.PI / 2) // points along +Z (forward)
  return g
})()
const WING = (() => {
  // A swept triangle, root at the origin, tip out along +X.
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.7, 0, 0, -0.6, 3.2, 0, -1.3], 3))
  g.computeVertexNormals()
  return g
})()

const bird = new THREE.Matrix4()
const wing = new THREE.Matrix4()
const out = new THREE.Matrix4()
const q = new THREE.Quaternion()
const e = new THREE.Euler()
const pos = new THREE.Vector3()
const one = new THREE.Vector3(1, 1, 1)

export function Cranes({ center, radius = 60, count = 9, seed = 3, scale = 1, color = '#f4f1ea' }: { center: [number, number, number]; radius?: number; count?: number; seed?: number; scale?: number; color?: string }) {
  const low = useQuality() === 'low'
  const n = low ? Math.ceil(count / 2) : count
  const birds = useMemo(() => {
    const r = rng(seed)
    return Array.from({ length: n }, () => ({ a: r() * 6.28, rad: radius * (0.6 + r() * 0.5), y: (r() - 0.5) * 12, sp: 0.04 + r() * 0.03, ph: r() * 6.28 }))
  }, [n, radius, seed])
  const bodies = useRef<THREE.InstancedMesh>(null)
  const wings = useRef<THREE.InstancedMesh>(null)
  const mat = useMemo(() => toon(color, { side: THREE.DoubleSide }), [color])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const B = bodies.current
    const W = wings.current
    if (!B || !W) return
    for (let i = 0; i < birds.length; i++) {
      const b = birds[i]
      const a = b.a + t * b.sp
      pos.set(Math.cos(a) * b.rad, b.y + Math.sin(t * 0.3 + b.ph) * 2, Math.sin(a) * b.rad)
      // Face along the circle (counter-clockwise when seen from above), banking a little inward.
      q.setFromEuler(e.set(0, -a, 0.25))
      bird.compose(pos, q, one.setScalar(scale))
      B.setMatrixAt(i, bird)
      const flap = Math.sin(t * 2.4 + b.ph) * 0.55
      for (let k = 0; k < 2; k++) {
        const side = k === 0 ? 1 : -1
        q.setFromEuler(e.set(0, 0, side * flap))
        wing.compose(pos.set(0, 0, 0), q, one.set(side, 1, 1))
        out.multiplyMatrices(bird, wing)
        W.setMatrixAt(i * 2 + k, out)
      }
      one.set(1, 1, 1)
    }
    B.instanceMatrix.needsUpdate = true
    W.instanceMatrix.needsUpdate = true
  })

  return (
    <group position={center}>
      <instancedMesh key={`b${n}`} ref={bodies} args={[BODY, mat, n]} frustumCulled={false} />
      <instancedMesh key={`w${n}`} ref={wings} args={[WING, mat, n * 2]} frustumCulled={false} />
    </group>
  )
}
