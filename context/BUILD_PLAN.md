# Plan: Ascension — a 3D Xianxia cultivation habit tracker

> The approved, phased build plan for Ascension. Work through steps in order and tick progress in `context/PROGRESS_TRACKER.md`.
> Treat it as scope: features not listed here need the owner's OK. Update when a decision changes.

## Context
The project folder `Xianxia/` holds only 10 reference wallpapers. The user wants a 3D Xianxia site but didn't know what it should do. Together we chose: **a habit tracker where your real progress is the ascension journey**. Logging habits earns qi, qi breaks you through 6 cultivation realms, and each realm is its own 3D scene stacked vertically. Higher realms stay hidden in cloud until you earn them. The goal behind the goal is a daily reason to keep habits, with the world as the reward.

## Terms
- **Qi**: points earned by checking off habits.
- **Realm**: one of 6 cultivation stages, each a 3D scene plus a qi threshold.
- **Breakthrough**: the cinematic (lightning tribulation, then the camera rises) that plays when a realm's qi bar fills.
- **Decay**: after 2+ missed days, qi bleeds within the current realm. You never drop a realm.

## Decisions
- Combine model: journey = your progress. You start in your current realm, can revisit realms below, and realms above stay locked in cloud.
- Art: procedural stylized 3D in React Three Fiber, with a painterly toon shader, fog and particles. The wallpapers are colour/mood guides only and never ship, because they're other artists' work.
- Storage: IndexedDB in the browser (Dexie) plus JSON export/import. No login. The app is installable as a PWA. Sync can come later.
- Mechanics: user-defined habits, Minor = 5 qi and Major = 15 qi, daily or X times a week. A full-day streak bonus (×1.0 → up to ×1.5 at a 14-day streak). Rising thresholds tuned so that about 3 Major + 2 Minor habits a day reaches the summit in about 6 months.
- Stack: Vite + React + TypeScript, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, zustand (UI state), Dexie (data), vite-plugin-pwa, Vitest. Deploy on Vercel.

## Realms → scenes (stacked on the Y axis, camera rises)
1. **Mortal Valley**: golden dusk, a sect village of pagodas, waterfall, dark river (ref: wp2999266).
2. **Qi Condensation**: blossom gorge, falling petals, turquoise pools, small bridges (wp7369727).
3. **Foundation Establishment**: misty lake palace, arched bridge, glowing lanterns (wp9500213, wp9500173).
4. **Golden Core**: karst pillars above a sea of clouds, cliff temples, a serpentine dragon flying past (wp6148290, maxresdefault, wp2999296).
5. **Nascent Soul**: floating islands with waterfalls spilling into clouds (wp9500327).
6. **Immortal Summit**: black-and-gold cosmic peak, eclipse ring, mirrored lake, embers (3.jpg).

## Assumptions
- Desktop-first visuals, with a lower-quality mode on phones (fewer particles, no postprocessing).
- English UI, with optional Chinese realm names as decoration.
- Public GitHub repo `Xianxia-Ascension` (🎮), with the wallpapers git-ignored.

## Files (new Vite project in `Xianxia/`)
- `src/data/db.ts`: Dexie schema (habits, logs, state) plus export/import.
- `src/logic/cultivation.ts`: pure functions for qi from logs, streak multiplier, decay, current realm, and thresholds.
- `src/logic/cultivation.test.ts`: Vitest tests for those rules.
- `src/store.ts`: zustand UI state (current view realm, breakthrough pending).
- `src/scene/World.tsx`: canvas, camera rig that rises between realms, cloud-lock layers.
- `src/scene/realms/*.tsx`: one component per realm, built from shared parts.
- `src/scene/parts/*.tsx`: Pillar, FloatingIsland, Pagoda, CloudSea, Waterfall, Particles (petals/embers/qi), Dragon (tube along a spline).
- `src/scene/shaders/painterly.ts`: toon + fog + edge-noise material.
- `src/scene/Breakthrough.tsx`: lightning, flash, and camera ascent sequence.
- `src/ui/HabitPanel.tsx`, `QiBar.tsx`, `HabitEditor.tsx`, `Settings.tsx` (backup/restore): a glassy overlay on the scene.
- `.gitignore` (includes `*.jpg` reference wallpapers), `AGENTS.md` (Verify: `pnpm test && pnpm tsc --noEmit`; Verify-full: `pnpm build`), README.

## Steps (two phases, each shippable)
**Phase 1: playable core**
1. Scaffold Vite + React + TS + R3F, AGENTS.md, gitignore. Check: dev server shows an empty canvas.
2. Write the cultivation logic and its tests. Check: Vitest passes for qi, streak, decay, realm and never-demote.
3. Add the Dexie DB, habit CRUD, daily check-off and backup/restore. Check: habits survive a reload, and export→import round-trips.
4. Build the world shell: stacked realms, rising camera, locked realms in cloud, and the painterly shader. Check: you can scroll between unlocked realms only.
5. Build realms 1–2 in full, and realms 3–6 as blocked-out placeholders. Add the breakthrough cinematic. Check: a debug "add qi" triggers the breakthrough from 1→2.

**Phase 2: the full ascent**
6. Build realms 3–6 in full (lake palace, pillars + dragon, floating isles, cosmic summit).
7. Add the PWA manifest/offline support, the phone quality mode, and ambient audio (optional, muted by default).
8. Polish: ui-checker-agent at desktop and phone widths, reviewer-agent on the diff, then deploy to Vercel.

## Outside check
- Logic: the Vitest suite passes. A simulated 180 days of 3 Major + 2 Minor daily habits reaches realm 6 within 170–200 days, and a 7-day gap never lowers the realm.
- Visual: ui-checker screenshots of each realm at 1440px and 390px, no console errors, about 50+ fps on desktop in Chrome's performance overlay.
- Real use: the user logs habits for 2 weeks and reaches the first breakthrough.
