/**
 * The ground between two realms joined by a forward journey: a river valley narrowing between cliffs,
 * with a mountain gate the camera glides through in the mist. Placed at realm `from`'s origin and
 * filling local z from the end of that realm to the start of the next.
 */
import { useMemo } from 'react'
import * as THREE from 'three'
import { Terrain } from '../parts/Terrain'
import { Pillar } from '../parts/Pillar'
import { Water } from '../parts/Water'
import { Pines, RoundTrees, type TreeSpot } from '../parts/Trees'
import { Gate } from '../parts/Gate'
import { Lantern } from '../parts/Pagoda'
import { FORWARD_SPACING } from '../layout'
import { fbm2, rng, smoothstep } from '../noise'
import { useQuality } from '../../store'

interface PassStyle {
  grass: [string, string]
  rock: { rock: string; rockLight: string; moss: string }
  water: { deep: string; shallow: string; sky: string }
  trees: 'pines' | 'blossom'
  gate: { post: string; roof: string; trim: string; glow: string }
  /** River x at the start and end of the pass (to meet each realm's river or pool). */
  river: [number, number]
}

const STYLES: Record<number, PassStyle> = {
  // valley → blossom gorge
  0: {
    grass: ['#58602f', '#4f7a4a'],
    rock: { rock: '#4f463b', rockLight: '#a99a7e', moss: '#5f7d3a' },
    water: { deep: '#1d2a2a', shallow: '#4a6a5a', sky: '#f2c9a0' },
    trees: 'pines',
    gate: { post: '#8f3324', roof: '#3b2f2a', trim: '#e0b25c', glow: '#ffb35c' },
    river: [10, 0],
  },
  // blossom gorge → lake palace
  1: {
    grass: ['#4f7a4a', '#4f7f6a'],
    rock: { rock: '#3f3a4a', rockLight: '#9fb0b8', moss: '#4f7d5a' },
    water: { deep: '#0f4a50', shallow: '#4fa8a4', sky: '#dfe8ee' },
    trees: 'blossom',
    gate: { post: '#8a3550', roof: '#2c2a3a', trim: '#e6c070', glow: '#ffc6dd' },
    river: [0, 0],
  },
}

// Both ground realms' terrain ends at local z -190 and starts at +50, so the pass fills the gap with barely any overlap.
const START = -188
const END = -FORWARD_SPACING + 52
const DEPTH = START - END
const MID = (START + END) / 2
/** The gate stands a little before the middle, so it looms out of the mist just before the thickest part. */
const GATE_Z = -256 // the camera passes under it at about travel 0.5

export function JourneyPass({ from }: { from: number }) {
  const style = STYLES[from]
  const low = useQuality() === 'low'

  const { height, paint, riverX } = useMemo(() => {
    const riverX = (z: number) => {
      const s = smoothstep(START, END, z)
      return style.river[0] + (style.river[1] - style.river[0]) * s + Math.sin(z * 0.028) * 9 * Math.sin(Math.PI * s)
    }
    const height = (x: number, z: number) => {
      const d = Math.abs(x - riverX(z))
      const banks = smoothstep(6, 28, d) * (3 + fbm2(x * 0.03 + from * 7, z * 0.03) * 9)
      // the valley narrows into a pass halfway
      const narrow = 1 - 0.45 * Math.sin(Math.PI * smoothstep(START, END, z))
      const walls = Math.pow(smoothstep(60 * narrow, 120 * narrow, Math.abs(x)), 1.5) * 45
      return -3.2 + banks + walls
    }
    const a = new THREE.Color(style.grass[0])
    const b = new THREE.Color(style.grass[1])
    const stone = new THREE.Color(style.rock.rock)
    const mud = new THREE.Color('#3b3326')
    const paint = (h: number, slope: number, _x: number, z: number) => {
      const c = a.clone().lerp(b, smoothstep(START, END, z))
      c.lerp(mud, 1 - smoothstep(-2.5, 0.5, h))
      return c.lerp(stone, smoothstep(0.3, 0.6, slope))
    }
    return { height, paint, riverX }
  }, [style, from])

  const cliffs = useMemo(() => {
    const r = rng(500 + from)
    const out: { x: number; z: number; rad: number; h: number; seed: number }[] = []
    const n = low ? 6 : 12
    for (let i = 0; i < n; i++) {
      const side = i % 2 ? 1 : -1
      const z = START - (i / n) * DEPTH - r() * 20
      const narrow = 1 - 0.45 * Math.sin(Math.PI * smoothstep(START, END, z))
      out.push({ x: side * (70 * narrow + 15 + r() * 30), z, rad: 10 + r() * 10, h: 50 + r() * 70, seed: 600 + from * 20 + i })
    }
    return out
  }, [from, low])

  const trees = useMemo<TreeSpot[]>(() => {
    const r = rng(77 + from)
    const out: TreeSpot[] = []
    for (let i = 0; i < (low ? 60 : 150); i++) {
      const x = (r() - 0.5) * 200
      const z = START - r() * DEPTH
      const h = height(x, z)
      if (h < 0.6 || h > 20 || Math.abs(x) < 9) continue // keep the camera's glide path clear
      out.push([x, h - 0.3, z, 1.3 + r() * 1.5])
    }
    return out
  }, [from, low, height])

  return (
    <group>
      <Terrain width={340} depth={DEPTH} segments={low ? 70 : 120} height={height} paint={paint} center={[0, MID]} />
      <Water position={[0, -0.65, MID]} size={[340, DEPTH]} {...style.water} />
      {cliffs.map((c, i) => (
        <Pillar key={i} position={[c.x, -4, c.z]} radius={c.rad} height={c.h} seed={c.seed} taper={0.6} {...style.rock} />
      ))}
      {style.trees === 'pines' ? <Pines spots={trees} color="#33402a" /> : <RoundTrees spots={trees} colors={['#f7b6cf', '#f29ac2', '#ffd6e6', '#4f7a4a']} />}
      {/* the mountain gate, straddling the path at the narrowest point; the camera glides through it */}
      <Gate position={[0, -0.5, GATE_Z]} width={32} height={26} glowIntensity={1.3} lacquer={0.9} {...style.gate} />
      {[-1, 1].map((side) =>
        [GATE_Z + 40, GATE_Z + 20, GATE_Z - 20, GATE_Z - 40].map((z) => <Lantern key={`${side}${z}`} position={[side * 19, height(side * 19, z) - 0.2, z]} color={style.gate.glow} height={2.6} />),
      )}
      {/* a few stepping stones across the river by the gate */}
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[riverX(MID + 30) - 6 + k * 4, -0.5, MID + 30 + (k % 2) * 1.5]} scale={[1.6, 0.5, 1.3]}>
          <cylinderGeometry args={[1, 1.1, 1, 7]} />
          <meshToonMaterial color={style.rock.rockLight} />
        </mesh>
      ))}
    </group>
  )
}
