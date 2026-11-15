/**
 * Realm 3 (Golden Core): stone pillars rising out of a sea of clouds. A temple and gate crown the
 * nearest pillar, rope bridges link it to its neighbours, a jade dragon winds around a far pillar
 * chasing its pearl, and cranes circle in the distance.
 */
import { useMemo } from 'react'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { Pillar } from '../parts/Pillar'
import { Pagoda } from '../parts/Pagoda'
import { Waterfall } from '../parts/Water'
import { Pines, RoundTrees, type TreeSpot } from '../parts/Trees'
import { CloudSea } from '../parts/CloudSea'
import { Dragon } from '../parts/Dragon'
import { Cranes } from '../parts/Cranes'
import { Gate } from '../parts/Gate'
import { Instances, BOX, type Item } from '../parts/Instanced'
import { toon } from '../materials'
import { rng } from '../noise'
import { useQuality } from '../../store'

const BASE = -60
const ROCK = { rock: '#5f6670', rockLight: '#c9d2dc', moss: '#4f8a4a' }
const ROCK_WARM = { rock: '#6a6258', rockLight: '#d6c9b4', moss: '#5f8a4a' }

interface Spire {
  x: number
  z: number
  rad: number
  /** Height of the top above the realm floor (y = 0). */
  top: number
  seed: number
  warm: boolean
}

/** The temple pillar the cultivator sits on (the spot is at its front edge). */
const TEMPLE: Spire = { x: 10, z: -50, rad: 14, top: 11.6, seed: 99, warm: false }
/** The pillar the dragon coils around. */
const DRAGON: Spire = { x: -62, z: -130, rad: 13, top: 34, seed: 77, warm: true }
/** Neighbours joined to the temple by rope bridges. */
const LEFT: Spire = { x: -26, z: -64, rad: 8, top: 8, seed: 31, warm: true }
const RIGHT: Spire = { x: 46, z: -78, rad: 9, top: 14, seed: 32, warm: false }

/** A sagging plank bridge with two hand ropes between two points. */
function RopeBridge({ from, to, sag = 3 }: { from: [number, number, number]; to: [number, number, number]; sag?: number }) {
  const { planks, ropes } = useMemo(() => {
    const a = new THREE.Vector3(...from)
    const b = new THREE.Vector3(...to)
    const len = a.distanceTo(b)
    const n = Math.round(len / 0.9)
    const dir = new THREE.Vector3().subVectors(b, a).setY(0).normalize()
    const yaw = Math.atan2(-dir.z, dir.x)
    const side = new THREE.Vector3(-dir.z, 0, dir.x)
    const pt = (t: number) => new THREE.Vector3().lerpVectors(a, b, t).setY(THREE.MathUtils.lerp(a.y, b.y, t) - sag * 4 * t * (1 - t))
    const planks: Item[] = []
    const ropes: Item[] = []
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const p = pt(t)
      const q = pt(t + 0.01)
      const pitch = Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z))
      planks.push({ p: [p.x, p.y, p.z], r: [0, yaw, pitch], s: [0.6, 0.12, 2.6] })
      for (const s of [-1.3, 1.3]) {
        const r = p.clone().addScaledVector(side, s)
        ropes.push({ p: [r.x, r.y + 1.1, r.z], r: [0, yaw, pitch], s: [len / n + 0.05, 0.06, 0.06] })
      }
    }
    return { planks, ropes }
  }, [from, to, sag])
  return (
    <group>
      <Instances items={planks} material={toon('#7a5a3c')} />
      <Instances items={ropes} material={toon('#c9b48a')} />
    </group>
  )
}

const BRIDGE_L: [[number, number, number], [number, number, number]] = [
  [TEMPLE.x - 10, TEMPLE.top + 0.6, TEMPLE.z - 4],
  [LEFT.x + 5, LEFT.top + 0.2, LEFT.z],
]
const BRIDGE_R: [[number, number, number], [number, number, number]] = [
  [TEMPLE.x + 10, TEMPLE.top + 0.6, TEMPLE.z - 6],
  [RIGHT.x - 6, RIGHT.top + 0.2, RIGHT.z],
]

export function GoldenCore() {
  const low = useQuality() === 'low'

  const spires = useMemo<Spire[]>(() => {
    const r = rng(303)
    const out: Spire[] = [TEMPLE, DRAGON, LEFT, RIGHT]
    let tries = 0
    while (out.length < (low ? 16 : 28) && tries++ < 400) {
      const x = (r() - 0.5) * 360
      const z = -40 - r() * 260
      // keep the view to the temple open and don't overlap other pillars
      if (Math.abs(x - 10) < 40 && z > -95) continue
      const rad = 6 + r() * 10
      // leave room between pillars, and a wide berth around the dragon's loop
      if (out.some((s) => Math.hypot(s.x - x, s.z - z) < s.rad + rad + (s === DRAGON ? 22 : 8))) continue
      out.push({ x, z, rad, top: -10 + r() * 50, seed: out.length + 1, warm: r() > 0.6 })
    }
    return out
  }, [low])

  const pines = useMemo<TreeSpot[]>(() => {
    const r = rng(9)
    return spires.filter((s) => s !== TEMPLE).flatMap((s) => Array.from({ length: 1 + Math.floor(r() * 3) }, () => [s.x + (r() - 0.5) * s.rad * 0.6, s.top - 0.6, s.z + (r() - 0.5) * s.rad * 0.6, 1.4 + r() * 1.2] as TreeSpot))
  }, [spires])

  return (
    <group>
      <CloudSea y={-6} size={[1000, 800]} center={[0, -160]} light="#ffffff" shadow="#b6c6dc" />
      {!low && <CloudSea y={-16} size={[1000, 800]} center={[40, -200]} light="#e8f0fb" shadow="#9fb2cc" />}

      {spires.map((s, i) => (
        <Pillar key={i} position={[s.x, BASE, s.z]} radius={s.rad} height={s.top - BASE} seed={s.seed} taper={s === TEMPLE ? 0.85 : 0.6} {...(s.warm ? ROCK_WARM : ROCK)} />
      ))}
      <Pines spots={pines} color="#3f6a44" />

      {/* temple, gate and garden on the near pillar */}
      <mesh material={toon('#cfc8ba')} position={[TEMPLE.x, TEMPLE.top - 0.5, TEMPLE.z]}>
        <cylinderGeometry args={[TEMPLE.rad * 0.8, TEMPLE.rad * 0.78, 2, 12]} />
      </mesh>
      <Pagoda position={[TEMPLE.x, TEMPLE.top + 2.5, TEMPLE.z - 8]} tiers={3} width={9} wall="#e8e2d6" roof="#2b3a4f" trim="#e8b45a" glow="#ffe3a0" />
      <Gate position={[TEMPLE.x, TEMPLE.top + 0.5, TEMPLE.z + 3]} width={8} height={7} post="#a33a2a" roof="#2b3a4f" trim="#e8b45a" glow="#ffe3a0" />
      <RoundTrees spots={[[TEMPLE.x - 8, TEMPLE.top + 0.5, TEMPLE.z + 1, 1.4], [TEMPLE.x + 8, TEMPLE.top + 0.5, TEMPLE.z, 1.2]]} colors={['#4f8a4a', '#6aa35a', '#e8b45a']} />

      {/* pavilions on the neighbours, joined by rope bridges */}
      <Pagoda position={[LEFT.x, LEFT.top, LEFT.z]} tiers={1} width={5} wall="#e8e2d6" roof="#2b3a4f" trim="#e8b45a" />
      <Pagoda position={[RIGHT.x, RIGHT.top, RIGHT.z]} tiers={2} width={5.5} wall="#e8e2d6" roof="#2b3a4f" trim="#e8b45a" glow="#ffe3a0" />
      <RopeBridge from={BRIDGE_L[0]} to={BRIDGE_L[1]} sag={3} />
      <RopeBridge from={BRIDGE_R[0]} to={BRIDGE_R[1]} sag={3.5} />

      {/* a shrine on the dragon's pillar, and the dragon itself */}
      <Pagoda position={[DRAGON.x, DRAGON.top, DRAGON.z]} tiers={4} width={6} wall="#e8e2d6" roof="#2b3a4f" trim="#e8b45a" glow="#ffe3a0" />
      <Dragon center={[DRAGON.x, DRAGON.top - 18, DRAGON.z]} radius={DRAGON.rad + 9} height={34} speed={0.22} scale={2.3} body="#2fa07e" belly="#9fe0b8" />

      <Waterfall position={[RIGHT.x + 2, RIGHT.top - 1, RIGHT.z + RIGHT.rad * 0.8]} width={3} height={22} color="#f2f8ff" mist={false} />
      <Cranes center={[30, 55, -120]} radius={70} count={9} />

      {/* a lone stone lantern at the gate */}
      <mesh geometry={BOX} material={toon('#bdb6a8')} position={[TEMPLE.x - 5, TEMPLE.top + 1.3, TEMPLE.z + 7]} scale={[0.8, 1.6, 0.8]} />
      <mesh geometry={BOX} material={toon('#bdb6a8')} position={[TEMPLE.x + 5, TEMPLE.top + 1.3, TEMPLE.z + 7]} scale={[0.8, 1.6, 0.8]} />

      <Sparkles position={[0, 12, -70]} scale={[180, 30, 140]} count={low ? 30 : 70} size={4} color="#ffe6a8" />
    </group>
  )
}

export const goldenCoreSpot = (): [number, number, number] => [TEMPLE.x, TEMPLE.top + 0.5, TEMPLE.z + 9]
