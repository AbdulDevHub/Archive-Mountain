# Architecture

> How data flows through Ascension and where each kind of code belongs.
> Read before adding features so code lands in the right layer. Update when a layer, rule or schema changes.

## Layers
```
Dexie (IndexedDB)  ──►  src/data/db.ts + useLiveQuery hooks
        │ habits, logs, meta
        ▼
src/logic/cultivation.ts   (pure: replay logs → qi, realm, streak, decay)
        │ CultivationState
        ▼
React UI (src/ui/*)  and  3D world (src/scene/*)
        ▲
src/store.ts (zustand: viewed realm, breakthrough playing, quality)
```

## Schema (Dexie, db name `ascension`)
- `habits`: `id, name, weight ('minor'|'major'), schedule ({kind:'daily'} | {kind:'weekly', times}), createdAt, archived, archivedAt?`
  (a daily habit counts toward full-day streaks only on days `createdAt <= day < archivedAt`, so archiving never rewrites history)
- `logs`: `id, habitId, date (YYYY-MM-DD), qi` — one row per completion; `[habitId+date]` unique.
- `meta`: key/value — `seenRealm` (last realm whose breakthrough cinematic was played).
- Backup = JSON `{ version: 1, habits, logs, meta }`; import replaces everything after confirmation.

## Cultivation rules (src/logic/cultivation.ts)
- Qi per completion: minor 5, major 15 (stored on the log).
- Weekly habits: only the first `times` completions in an ISO week earn qi.
- Streak day: every active daily habit done that day (if there are no daily habits: any completion).
  Multiplier = 1 + 0.5 × min(streak, 14) / 14, applied to that day's qi (streak includes the day itself).
- Missed day = no completions. From the 2nd consecutive missed day, each missed day removes 5% of the
  qi gained inside the current realm. Qi never falls below the current realm's floor (no demotion).
- Days are replayed from the first log date to today; today counts as not-yet-missed.
- Realm thresholds (cumulative qi to enter): 0, 300, 1500, 3900, 8100, 14500. Tuned so 3 major + 2 minor
  daily habits reach realm 6 in ~170–200 days (tested).
- Breakthrough: computed realm > `meta.seenRealm` → play cinematic, then set `seenRealm`.
  `seenRealm` only ever rises (unticking a habit never re-locks a realm); the world uses `max(seenRealm, realm)`.
  Restoring a backup reloads the page so the restored `seenRealm` is used.

## 3D world (src/scene)
- Realms stacked on Y: realm i centred at `y = i * REALM_SPACING`. Camera rig eases between realm anchors.
- Locked realms are not rendered; a cloud ceiling sits above the highest unlocked realm.
- Shared parts in `src/scene/parts/`, realm compositions in `src/scene/realms/`, palette/fog per realm in `palettes.ts`.
