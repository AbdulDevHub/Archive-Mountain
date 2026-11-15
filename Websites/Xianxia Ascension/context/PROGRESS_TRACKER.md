# Progress Tracker

> Running status of the project for AI coding sessions and the owner.
> Update "Current state", "In progress" and "Next steps" after every meaningful change, and add a dated
> entry to the session log (most recent first). Collapse stale entries into "Earlier history" rather than deleting.

## Current state
- Ascension is a Xianxia touch-typing trainer (habit tracker removed; baseline kept in commit `e18510d`).
- Course: 6 realms × 8 lessons + Tribulation, stars gate lessons, Tribulations gate realms and play the breakthrough.
- Typing card over the live 3D world with finger-coloured keyboard, qi sparks per key, red aura flicker on mistakes.
- Meridian map (per-key heatmap, weak keys/pairs, 7-day trend) and Meditation drills from weak keys.
- 60 original lore passages (realms 4–6) and a hand-compiled word list; tests enforce allowed characters.
- Ascension ending: passing the final Tribulation plays a storm, gold sky, light pillar and rising cultivator, then an ending card with journey totals; plays once, relivable from the HUD chip.
- All 6 realms have full procedural art: lake palace (terrace, towers, arched bridge, lotus lamps, boats, misty cliffs), Golden Core (cloud sea, temple + gate, rope bridges, dragon, cranes), floating isles (rocky islands, chains, stepping stones, waterfalls), summit (eclipse in a V of peaks, road of light, gates, dais + obelisks).
- Realm path: valley → gorge → lake are reached by a low forward glide through a misty pass with a gate; lake → pillars → isles → summit by rising through cloud. Golden Core has a colossal headless cloud dragon arching through the cloud sea.
- Procedural sound (no files): per-realm ambience and typing/lesson/cinematic effects; mute button + Settings section.
- 28 Vitest tests pass; typecheck and build pass. Browser-verified: lesson 1 typed end to end, results and unlock, map flags deliberately missed keys, Meditation targets them, Tribulation → breakthrough → realm 2.

## In progress
- Nothing active (sound, journeys and dragon not yet committed).

## Next steps
- Lives in Archive Mountain at `Websites/Xianxia Ascension` (added with git subtree, history kept); its `build.sh` builds it with `BASE_PATH=/projects/xianxia-ascension/` and the gallery shows it in the Games valley. No PWA or own deploy.
- Possible: non-QWERTY layouts, a "free practice" mode with custom text.
- Cultivator stays abstract (owner rule); improve readability only via silhouette, light and aura.

## Session log
### 2026-11-14 (move to Archive Mountain)
- Vite `base` reads `BASE_PATH` (via `globalThis`, no @types/node) so the app works from a subfolder; moved into Archive Mountain with `git subtree add`.

### 2026-11-14 (sound, journeys, dragon)
- Owner asked for: ambience + sfx (no music); a much bigger dragon whose body arcs out of the clouds (head hidden); forward journeys for valley → gorge → lake (low glide through a misty pass), rising for the rest.
- New `src/audio/` (engine, recipes + test, SoundDirector), `SoundButton`; `layout.ts` path model (+ test), `JourneyPass`, `useTravelSpan`; camera rig rewritten around `travel`; palettes / fog / clouds / mounting follow `cameraState.travel`. Valley mountain and gorge spire moved off the glide path; the valley floor opens toward the pass.
- Reviewer fixes: camera spring critically damped and clamped (an overshoot below realm 0 could crash mounting), span hysteresis and seeded from the saved realm, wind gusts actually applied, audio pauses in hidden tabs, first keystroke audible, dragon fin material cached.

### 2026-11-14 (polish)
- Plan change: no PWA or own deploy; the repo will move into Archive Mountain as a subtree showcase.
- Mortal Valley water gets fine twinkling gold glints (`Water` `glint` / `glintColor` props). Cloud puffs between realms are unlit and paler (no more dark undersides). Summit eclipse gets a wide soft corona with streamers. README shows `docs/screenshot.png` (lesson 1 over the valley).

### 2026-11-14 (realm art 3–6)
- Owner rule: human figures stay abstract (Islamic reasons); stylised creatures approved. Recorded in AGENTS.md.
- Replaced `UpperRealms.tsx` with `Foundation`, `GoldenCore`, `NascentSoul`, `ImmortalSummit` (one file each) and new parts: `Instances`, `ArchBridge`, `Boat`, `LotusField`, `CloudSea` (fbm shader, cheap on low quality), `Dragon`, `Cranes`, `FloatingIsland`, `Chain`, `Gate`.
- Palettes: lake fog thinned (70–360); summit sun moved behind the eclipse so the sky's glow forms the corona (eclipse parts ignore fog).
- ui-checker fixes: lake mist lowered under the causeway and thinned; summit road glints smoothed; centre obelisk removed; bigger gates; brighter, larger dragon. Reviewer fixes: drifting-island trees move with their island; pillars keep clear of the dragon; cranes lifted above pillars; fewer per-frame allocations; lotus pads kept out of pavilions.

### 2026-11-14 (ascension ending)
- Added the ending: `ASCENSION` timeline + `ascensionPhase()` / `activeStorm()` in `store.ts`; gold sky (`uGlory`), camera tilt, lifting and growing figure, `AscensionBeam`, eclipse flare, `AscensionOverlay` with `journeyFrom()` totals (tested). Meta `ascensionSeen`; HUD "Ascended · relive"; debug Ascend / Replay ascension; final Tribulation button says "Ascend", others "Break through".
- Fixed: breakthrough flash never showed (container phase class `bt-flash` matched the flash rule; now `is-<phase>`). Slow drill property test given a 20 s timeout (was flaky at 5 s).
- Reviewer fixes: no replay right after closing, no stale card flash on replay, camera push eases back, beam disposes materials and skips the outer layer on low quality, close button armed like the keys. ui-checker fixes: soft beam edges, gap around the figure, soft ground glow, caption on a dark pill, beam and aura dim behind the card, debug Ascend no longer plays breakthroughs.

### 2026-11-14 (later)
- Reworked purpose with /idea-quasar: typing trainer. Decisions: replace habits entirely; key-group realms with stars + Tribulation; per-key stats, meridian map and Meditation in v1; typing over the live world; generated drills + original lore.
- Replaced `cultivation.ts` with curriculum/typing/scoring/textgen/stats/progress; Dexie schema v2 drops habit tables.
- Fixed during browser checks: text never wrapped (non-breaking spaces), scroll snapped to whole lines, phone sheet overlaps.
- Reviewer fixes: drills guarantee every new key appears; Esc right after finishing no longer drops/duplicates a session; AltGr allowed; held keys ignored; error rate = errors / positions; map trend uses physical keys; results keys arm once.

### Earlier history
- 2026-11-14: Phase 1 built a 3D habit tracker with procedural realms, breakthrough cinematic, Dexie storage + backup; ui-checker and reviewer fixes applied (water, clouds, contrast, seenRealm only rises, disposal of GPU resources).
