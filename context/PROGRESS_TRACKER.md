# Progress Tracker

> Running status of the project for AI coding sessions and the owner.
> Update "Current state", "In progress" and "Next steps" after every meaningful change, and add a dated
> entry to the session log (most recent first). Collapse stale entries into "Earlier history" rather than deleting.

## Current state
- Phase 1 done (not yet committed): Vite + React + R3F app runs with `pnpm dev`.
- Cultivation rules + 18 Vitest tests pass (qi replay, streaks, weekly caps, decay, never-demote, 170–200 day summit pacing).
- Dexie storage with habit add/edit/archive/delete, daily check-off, JSON backup/restore.
- 3D world: 6 stacked realms, palette-blended sky/fog, cloud bands, camera rig (↑/↓, wheel, rail), cultivator aura tied to progress.
- Realms 1 (Mortal Valley) and 2 (Qi Condensation) built in full; realms 3–6 blocked out in `src/scene/realms/UpperRealms.tsx`.
- Breakthrough cinematic (storm → lightning → flash → rise → title card) verified end to end (~9 s).
- Desktop ~50–57 fps in headless Chrome; no console errors (only R3F's THREE.Clock deprecation warning).

## In progress
- Nothing active.

## Next steps
- Phase 2: full scenes for realms 3–6 (lake palace, pillars + dragon, floating isles with waterfalls, summit: eclipse framing, mirrored peak, better gold water glints).
- Mortal Valley river glints read pale tan; push toward saturated gold.
- First paint on phone takes 8+ s in headless emulation: profile geometry generation / shader compile, consider spreading realm builds across frames.
- PWA (manifest + offline), ambient audio (muted by default), deploy to Vercel, README screenshot.

## Session log
### 2026-11-14
- Built phase 1. ui-checker passes found and fixed: pale water, black cloud band under the summit, debug "Next realm" under-filling qi, low-contrast labels, mobile overlaps. Reviewer found and fixed: seenRealm could drop (replaying cinematics), petals turning white after a quality switch, archiving rewriting past streaks (added `archivedAt`), GPU leaks on realm unmount.
- Planned with /idea-quasar. Decisions: journey = your progress (higher realms locked in cloud); procedural stylized 3D (reference wallpapers are mood guides only, gitignored in `reference/`); local IndexedDB + JSON backup, no login; 6 realms, Minor 5 / Major 15 qi, streak bonus up to ×1.5, ~6 months to summit, decay never demotes.
