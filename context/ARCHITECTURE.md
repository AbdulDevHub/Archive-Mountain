# Architecture

> How data flows through Ascension and where each kind of code belongs.
> Read before adding features so code lands in the right layer. Update when a layer, rule or schema changes.

## Layers
```
Dexie (IndexedDB)  ──►  src/data/db.ts + useProgress (live queries)
        │ lesson records, sessions, meta
        ▼
src/logic/*  (pure: curriculum, typing engine, scoring, textgen, stats, progress)
        │ Progress, lesson text, weak keys
        ▼
React UI (src/ui/*)  ──spark/flicker/typing──►  zustand store  ──►  3D world (src/scene/*)
```

## Course rules
- `curriculum.ts`: 6 realms × 8 lessons + 1 Tribulation. Drills come first in each realm and add keys
  cumulatively (`allowed`); words/lore lessons and the Tribulation use the whole realm's set.
- Realm key groups: home row → top row → bottom row (`zxcvbnm,./`) → capitals + `'"?!-:` → digits → symbols.
- Unlock: a lesson opens when the previous one has ≥ 3 stars; the Tribulation opens when all 8 have ≥ 3.
- Realm reached = number of consecutive passed Tribulations (capped at 5; passing the 6th = ascended).
- Tribulation bars (wpm / accuracy): 15/90, 20/92, 24/93, 27/94, 30/94, 40/96.
- Stars: 1 finished · 2 acc ≥ 88% · 3 acc ≥ 93% and wpm ≥ 0.7×target · 4 acc ≥ 96% and wpm ≥ target · 5 acc ≥ 98% and wpm ≥ 1.25×target.
  Lesson targets ramp from 60% to ~95% of the realm's Tribulation wpm.

## Typing engine (`typing.ts`)
- Stop-on-error: a wrong key counts as a keystroke and an error; the cursor waits for the right key.
- Key stats per character: `hits`, `errors` (once per position), `time`/`timed` (inter-key gaps < 2.5 s,
  not counted after a miss). Same for letter pairs.
- WPM = (correct chars / 5) / minutes from first to last keystroke. Accuracy = correct / all keystrokes.

## Qi and streak (`scoring.ts`)
- Qi per lesson = chars/5 × acc² × (0.6 + 0.2 × stars) × streak multiplier (stored on the session).
- Streak = consecutive days with any session; multiplier 1 → 1.5 over 14 days. No decay.

## Stats and Meditation (`stats.ts`, `textgen.ts`)
- Weakness score = error rate × 7 + capped slowness vs the median (≤ 0.6); needs ≥ 12 samples (pairs ≥ 8).
- Meridian map: physical-key heatmap (`A`/`a` fold together), top 5 weak keys, 4 weak pairs, 7-day error
  trend on the weak keys. Needs ~150 keystrokes first.
- Meditation: words weighted toward weak keys/pairs with short focused drills every 5 words. Records a
  session (stats, qi) but no lesson record.

## Schema (Dexie `ascension`, v2)
- `lessons`: `id` (lesson id) → bestStars, bestWpm, bestAcc, attempts, passed.
- `sessions`: `id, date, lessonId` + realm, wpm, acc, chars, durationMs, stars, qi, passed, keys, pairs.
- `meta`: `seenRealm` (last realm whose breakthrough played; only ever rises), `ascensionSeen` (the ending has been watched).
- v1 habit tables are dropped on upgrade. Backup JSON = `{ app, version: 2, lessons, sessions, meta }`;
  restoring reloads the page.

## Breakthrough
- Reached realm > `seenRealm` → cinematic (held while a lesson or its results are open), then set `seenRealm`.
  The world uses `max(seenRealm, realm)`.

## Ascension (ending)
- Passing the final Tribulation sets `ascended` (realm stays 5). Once its results card closes, `seenRealm` is 5 and no breakthrough,
  map or settings is open, and `ascensionSeen` is false, `App` calls `startAscension()`.
- `ASCENSION` in `store.ts` is the timeline: storm (shared with breakthroughs via `activeStorm()`), flash, golden beam, lift, card.
  `ascensionPhase(e)` gives 0..1 beam/lift/glory values read per frame by `Atmosphere` (gold sky, `uGlory`), `CameraRig` (tilt up),
  `Cultivator` (figure floats up), `AscensionBeam` and the summit eclipse ring. All ease back after the card closes.
- `AscensionOverlay` shows the captions, then the ending card with `journeyFrom(records, sessions)` totals. Closing sets `ascensionSeen`;
  the HUD chip "Ascended · relive" replays it.

## 3D world (src/scene)
- Realms stacked on Y: realm i at `y = i * REALM_SPACING`; only view±1 is mounted; cloud ceiling above the highest unlocked realm.
- `Cultivator` aura grows with lessons mastered in the current realm; `QiSparks` streams a mote per correct key; mistakes flash the aura red.
- While typing, `Atmosphere` pulls the fog in slightly and the overlay UI hides behind the text card.
