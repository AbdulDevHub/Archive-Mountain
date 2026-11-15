# AGENTS.md

> Read by AI coding agents before working on this repo: the terse technical brief.
> Plain-language overview lives in `README.md`; plans, progress and deeper docs live in `context/`.
> After any meaningful change to this project, update this file, `context/PROGRESS_TRACKER.md`, and the "Project Overview" section of `README.md` to reflect the current state — do this proactively, without being asked.

## Overview
Ascension: a touch-typing trainer (TypingClub-style) set in a 3D Xianxia world. 6 realms = 6 key groups; lessons earn stars and qi; a Tribulation test per realm triggers a breakthrough to the next 3D realm. Per-key stats drive a heatmap ("meridian map") and adaptive Meditation drills. Solo app, no backend.

## Stack
Vite + React 19 + TypeScript · @react-three/fiber, @react-three/drei, @react-three/postprocessing (three.js) · zustand (UI state) · Dexie (IndexedDB) · Vitest · pnpm · deploy: Vercel.

## Commands
- Install: `pnpm install`
- Dev: `pnpm dev` (http://localhost:5173) · built preview: `pnpm build && pnpm preview` (http://localhost:4173, lighter on memory)
- Tests: `pnpm test` · Typecheck: `pnpm typecheck` · Build: `pnpm build`
- Verify: pnpm typecheck && pnpm test
- Verify-full: pnpm build
- Home: this folder is `Websites/Xianxia Ascension` inside the Archive Mountain monorepo (git subtree). Its `build.sh` sets `BASE_PATH` for the subfolder deploy; keep asset URLs relative to `import.meta.env.BASE_URL` or Vite-managed. Commits there use the scope `(Xianxia Ascension)`.

## Conventions
- Course rules are pure functions in `src/logic/` (curriculum, typing engine, scoring, textgen, stats, progress); change rules there + tests, nowhere else. Realm/qi/streak are always derived from stored lesson records and sessions.
- Generated and lore text must only use the lesson's `allowed` characters; `textgen.test.ts` and the lore test enforce it. Lore in `src/content/lore.ts` is original writing: straight quotes and plain hyphens only.
- `src/content/words.ts` is hand-compiled (no third-party word list); keep it that way unless a list's licence is checked.
- Dates are local `YYYY-MM-DD` strings (`src/logic/dates.ts`).
- Typing input is a window `keydown` listener in `TypingCard`; it calls `useUI.spark()` / `flicker()` so the 3D cultivator reacts.
- 3D art is procedural only (geometry + shaders in code). No downloaded models/textures without asking.
- Human figures stay abstract and low-detail (no face, no realistic anatomy), for the owner's Islamic reasons; make the cultivator read through silhouette, light and aura. Stylised creatures are approved (the Golden Core dragon, cranes); keep them low-poly and simple.
- Realm palettes/fog come from `src/scene/realms/palettes.ts`; check `useQuality()` before adding particles/postprocessing.
- Realm layout and travel: `src/scene/layout.ts` (ground realms forward, sky realms up; `cameraState.travel` is the camera's fractional realm index). Keep the camera's glide path (x near 0, low) clear of scenery in the valley, gorge and passes.
- Sound: procedural Web Audio in `src/audio/` (no audio files without asking); per-realm ambience recipes in `recipes.ts`, effects in `engine.ts`, event wiring in `SoundDirector.tsx`. No music.
- Realm scenes: one file per realm in `src/scene/realms/` (spot exported as `<realm>Spot`), built from reusable parts in `src/scene/parts/` (`Instances` for many static boxes in one draw call, `CloudSea`, `FloatingIsland`, `Dragon`, `Cranes`, `Gate`, `ArchBridge`, `Chain`, `Boat`, `LotusField`). The cultivator only appears in the realm you have reached.
- Debug: `?debug` in the URL shows Pass lesson / Pass Tribulation / Ascend / Replay breakthrough / Replay ascension / Peek all / Reset all, and exposes `window.__rig` (camera travel) and `window.__sound`.
- Cinematics (breakthrough, ascension) are driven by timelines in `src/store.ts`; scene parts read them per frame via `activeStorm()` / `ascensionPhase()`.

## Boundaries
- `reference/` holds third-party wallpapers used only as mood guides. Gitignored; never import, ship or commit them.

## More
- `README.md` — plain-language overview.
- `context/BUILD_PLAN.md` — current plan · `context/ARCHITECTURE.md` — data flow and rules · `context/UI_TOKENS.md` — palettes · `context/LIBRARY_DOCS.md` — R3F/Dexie notes · `context/PROGRESS_TRACKER.md` — status.
