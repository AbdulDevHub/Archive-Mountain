import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { Sparkles } from '@react-three/drei'
import { createWaterfallMaterial, createWaterMaterial } from '../shaders'
import { useQuality } from '../../store'

/** Water plane. `glint` > 0 adds bright twinkling sparkles in `glintColor` (they bloom on high quality). */
export function Water({ position, size, deep, shallow, sky, opacity = 1, glint = 0, glintColor }: { position: [number, number, number]; size: [number, number]; deep: string; shallow: string; sky: string; opacity?: number; glint?: number; glintColor?: string }) {
  const material = useMemo(() => createWaterMaterial(deep, shallow, sky, opacity, glint, glintColor), [deep, shallow, sky, opacity, glint, glintColor])
  useFrame((s) => (material.uniforms.uTime.value = s.clock.elapsedTime))
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} material={material}>
      <planeGeometry args={[size[0], size[1], 1, 1]} />
    </mesh>
  )
}

/** Falling water sheet with mist sparkles at its foot. Position is the top centre. */
export function Waterfall({ position, width, height, color = '#bfe9ff', rotation = 0, mist = true }: { position: [number, number, number]; width: number; height: number; color?: string; rotation?: number; mist?: boolean }) {
  const material = useMemo(() => createWaterfallMaterial(color), [color])
  const low = useQuality() === 'low'
  useFrame((s) => (material.uniforms.uTime.value = s.clock.elapsedTime))
  useEffect(() => () => material.dispose(), [material])
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh material={material} position={[0, -height / 2, 0]}>
        <planeGeometry args={[width, height, 1, 1]} />
      </mesh>
      {mist && !low && (
        <Sparkles position={[0, -height + 1.5, 1]} scale={[width * 1.6, 3, 3]} count={Math.round(width * 6)} size={6} speed={0.6} opacity={0.7} color="#ffffff" />
      )}
    </group>
  )
}
