/** Ceremonial gateway (paifang): two pillars, crossbeams, a plaque and a flared roof. Faces +Z. */
import * as THREE from 'three'
import { toon } from '../materials'
import { BOX, ROOF } from './Instanced'

export function Gate({
  position,
  rotation = 0,
  width = 10,
  height = 9,
  post = '#9c2f24',
  roof = '#2a2730',
  trim = '#e0b25c',
  glow,
  glowIntensity = 2.5,
  lacquer = 0,
}: {
  position: [number, number, number]
  rotation?: number
  width?: number
  height?: number
  post?: string
  roof?: string
  trim?: string
  /** Emissive colour for the plaque (e.g. a lit inscription). */
  glow?: string
  glowIntensity?: number
  /** Self-lit lacquer (0..1): keeps the posts' colour reading through fog and mist. */
  lacquer?: number
}) {
  const postM = lacquer > 0 ? toon(post, { emissive: new THREE.Color(post), emissiveIntensity: lacquer }) : toon(post)
  const roofM = toon(roof)
  const trimM = toon(trim)
  const plaqueM = glow ? toon(glow, { emissive: new THREE.Color(glow), emissiveIntensity: glowIntensity, toneMapped: false }) : trimM
  const stone = toon('#8d877c')
  const half = width / 2
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      {[-half, half].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh geometry={BOX} material={stone} position={[0, 0.5, 0]} scale={[1.6, 1, 1.6]} />
          <mesh geometry={BOX} material={postM} position={[0, height / 2, 0]} scale={[0.8, height, 0.8]} />
        </group>
      ))}
      <mesh geometry={BOX} material={postM} position={[0, height * 0.72, 0]} scale={[width + 0.8, 0.6, 0.6]} />
      <mesh geometry={BOX} material={trimM} position={[0, height * 0.9, 0]} scale={[width + 2.2, 0.5, 0.8]} />
      <mesh geometry={BOX} material={plaqueM} position={[0, height * 0.81, 0.35]} scale={[width * 0.3, height * 0.12, 0.15]} />
      {/* flared roof over the top beam */}
      <mesh geometry={ROOF} material={roofM} position={[0, height * 0.9 + 0.75, 0]} scale={[width * 0.78, 1.2, 1.6]} />
    </group>
  )
}
