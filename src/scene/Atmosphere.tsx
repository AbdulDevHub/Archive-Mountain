/** Sky dome, fog and lights, blended between realm palettes by camera height. Darkens during a storm. */
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createBlended, paletteAt } from './realms/palettes'
import { createSkyMaterial } from './shaders'
import { breakthroughTimeline, useUI } from '../store'
import { smoothstep } from './noise'

export function Atmosphere() {
  const scene = useThree((s) => s.scene)
  const sky = useMemo(() => createSkyMaterial(), [])
  const blended = useMemo(() => createBlended(), [])
  const fog = useMemo(() => new THREE.Fog('#000', 50, 300), [])
  const skyMesh = useRef<THREE.Mesh>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const stormDark = useMemo(() => new THREE.Color('#2a2f45'), [])
  const focus = useRef(0)

  useLayoutEffect(() => {
    scene.fog = fog
  }, [scene, fog])

  useFrame((state, dt) => {
    const cam = state.camera
    const p = paletteAt(cam.position.y - 20, blended)
    const { breakthrough, typing } = useUI.getState()
    // While typing, haze closes in a little so the text card reads clearly.
    focus.current = THREE.MathUtils.damp(focus.current, typing ? 1 : 0, 2, dt)

    let storm = 0
    if (breakthrough) {
      const tl = breakthroughTimeline(breakthrough.from, breakthrough.to)
      const e = (performance.now() - breakthrough.startedAt) / 1000
      storm = smoothstep(0, 0.9, e) * (1 - smoothstep(tl.stormEnd, tl.stormEnd + 1.2, e))
    }

    fog.color.copy(p.fog).lerp(stormDark, storm * 0.75)
    const thin = 1 - focus.current * 0.3
    fog.near = p.fogNear * thin * (1 - storm * 0.5)
    fog.far = p.fogFar * thin * (1 - storm * 0.4)

    const u = sky.uniforms
    u.uTop.value.copy(p.skyTop)
    u.uHorizon.value.copy(p.horizon).lerp(p.fog, focus.current * 0.3)
    u.uBottom.value.copy(fog.color)
    u.uSun.value.copy(p.sun)
    u.uSunDir.value.copy(p.sunDir)
    u.uStars.value = p.stars
    u.uStorm.value = storm
    u.uTime.value = state.clock.elapsedTime
    skyMesh.current?.position.copy(cam.position)

    if (sun.current) {
      sun.current.color.copy(p.light)
      sun.current.intensity = p.lightIntensity * (1 - storm * 0.7)
      sun.current.position.copy(cam.position).addScaledVector(p.sunDir, 200)
      sun.current.target.position.copy(cam.position)
      sun.current.target.updateMatrixWorld()
    }
    if (hemi.current) {
      hemi.current.color.copy(p.hemiSky)
      hemi.current.groundColor.copy(p.hemiGround)
      hemi.current.intensity = 1.1 * (1 - storm * 0.5)
    }
  })

  return (
    <>
      <mesh ref={skyMesh} material={sky} renderOrder={-1} frustumCulled={false}>
        <sphereGeometry args={[1400, 32, 16]} />
      </mesh>
      <hemisphereLight ref={hemi} />
      <directionalLight ref={sun} />
    </>
  )
}
