import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { toon } from '../materials'
import { ASCENSION_LIFT, ascensionElapsed, ascensionPhase, useQuality, useUI } from '../../store'

/**
 * You: a meditating figure on a flat stone. The aura ring and rising qi motes grow
 * with lesson mastery, flare on correct keys and finished lessons, and flicker red on mistakes.
 * During the ascension the figure (not the stone) floats up into the light.
 */
export function Cultivator({ position, accent, scale = 1 }: { position: [number, number, number]; accent: string; scale?: number }) {
  const progress = useUI((s) => s.progress)
  const pulse = useUI((s) => s.pulse)
  const low = useQuality() === 'low'
  const ring = useRef<THREE.Mesh>(null)
  const ring2 = useRef<THREE.Mesh>(null)
  const light = useRef<THREE.PointLight>(null)
  const flare = useRef(0)

  const hurt = useRef(0)
  const body = useRef<THREE.Group>(null)
  const lift = useRef(0)

  useEffect(() => {
    if (pulse > 0) flare.current = 1
  }, [pulse])

  // Each correct key nudges the aura; each mistake makes it flicker red.
  useEffect(
    () =>
      useUI.subscribe((s, prev) => {
        if (s.sparks !== prev.sparks) flare.current = Math.min(1, flare.current + 0.08)
        if (s.flickers !== prev.flickers) hurt.current = 1
      }),
    [],
  )

  const baseColor = useMemo(() => new THREE.Color(accent).multiplyScalar(2.2), [accent])
  const hurtColor = useMemo(() => new THREE.Color('#ff3b2f').multiplyScalar(2.2), [])
  const auraMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: baseColor.clone(), transparent: true, opacity: 0.8, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }),
    [baseColor],
  )
  const robe = toon('#1d1a22')
  const skin = toon('#d8b89a')
  const stone = toon('#6f6a62')

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    const ae = ascensionElapsed()
    const phase = ae === null ? null : ascensionPhase(ae)
    lift.current = phase ? phase.lift * ASCENSION_LIFT : THREE.MathUtils.damp(lift.current, 0, 1.2, dt)
    if (body.current) {
      body.current.position.y = lift.current
      body.current.rotation.y = phase ? phase.lift * Math.PI * 2 : 0
      // Grows as it rises so the silhouette still reads against the light from far below.
      body.current.scale.setScalar(1 + (lift.current / ASCENSION_LIFT) * 1.6)
    }
    flare.current = phase ? Math.max(flare.current, phase.beam) : Math.max(0, flare.current - dt * 0.8)
    hurt.current = Math.max(0, hurt.current - dt * 3)
    auraMat.color.copy(baseColor).lerp(hurtColor, hurt.current)
    const base = 1.4 + progress * 2.6
    const f = flare.current
    if (ring.current) {
      const s = base * (1 + Math.sin(t * 1.6) * 0.05) + f * 2.5
      ring.current.scale.setScalar(s)
      ring.current.rotation.z = t * 0.3
    }
    if (ring2.current) {
      const s = base * 0.7 + f * 1.5
      ring2.current.scale.setScalar(s)
      ring2.current.rotation.z = -t * 0.5
    }
    auraMat.opacity = (0.35 + progress * 0.4 + f * 0.4) * (phase ? 1 - 0.85 * phase.card : 1)
    if (light.current) light.current.intensity = 6 + progress * 20 + f * 60
  })

  return (
    <group position={position} scale={scale}>
      <mesh material={stone} position={[0, 0.35, 0]} scale={[2.2, 0.7, 1.8]}>
        <cylinderGeometry args={[1, 1.15, 1, 9]} />
      </mesh>
      <group ref={body}>
        {/* seated figure */}
        <group position={[0, 0.7, 0]}>
          <mesh material={robe} position={[0, 0.35, 0]} scale={[1.1, 0.45, 0.9]}>
            <sphereGeometry args={[1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={robe} position={[0, 0.95, 0]} scale={[0.42, 0.75, 0.32]}>
            <coneGeometry args={[1, 1.6, 10]} />
          </mesh>
          <mesh material={skin} position={[0, 1.95, 0]} scale={0.26}>
            <sphereGeometry args={[1, 12, 10]} />
          </mesh>
          <mesh material={robe} position={[0, 2.22, -0.04]} scale={0.13}>
            <sphereGeometry args={[1, 8, 6]} />
          </mesh>
        </group>
        <mesh ref={ring} material={auraMat} position={[0, 1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.96, 1, 64]} />
        </mesh>
        <mesh ref={ring2} material={auraMat} position={[0, 2.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.94, 1, 48]} />
        </mesh>
        <pointLight ref={light} position={[0, 2.5, 1]} color={accent} distance={18} decay={1.6} />
        <Sparkles position={[0, 3.5, 0]} scale={[3 + progress * 3, 6, 3 + progress * 3]} count={low ? 12 : Math.round(16 + progress * 50)} size={5} speed={0.5} color={accent} opacity={0.9} />
      </group>
    </group>
  )
}
