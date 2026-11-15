/**
 * Realm 4 (Nascent Soul): islands adrift above a lavender sea of clouds. A palace crowns the
 * central island; gold chains tether two neighbours to it, stepping stones float between them,
 * and waterfalls spill off the edges into the void.
 */
import { useMemo } from 'react'
import { Float, Sparkles } from '@react-three/drei'
import { Pagoda } from '../parts/Pagoda'
import { Waterfall } from '../parts/Water'
import { RoundTrees, Pines, type TreeSpot } from '../parts/Trees'
import { FloatingIsland } from '../parts/Island'
import { CloudSea } from '../parts/CloudSea'
import { Chain } from '../parts/Chain'
import { Cranes } from '../parts/Cranes'
import { Instances, BOX, type Item } from '../parts/Instanced'
import { toon } from '../materials'
import { rng } from '../noise'
import { useQuality } from '../../store'

const WALL = '#f1ece2'
const ROOF = '#4a4f9a'
const TRIM = '#e8c070'
const GLOW = '#c8f4ff'
const BLOSSOM = ['#f7c6d9', '#e9a8c8', '#ffe1ec']

interface Isle {
  x: number
  y: number
  z: number
  r: number
  seed: number
}

/** The central island (the cultivator's). Its grass top sits at y ~ 2. */
const MAIN: Isle = { x: 0, y: 0.7, z: -40, r: 20, seed: 1 }
/** Islands tethered to the main one by chains (they hold still so the chains stay attached). */
const TETHERED: Isle[] = [
  { x: -48, y: 10, z: -70, r: 9, seed: 2 },
  { x: 52, y: 16, z: -84, r: 10, seed: 3 },
]

/** A few blossom and pine trees scattered on each island's top. */
function treesFor(isles: Isle[], seed: number) {
  const r = rng(seed)
  const blossom: TreeSpot[] = []
  const pines: TreeSpot[] = []
  for (const isle of isles) {
    const n = Math.max(1, Math.round(isle.r / 4))
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28
      const d = isle.r * (0.3 + r() * 0.4)
      const spot: TreeSpot = [isle.x + Math.cos(a) * d, isle.y + 1.4, isle.z + Math.sin(a) * d, 1 + r() * 0.8]
      ;(r() > 0.5 ? blossom : pines).push(spot)
    }
  }
  return { blossom, pines }
}

const CHAIN_L: [[number, number, number], [number, number, number]] = [
  [MAIN.x - 18, MAIN.y + 0.5, MAIN.z - 8],
  [TETHERED[0].x + 8, TETHERED[0].y + 0.5, TETHERED[0].z + 3],
]
const CHAIN_R: [[number, number, number], [number, number, number]] = [
  [MAIN.x + 19, MAIN.y + 0.5, MAIN.z - 14],
  [TETHERED[1].x - 9, TETHERED[1].y + 0.4, TETHERED[1].z + 4],
]

export function NascentSoul() {
  const low = useQuality() === 'low'

  const drifting = useMemo<Isle[]>(() => {
    const r = rng(404)
    const out: Isle[] = []
    let tries = 0
    while (out.length < (low ? 5 : 9) && tries++ < 300) {
      const x = (r() - 0.5) * 300
      const z = -70 - r() * 200
      if (Math.abs(x) < 30 && z > -110) continue // keep the palace in clear view
      if ([MAIN, ...TETHERED, ...out].some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 22)) continue
      out.push({ x, y: -4 + r() * 50, z, r: 5 + r() * 7, seed: 10 + out.length })
    }
    return out
  }, [low])

  // Trees per island, so each drifting island's trees can bob inside its own Float.
  const tetheredTrees = useMemo(() => treesFor(TETHERED, 41), [])
  const driftingTrees = useMemo(() => drifting.map((isle, i) => treesFor([isle], 50 + i)), [drifting])

  // Floating stepping stones in an arc from the main island toward the right-hand isle.
  const stones = useMemo<Item[]>(() => {
    const out: Item[] = []
    const [a, b] = [
      [MAIN.x + 18, MAIN.y + 0.8, MAIN.z - 10],
      [TETHERED[1].x - 9, TETHERED[1].y + 0.6, TETHERED[1].z + 2],
    ]
    for (let i = 1; i < 8; i++) {
      const t = i / 8
      out.push({ p: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * 3, a[2] + (b[2] - a[2]) * t], r: [0, t * 2, 0], s: [2.6, 0.7, 2] })
    }
    return out
  }, [])

  const palace = useMemo<Item[]>(
    () => [
      // a stone court in front of the palace with a few steps
      { p: [MAIN.x + 4, MAIN.y + 1.6, MAIN.z - 8], s: [22, 0.8, 16] },
      { p: [MAIN.x + 4, MAIN.y + 1.3, MAIN.z + 1], s: [8, 0.6, 2.5] },
    ],
    [],
  )

  return (
    <group>
      <CloudSea y={-36} size={[1000, 800]} center={[0, -180]} light="#f6f2ff" shadow="#c4bbe6" />

      {/* central island with the palace */}
      <FloatingIsland position={[MAIN.x, MAIN.y, MAIN.z]} radius={MAIN.r} depth={36} seed={MAIN.seed} />
      <Instances items={palace} material={toon('#d9d3e3')} />
      <Pagoda position={[MAIN.x + 4, MAIN.y + 2, MAIN.z - 12]} tiers={4} width={8} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      <Pagoda position={[MAIN.x - 8, MAIN.y + 2, MAIN.z - 8]} rotation={Math.PI / 2} tiers={1} width={5} stretch={1.8} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      <Pagoda position={[MAIN.x + 16, MAIN.y + 2, MAIN.z - 6]} rotation={Math.PI / 2} tiers={1} width={5} stretch={1.6} wall={WALL} roof={ROOF} trim={TRIM} />
      <RoundTrees spots={[[MAIN.x - 13, MAIN.y + 1.6, MAIN.z + 4, 1.6], [MAIN.x + 14, MAIN.y + 1.6, MAIN.z + 6, 1.3], [MAIN.x - 4, MAIN.y + 1.6, MAIN.z + 12, 1.1]]} colors={BLOSSOM} />
      <Waterfall position={[MAIN.x + 12, MAIN.y + 1.5, MAIN.z + 15]} width={4} height={36} color="#eef6ff" mist={false} />
      <Waterfall position={[MAIN.x - 17, MAIN.y + 1.5, MAIN.z - 4]} width={3} height={30} rotation={1.2} color="#eef6ff" mist={false} />

      {/* tethered islands and their chains */}
      {TETHERED.map((isle, i) => (
        <group key={i}>
          <FloatingIsland position={[isle.x, isle.y, isle.z]} radius={isle.r} depth={isle.r * 2} seed={isle.seed} rotation={i} />
          <Pagoda position={[isle.x, isle.y + 1.2, isle.z]} tiers={i === 0 ? 2 : 3} width={5} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
        </group>
      ))}
      <Chain from={CHAIN_L[0]} to={CHAIN_L[1]} sag={6} link={1.1} />
      <Chain from={CHAIN_R[0]} to={CHAIN_R[1]} sag={8} link={1.1} />
      <Waterfall position={[TETHERED[1].x + 3, TETHERED[1].y + 1, TETHERED[1].z + TETHERED[1].r - 1]} width={3} height={28} color="#eef6ff" mist={false} />

      <Float speed={0.8} rotationIntensity={0.02} floatIntensity={0.6} floatingRange={[-0.4, 0.4]}>
        <Instances items={stones} material={toon('#9c93b0')} />
      </Float>

      {/* islands drifting further out */}
      {drifting.map((isle, i) => (
        <Float key={i} speed={0.5 + (i % 3) * 0.15} rotationIntensity={0.04} floatIntensity={2} floatingRange={[-1.2, 1.2]}>
          <FloatingIsland position={[isle.x, isle.y, isle.z]} radius={isle.r} depth={isle.r * 2.2} seed={isle.seed} rotation={i * 1.3} />
          {i % 3 === 0 && <Pagoda position={[isle.x, isle.y + 1.2, isle.z]} tiers={1 + (i % 2)} width={4} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />}
          {i % 3 === 1 && <Waterfall position={[isle.x + isle.r * 0.4, isle.y + 1, isle.z + isle.r * 0.8]} width={2} height={isle.r * 2.6} color="#eef6ff" mist={false} />}
          <RoundTrees spots={driftingTrees[i].blossom} colors={BLOSSOM} />
          <Pines spots={driftingTrees[i].pines} color="#3f6a54" />
        </Float>
      ))}
      <RoundTrees spots={tetheredTrees.blossom} colors={BLOSSOM} />
      <Pines spots={tetheredTrees.pines} color="#3f6a54" />

      <Cranes center={[-20, 40, -130]} radius={80} count={8} seed={5} />
      {/* a pair of small shrines on the court */}
      <mesh geometry={BOX} material={toon(TRIM)} position={[MAIN.x - 3, MAIN.y + 2.6, MAIN.z - 1]} scale={[0.7, 1.2, 0.7]} />
      <mesh geometry={BOX} material={toon(TRIM)} position={[MAIN.x + 11, MAIN.y + 2.6, MAIN.z - 1]} scale={[0.7, 1.2, 0.7]} />

      <Sparkles position={[0, 14, -70]} scale={[200, 40, 160]} count={low ? 40 : 90} size={4} color="#9fe8ff" />
    </group>
  )
}

export const nascentSoulSpot = (): [number, number, number] => [-6, MAIN.y + 1.9, -28]
