import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useUI } from '../../store'

const POOL = 48
const LIFE = 0.75
const geo = new THREE.SphereGeometry(0.16, 6, 4)

/** Pooled motes that stream into the cultivator on each correct keystroke. */
export function QiSparks({ target, color }: { target: [number, number, number]; color: string }) {
  const mesh = useRef<THREE.InstancedMesh>(null)
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(3), toneMapped: false }), [color])
  const pool = useMemo(() => Array.from({ length: POOL }, () => ({ age: LIFE, from: new THREE.Vector3() })), [])
  const next = useRef(0)
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), to: new THREE.Vector3(), s: new THREE.Vector3(), q: new THREE.Quaternion() }), [])

  useEffect(() => () => material.dispose(), [material])
  useEffect(
    () =>
      useUI.subscribe((s, prev) => {
        if (s.sparks === prev.sparks) return
        const p = pool[next.current]
        next.current = (next.current + 1) % POOL
        const a = Math.random() * Math.PI * 2
        const r = 7 + Math.random() * 4
        p.from.set(target[0] + Math.cos(a) * r, target[1] + 4 + Math.random() * 6, target[2] + Math.sin(a) * r * 0.6 + 3)
        p.age = 0
      }),
    [pool, target],
  )

  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    tmp.to.set(target[0], target[1] + 2, target[2])
    pool.forEach((p, i) => {
      p.age = Math.min(LIFE, p.age + dt)
      const k = p.age / LIFE
      const alive = k < 1
      const e = k * k
      tmp.p.copy(p.from).lerp(tmp.to, e)
      tmp.p.y += Math.sin(k * Math.PI) * 1.5
      tmp.s.setScalar(alive ? 1.4 - k : 0)
      tmp.m.compose(tmp.p, tmp.q, tmp.s)
      m.setMatrixAt(i, tmp.m)
    })
    m.instanceMatrix.needsUpdate = true
  })

  return <instancedMesh ref={mesh} args={[geo, material, POOL]} frustumCulled={false} />
}
