import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { toon } from '../materials'
import { rng } from '../noise'

/** [x, y, z, scale] */
export type TreeSpot = [number, number, number, number]

const pineGeo = (() => {
  const a = new THREE.ConeGeometry(1, 2.2, 7)
  a.translate(0, 2.4, 0)
  return a
})()
const trunkGeo = (() => {
  const t = new THREE.CylinderGeometry(0.12, 0.2, 1.6, 5)
  t.translate(0, 0.8, 0)
  return t
})()
const canopyGeo = new THREE.IcosahedronGeometry(1, 0)
const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const v = new THREE.Vector3()
const s = new THREE.Vector3()

function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, spots: TreeSpot[], fn: (spot: TreeSpot, i: number) => { pos: THREE.Vector3; scale: THREE.Vector3; rotY: number; color?: THREE.Color }) {
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    spots.forEach((spot, i) => {
      const { pos, scale, rotY, color } = fn(spot, i)
      q.setFromEuler(new THREE.Euler(0, rotY, 0))
      m4.compose(pos, q, scale)
      mesh.setMatrixAt(i, m4)
      if (color) mesh.setColorAt(i, color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [ref, spots, fn])
}

/** Dark conifers, stacked two cones each. */
export function Pines({ spots, color = '#2f4a2c' }: { spots: TreeSpot[]; color?: string }) {
  const lower = useRef<THREE.InstancedMesh>(null)
  const upper = useRef<THREE.InstancedMesh>(null)
  const trunks = useRef<THREE.InstancedMesh>(null)
  const place = useMemo(() => (k: number) => (spot: TreeSpot, i: number) => {
    const r = rng(i * 13 + 7)
    const sc = spot[3] * (0.8 + r() * 0.4)
    return { pos: v.set(spot[0], spot[1] + k * sc * 1.3, spot[2]).clone(), scale: s.set(sc * (1 - k * 0.3), sc, sc * (1 - k * 0.3)).clone(), rotY: r() * 6 }
  }, [])
  useInstances(lower, spots, useMemo(() => place(0), [place]))
  useInstances(upper, spots, useMemo(() => place(1), [place]))
  useInstances(trunks, spots, useMemo(() => place(0), [place]))
  return (
    <group>
      <instancedMesh ref={trunks} args={[trunkGeo, toon('#3b2a1f'), spots.length]} />
      <instancedMesh ref={lower} args={[pineGeo, toon(color), spots.length]} />
      <instancedMesh ref={upper} args={[pineGeo, toon(color), spots.length]} />
    </group>
  )
}

/** Round-canopy trees (blossom or broadleaf) with per-tree colour variation. */
export function RoundTrees({ spots, colors, trunk = '#4a3226' }: { spots: TreeSpot[]; colors: string[]; trunk?: string }) {
  const trunks = useRef<THREE.InstancedMesh>(null)
  const crowns = useRef<THREE.InstancedMesh>(null)
  const palette = useMemo(() => colors.map((c) => new THREE.Color(c)), [colors])
  // 3 blobs per tree
  const crownSpots = useMemo(() => spots.flatMap((sp) => [0, 1, 2].map((k) => [...sp, k] as unknown as TreeSpot)), [spots])
  useInstances(trunks, spots, useMemo(() => (spot: TreeSpot, i: number) => {
    const r = rng(i * 31 + 3)
    return { pos: new THREE.Vector3(spot[0], spot[1], spot[2]), scale: new THREE.Vector3(spot[3], spot[3] * (1.2 + r() * 0.6), spot[3]), rotY: r() * 6 }
  }, []))
  useInstances(crowns, crownSpots, useMemo(() => (spot: TreeSpot, i: number) => {
    const r = rng(i * 17 + 11)
    const k = (spot as unknown as number[])[4]
    const sc = spot[3]
    const offs: [number, number, number][] = [[0, 2.3, 0], [0.9, 1.9, 0.3], [-0.8, 2.0, -0.4]]
    const o = offs[k]
    const size = sc * (k === 0 ? 1.35 : 0.95) * (0.85 + r() * 0.3)
    return {
      pos: new THREE.Vector3(spot[0] + o[0] * sc, spot[1] + o[1] * sc, spot[2] + o[2] * sc),
      scale: new THREE.Vector3(size, size * 0.8, size),
      rotY: r() * 6,
      color: palette[Math.floor(r() * palette.length)],
    }
  }, [palette]))
  return (
    <group>
      <instancedMesh ref={trunks} args={[trunkGeo, toon(trunk), spots.length]} />
      <instancedMesh ref={crowns} args={[canopyGeo, toon('#ffffff'), crownSpots.length]} />
    </group>
  )
}
