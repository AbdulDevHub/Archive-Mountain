import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { rng } from '../noise'
import { useQuality } from '../../store'

const petalGeo = (() => {
  const g = new THREE.PlaneGeometry(0.35, 0.22)
  return g
})()

/** Drifting petals / embers / leaves inside a box. */
export function Petals({ center, size, count = 360, colors = ['#f7b6cf', '#f29ac2', '#ffd6e6'], fall = 1.4, glow = false }: { center: [number, number, number]; size: [number, number, number]; count?: number; colors?: string[]; fall?: number; glow?: boolean }) {
  const low = useQuality() === 'low'
  const n = low ? Math.round(count / 3) : count
  const ref = useRef<THREE.InstancedMesh>(null)
  const material = useMemo(
    () => new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, transparent: true, opacity: 0.9, toneMapped: !glow }),
    [glow],
  )
  const seeds = useMemo(() => {
    const r = rng(99)
    return Array.from({ length: n }, () => ({ x: r(), y: r(), z: r(), sp: 0.6 + r() * 0.8, ph: r() * 10, spin: 0.5 + r() * 2 }))
  }, [n])
  const palette = useMemo(() => colors.map((c) => new THREE.Color(c).multiplyScalar(glow ? 2.5 : 1)), [colors, glow])
  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1) }), [])
  const colored = useRef(false)

  useFrame((state) => {
    const mesh = ref.current
    if (!mesh) return
    const t = state.clock.elapsedTime
    seeds.forEach((sd, i) => {
      const y = ((sd.y - (t * fall * sd.sp) / size[1]) % 1 + 1) % 1
      const x = sd.x + Math.sin(t * 0.4 * sd.sp + sd.ph) * 0.04
      const z = sd.z + Math.cos(t * 0.3 * sd.sp + sd.ph) * 0.03
      tmp.p.set(center[0] + (x - 0.5) * size[0], center[1] + (y - 0.5) * size[1], center[2] + (z - 0.5) * size[2])
      tmp.e.set(t * sd.spin + sd.ph, t * sd.spin * 0.7, sd.ph)
      tmp.q.setFromEuler(tmp.e)
      tmp.m.compose(tmp.p, tmp.q, tmp.s)
      mesh.setMatrixAt(i, tmp.m)
      if (!colored.current) mesh.setColorAt(i, palette[i % palette.length])
    })
    mesh.instanceMatrix.needsUpdate = true
    if (!colored.current && mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true
      colored.current = true
    }
  })

  // A quality change rebuilds the mesh (new instance count): recolour the new one.
  useLayoutEffect(() => {
    colored.current = false
  }, [n, palette])
  useEffect(() => () => material.dispose(), [material])

  return <instancedMesh key={n} ref={ref} args={[petalGeo, material, n]} frustumCulled={false} />
}
