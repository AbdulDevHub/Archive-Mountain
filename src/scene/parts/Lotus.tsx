/** Lily pads scattered on water, some carrying a glowing lotus lamp. */
import { useMemo } from 'react'
import * as THREE from 'three'
import { toon } from '../materials'
import { rng } from '../noise'
import { Instances, type Item } from './Instanced'

// A pad: a disc with a wedge cut out, lying flat.
const PAD = (() => {
  const g = new THREE.CircleGeometry(1, 12, 0.35, Math.PI * 2 - 0.7)
  g.rotateX(-Math.PI / 2)
  return g
})()
const NONE: [number, number, number][] = []

// A closed lotus bud: a short six-sided cone.
const BUD = (() => {
  const g = new THREE.ConeGeometry(0.5, 0.9, 6)
  g.translate(0, 0.45, 0)
  return g
})()

export function LotusField({
  center,
  size,
  count = 60,
  seed = 1,
  avoid = NONE,
  pad = '#3f7a52',
  lamp = '#ffc27a',
}: {
  center: [number, number, number]
  size: [number, number]
  count?: number
  seed?: number
  /** Circles [x, z, r] (world, relative to the field's parent) to keep clear, e.g. bridges and paths. */
  avoid?: [number, number, number][]
  pad?: string
  lamp?: string
}) {
  const { pads, buds } = useMemo(() => {
    const r = rng(seed)
    const pads: Item[] = []
    const buds: Item[] = []
    let tries = 0
    while (pads.length < count && tries++ < count * 6) {
      const x = center[0] + (r() - 0.5) * size[0]
      const z = center[2] + (r() - 0.5) * size[1]
      if (avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar)) continue
      const s = 0.8 + r() * 1.4
      pads.push({ p: [x, center[1], z], r: [0, r() * 6.28, 0], s: [s, 1, s], c: r() > 0.5 ? pad : '#5a8f5e' })
      if (r() < 0.3) buds.push({ p: [x + 0.2, center[1], z], s: 0.7 + r() * 0.5 })
    }
    return { pads, buds }
  }, [center, size, count, seed, avoid, pad])

  const padM = toon('#ffffff')
  const budM = useMemo(() => toon(lamp, { emissive: new THREE.Color(lamp), emissiveIntensity: 2.4, toneMapped: false }), [lamp])
  return (
    <group>
      <Instances items={pads} geometry={PAD} material={padM} />
      <Instances items={buds} geometry={BUD} material={budM} />
    </group>
  )
}
