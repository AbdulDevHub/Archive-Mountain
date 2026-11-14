/** Tribulation lightning that strikes the cultivator during the storm phase of a breakthrough. */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { breakthroughTimeline, useUI } from '../store'

const MAX_POINTS = 28

function bolt(target: THREE.Vector3, out: Float32Array) {
  const start = new THREE.Vector3(target.x + (Math.random() - 0.5) * 60, target.y + 90, target.z - 30 - Math.random() * 30)
  for (let i = 0; i < MAX_POINTS; i++) {
    const k = i / (MAX_POINTS - 1)
    const jitter = Math.sin(k * Math.PI) * 7
    out[i * 3] = THREE.MathUtils.lerp(start.x, target.x, k) + (Math.random() - 0.5) * jitter
    out[i * 3 + 1] = THREE.MathUtils.lerp(start.y, target.y + 2, k)
    out[i * 3 + 2] = THREE.MathUtils.lerp(start.z, target.z, k) + (Math.random() - 0.5) * jitter * 0.5
  }
}

export function Lightning({ target }: { target: THREE.Vector3 }) {
  const bolts = useMemo(
    () =>
      [0, 1, 2].map(() => {
        const g = new THREE.BufferGeometry()
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_POINTS * 3), 3))
        return g
      }),
    [],
  )
  const material = useMemo(() => new THREE.LineBasicMaterial({ color: new THREE.Color('#d8ecff').multiplyScalar(4), toneMapped: false, transparent: true }), [])
  const lines = useMemo(() => bolts.map((geo) => new THREE.Line(geo, material)), [bolts, material])
  const group = useRef<THREE.Group>(null)
  const flash = useRef<THREE.PointLight>(null)
  const next = useRef(0)

  useFrame(() => {
    const b = useUI.getState().breakthrough
    const g = group.current
    if (!g || !flash.current) return
    if (!b) {
      g.visible = false
      flash.current.intensity = 0
      return
    }
    const tl = breakthroughTimeline(b.from, b.to)
    const e = (performance.now() - b.startedAt) / 1000
    const active = e > tl.strikeAt - 0.5 && e < tl.stormEnd
    g.visible = active
    if (!active) {
      flash.current.intensity = 0
      return
    }
    if (e > next.current || e < next.current - 1) {
      next.current = e + 0.08 + Math.random() * 0.18
      bolts.forEach((geo) => {
        bolt(target, geo.attributes.position.array as Float32Array)
        geo.attributes.position.needsUpdate = true
        geo.computeBoundingSphere()
      })
      material.opacity = 1
    } else {
      material.opacity *= 0.82
    }
    const big = e > tl.flashAt - 0.15 && e < tl.flashAt + 0.2
    flash.current.intensity = big ? 1400 : material.opacity * 260
  })

  return (
    <group>
      <group ref={group} visible={false}>
        {lines.map((line, i) => (
          <primitive key={i} object={line} />
        ))}
      </group>
      <pointLight ref={flash} position={[target.x, target.y + 20, target.z + 10]} color="#cfe4ff" distance={160} decay={1.2} intensity={0} />
    </group>
  )
}
