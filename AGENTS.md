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
- Browser APIs: File System Access (`showDirectoryPicker`, `showOpenFilePicker`), Web Animations, CSS multi-column (pagination), ResizeObserver, WebGL2 (marbled covers), Web Audio (book sounds).
- Assets: `sounds/` (CC0 book sounds, see `sounds/CREDITS.md`), `ambience/` (two included scene videos, committed with the owner's OK), `icons/` (cover-style icon drawn by `tools/make-icons.mjs`; `icons/source.png` is the previous art, kept for reference).
- Dev only: Node 22, `@playwright/test` 1.65.

## Commands
- Install: `npm install` (then `npx playwright install chromium` once)
- Serve: `npm run serve` → http://localhost:4180/
- Test: `npm test` (generates fixtures into `tests/fixtures/`, then Playwright; ~15 s)
- Verify: npm test
- Screenshots: `node tools/make-shots.mjs <outDir>` (needs `npm run serve`); speed check: `node tools/perf.mjs`
- Icons: `npm run icons` (draws the cover-style icon: GPU marbled paper + gold frame + crescent-and-book emblem, each size drawn at its own size); fonts: `npm run fonts` (see `tools/copy-fonts.mjs`)
- Scratch dev scripts (gitignored) go in `tools/scratch/` so `@playwright/test` resolves, e.g. a marbling contact sheet.
- Load in Chrome: chrome://extensions → Developer mode → Load unpacked → this folder. Shortcut Alt+M.

## Conventions & constraints
- No remote scripts/fonts/CDNs and no inline `<script>` (MV3 CSP). Fonts are vendored OFL woff2 in `fonts/`.
- Pagination (see `src/reader.js` header): the story is laid out once in the hidden `#measure` multicol flow; each visible page renders only its blocks, shifted by the measured offset and clipped after its last line. Never put the full story into visible pages: four 80k-word strips repaint on every turn (that was 1 s+ per flip).
- Keep the turning leaf laid out while idle (`visibility`, not `display:none`).
- Reading position is stored as `{ block, frac }`, never a page number, so text size / window size changes keep the place.
- Covers are one blueprint (owner's choice): gold-veined marbled paper + gold Cinzel title centred, a third on a framed plate. Papers are images, words are HTML on top; never bake text into a paper. Interface headings use Inter, never a serif display face (owner dislikes it).
- Navigation: the logo is Home (`views.showHome`), even with a library open; there are no open buttons in the navbar (owner's choice), only the Home drop zone.
- Bookcase hover: a book turns fully (rotateY -90deg) to face the room and slides back when the pointer leaves its shelf; the preview keeps the last hovered book.
- Reader text: paragraphs are spaced (margin), never first-line indented (owner's choice). A new book opens shut on its cover and waits; a started book opens at its saved place.
- Reader pages: 1 = front cover, 2 = inside cover, 3 = title page, 4.. = text, then inside back cover and back cover (see `src/reader.js` header). The first and last pages must stay the covers.
- Covers are deterministic: series by word count (`SERIES` in `src/covers.js`) picks the marbling pattern; palette + recipe are seeded by a hash of title|author (`src/marble.js`). Changing palettes or recipes changes every existing cover; do it deliberately and bump `MARBLE_VERSION` so cached papers are redrawn.
- Marbling cost: keep a cover under ~30 ms on an integrated GPU (2 samples, JPEG, op counts ~100–130). Tests run Chromium with GPU flags (`playwright.config.mjs`); heavy recipes make the whole suite slow.
- Shortcuts: library `/ v ← → ↑ ↓ Enter`; reader `← → Space PageUp/Down Home End t + - c f m a Esc`; anywhere `s` (book sounds). Add new ones, don't remap.
- UI titles and labels use Title Case.
- Commits: gitmoji + conventional type (user's `gitmoji-commit` skill).

## Boundaries
- `tests/fixtures/` is generated (`tools/make-fixtures.mjs`); don't hand-edit.
- `fonts/` and `icons/*.png` are vendored/generated binaries.
- The user's real stories are private; never copy them into the repo or screenshots. The two included scenes in `ambience/` were added by the owner and are fine to commit; screenshots still use a generated video.

## Where to look for more
- `README.md` — install, features, story format, shortcuts.
- `context/ARCHITECTURE.md` — module map and data flow.
- `context/PROGRESS_TRACKER.md` — current state, next steps and session log.
- `context/UI_TOKENS.md` — colours, fonts, page and cover design values.
- `design-references/` — the owner's design references: `chosen-design.jpeg` (the approved home and cover look), the other Gemini options, and before/after screenshots. The two `marbled-*-reference.png` files (third-party book covers) and the two `old-*.png` screenshots (real story titles) are gitignored and kept only locally.
