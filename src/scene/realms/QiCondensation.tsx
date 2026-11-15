/** Realm 1: blossom gorge — cliff walls, a temple spire, turquoise pools, falling petals, an arched bridge. */
import { useMemo } from 'react'
import * as THREE from 'three'
import { Pillar } from '../parts/Pillar'
import { Pagoda, Lantern } from '../parts/Pagoda'
import { RoundTrees, type TreeSpot } from '../parts/Trees'
import { Water, Waterfall } from '../parts/Water'
import { Petals } from '../parts/Petals'
import { Terrain } from '../parts/Terrain'
import { toon } from '../materials'
import { fbm2, rng, smoothstep } from '../noise'
import { useQuality } from '../../store'

export const QI_SPOT: [number, number, number] = [6, 0, 18]

/** Gentle ledges around a central pool; rises steeply toward the gorge walls. */
export function gorgeHeight(x: number, z: number): number {
  const pool = 1 - smoothstep(14, 34, Math.hypot(x * 0.9, (z + 30) * 0.6))
  const walls = Math.pow(smoothstep(30, 70, Math.abs(x)), 1.6) * 40
  const hills = fbm2(x * 0.035, z * 0.035 + 7) * 9
  return -4 * pool + (1 - pool) * (1 + hills) + walls
}

const MOSS = new THREE.Color('#4f7a4a')
const DEEP_MOSS = new THREE.Color('#2f4f3b')
const STONE = new THREE.Color('#5b5866')
function paintGorge(h: number, slope: number) {
  const c = DEEP_MOSS.clone().lerp(MOSS, smoothstep(0, 6, h))
  return c.lerp(STONE, smoothstep(0.3, 0.6, slope))
}

const BLOSSOM = ['#f7b6cf', '#f29ac2', '#e98ab8', '#ffd6e6', '#d6a2e8']

export function QiCondensation() {
  const low = useQuality() === 'low'
  const walls = useMemo(() => {
    const r = rng(77)
    const out: { x: number; z: number; rad: number; h: number; seed: number }[] = []
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 9; i++) {
        const z = 30 - i * 26 + r() * 8
        out.push({ x: side * (48 + r() * 22 + i * 2), z, rad: 9 + r() * 7, h: 60 + r() * 60 + i * 6, seed: i * 3 + (side + 1) })
      }
    }
    // distant spires in the haze
    for (let i = 0; i < 6; i++) {
      const x = (r() - 0.5) * 120
      const z = -200 - r() * 60
      if (Math.abs(x) < 32) continue // the glide path to the lake runs down the middle
      out.push({ x, z, rad: 8 + r() * 6, h: 70 + r() * 50, seed: 40 + i })
    }
    return out
  }, [])

  const trees = useMemo<TreeSpot[]>(() => {
    const r = rng(5)
    const out: TreeSpot[] = []
    for (let i = 0; i < (low ? 40 : 90); i++) {
      const x = (r() - 0.5) * 110
      const z = -120 + r() * 140
      const h = gorgeHeight(x, z)
      if (h < 0.5 || h > 14) continue
      if (Math.hypot(x - QI_SPOT[0], z - QI_SPOT[2]) < 8) continue
      if (Math.abs(x) < 10 && z < 0) continue // keep the glide path clear
      out.push([x, h - 0.2, z, 1.3 + r() * 1.4])
    }
    return out
  }, [low])

  const bridgeMat = toon('#b24a3a')
  const stoneMat = toon('#7a7468')

  return (
    <group>
      <Terrain width={200} depth={240} segments={low ? 80 : 140} height={gorgeHeight} paint={paintGorge} center={[0, -70]} />
      <Water position={[0, -1.2, -50]} size={[200, 200]} deep="#0f5a5a" shallow="#3fc2b4" sky="#e6d3ee" />

      {walls.map((w, i) => (
        <Pillar key={i} position={[w.x, -6, w.z]} radius={w.rad} height={w.h} seed={w.seed} taper={0.6} rock="#3f3a4a" rockLight="#9a8fae" moss="#4f7d4a" />
      ))}

      {/* the temple spire, off to the left so the path down the gorge stays open */}
      <Pillar position={[-30, -4, -46]} radius={10} height={44} seed={8} taper={0.8} rock="#4a4452" rockLight="#a497b5" moss="#5e8a52" />
      <Pagoda position={[-30, 40.5, -46]} tiers={4} width={7} wall="#8a3550" roof="#2c2a3a" trim="#e6c070" glow="#ffc6dd" />
      <RoundTrees spots={[[-36, 40, -40, 1.6], [-24, 40, -42, 1.3], [-33, 40, -52, 1.2]]} colors={BLOSSOM} />

      {/* waterfalls off the gorge walls */}
      <Waterfall position={[-46, 58, -60]} width={5} height={60} rotation={0.6} color="#d8f3ff" />
      <Waterfall position={[50, 70, -92]} width={7} height={72} rotation={-0.5} color="#d8f3ff" />
      <Waterfall position={[-30, 30, -128]} width={4} height={34} rotation={0.2} color="#d8f3ff" mist={false} />

      {/* arched bridge across the pool */}
      <group position={[-10, -1, -8]} rotation={[0, 0.25, 0]}>
        <mesh material={bridgeMat} rotation={[0, 0, 0]} position={[0, -4, 0]}>
          <torusGeometry args={[12, 0.7, 6, 32, Math.PI]} />
        </mesh>
        <mesh material={stoneMat} position={[0, 7.5, 0]} scale={[8, 0.4, 3]}>
          <boxGeometry />
        </mesh>
        <Lantern position={[-6, 7.7, 1.6]} color="#ffc6dd" height={1.6} />
        <Lantern position={[6, 7.7, -1.6]} color="#ffc6dd" height={1.6} />
      </group>

      <RoundTrees spots={trees} colors={BLOSSOM} />
      <Petals center={[0, 25, -20]} size={[140, 50, 120]} count={420} />
    </group>
  )
}

export const qiSpot = (): [number, number, number] => [QI_SPOT[0], gorgeHeight(QI_SPOT[0], QI_SPOT[2]) - 0.2, QI_SPOT[2]]
