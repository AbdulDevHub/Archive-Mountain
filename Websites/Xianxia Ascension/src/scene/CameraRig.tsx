/**
 * Camera: travels the realm path (forward glides between ground realms, rises between sky realms)
 * with eased starts and stops, gentle drift + pointer parallax, a scripted journey during a
 * breakthrough and an upward tilt during the ascension. Publishes its path position in `cameraState`.
 */
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CAMERA_OFFSET, cameraState, isForward, LOOK_OFFSET, pathPoint, type Vec3 } from './layout'
import { ASCENSION, ASCENSION_LIFT, ascensionPhase, breakthroughTimeline, useUI } from '../store'
import { MAX_REALM } from '../logic/curriculum'
import { smoothstep } from './noise'

const DEBUG = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
/** Top speed in realms per second: the forward journeys cover far more ground, so they go slower. */
const SPEED_FORWARD = 0.2
const SPEED_RISE = 0.45

export function CameraRig() {
  const travel = useRef<number | null>(null)
  const vel = useRef(0)
  const p = useRef<Vec3>([0, 0, 0])
  const par = useRef(new THREE.Vector2())
  const look = useRef(new THREE.Vector3())
  /** Upward tilt that follows the cultivator during the ascension; eases back afterwards. */
  const raise = useRef(0)
  /** Ascension push-in / pull-back; eases back after the card closes instead of snapping. */
  const ascPush = useRef(0)

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const { viewRealm, breakthrough, ascension } = useUI.getState()
    const t = state.clock.elapsedTime
    let shake = 0
    let pushIn = 0

    if (travel.current === null) travel.current = viewRealm

    if (breakthrough) {
      const tl = breakthroughTimeline(breakthrough.from, breakthrough.to)
      const e = (performance.now() - breakthrough.startedAt) / 1000
      if (e < tl.stormEnd) {
        travel.current = THREE.MathUtils.damp(travel.current, breakthrough.from, 3, dt)
        shake = smoothstep(tl.strikeAt - 0.4, tl.flashAt, e) * 0.6
        pushIn = smoothstep(0, tl.stormEnd, e) * 14
      } else {
        const k = Math.min(1, (e - tl.stormEnd) / (tl.riseEnd - tl.stormEnd))
        travel.current = breakthrough.from + (breakthrough.to - breakthrough.from) * easeInOut(k)
        pushIn = 14 * (1 - smoothstep(0, 0.35, k))
        shake = 0.25 * (1 - k)
      }
      vel.current = 0
    } else if (ascension) {
      const e = (performance.now() - ascension.startedAt) / 1000
      travel.current = THREE.MathUtils.damp(travel.current, viewRealm, 3, dt)
      const { lift } = ascensionPhase(e)
      shake = smoothstep(ASCENSION.strikeAt - 0.4, ASCENSION.flashAt, e) * 0.6 * (1 - smoothstep(ASCENSION.stormEnd, ASCENSION.stormEnd + 0.8, e))
      // Push in through the storm, then pull back so the rising figure and the eclipse share the frame.
      ascPush.current = smoothstep(0, ASCENSION.stormEnd, e) * 12 * (1 - lift) - lift * 8
      raise.current = lift * ASCENSION_LIFT
      vel.current = 0
    } else {
      // Ease toward the viewed realm with a capped speed; the cap depends on the segment being crossed
      // and grows for long trips so a jump across several realms doesn't drag.
      const dist = viewRealm - travel.current
      const seg = dist > 0 ? Math.floor(travel.current) : Math.ceil(travel.current) - 1
      const cap = (isForward(seg) ? SPEED_FORWARD : SPEED_RISE) * Math.max(1, Math.abs(dist) * 0.7)
      // gain 1 against a damping rate of 4 keeps the spring overdamped: no overshoot past the target realm
      const desired = THREE.MathUtils.clamp(dist * 1.0, -cap, cap)
      vel.current = THREE.MathUtils.damp(vel.current, desired, 4, dt)
      travel.current = THREE.MathUtils.clamp(travel.current + vel.current * dt, 0, MAX_REALM)
      if (Math.abs(dist) < 1e-4 && Math.abs(vel.current) < 1e-4) {
        travel.current = viewRealm
        vel.current = 0
      }
    }
    if (!ascension) {
      raise.current = THREE.MathUtils.damp(raise.current, 0, 1.2, dt)
      ascPush.current = THREE.MathUtils.damp(ascPush.current, 0, 1.2, dt)
    }
    pushIn += ascPush.current
    cameraState.travel = travel.current
    cameraState.ready = true

    const [x, y, z] = pathPoint(travel.current, p.current)
    par.current.lerp(state.pointer, Math.min(1, dt * 2))
    const drift = Math.sin(t * 0.07) * 5
    const sx = shake ? (Math.random() - 0.5) * shake : 0
    const sy = shake ? (Math.random() - 0.5) * shake : 0
    const cam = state.camera
    cam.position.set(x + drift + par.current.x * 4 + sx, y + CAMERA_OFFSET.y + raise.current * 0.4 + par.current.y * 2 + sy, z + CAMERA_OFFSET.z - pushIn)
    look.current.set(x + drift * 0.4, y + LOOK_OFFSET.y + raise.current * 0.95, z + LOOK_OFFSET.z)
    cam.lookAt(look.current)
    if (DEBUG) {
      const w = window as unknown as { __rig?: { y: number; travel: number; frames: number; dt: number } }
      w.__rig = { y, travel: travel.current, frames: (w.__rig?.frames ?? 0) + 1, dt }
    }
  })

  return null
}
