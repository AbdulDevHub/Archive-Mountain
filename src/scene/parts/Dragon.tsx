/**
 * A colossal cloud dragon: a long serpent body swimming a wide loop through the sea of clouds.
 * The humps are fixed in the world and the body slides through them, so arches of it rise out of
 * the clouds and dive back in as it moves. The head end stays deep under the clouds (never shown);
 * the body alone, with its gold dorsal fins and pale belly bands, says what it is.
 */
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { toon } from '../materials'
import { useQuality } from '../../store'

const SEG = new THREE.IcosahedronGeometry(1, 1)
const FIN = (() => {
  const g = new THREE.ConeGeometry(0.5, 1, 4)
  g.translate(0, 0.5, 0)
  return g
})()

const m4 = new THREE.Matrix4()
const look = new THREE.Matrix4()
const q = new THREE.Quaternion()
const tan = new THREE.Vector3()
const up = new THREE.Vector3(0, 1, 0)
const yAxis = new THREE.Vector3()
const scl = new THREE.Vector3()
const a = new THREE.Vector3()
const b = new THREE.Vector3()
const tmp = new THREE.Vector3()

export interface CloudDragonProps {
  /** Centre of the loop; y = the cloud surface it swims through. */
  center: [number, number, number]
  /** Loop radii along x and z. */
  radius: [number, number]
  /** Body length in world units. */
  length?: number
  /** Body thickness (radius) at its widest. */
  thickness?: number
  /** How high the arches rise above (and dip below) the cloud surface. */
  amplitude?: number
  /** Number of arches around the whole loop. */
  humps?: number
  /** World units per second along the loop. */
  speed?: number
  /** Shifts the arches around the loop (radians of the arch wave); pi/2 puts a crest at the loop's near side. */
  phase?: number
  body?: string
  belly?: string
  fin?: string
}

export function CloudDragon({ center, radius, length = 560, thickness = 6, amplitude = 16, humps = 10, speed = 7, phase = 0, body = '#2fa07e', belly = '#9fe0b8', fin = '#e8b45a' }: CloudDragonProps) {
  const low = useQuality() === 'low'
  const n = low ? 56 : 110
  const finEvery = 3
  const finCount = Math.floor((n - 2) / finEvery) + 1 // exactly one per segment with k % finEvery === 1
  const segs = useRef<THREE.InstancedMesh>(null)
  const fins = useRef<THREE.InstancedMesh>(null)
  const pts = useMemo(() => Array.from({ length: n }, () => new THREE.Vector3()), [n])
  const bodyM = useMemo(() => toon('#ffffff'), [])
  const finM = useMemo(() => toon(fin), [fin])
  const colors = useMemo(() => [new THREE.Color(body), new THREE.Color(belly)], [body, belly])
  const meanR = (radius[0] + radius[1]) / 2
  const segLen = length / n

  // Colour the segments once: a jade back with paler bands.
  useLayoutEffect(() => {
    const mesh = segs.current
    if (!mesh) return
    for (let k = 0; k < n; k++) mesh.setColorAt(k, colors[k % 5 === 0 ? 1 : 0])
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [n, colors])

  useFrame((state) => {
    const S = segs.current
    const F = fins.current
    if (!S || !F) return
    const t = state.clock.elapsedTime
    const headA = (t * speed) / meanR
    // 1. Positions: slide along the loop; height follows world-fixed arches, the head end held deep.
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1)
      const ang = headA - (k * segLen) / meanR
      const rise = THREE.MathUtils.smoothstep(u, 0.1, 0.24) // 0 at the head end, 1 along the body
      const arch = Math.sin(ang * humps + phase) * amplitude
      const y = rise * arch - (1 - rise) * (amplitude + thickness * 2.5)
      pts[k].set(Math.cos(ang) * radius[0], y, Math.sin(ang) * radius[1])
    }
    // 2. Orient each segment along the body and size it (thick torso, long thin tail).
    let f = 0
    for (let k = 0; k < n; k++) {
      const u = k / (n - 1)
      a.copy(pts[Math.max(0, k - 1)])
      b.copy(pts[Math.min(n - 1, k + 1)])
      tan.subVectors(a, b).normalize() // toward the head
      look.lookAt(pts[k], tmp.copy(pts[k]).sub(tan), up)
      q.setFromRotationMatrix(look)
      const thick = thickness * (u < 0.15 ? 0.85 + u : 1.0 - Math.pow((u - 0.15) / 0.85, 1.3) * 0.85)
      m4.compose(pts[k], q, scl.set(thick, thick * 0.85, segLen * 0.8 + thick * 0.35))
      S.setMatrixAt(k, m4)
      if (k % finEvery === 1 && f < finCount) {
        yAxis.set(0, 1, 0).applyQuaternion(q)
        m4.compose(tmp.copy(pts[k]).addScaledVector(yAxis, thick * 0.7), q, scl.set(thick * 0.3, thick * 1.1, thick * 0.7))
        F.setMatrixAt(f++, m4)
      }
    }
    S.instanceMatrix.needsUpdate = true
    F.instanceMatrix.needsUpdate = true
  })

  return (
    <group position={center}>
      <instancedMesh key={n} ref={segs} args={[SEG, bodyM, n]} frustumCulled={false} />
      <instancedMesh key={`f${n}`} ref={fins} args={[FIN, finM, finCount]} frustumCulled={false} />
    </group>
  )
}
