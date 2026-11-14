/** Camera: eases between realm anchors, gentle drift + pointer parallax, scripted rise during a breakthrough. */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CAMERA_OFFSET, LOOK_OFFSET, realmY } from './layout'
import { breakthroughTimeline, useUI } from '../store'
import { smoothstep } from './noise'

const DEBUG = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')
const easeInOut =(t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

export function CameraRig() {
  const y = useRef<number | null>(null)
  const par = useRef(new THREE.Vector2())
  const look = useRef(new THREE.Vector3())

  useFrame((state, dt) => {
    const { viewRealm, breakthrough } = useUI.getState()
    const t = state.clock.elapsedTime
    let shake = 0
    let pushIn = 0

    if (y.current === null) y.current = realmY(viewRealm)

    if (breakthrough) {
      const tl = breakthroughTimeline(breakthrough.from, breakthrough.to)
      const e = (performance.now() - breakthrough.startedAt) / 1000
      if (e < tl.stormEnd) {
        y.current = THREE.MathUtils.damp(y.current, realmY(breakthrough.from), 3, dt)
        shake = smoothstep(tl.strikeAt - 0.4, tl.flashAt, e) * 0.6
        pushIn = smoothstep(0, tl.stormEnd, e) * 14
      } else {
        const k = Math.min(1, (e - tl.stormEnd) / (tl.riseEnd - tl.stormEnd))
        const eased = easeInOut(k)
        y.current = THREE.MathUtils.lerp(realmY(breakthrough.from), realmY(breakthrough.to), eased)
        pushIn = 14 * (1 - smoothstep(0, 0.35, k))
        shake = 0.25 * (1 - k)
      }
    } else {
      y.current = THREE.MathUtils.damp(y.current, realmY(viewRealm), 1.6, dt)
    }

    par.current.lerp(state.pointer, Math.min(1, dt * 2))
    const drift = Math.sin(t * 0.07) * 5
    const sx = shake ? (Math.random() - 0.5) * shake : 0
    const sy = shake ? (Math.random() - 0.5) * shake : 0
    const cam = state.camera
    cam.position.set(drift + par.current.x * 4 + sx, y.current + CAMERA_OFFSET.y + par.current.y * 2 + sy, CAMERA_OFFSET.z - pushIn)
    look.current.set(drift * 0.4, y.current + LOOK_OFFSET.y, LOOK_OFFSET.z)
    cam.lookAt(look.current)
    if (DEBUG) {
      const w = window as unknown as { __rig?: { y: number; frames: number; dt: number } }
      w.__rig = { y: y.current, frames: (w.__rig?.frames ?? 0) + 1, dt }
    }
  })

  return null
}
