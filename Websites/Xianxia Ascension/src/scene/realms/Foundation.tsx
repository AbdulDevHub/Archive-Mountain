/**
 * Realm 2 (Foundation Establishment): a misty lake palace. A causeway of lanterns runs from the
 * meditation dais over an arched bridge to a three-level palace terrace with watch towers,
 * ringed by misty karst cliffs. Lotus lamps, drifting boats and low mist on the water.
 */
import { useMemo } from 'react'
import { Sparkles } from '@react-three/drei'
import { Peak, Pillar } from '../parts/Pillar'
import { Lantern, Pagoda } from '../parts/Pagoda'
import { Water, Waterfall } from '../parts/Water'
import { Pines, RoundTrees, type TreeSpot } from '../parts/Trees'
import { ArchBridge } from '../parts/Bridge'
import { Boat } from '../parts/Boat'
import { LotusField } from '../parts/Lotus'
import { CloudSea } from '../parts/CloudSea'
import { Instances, BOX, type Item } from '../parts/Instanced'
import { toon } from '../materials'
import { rng } from '../noise'
import { useQuality } from '../../store'

export const FOUNDATION_SPOT: [number, number, number] = [0, 1.3, -2]

const STONE = '#b4ab9b'
const STONE_LIGHT = '#e2dccd'
const WALL = '#e6e1d4'
const ROOF = '#2a3d44'
const TRIM = '#d9c27a'
const GLOW = '#ffcf8a'

/** Terrace levels [width, depth, z-centre]; each is 3 units tall and stacked. */
const LEVELS: [number, number, number][] = [
  [74, 44, -88],
  [52, 30, -94],
  [30, 18, -98],
]

/** Four stilts under a water pavilion. */
const STILTS: Item[] = [-2.5, 2.5].flatMap((x) => [-2.5, 2.5].map((z) => ({ p: [x, 0.8, z] as [number, number, number], s: [0.5, 2, 0.5] as [number, number, number] })))

/** Keep pads out from under the water pavilions. */
const LOTUS_AVOID: [number, number, number][] = [
  [-44, -18, 6],
  [48, -30, 6],
]
const LOTUS_LEFT: [number, number, number] = [-34, 0.05, -34]
const LOTUS_RIGHT: [number, number, number] = [36, 0.05, -40]
const LOTUS_SIZE: [number, number] = [44, 50]

export function Foundation() {
  const low = useQuality() === 'low'
  const stone = toon(STONE)
  const stoneLight = toon(STONE_LIGHT)

  // Terrace blocks, the front stairs and a balustrade around each level's edge.
  const { blocks, rails } = useMemo(() => {
    const blocks: Item[] = []
    const rails: Item[] = []
    LEVELS.forEach(([w, d, z], i) => {
      const y = 1.5 + i * 3
      blocks.push({ p: [0, y, z], s: [w, 3, d] })
      // stairs climbing the front face of this level, centred
      for (let s = 0; s < 5; s++) blocks.push({ p: [0, y - 1.5 + (s + 0.5) * 0.6, z + d / 2 + 2.6 - s * 0.6], s: [10 - i * 2, 0.6, 1.2] })
      const top = y + 1.5
      for (let x = -w / 2 + 1; x <= w / 2 - 1; x += 3) {
        if (Math.abs(x) < 6 - i) continue // gap for the stairs
        rails.push({ p: [x, top + 0.5, z + d / 2 - 0.4], s: [0.35, 1, 0.35] })
      }
      for (let zz = z - d / 2 + 1; zz <= z + d / 2 - 1; zz += 3) {
        rails.push({ p: [-w / 2 + 0.4, top + 0.5, zz], s: [0.35, 1, 0.35] })
        rails.push({ p: [w / 2 - 0.4, top + 0.5, zz], s: [0.35, 1, 0.35] })
      }
      rails.push({ p: [-(w / 4 + 3 - i), top + 1.05, z + d / 2 - 0.4], s: [w / 2 - 6, 0.15, 0.25] })
      rails.push({ p: [w / 4 + 3 - i, top + 1.05, z + d / 2 - 0.4], s: [w / 2 - 6, 0.15, 0.25] })
    })
    return { blocks, rails }
  }, [])

  // Misty karst cliffs in a wide arc behind the palace.
  const cliffs = useMemo(() => {
    const r = rng(212)
    return Array.from({ length: low ? 9 : 15 }, (_, i) => {
      const a = -0.95 + (i / (low ? 8 : 14)) * 1.9 + (r() - 0.5) * 0.08
      const d = 170 + r() * 70
      return { x: Math.sin(a) * d, z: -60 - Math.cos(a) * d, rad: 12 + r() * 12, h: 70 + r() * 80, seed: 200 + i }
    })
  }, [low])

  const trees = useMemo<TreeSpot[]>(
    () => [
      [-30, 4.5, -70, 1.8],
      [30, 4.5, -70, 1.8],
      [-22, 7.5, -84, 1.4],
      [22, 7.5, -84, 1.4],
      [-12, 10.5, -92, 1.1],
      [12, 10.5, -92, 1.1],
    ],
    [],
  )
  const pines = useMemo<TreeSpot[]>(() => cliffs.map((c) => [c.x, c.h - 4.6, c.z, 2.4] as TreeSpot), [cliffs])

  return (
    <group>
      <Water position={[0, 0, -120]} size={[620, 520]} deep="#1d4a52" shallow="#6fa8a8" sky="#e2f2f2" />
      {/* low mist drifting over the far lake, kept under the causeway and thin enough to show the water */}
      {!low && <CloudSea y={0.3} size={[560, 360]} center={[0, -190]} light="#f2fbfb" shadow="#cfe2e2" opacity={0.5} />}

      {/* meditation dais and the lantern causeway */}
      <mesh material={stone} position={[0, 0.4, -2]} scale={[6, 0.9, 6]}>
        <cylinderGeometry args={[1, 1.08, 1, 8]} />
      </mesh>
      <mesh material={stoneLight} position={[0, 0.9, -2]} scale={[4.6, 0.2, 4.6]}>
        <cylinderGeometry args={[1, 1, 1, 8]} />
      </mesh>
      <mesh geometry={BOX} material={stone} position={[0, 0.45, -22]} scale={[5, 0.9, 32]} />
      {[-10, -16, -22, -28, -34].map((z) => (
        <group key={z}>
          <Lantern position={[-3.2, 0.9, z]} color={GLOW} height={2.4} />
          <Lantern position={[3.2, 0.9, z]} color={GLOW} height={2.4} />
        </group>
      ))}
      <ArchBridge position={[0, 0.4, -50]} rotation={Math.PI / 2} length={24} rise={6.5} width={5} deck={STONE} rail={STONE_LIGHT} lantern={GLOW} />

      {/* palace terrace */}
      <Instances items={blocks} material={stone} />
      <Instances items={rails} material={stoneLight} />
      <Pagoda position={[0, 9, -100]} tiers={2} width={11} stretch={2.1} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      <Pagoda position={[-17, 6, -94]} rotation={Math.PI / 2} tiers={1} width={6} stretch={1.8} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      <Pagoda position={[17, 6, -94]} rotation={Math.PI / 2} tiers={1} width={6} stretch={1.8} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      <Pagoda position={[-31, 3, -76]} tiers={6} width={6} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      <Pagoda position={[31, 3, -76]} tiers={6} width={6} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      <RoundTrees spots={trees} colors={['#4f8a6a', '#6aa37a', '#3f7a5e']} />

      {/* water pavilions */}
      <group position={[-44, 0, -18]}>
        <Instances items={STILTS} material={stone} />
        <Pagoda position={[0, 1.4, 0]} tiers={1} width={5} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      </group>
      <group position={[48, 0, -30]}>
        <Instances items={STILTS} material={stone} />
        <Pagoda position={[0, 1.4, 0]} tiers={2} width={5} wall={WALL} roof={ROOF} trim={TRIM} glow={GLOW} />
      </group>

      <LotusField center={LOTUS_LEFT} size={LOTUS_SIZE} count={low ? 30 : 70} seed={21} avoid={LOTUS_AVOID} />
      <LotusField center={LOTUS_RIGHT} size={LOTUS_SIZE} count={low ? 30 : 70} seed={22} avoid={LOTUS_AVOID} />

      <Boat center={[-52, 0, -52]} radius={14} speed={0.025} phase={0} lamp={GLOW} />
      <Boat center={[58, 0, -64]} radius={12} speed={-0.02} phase={2} sail="#e6dccb" lamp={GLOW} />
      {!low && <Boat center={[20, 0, -140]} radius={24} speed={0.015} phase={4} scale={1.3} />}

      {/* cliffs, waterfalls and far peaks in the haze */}
      {cliffs.map((c, i) => (
        <Pillar key={i} position={[c.x, -4, c.z]} radius={c.rad} height={c.h} seed={c.seed} taper={0.6} rock="#3f5a64" rockLight="#a8c4c8" moss="#5f8a6a" />
      ))}
      <Pines spots={pines} color="#2e5048" />
      <Waterfall position={[cliffs[3].x + 6, cliffs[3].h - 10, cliffs[3].z + cliffs[3].rad * 0.7]} width={6} height={cliffs[3].h - 6} rotation={0.4} color="#e8f6f6" />
      <Waterfall position={[cliffs[cliffs.length - 4].x - 6, cliffs[cliffs.length - 4].h - 14, cliffs[cliffs.length - 4].z + cliffs[cliffs.length - 4].rad * 0.7]} width={7} height={cliffs[cliffs.length - 4].h - 10} rotation={-0.4} color="#e8f6f6" />
      <Peak position={[-100, -4, -300]} radius={70} height={130} seed={2} low="#3a5a60" high="#b8d4d4" />
      <Peak position={[90, -4, -320]} radius={80} height={150} seed={4} low="#3a5a60" high="#b8d4d4" />

      <Sparkles position={[0, 8, -50]} scale={[140, 16, 100]} count={low ? 40 : 110} size={4} speed={0.2} color="#ffd9a0" />
    </group>
  )
}

export const foundationSpot = (): [number, number, number] => FOUNDATION_SPOT
