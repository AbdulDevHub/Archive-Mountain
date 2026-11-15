/**
 * Realms 2–5, blocked out (phase 1). Each already has its palette, layout and focal spot;
 * phase 2 replaces these with full scenes.
 */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import { Peak, Pillar } from '../parts/Pillar'
import { Lantern, Pagoda } from '../parts/Pagoda'
import { Water, Waterfall } from '../parts/Water'
import { RoundTrees, Pines } from '../parts/Trees'
import { Petals } from '../parts/Petals'
import { toon } from '../materials'
import { rng } from '../noise'
import { ascensionElapsed, ascensionPhase } from '../../store'

/** Realm 2: misty lake palace with lantern bridge. */
export function Foundation() {
  const stone = toon('#7d8a8c')
  return (
    <group>
      <Water position={[0, 0, -80]} size={[420, 320]} deep="#1f4a50" shallow="#6fa8a8" sky="#cfe7ea" />
      <mesh material={stone} position={[0, 1.5, -60]} scale={[60, 3, 40]}>
        <boxGeometry />
      </mesh>
      <mesh material={stone} position={[0, 4, -66]} scale={[40, 2, 24]}>
        <boxGeometry />
      </mesh>
      <Pagoda position={[0, 5, -68]} tiers={2} width={12} stretch={2} wall="#3f6a66" roof="#22333a" trim="#d9c27a" glow="#ffb35c" />
      <Pagoda position={[-24, 3, -54]} tiers={5} width={5} wall="#9fa9a3" roof="#2a3a40" trim="#c9a052" glow="#ffb35c" />
      <Pagoda position={[24, 3, -54]} tiers={5} width={5} wall="#9fa9a3" roof="#2a3a40" trim="#c9a052" glow="#ffb35c" />
      <mesh material={stone} position={[0, 1, -20]} scale={[6, 0.6, 40]}>
        <boxGeometry />
      </mesh>
      {[-36, -26, -16, -6, 4].map((z) => (
        <group key={z}>
          <Lantern position={[-3.4, 1.3, z]} />
          <Lantern position={[3.4, 1.3, z]} />
        </group>
      ))}
      <Peak position={[-80, -4, -220]} radius={60} height={110} seed={2} low="#3a5a60" high="#a8c8c8" />
      <Peak position={[70, -4, -240]} radius={70} height={130} seed={4} low="#3a5a60" high="#a8c8c8" />
      <Pines spots={[[-40, 1, -40, 2], [-46, 1, -30, 1.6], [42, 1, -36, 2], [48, 1, -48, 1.7]]} color="#2e5048" />
      <Sparkles position={[0, 10, -40]} scale={[120, 20, 80]} count={80} size={4} speed={0.2} color="#ffd9a0" />
    </group>
  )
}

/** Realm 3: stone pillars above a sea of clouds, temple on the tallest. */
export function GoldenCore() {
  const pillars = useMemo(() => {
    const r = rng(303)
    return Array.from({ length: 18 }, (_, i) => ({ x: (r() - 0.5) * 220, z: -30 - r() * 200, rad: 6 + r() * 8, h: 40 + r() * 50, seed: i }))
  }, [])
  return (
    <group>
      {pillars.map((p, i) => (
        <Pillar key={i} position={[p.x, -40, p.z]} radius={p.rad} height={p.h} seed={p.seed} rock="#5f6670" rockLight="#c9d2dc" moss="#4f8a4a" />
      ))}
      <Pillar position={[10, -40, -50]} radius={14} height={52} seed={99} taper={0.85} rock="#5f6670" rockLight="#c9d2dc" moss="#4f8a4a" />
      <Pagoda position={[10, 11, -50]} tiers={3} width={9} wall="#e8e2d6" roof="#2b3a4f" trim="#e8b45a" glow="#9fe8ff" />
      <RoundTrees spots={[[2, 11, -44, 1.5], [18, 11, -46, 1.3]]} colors={['#4f8a4a', '#6aa35a']} />
      <Sparkles position={[0, 10, -60]} scale={[160, 30, 120]} count={60} size={4} color="#ffe6a8" />
    </group>
  )
}

/** Realm 4: floating islands with waterfalls spilling into the clouds. */
export function NascentSoul() {
  const islands = useMemo(() => {
    const r = rng(404)
    return Array.from({ length: 7 }, (_, i) => ({ x: (r() - 0.5) * 180, y: -6 + r() * 30, z: -40 - r() * 160, s: 0.5 + r() * 0.9, seed: i }))
  }, [])
  const grass = toon('#6aa35a')
  const rock = toon('#7a6f86')
  return (
    <group>
      <group position={[0, 0, -40]}>
        <Island grass={grass} rock={rock} scale={1.6} />
        <Pagoda position={[0, 2, -2]} tiers={3} width={7} wall="#a63b3b" roof="#3b3f8f" trim="#e8c070" glow="#c8f4ff" />
        <Waterfall position={[10, 1, 8]} width={3} height={40} color="#e6f6ff" mist={false} />
      </group>
      {islands.map((isl, i) => (
        <Float key={i} speed={0.6} rotationIntensity={0.05} floatIntensity={2} floatingRange={[-1, 1]}>
          <group position={[isl.x, isl.y, isl.z]} scale={isl.s}>
            <Island grass={grass} rock={rock} />
            {i % 2 === 0 && <Pagoda position={[0, 2, 0]} tiers={2} width={5} wall="#9a3b3b" roof="#3b3f8f" trim="#e8c070" />}
          </group>
        </Float>
      ))}
      <Sparkles position={[0, 10, -60]} scale={[180, 40, 140]} count={90} size={4} color="#9fe8ff" />
    </group>
  )
}

function Island({ grass, rock, scale = 1 }: { grass: ReturnType<typeof toon>; rock: ReturnType<typeof toon>; scale?: number }) {
  return (
    <group scale={scale}>
      <mesh material={grass} position={[0, 1, 0]} scale={[12, 2, 10]}>
        <cylinderGeometry args={[1, 0.95, 1, 10]} />
      </mesh>
      <mesh material={rock} position={[0, -8, 0]} rotation={[Math.PI, 0, 0]} scale={[11, 18, 9]}>
        <coneGeometry args={[1, 1, 9]} />
      </mesh>
    </group>
  )
}

/** Realm 5: black-and-gold cosmic summit with an eclipse and its mirror. */
export function ImmortalSummit() {
  const ringMat = useMemo(() => toon('#ff9a2e', { emissive: '#ff9a2e', emissiveIntensity: 3, toneMapped: false }), [])
  const dark = toon('#050404')
  // The eclipse's corona flares as the heavens open for the ascension.
  const glory = useRef(0)
  useFrame((_, dt) => {
    const e = ascensionElapsed()
    glory.current = e === null ? Math.max(0, glory.current - dt * 0.6) : ascensionPhase(e).glory
    ringMat.emissiveIntensity = 3 + glory.current * 9
  })
  return (
    <group>
      <Water position={[0, -2, -80]} size={[600, 400]} deep="#020101" shallow="#0d0603" sky="#c46a1c" />
      <Peak position={[0, -2, -170]} radius={60} height={150} seed={6} low="#050404" high="#1a120c" />
      <Peak position={[-90, -2, -150]} radius={45} height={70} seed={7} low="#050404" high="#140e0a" />
      <Peak position={[90, -2, -150]} radius={45} height={70} seed={8} low="#050404" high="#140e0a" />
      <group position={[0, 92, -320]}>
        <mesh material={dark}>
          <circleGeometry args={[30, 64]} />
        </mesh>
        <mesh material={ringMat} position={[0, 0, -0.5]}>
          <ringGeometry args={[29.5, 33, 96]} />
        </mesh>
      </group>
      <Petals center={[0, 25, -60]} size={[200, 60, 160]} count={300} colors={['#ffb347', '#ff8a1e', '#ffd27a']} fall={-0.8} glow />
    </group>
  )
}
