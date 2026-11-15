/** Sky dome, fog and lights, blended between realm palettes by camera height. Darkens during a storm; turns gold during the ascension. */
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { createBlended, paletteAt } from './realms/palettes'
import { createSkyMaterial } from './shaders'
import { activeStorm, ascensionElapsed, ascensionPhase, useUI } from '../store'
import { cameraState, travelMist } from './layout'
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
  const goldFog = useMemo(() => new THREE.Color('#c98a3e'), [])
  const goldLight = useMemo(() => new THREE.Color('#ffe2a8'), [])
  const glory = useRef(0)

  useLayoutEffect(() => {
    scene.fog = fog
  }, [scene, fog])

  useFrame((state, dt) => {
    const cam = state.camera
    const p = paletteAt(cameraState.travel, blended)
    // Forward journeys pass through a mountain mist that thickens halfway.
    const mist = travelMist(cameraState.travel)
    const ui = useUI.getState()
    const { typing } = ui
    // While typing, haze closes in a little so the text card reads clearly.
    focus.current = THREE.MathUtils.damp(focus.current, typing ? 1 : 0, 2, dt)

    let storm = 0
    const tl = activeStorm(ui)
    if (tl) storm = smoothstep(0, 0.9, tl.e) * (1 - smoothstep(tl.stormEnd, tl.stormEnd + 1.2, tl.e))
    // The ascension's golden sky eases out again once the ending card closes.
    const ae = ascensionElapsed(ui)
    glory.current = ae === null ? THREE.MathUtils.damp(glory.current, 0, 1.5, dt) : ascensionPhase(ae).glory
    const g = glory.current

    fog.color.copy(p.fog).lerp(stormDark, storm * 0.75)
    if (g > 0) fog.color.lerp(goldFog, g * 0.6)
    if (mist > 0) fog.color.lerp(p.horizon, mist * 0.45)
    const thin = 1 - focus.current * 0.3
    fog.near = p.fogNear * thin * (1 - storm * 0.5) * (1 - mist * 0.75)
    fog.far = THREE.MathUtils.lerp(p.fogFar * thin * (1 - storm * 0.4), 150, mist)

    const u = sky.uniforms
    u.uTop.value.copy(p.skyTop)
    u.uHorizon.value.copy(p.horizon).lerp(p.fog, focus.current * 0.3)
    if (mist > 0) {
      // the whole sky sinks into the mist mid-journey
      u.uHorizon.value.lerp(fog.color, mist)
      u.uTop.value.lerp(fog.color, mist * 0.75)
    }
    u.uBottom.value.copy(fog.color)
    u.uSun.value.copy(p.sun)
    u.uSunDir.value.copy(p.sunDir)
    u.uStars.value = p.stars
    u.uStorm.value = storm
    u.uGlory.value = g
    u.uTime.value = state.clock.elapsedTime
    skyMesh.current?.position.copy(cam.position)

    if (sun.current) {
      sun.current.color.copy(p.light).lerp(goldLight, g)
      sun.current.intensity = p.lightIntensity * (1 - storm * 0.7) * (1 + g * 0.8)
      sun.current.position.copy(cam.position).addScaledVector(p.sunDir, 200)
      sun.current.target.position.copy(cam.position)
      sun.current.target.updateMatrixWorld()
    }
    if (hemi.current) {
      hemi.current.color.copy(p.hemiSky)
      hemi.current.groundColor.copy(p.hemiGround)
      hemi.current.intensity = 1.1 * (1 - storm * 0.5) * (1 + g * 0.6)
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
