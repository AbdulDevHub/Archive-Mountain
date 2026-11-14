# Plan: Ascension, reworked as a Xianxia touch-typing trainer

> The approved build plan for Ascension as a typing trainer. Work through steps in order and tick progress in `context/PROGRESS_TRACKER.md`.
> Treat it as scope: features not listed here need the owner's OK. Update when a decision changes.

## Context
Phase 1 shipped a 3D habit tracker (uncommitted, in `Xianxia/`). The user wants to change its purpose to a typing course like TypingClub. Typing practice becomes the cultivation: you learn the keyboard one key group per realm, earn stars and qi from lessons, and pass a Tribulation test to break through. The world, cinematic, storage and backup from phase 1 stay. The habit layer is replaced.

The aim goes beyond copying TypingClub. Per-key tracking ("meridian map") and drills that target your weak keys ("Meditation") make it coach you like a real typing teacher.

## Decisions
- **Habits removed entirely.** Typing is the only source of qi and progress.
- **Progression:** 6 realms, each a key group with about 8 lessons plus a Tribulation test.
  - Stars: 1–5 per lesson. 3 or more unlocks the next lesson.
  - Passing the Tribulation (minimum WPM and accuracy) plays the existing breakthrough.
  - Qi is a score that drives the aura. It no longer gates realms.
- **Realm key groups:**
  0. Home row (`asdf jkl;`, space)
  1. Top row
  2. Bottom row (`zxcvbnm,./`)
  3. Shift, capitals, `'".?!-`
  4. Number row
  5. Symbols and full passages
- **Tribulation targets (WPM / accuracy):** 15/90, 20/92, 24/93, 27/94, 30/94, 40/96. Passing the last one is the "Ascension" ending.
- **Stars:**
  - 1: lesson finished
  - 2: accuracy ≥ 88%
  - 3: accuracy ≥ 93% and WPM ≥ 0.7 × the lesson target
  - 4: accuracy ≥ 96% and WPM ≥ target
  - 5: accuracy ≥ 98% and WPM ≥ 1.25 × target
- **Typing rules:**
  - Stop on error, as in TypingClub: the cursor waits for the right key and the mistake counts against accuracy.
  - WPM = (correct characters ÷ 5) ÷ minutes.
  - Accuracy = correct keystrokes ÷ all keystrokes.
  - QWERTY (US) only in v1.
- **Ambition, in v1:**
  - Per-key and per-letter-pair stats: hits, errors and time to press.
  - Meridian map: a heat-coloured keyboard plus a 7-day trend of your weak-key error rate.
  - Meditation: drills generated from your weakest keys and pairs.
- **Layout:**
  - You type over the live 3D world. The scene dims behind a glass text card, with an on-screen keyboard below (finger colours, next key glowing).
  - Correct keys send qi sparks into the cultivator; mistakes make the aura flicker.
  - The side panel becomes the realm's lesson list with stars.
- **Content:**
  - Generated drills: key patterns, then words from a bundled common-word list filtered to unlocked keys.
  - About 60 original Xianxia passages from realm 3 up. No copied novel text.
- **Kept from phase 1:** the 3D world, CameraRig, Atmosphere, CloudBands, the breakthrough cinematic and overlay, Dexie with JSON backup, the seenRealm "only rises" rule, the quality mode and the debug panel.
- **Daily streak:** practising on consecutive days gives a qi bonus up to ×1.5. No decay, since realms are skill-gated.
- **Phones:** touch-only devices show "Typing needs a physical keyboard". The world and stats still work there.

## Assumptions
- The word list needs a permissive licence. Check one (e.g. an Unlicense/MIT frequency list) before bundling. If none is clearly licensed, build the list from word frequencies in public-domain Project Gutenberg texts.
- Nobody has real habit data yet, so the DB moves to schema v2 and drops the habit tables without migrating them.
- Full art for realms 3–6, PWA support and Vercel deploy remain a later phase. This plan reuses the realm drafts as they are.

## Files
**Logic (pure, unit-tested)**
- `src/logic/curriculum.ts` (new): realms, key groups, lesson definitions (id, realm, new keys, allowed keys, kind `drill | words | lore | tribulation`, WPM target, length), unlock rules, and `realmFromProgress()`.
- `src/logic/typing.ts` (new): typing engine reducer. Input state + keystroke + timestamp → next state with cursor, errors and per-key timings. Stop-on-error.
- `src/logic/scoring.ts` (new): WPM, accuracy, stars, qi and the streak multiplier.
- `src/logic/textgen.ts` (new): seeded generators for patterns, filtered words and weak-key drills that only ever use allowed keys.
- `src/logic/stats.ts` (new): merges session key/pair stats, ranks weakness (error rate and slowness, with a minimum sample size), and computes the 7-day trend.
- `src/logic/cultivation.ts`, `cultivation.test.ts`: delete. Their tests are rewritten as `*.test.ts` next to the new modules. Keep `dates.ts`.

**Content**
- `src/content/words.ts`: common lowercase words (about 3–5k) and where they came from.
- `src/content/lore.ts`: original passages, tagged by realm.

**Data**
- `src/data/db.ts` (rework to v2): tables `lessons` (best stars/WPM/accuracy, attempts), `sessions` (lessonId, date, WPM, accuracy, duration, qi, per-key and per-pair stats), `meta` (seenRealm). Backup format becomes version 2.
- `src/data/useProgress.ts` (replaces `useCultivation.ts`): live progress plus the derived realm, qi and streak.

**UI**
- New:
  - `src/ui/TypingCard.tsx`: text line with the cursor, live WPM and accuracy, Esc to quit.
  - `src/ui/Keyboard.tsx`: finger colours, next-key glow, and a heatmap mode.
  - `src/ui/LessonPanel.tsx`: lessons and stars in the side panel.
  - `src/ui/Results.tsx`: stars, numbers, retry or next.
  - `src/ui/MeridianMap.tsx`: heatmap, trend line, and the button to start Meditation.
- Delete `HabitPanel.tsx` and `HabitEditor.tsx`.
- Update `Hud.tsx` (lessons x/8 and Tribulation status instead of the qi bar), `App.tsx`, `index.css` and `DebugPanel.tsx` ("pass lesson", "pass Tribulation").

**Scene**
- `src/store.ts`: add `spark()` and `flicker()` events plus a `typing` flag for dimming. Drop habit-only fields.
- `src/scene/parts/Cultivator.tsx`: spark burst and error flicker.
- `src/scene/parts/QiSparks.tsx` (new): pooled particles streaming into the figure.

**Docs**
- `AGENTS.md`, `README.md` (Project Overview), `context/ARCHITECTURE.md`, `context/BUILD_PLAN.md` and `context/PROGRESS_TRACKER.md`: rewrite for the typing purpose.

## Steps
0. Commit the phase 1 habit version as a baseline, with the gitmoji-commit skill. Check: `git log` shows it.
1. Write the curriculum, typing engine, scoring, textgen and stats, with tests. Check: `pnpm test` passes. This includes: the engine waits on wrong keys; generated text only uses allowed keys; the star thresholds hold; weakness ranking prefers keys with high error rates once they have enough samples.
2. Pick and licence-check the word list and write the lore passages. Check: every lore passage only uses its realm's allowed characters (enforced by a test).
3. Move the DB to v2 and add `useProgress`, with backup v2. Check: the DB round-trip test passes and the realm comes from passed Tribulations.
4. Build the typing UI: card, keyboard, lesson panel and results, replacing the habit UI. Check: in the browser you can complete lesson 1 by keyboard only and the stars save.
5. Hook up the world: sparks and flicker, dimming while typing, and a passed Tribulation triggering the existing breakthrough. Check: the debug "pass Tribulation" plays the cinematic once.
6. Add the meridian map and Meditation drills. Check: after a few sessions the heatmap shows your real weak keys, and Meditation text is heavy in them.
7. Polish: phone notice, update docs, ui-checker-agent at desktop and phone widths, reviewer-agent on the diff, `pnpm build`.

## Verification
- `pnpm typecheck && pnpm test`: engine, scoring, textgen, stats, curriculum and lore are all covered.
- Playwright (ui-checker-agent) at `?debug`, 1440×900:
  - type lesson 1 by script;
  - results show stars and WPM;
  - the next lesson unlocks;
  - "pass Tribulation" → cinematic → realm 2;
  - no console errors.
- Phone 390×844: the keyboard notice shows, and the world and the lesson list are readable.
- Outside check: the user practises for a week and the meridian map's weak-key error rate goes down.
