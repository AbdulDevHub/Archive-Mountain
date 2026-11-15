/** The 3D world: realms stacked on Y, cloud bands between them, camera, sky and effects. */
import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { Atmosphere } from './Atmosphere'
import { CameraRig } from './CameraRig'
import { CloudBands } from './parts/CloudBands'
import { Cultivator } from './parts/Cultivator'
import { QiSparks } from './parts/QiSparks'
import { AscensionBeam } from './parts/AscensionBeam'
import { MAX_REALM } from '../logic/curriculum'
import { Lightning } from './Lightning'
import { REALM_SCENES } from './realms'
import { realmY } from './layout'
import { useUI } from '../store'

function Realms() {
  const viewRealm = useUI((s) => s.viewRealm)
  const maxView = useUI((s) => s.maxView)
  const breakthrough = useUI((s) => s.breakthrough)
  const cultivatorRealm = useUI((s) => s.cultivatorRealm)

  // Only realms near the camera are mounted; locked realms never are.
  const visible = useMemo(() => {
    const out = new Set<number>()
    if (breakthrough) {
      for (let i = breakthrough.from; i <= breakthrough.to; i++) out.add(i)
    } else {
      for (let i = viewRealm - 1; i <= viewRealm + 1; i++) if (i >= 0 && i <= maxView) out.add(i)
    }
    return [...out]
  }, [viewRealm, maxView, breakthrough])

  const spot = useMemo(() => REALM_SCENES[cultivatorRealm].spot(), [cultivatorRealm])
  const strikeTarget = useMemo(() => new THREE.Vector3(spot[0], spot[1] + realmY(cultivatorRealm), spot[2]), [spot[0], spot[1], spot[2], cultivatorRealm]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {visible.map((i) => {
        const { Component } = REALM_SCENES[i]
        return (
          <group key={i} position={[0, realmY(i), 0]}>
            <Component />
          </group>
        )
      })}
      <group position={[0, realmY(cultivatorRealm), 0]}>
        <Cultivator position={spot} accent={REALM_SCENES[cultivatorRealm].accent} />
        <QiSparks target={spot} color={REALM_SCENES[cultivatorRealm].accent} />
        {cultivatorRealm === MAX_REALM && <AscensionBeam position={spot} />}
      </group>
      <Lightning target={strikeTarget} />
    </>
  )
}

export function World() {
  const quality = useUI((s) => s.quality)
  const setQuality = useUI((s) => s.setQuality)
  const high = quality === 'high'
  return (
    <Canvas
      className="world"
      dpr={high ? [1, 1.75] : [0.75, 1]}
      gl={{ antialias: !high, powerPreference: 'high-performance' }}
      camera={{ fov: 50, near: 0.5, far: 3000, position: [0, 20, 64] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping
        gl.toneMappingExposure = 1.05
      }}
    >
      <PerformanceMonitor onDecline={() => setQuality('low')} flipflops={2} />
      <Atmosphere />
      <CameraRig />
      <Suspense fallback={null}>
        <Realms />
        <CloudBands />
      </Suspense>
      {high && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.85} luminanceSmoothing={0.2} />
          <Vignette offset={0.25} darkness={0.55} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
