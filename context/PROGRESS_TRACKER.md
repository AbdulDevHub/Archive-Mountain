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
- 26 Vitest tests pass; typecheck and build pass. Browser-verified: lesson 1 typed end to end, results and unlock, map flags deliberately missed keys, Meditation targets them, Tribulation → breakthrough → realm 2.

## In progress
- Nothing active (typing rework not yet committed).

## Next steps
- Passing the final (6th) Tribulation only shows "Ascend" on the results card; add a proper ascension ending.
- Full art for realms 3–6 (lake palace, pillars + dragon, floating isles, summit eclipse framing); river glints in gold.
- PWA (manifest + offline), optional ambient audio, deploy to Vercel, README screenshot.
- Possible: non-QWERTY layouts, a "free practice" mode with custom text.

## Session log
### 2026-11-14 (later)
- Reworked purpose with /idea-quasar: typing trainer. Decisions: replace habits entirely; key-group realms with stars + Tribulation; per-key stats, meridian map and Meditation in v1; typing over the live world; generated drills + original lore.
- Replaced `cultivation.ts` with curriculum/typing/scoring/textgen/stats/progress; Dexie schema v2 drops habit tables.
- Fixed during browser checks: text never wrapped (non-breaking spaces), scroll snapped to whole lines, phone sheet overlaps.
- Reviewer fixes: drills guarantee every new key appears; Esc right after finishing no longer drops/duplicates a session; AltGr allowed; held keys ignored; error rate = errors / positions; map trend uses physical keys; results keys arm once.

### Earlier history
- 2026-11-14: Phase 1 built a 3D habit tracker with procedural realms, breakthrough cinematic, Dexie storage + backup; ui-checker and reviewer fixes applied (water, clouds, contrast, seenRealm only rises, disposal of GPU resources).
