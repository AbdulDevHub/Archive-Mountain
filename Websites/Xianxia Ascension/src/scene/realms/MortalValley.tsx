/** Realm 0: golden-dusk valley with a sect village on a plateau, a great mountain and a waterfall. */
import { useMemo } from 'react'
import * as THREE from 'three'
import { Sparkles } from '@react-three/drei'
import { Terrain } from '../parts/Terrain'
import { Peak, Pillar } from '../parts/Pillar'
import { Lantern, Pagoda } from '../parts/Pagoda'
import { Pines, type TreeSpot } from '../parts/Trees'
import { Water, Waterfall } from '../parts/Water'
import { fbm2, rng, smoothstep } from '../noise'
import { useQuality } from '../../store'

const riverX = (z: number) => Math.sin(z * 0.025) * 14 + 10

export const VILLAGE = { x: -30, z: -42, r: 22, h: 11 }

export function valleyHeight(x: number, z: number): number {
  const d = Math.abs(x - riverX(z))
  // Toward the far end the valley floor opens out so the glide path into the pass stays low and clear.
  const open = smoothstep(-40, -140, z) * 22
  const bank = smoothstep(5 + open, 30 + open, d)
  const hills = fbm2(x * 0.018 + 3, z * 0.018) * 22
  const sides = Math.pow(Math.max(0, Math.abs(x - 10) - 60) / 40, 2) * 26
  let h = -3.5 + bank * (4 + hills) + sides
  // flatten a plateau for the sect village
  const dv = Math.hypot(x - VILLAGE.x, z - VILLAGE.z)
  h = h + (VILLAGE.h - h) * (1 - smoothstep(VILLAGE.r * 0.7, VILLAGE.r, dv))
  return h
}

const GRASS = new THREE.Color('#58602f')
const DRY = new THREE.Color('#9a7b45')
const ROCK = new THREE.Color('#5e5245')
const MUD = new THREE.Color('#3b3326')

function paintValley(h: number, slope: number) {
  const c = new THREE.Color()
  c.copy(MUD).lerp(GRASS, smoothstep(-2, 2, h))
  c.lerp(DRY, smoothstep(10, 24, h) * 0.7)
  c.lerp(ROCK, smoothstep(0.25, 0.5, slope))
  return c
}

export const MORTAL_SPOT: [number, number, number] = [-8, 0, 16]

export function MortalValley() {
  const low = useQuality() === 'low'
  const pines = useMemo<TreeSpot[]>(() => {
    const r = rng(42)
    const out: TreeSpot[] = []
    for (let i = 0; i < (low ? 120 : 320); i++) {
      const x = (r() - 0.5) * 230
      const z = -170 + r() * 190
      const h = valleyHeight(x, z)
      if (h < 1.5 || Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < VILLAGE.r) continue
      if (Math.hypot(x - MORTAL_SPOT[0], z - MORTAL_SPOT[2]) < 10) continue
      if (Math.abs(x) < 10 && z < 0) continue // keep the glide path into the pass clear
      out.push([x, h - 0.3, z, 1.2 + r() * 1.6])
    }
    return out
  }, [low])

  const halls = useMemo(() => {
    const r = rng(7)
    return Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + r() * 0.4
      const d = 6 + r() * 9
      return { x: VILLAGE.x + Math.cos(a) * d, z: VILLAGE.z + Math.sin(a) * d * 0.8, tiers: 1 + Math.floor(r() * 2), w: 3.5 + r() * 2.5, rot: a + Math.PI / 2, stretch: 1.4 + r() }
    })
  }, [])


  return (
    <group>
      <Terrain width={300} depth={260} segments={low ? 90 : 160} height={valleyHeight} paint={paintValley} center={[0, -60]} />
      <Water position={[0, -0.6, -60]} size={[300, 260]} deep="#1d2a2a" shallow="#4a5a4a" sky="#f7b768" glint={1.3} glintColor="#ffcf6a" />

      {/* great mountain and spires behind the village */}
      {/* the great mountain stands aside: the river runs on between the peaks into the misty pass */}
      <Peak position={[-160, -6, -240]} radius={70} height={130} seed={3} low="#3d3a2c" high="#8a7a55" top="#6d7a3a" scaleX={1.3} />
      <Peak position={[-90, -6, -190]} radius={50} height={80} seed={9} low="#3a3427" high="#7a6a4a" />
      <Peak position={[110, -6, -170]} radius={46} height={70} seed={5} low="#3a3427" high="#7a6a4a" />
      <Pillar position={[-55, 0, -95]} radius={7} height={48} seed={11} rock="#4f463b" rockLight="#b59a6a" moss="#6b6f33" />
      <Pillar position={[-44, 0, -110]} radius={5} height={38} seed={12} rock="#4f463b" rockLight="#b59a6a" moss="#6b6f33" />

      {/* sect village on the plateau */}
      <group position={[0, VILLAGE.h, 0]}>
        <Pagoda position={[VILLAGE.x, 0, VILLAGE.z - 4]} tiers={5} width={7} wall="#8f3324" roof="#3b2f2a" trim="#e0b25c" glow="#ffb35c" />
        {halls.map((h, i) => (
          <Pagoda key={i} position={[h.x, 0, h.z]} rotation={h.rot} tiers={h.tiers} width={h.w} stretch={h.stretch} wall="#7d3a28" roof="#463a33" trim="#c9a052" glow={i % 3 === 0 ? '#ffae58' : undefined} />
        ))}
        {[-12, -6, 0, 6].map((dx, i) => (
          <Lantern key={i} position={[VILLAGE.x + dx + 4, 0, VILLAGE.z + 15]} />
        ))}
      </group>

      {/* waterfall off the right cliff */}
      <Pillar position={[62, -2, -70]} radius={16} height={52} seed={21} taper={0.75} rock="#4a4238" rockLight="#8f8160" moss="#59642f" />
      <Waterfall position={[56, 46, -58]} width={6} height={47} rotation={-0.5} color="#cfe8e0" />

      <Pines spots={pines} color="#33402a" />

      <Sparkles position={[0, 14, -30]} scale={[160, 30, 120]} count={low ? 60 : 220} size={3} speed={0.25} color="#ffd08a" opacity={0.7} />
    </group>
  )
}

export const mortalSpot = (): [number, number, number] => [MORTAL_SPOT[0], valleyHeight(MORTAL_SPOT[0], MORTAL_SPOT[2]) - 0.2, MORTAL_SPOT[2]]
