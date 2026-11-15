/** Wires game events to sound: ambience follows the camera along the realm path; effects follow store events. */
import { useEffect, useSyncExternalStore } from 'react'
import { sound } from './engine'
import { realmWeights } from './recipes'
import { ASCENSION, breakthroughTimeline, useUI } from '../store'
import { cameraState, isForward } from '../scene/layout'

export function useSoundPrefs() {
  return useSyncExternalStore(
    (fn) => sound.subscribe(fn),
    () => sound.prefs,
  )
}

export function SoundDirector() {
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('debug')) (window as unknown as { __sound?: typeof sound }).__sound = sound
    const unlock = () => sound.unlock()
    window.addEventListener('keydown', unlock)
    window.addEventListener('pointerdown', unlock)
    const onVisibility = () => sound.setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)

    const mixTimer = setInterval(() => sound.setAmbience(realmWeights(cameraState.travel), useUI.getState().typing), 200)

    // Cinematic cues are scheduled against the timeline and cancelled if it is skipped or ends.
    let cues: ReturnType<typeof setTimeout>[] = []
    const clearCues = () => {
      cues.forEach(clearTimeout)
      cues = []
    }
    const cue = (elapsed: number, at: number, fn: () => void) => {
      if (at >= elapsed) cues.push(setTimeout(fn, (at - elapsed) * 1000))
    }

    const unsub = useUI.subscribe((s, p) => {
      if (s.sparks !== p.sparks) sound.key()
      if (s.flickers !== p.flickers) sound.miss()
      if (s.pulse !== p.pulse) sound.bell()

      if (s.breakthrough && s.breakthrough !== p.breakthrough) {
        clearCues()
        const b = s.breakthrough
        const tl = breakthroughTimeline(b.from, b.to)
        const e = (performance.now() - b.startedAt) / 1000
        cue(e, tl.strikeAt, () => sound.thunder(0.7))
        cue(e, tl.flashAt, () => {
          sound.thunder(1)
          sound.shimmer(2)
        })
        cue(e, tl.stormEnd, () => sound.whoosh(tl.riseEnd - tl.stormEnd))
        cue(e, tl.riseEnd - 0.4, () => sound.gong())
      } else if (!s.breakthrough && p.breakthrough) clearCues()

      if (s.ascension && s.ascension !== p.ascension) {
        clearCues()
        const e = (performance.now() - s.ascension.startedAt) / 1000
        cue(e, ASCENSION.strikeAt, () => sound.thunder(0.8))
        cue(e, ASCENSION.flashAt, () => sound.thunder(1.2))
        cue(e, ASCENSION.beamAt, () => sound.shimmer(5))
        cue(e, ASCENSION.liftStart, () => sound.whoosh(ASCENSION.liftEnd - ASCENSION.liftStart))
        cue(e, ASCENSION.cardAt, () => {
          sound.gong()
          sound.bell(true)
        })
      } else if (!s.ascension && p.ascension) clearCues()

      // Travelling between realms by hand: rushing air, longer for the forward journeys.
      const cinematic = s.breakthrough || p.breakthrough || s.ascension || p.ascension
      if (s.viewRealm !== p.viewRealm && !cinematic && !s.typing) {
        const lo = Math.min(s.viewRealm, p.viewRealm)
        sound.whoosh(isForward(lo) ? 5 : 3)
      }
    })

    return () => {
      window.removeEventListener('keydown', unlock)
      window.removeEventListener('pointerdown', unlock)
      document.removeEventListener('visibilitychange', onVisibility)
      clearInterval(mixTimer)
      clearCues()
      unsub()
    }
  }, [])
  return null
}
