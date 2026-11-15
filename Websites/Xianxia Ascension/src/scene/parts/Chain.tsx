/** A hanging chain of interlocking links between two points (sags like a catenary). */
import { useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../materials'
import { Instances, type Item } from './Instanced'

const LINK = new THREE.TorusGeometry(0.55, 0.14, 5, 10)

export function Chain({ from, to, sag = 6, link = 1, color = '#c99a3e' }: { from: [number, number, number]; to: [number, number, number]; sag?: number; link?: number; color?: string }) {
  const items = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const n = Math.max(4, Math.round(a.distanceTo(b) / (0.95 * link)))
    const pt = (t: number, out: THREE.Vector3) => out.lerpVectors(a, b, t).setY(THREE.MathUtils.lerp(a.y, b.y, t) - sag * 4 * t * (1 - t))
    const p = new THREE.Vector3()
    const p2 = new THREE.Vector3()
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const twist = new THREE.Quaternion()
    const e = new THREE.Euler()
    const out: Item[] = []
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      pt(t, p)
      pt(t + 0.001, p2)
      // Orient the ring's long axis along the chain; alternate links turn 90 degrees.
      m.lookAt(p, p2, new THREE.Vector3(0, 1, 0))
      q.setFromRotationMatrix(m)
      // roll about the chain axis (local Z), then turn the ring so its plane contains that axis
      q.multiply(twist.setFromEuler(e.set(0, 0, i % 2 ? Math.PI / 2 : 0)))
      q.multiply(twist.setFromEuler(e.set(0, Math.PI / 2, 0)))
      e.setFromQuaternion(q)
      out.push({ p: [p.x, p.y, p.z], r: [e.x, e.y, e.z], s: [link, link * 0.7, link] })
    }
    return out
  }, [from, to, sag, link])
  const mat = useMemo(() => toon(color, { emissive: new THREE.Color(color), emissiveIntensity: 0.25 }), [color])
  return <Instances items={items} geometry={LINK} material={mat} />
}
