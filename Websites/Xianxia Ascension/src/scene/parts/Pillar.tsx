import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { noise2 } from '../noise'
import { paintGeometry, toonVertex } from '../materials'

export interface PillarOptions {
  radius: number
  height: number
  seed: number
  taper?: number
  lean?: number
  rock?: string
  rockLight?: string
  moss?: string
}

/** Karst stone pillar: tapered, lumpy, with strata bands and a mossy top. */
export function pillarGeometry({ radius, height, seed, taper = 0.55, lean = 0, rock = '#5d5a55', rockLight = '#a49b8c', moss = '#5f7d3a' }: PillarOptions) {
  const g = new THREE.CylinderGeometry(radius * taper, radius, height, 11, Math.max(6, Math.round(height / 4)), false)
  g.translate(0, height / 2, 0)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const t = y / height
    const a = Math.atan2(z, x)
    const lump = noise2(Math.cos(a) * 1.6 + seed, t * 5 + seed * 0.37) - 0.5
    const strata = Math.sin(t * height * 0.9 + seed) * 0.04
    const bulge = Math.sin(t * Math.PI) * 0.12
    const r = 1 + lump * 0.55 + strata + bulge
    pos.setX(i, x * r + lean * t * t * radius)
    pos.setZ(i, z * r)
    if (t > 0.99) pos.setY(i, y + (noise2(x + seed, z) - 0.5) * radius * 0.4)
  }
  return paintGeometry(g, { low: rock, high: rockLight, top: moss, topThreshold: 0.35, seed, variance: 0.14 })
}

export function Pillar({ position, rotation = 0, ...opts }: PillarOptions & { position: [number, number, number]; rotation?: number }) {
  const geometry = useMemo(() => pillarGeometry(opts), [opts.radius, opts.height, opts.seed, opts.taper, opts.lean, opts.rock, opts.rockLight, opts.moss]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={toonVertex()} position={position} rotation={[0, rotation, 0]} />
}

/** Jagged mountain peak (for backdrops). */
export function peakGeometry(radius: number, height: number, seed: number, colors: { low: string; high: string; top?: string }) {
  const g = new THREE.ConeGeometry(radius, height, 14, 10, true)
  g.translate(0, height / 2, 0)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const a = Math.atan2(z, x)
    const t = y / height
    const ridge = Math.abs(Math.sin(a * 3 + seed)) * 0.35
    const n = noise2(Math.cos(a) * 2 + seed, t * 4) - 0.5
    const r = 1 + n * 0.7 + ridge * (1 - t)
    pos.setX(i, x * r)
    pos.setZ(i, z * r)
    pos.setY(i, y + n * height * 0.06)
  }
  return paintGeometry(g, { ...colors, topThreshold: 0.6, seed, variance: 0.1 })
}

export function Peak({ position, radius, height, seed, low, high, top, scaleX = 1 }: { position: [number, number, number]; radius: number; height: number; seed: number; low: string; high: string; top?: string; scaleX?: number }) {
  const geometry = useMemo(() => peakGeometry(radius, height, seed, { low, high, top }), [radius, height, seed, low, high, top])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={toonVertex()} position={position} scale={[scaleX, 1, 1]} />
}
