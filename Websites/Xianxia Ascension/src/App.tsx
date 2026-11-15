import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useProgress } from './data/useProgress'
import { getMeta, recordSession, setMeta } from './data/db'
import { isUnlocked, lessonsInRealm, MAX_REALM, meditationLesson, type Lesson } from './logic/curriculum'
import { journeyFrom } from './logic/progress'
import { lessonText } from './logic/textgen'
import { accuracy, passes, qiFor, stars, wpm } from './logic/scoring'
import type { TypingState } from './logic/typing'
import { useUI } from './store'
import { Hud } from './ui/Hud'
import { LessonPanel } from './ui/LessonPanel'
import { RealmRail } from './ui/RealmRail'
import { Settings } from './ui/Settings'
import { BreakthroughOverlay } from './ui/BreakthroughOverlay'
import { AscensionOverlay } from './ui/AscensionOverlay'
import { DebugPanel } from './ui/DebugPanel'
import { SoundButton } from './ui/SoundButton'
import { SoundDirector } from './audio/SoundDirector'
import { TypingCard } from './ui/TypingCard'
import { Results, type LessonResult } from './ui/Results'
import { MeridianMap, weakFrom } from './ui/MeridianMap'

const World = lazy(() => import('./scene/World').then((m) => ({ default: m.World })))
const DEBUG = new URLSearchParams(window.location.search).has('debug')

interface Active {
  lesson: Lesson
  text: string
  key: number
}

export default function App() {
  const { records, sessions, today, progress, ready } = useProgress()
  const [seen, setSeen] = useState<number | null>(null)
  /** Whether the ascension ending has been watched (it plays once, after the final Tribulation). */
  const [ascSeen, setAscSeen] = useState<boolean | null>(null)
  // Guards against a re-trigger in the render between closing the card and `ascSeen` updating.
  const ascPlayed = useRef(false)
  const [settings, setSettings] = useState(false)
  const [map, setMap] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)
  const [active, setActive] = useState<Active | null>(null)
  const [result, setResult] = useState<{ lesson: Lesson; result: LessonResult } | null>(null)
  const viewRealm = useUI((s) => s.viewRealm)
  const breakthrough = useUI((s) => s.breakthrough)
  const ascension = useUI((s) => s.ascension)
  const placed = useRef(false)

  useEffect(() => {
    getMeta<number>('seenRealm', -1).then(setSeen)
    getMeta<boolean>('ascensionSeen', false).then(setAscSeen)
  }, [])

  // Sync the world with the reached realm; play a breakthrough when it rose since last seen.
  // Held back while a lesson or its results are on screen.
  useEffect(() => {
    if (!ready || seen === null || active || result) return
    const ui = useUI.getState()
    if (ui.breakthrough || ui.ascension) return
    if (progress.realm > seen && seen >= 0) {
      ui.setMaxView(seen)
      ui.startBreakthrough(seen, progress.realm)
      placed.current = true
      return
    }
    // seenRealm only ever rises.
    if (seen < 0 || progress.realm > seen) {
      setMeta('seenRealm', progress.realm)
      setSeen(progress.realm)
    }
    const reached = Math.max(seen, progress.realm)
    if (!placed.current) {
      useUI.setState({ viewRealm: reached, maxView: reached, cultivatorRealm: reached })
      placed.current = true
    } else {
      ui.setMaxView(reached)
      useUI.setState({ cultivatorRealm: reached })
    }
  }, [ready, seen, progress.realm, active, result])

  // The ending plays once the final Tribulation is passed and its results card is closed,
  // after any breakthrough into the summit has finished.
  useEffect(() => {
    if (!ready || ascSeen !== false || !progress.ascended || seen !== MAX_REALM) return
    if (active || result || map || settings || breakthrough || ascension || ascPlayed.current) return
    ascPlayed.current = true
    useUI.getState().startAscension()
  }, [ready, ascSeen, progress.ascended, seen, active, result, map, settings, breakthrough, ascension])

  const journey = useMemo(() => journeyFrom(records, sessions), [records, sessions])

  // Debug "Replay ascension" re-arms the automatic play.
  const onAscensionSeen = useCallback((seen: boolean) => {
    if (!seen) ascPlayed.current = false
    setAscSeen(seen)
  }, [])

  const closeAscension = useCallback(() => {
    ascPlayed.current = true
    setMeta('ascensionSeen', true)
    setAscSeen(true)
    useUI.getState().endAscension()
  }, [])

  useEffect(() => {
    const m = progress.mastered(progress.realm)
    useUI.setState({ progress: progress.ascended ? 1 : m.done / m.total })
  }, [progress])

  const start = useCallback((lesson: Lesson, weak?: { keys: string[]; pairs: string[] }) => {
    const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0
    setResult(null)
    setMap(false)
    setPanelOpen(false)
    useUI.setState({ viewRealm: Math.min(lesson.realm, useUI.getState().maxView), typing: true })
    setActive({ lesson, text: lessonText(lesson, seed, weak), key: seed })
  }, [])

  const meditate = useCallback(() => {
    const lesson = meditationLesson(progress.realm)
    const w = weakFrom(sessions, lesson.allowed)
    start(lesson, { keys: w.keys.map((k) => k.id), pairs: w.pairs.map((p) => p.id) })
  }, [progress.realm, sessions, start])

  const quit = useCallback(() => {
    setActive(null)
    useUI.getState().setTyping(false)
  }, [])

  const finish = useCallback(
    async (s: TypingState) => {
      if (!active) return
      const { lesson } = active
      const speed = wpm(s)
      const acc = accuracy(s)
      const starCount = stars(speed, acc, lesson.target)
      const passed = passes(lesson, speed, acc)
      const qi = qiFor(s.pos, acc, starCount, progress.multiplier)
      const counts = new Map<string, number>()
      for (const i of s.mistakes) counts.set(s.text[i], (counts.get(s.text[i]) ?? 0) + 1)
      const missed = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c)
      const durationMs = (s.finishedAt ?? 0) - (s.startedAt ?? 0)
      await recordSession(lesson, { lessonId: lesson.id, realm: lesson.realm, date: today, wpm: speed, acc, chars: s.pos, durationMs, stars: starCount, qi, passed, keys: s.keys, pairs: s.pairs })
      setActive(null)
      useUI.getState().setTyping(false)
      useUI.getState().bumpPulse()
      setResult({ lesson, result: { wpm: speed, acc, stars: starCount, qi, passed, durationMs, missed } })
    },
    [active, progress.multiplier, today],
  )

  const following = (lesson: Lesson): Lesson | undefined => lessonsInRealm(lesson.realm).find((l) => l.index === lesson.index + 1)
  const canNext = (() => {
    if (!result) return false
    const { lesson } = result
    if (lesson.kind === 'meditation') return true
    if (lesson.kind === 'tribulation') return result.result.passed
    const n = following(lesson)
    if (!n) return false
    return n.kind === 'tribulation' ? progress.trib(lesson.realm) !== 'locked' : isUnlocked(n, records, progress.realm)
  })()

  const next = () => {
    if (!result) return
    const { lesson } = result
    if (lesson.kind === 'tribulation') return setResult(null) // the breakthrough plays once results close
    if (lesson.kind === 'meditation') return meditate()
    const n = following(lesson)
    if (n) start(n)
  }

  const onBreakthroughDone = useCallback((to: number) => {
    setMeta('seenRealm', to)
    setSeen(to)
  }, [])

  const typing = active !== null

  return (
    <div className={`app${typing ? ' is-typing' : ''}${panelOpen ? ' sheet-open' : ''}`}>
      <Suspense fallback={<div className="world-fallback" />}>
        <World />
      </Suspense>

      {ready && (
        <div className={`overlay${breakthrough || ascension ? ' hidden' : ''}`}>
          <Hud progress={progress} viewRealm={viewRealm} onRelive={() => useUI.getState().startAscension()} />
          <RealmRail />
          <LessonPanel realm={viewRealm} records={records} progress={progress} open={panelOpen} onToggleOpen={() => setPanelOpen((o) => !o)} onStart={start} onMeditate={meditate} onMap={() => setMap(true)} />
          <SoundButton />
          <button className="icon-btn settings-btn" onClick={() => setSettings(true)} aria-label="Settings">
            <svg viewBox="0 0 24 24" aria-hidden>
              <circle cx="12" cy="12" r="3.2" />
              <path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8M18.5 18.5l-1.8-1.8M7.3 7.3L5.5 5.5" />
            </svg>
          </button>
          <p className="hint">↑ ↓ or mouse wheel to travel between realms</p>
          {DEBUG && <DebugPanel progress={progress} records={records} today={today} onSeen={setSeen} onAscensionSeen={onAscensionSeen} />}
        </div>
      )}

      {active && (
        <div className="stage">
          <TypingCard key={active.key} lesson={active.lesson} text={active.text} onFinish={finish} onQuit={quit} />
        </div>
      )}
      {result && (
        <div className="stage">
          <Results lesson={result.lesson} result={result.result} canNext={canNext} onNext={next} onRetry={() => (result.lesson.kind === 'meditation' ? meditate() : start(result.lesson))} onClose={() => setResult(null)} />
        </div>
      )}
      {map && <MeridianMap sessions={sessions} today={today} allowed={meditationLesson(progress.realm).allowed} onMeditate={meditate} onClose={() => setMap(false)} />}

      <SoundDirector />
      <BreakthroughOverlay onDone={onBreakthroughDone} />
      <AscensionOverlay journey={journey} onClose={closeAscension} />
      {settings && <Settings onClose={() => setSettings(false)} />}
    </div>
  )
}
