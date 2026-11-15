/** A wide sea of clouds below the camera (pillars and islands rise out of it). */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { createCloudSeaMaterial } from '../shaders'
import { useQuality } from '../../store'

export function CloudSea({ y, size = [900, 700], center = [0, -120], light = '#ffffff', shadow = '#b8c4d8', opacity = 1 }: { y: number; size?: [number, number]; center?: [number, number]; light?: string; shadow?: string; opacity?: number }) {
  const low = useQuality() === 'low'
  const material = useMemo(() => createCloudSeaMaterial(light, shadow, opacity, low), [light, shadow, opacity, low])
  useFrame((s) => (material.uniforms.uTime.value = s.clock.elapsedTime))
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh position={[center[0], y, center[1]]} rotation={[-Math.PI / 2, 0, 0]} material={material} renderOrder={1}>
      <planeGeometry args={[size[0], size[1], 1, 1]} />
    </mesh>
  )
}
