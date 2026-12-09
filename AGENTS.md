# AGENTS.md

Read by AI coding agents before working on this repo. Terse, project-specific rules and commands.
Plain-language overview: `README.md`. Progress and module map: `context/`.
After any meaningful change to this project, update this file, `context/PROGRESS_TRACKER.md`, and the "Project Overview" section of `README.md` to reflect the current state — do this proactively, without being asked.

## Project overview
Midnight Chronicles: a Chrome MV3 extension that turns a folder of markdown stories (or one `.md` file)
into a library of generated book covers (2D grid or 3D bookcase with a pinned 3D preview) and a
page-turning two-page reader over a looping ambience video. Single user, fully offline.

## Tech stack
- Vanilla HTML/CSS/JS, native ES modules in `src/`, no runtime dependencies, no bundler, no build step.
- Storage: `localStorage` (settings, `src/settings.js`), IndexedDB `midnight-chronicles` (folder handles, reading progress, parsed-story cache) via `src/db.js`.
- Browser APIs: File System Access (`showDirectoryPicker`, `showOpenFilePicker`), Web Animations, CSS multi-column (pagination), ResizeObserver.
- Dev only: Node 22, `@playwright/test` 1.65.

## Commands
- Install: `npm install` (then `npx playwright install chromium` once)
- Serve: `npm run serve` → http://localhost:4180/
- Test: `npm test` (generates fixtures into `tests/fixtures/`, then Playwright; ~15 s)
- Verify: npm test
- Screenshots: `node tools/make-shots.mjs <outDir>` (needs `npm run serve`); speed check: `node tools/perf.mjs`
- Icons: `npm run icons` (renders `icons/icon.svg`); fonts: `npm run fonts` (see `tools/copy-fonts.mjs`)
- Load in Chrome: chrome://extensions → Developer mode → Load unpacked → this folder. Shortcut Alt+M.

## Conventions & constraints
- No remote scripts/fonts/CDNs and no inline `<script>` (MV3 CSP). Fonts are vendored OFL woff2 in `fonts/`.
- Pagination (see `src/reader.js` header): the story is laid out once in the hidden `#measure` multicol flow; each visible page renders only its blocks, shifted by the measured offset and clipped after its last line. Never put the full story into visible pages: four 80k-word strips repaint on every turn (that was 1 s+ per flip).
- Keep the turning leaf laid out while idle (`visibility`, not `display:none`).
- Reading position is stored as `{ block, frac }`, never a page number, so text size / window size changes keep the place.
- Covers are deterministic: series by word count (`SERIES` in `src/covers.js`), colourway + art seeded by a hash of title|author. Changing colourways or art changes every existing cover; do it deliberately.
- Shortcuts: library `/ v ← → ↑ ↓ Enter`; reader `← → Space PageUp/Down Home End t + - c f m a Esc`. Add new ones, don't remap.
- UI titles and labels use Title Case.
- Commits: gitmoji + conventional type (user's `gitmoji-commit` skill).

## Boundaries
- `tests/fixtures/` is generated (`tools/make-fixtures.mjs`); don't hand-edit.
- `fonts/` and `icons/*.png` are vendored/generated binaries.
- The user's real stories and ambience videos are private; never copy them into the repo or screenshots.

## Where to look for more
- `README.md` — install, features, story format, shortcuts.
- `context/ARCHITECTURE.md` — module map and data flow.
- `context/PROGRESS_TRACKER.md` — current state, next steps and session log.
- `context/UI_TOKENS.md` — colours, fonts, page and cover design values.
