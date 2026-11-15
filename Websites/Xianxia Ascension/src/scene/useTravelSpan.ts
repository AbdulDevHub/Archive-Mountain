import { useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { MAX_REALM } from '../logic/curriculum'
import { cameraState } from './layout'
import { useUI } from '../store'

/** Margin past a realm boundary before the span lets go of the realm behind (avoids remount flicker). */
const HYSTERESIS = 0.2

const clampRealm = (i: number) => Math.max(0, Math.min(MAX_REALM, i))

/**
 * The realm indices the camera is between right now, clamped to real realms. Re-renders only when
 * it crosses a realm; a realm stays in the span until the camera is HYSTERESIS past it.
 */
export function useTravelSpan(): [number, number] {
  // Before the camera's first frame, start from the realm being viewed (not realm 0).
  const [span, setSpan] = useState<[number, number]>(() => {
    const t = cameraState.ready ? cameraState.travel : useUI.getState().viewRealm
    return [clampRealm(Math.floor(t)), clampRealm(Math.ceil(t))]
  })
  useFrame(() => {
    const t = cameraState.travel
    let lo = clampRealm(Math.floor(t))
    let hi = clampRealm(Math.ceil(t))
    // keep the previous ends while still within the margin
    if (lo > span[0] && t - span[0] < 1 + HYSTERESIS) lo = span[0]
    if (hi < span[1] && span[1] - t < 1 + HYSTERESIS) hi = span[1]
    if (lo !== span[0] || hi !== span[1]) setSpan([lo, hi])
  })
  return span
}
