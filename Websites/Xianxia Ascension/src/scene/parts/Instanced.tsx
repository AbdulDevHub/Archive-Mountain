/** Static instanced meshes from a list of transforms: many parts, one draw call. */
import { useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'

export interface Item {
  p: [number, number, number]
  /** Euler rotation (radians). */
  r?: [number, number, number]
  s: [number, number, number] | number
  /** Per-instance tint (multiplies the material colour; use a white material for full control). */
  c?: string
}

const m4 = new THREE.Matrix4()
const q = new THREE.Quaternion()
const e = new THREE.Euler()
const pos = new THREE.Vector3()
const scl = new THREE.Vector3()
const col = new THREE.Color()

export const BOX = new THREE.BoxGeometry(1, 1, 1)
/** Four-sided roof cone with its edges aligned to the axes. */
export const ROOF = (() => {
  const g = new THREE.ConeGeometry(1, 1, 4, 1)
  g.rotateY(Math.PI / 4)
  return g
})()

export function Instances({ items, geometry = BOX, material }: { items: Item[]; geometry?: THREE.BufferGeometry; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    items.forEach((it, i) => {
      q.setFromEuler(e.set(...(it.r ?? [0, 0, 0])))
      const s = typeof it.s === 'number' ? scl.setScalar(it.s) : scl.set(...it.s)
      m4.compose(pos.set(...it.p), q, s)
      mesh.setMatrixAt(i, m4)
      if (it.c) mesh.setColorAt(i, col.set(it.c))
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [items])
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} />
}
