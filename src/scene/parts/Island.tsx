/** Floating island: a grassy, slightly domed top over a craggy rock underside that tapers to a point. */
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { noise2 } from '../noise'
import { paintGeometry, toonVertex } from '../materials'

export interface IslandColors {
  grass?: string
  grassLight?: string
  rock?: string
  rockLight?: string
}

function islandGeometry(radius: number, depth: number, seed: number, c: Required<IslandColors>) {
  // Underside: an inverted, lumpy cone with strata. Its top ring sits at y = 0.
  const under = new THREE.ConeGeometry(radius, depth, 12, 8, true)
  under.rotateX(Math.PI)
  under.translate(0, -depth / 2, 0)
  const p = under.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const a = Math.atan2(z, x)
    const t = -y / depth // 0 at the top, 1 at the tip
    const lump = noise2(Math.cos(a) * 1.7 + seed, t * 4 + seed * 0.3) - 0.5
    const r = 1 + lump * 0.6 * (0.3 + t) + Math.sin(t * depth * 0.8 + seed) * 0.05
    p.setX(i, x * r + Math.sin(seed + t * 3) * t * radius * 0.15)
    p.setZ(i, z * r)
    if (t > 0.05) p.setY(i, y + (noise2(x * 0.3 + seed, z * 0.3) - 0.5) * depth * 0.12)
  }
  paintGeometry(under, { low: c.rock, high: c.rockLight, seed, variance: 0.12 })

  // Top: a shallow dome with a soil lip.
  const top = new THREE.CylinderGeometry(radius * 1.02, radius * 0.98, 1.4, 14, 1, false)
  top.translate(0, 0.4, 0)
  const tp = top.attributes.position
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i)
    const z = tp.getZ(i)
    const d = Math.hypot(x, z) / radius
    const a = Math.atan2(z, x)
    const wobble = 1 + (noise2(Math.cos(a) * 2 + seed, Math.sin(a) * 2) - 0.5) * 0.18
    tp.setX(i, x * wobble)
    tp.setZ(i, z * wobble)
    if (tp.getY(i) > 0.5) tp.setY(i, tp.getY(i) + (1 - d * d) * radius * 0.08)
  }
  paintGeometry(top, { low: '#5b4a3a', high: c.grassLight, top: c.grass, topThreshold: 0.5, seed, variance: 0.1 })
  return { under, top }
}

export function FloatingIsland({ position, radius = 10, depth = 22, seed = 1, rotation = 0, colors = {} }: { position: [number, number, number]; radius?: number; depth?: number; seed?: number; rotation?: number; colors?: IslandColors }) {
  const c = { grass: '#7fae6a', grassLight: '#a8cf86', rock: '#5d566e', rockLight: '#9c93b0', ...colors }
  const geo = useMemo(() => islandGeometry(radius, depth, seed, c), [radius, depth, seed, c.grass, c.grassLight, c.rock, c.rockLight]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(
    () => () => {
      geo.under.dispose()
      geo.top.dispose()
    },
    [geo],
  )
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh geometry={geo.under} material={toonVertex()} />
      <mesh geometry={geo.top} material={toonVertex()} />
    </group>
  )
}
