# AGENTS.md

> Read by AI coding agents before working on this repo: the terse technical brief.
> Plain-language overview lives in `README.md`; plans, progress and deeper docs live in `context/`.
> After any meaningful change to this project, update this file, `context/PROGRESS_TRACKER.md`, and the "Project Overview" section of `README.md` to reflect the current state — do this proactively, without being asked.

## Overview
Ascension: a personal habit tracker whose progress drives a 3D Xianxia world. Habits earn qi, qi breaks through 6 cultivation realms, each realm is a procedural 3D scene stacked vertically. Solo app, no backend.

## Stack
Vite + React 19 + TypeScript · @react-three/fiber, @react-three/drei, @react-three/postprocessing (three.js) · zustand (UI state) · Dexie (IndexedDB) · Vitest · pnpm · deploy: Vercel.

## Commands
- Install: `pnpm install`
- Dev: `pnpm dev` (http://localhost:5173)
- Tests: `pnpm test`
- Typecheck: `pnpm typecheck`
- Build: `pnpm build` / preview: `pnpm preview`
- Verify: pnpm typecheck && pnpm test
- Verify-full: pnpm build

## Conventions
- All cultivation rules live in `src/logic/cultivation.ts` as pure functions; qi/realm are always **recomputed from logs** (never stored as totals). Change rules there + tests, nowhere else.
- Dates are local `YYYY-MM-DD` strings (`src/logic/dates.ts`); never compare `Date` objects across days.
- Each log stores the qi value at log time so editing a habit never rewrites history.
- 3D art is procedural only (geometry + shaders in code). No downloaded models/textures without asking.
- Realm palettes/fog come from `src/scene/realms/palettes.ts`; don't hard-code colours inside parts.
- Phone quality mode: check `useQuality()` before adding particles/postprocessing.
- Debug: `?debug` in the URL shows a panel to add qi / shift days.

## Boundaries
- `reference/` holds third-party wallpapers used only as mood guides. Gitignored; never import, ship or commit them.

## More
- `README.md` — plain-language overview.
- `context/BUILD_PLAN.md` — phased plan · `context/ARCHITECTURE.md` — data flow and rules · `context/UI_TOKENS.md` — palettes · `context/LIBRARY_DOCS.md` — R3F/Dexie usage notes · `context/PROGRESS_TRACKER.md` — status.
