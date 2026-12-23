# AGENTS.md

Read by AI coding agents before working on this repo. Terse, project-specific rules and commands.
Plain-language overview: `README.md`. Progress and module map: `context/`.
After any meaningful change to this project, update this file, `context/PROGRESS_TRACKER.md`, and the "Project Overview" section of `README.md` to reflect the current state — do this proactively, without being asked.

## Project overview
Midnight Chronicles: a Chrome MV3 extension that turns a folder of stories (or one `.md` / `.txt` file)
into a library of generated book covers (2D grid or 3D bookcase with a pinned 3D preview) and a
page-turning two-page reader over a looping ambience video, which can also read the book aloud. Single user, offline except for one download of the voice model. Also published as a web page in
Archive Mountain's gallery (App Valley), where visitors use the demo library.

## Tech stack
- Vanilla HTML/CSS/JS, native ES modules in `src/`, no runtime dependencies, no bundler, no build step.
- Storage: `localStorage` (settings, `src/settings.js`), IndexedDB `midnight-chronicles` (folder handles, reading progress, parsed-story cache) via `src/db.js`.
- Browser APIs: File System Access (`showDirectoryPicker`, `showOpenFilePicker`), Web Animations, CSS multi-column (pagination), ResizeObserver, WebGL2 (marbled covers), Web Audio (book sounds), WebGPU or WASM (the voice), CSS Custom Highlight API (the sentence being read).
- Assets: `sounds/` (CC0 book sounds, see `sounds/CREDITS.md`), `ambience/` (two included scene videos, committed with the owner's OK), `icons/` (marbled paper + gold frame + gold full moon, drawn by `tools/make-icons.mjs`; `icons/source.png` is the previous art, kept for reference).
- `voice/`: vendored Kokoro voice worker and ONNX Runtime, built by `tools/make-voice.mjs` from `tools/voice-worker.js`. The model itself (326 MB fp32 for WebGPU, 92 MB q8 for WASM) comes from Hugging Face into the browser's cache, only after the user presses Download And Listen.
- Dev only: Node 22, `@playwright/test` 1.65.

## Commands
- Install: `npm install` (then `npx playwright install chromium` once)
- Serve: `npm run serve` → http://localhost:4180/
- Test: `npm test` (generates fixtures into `tests/fixtures/`, then Playwright; ~60 s)
- Verify: npm test
- Screenshots: `node tools/make-shots.mjs <outDir>` (needs `npm run serve`); speed check: `node tools/perf.mjs`
- Demo library: `node tools/make-demo.mjs` rewrites `demo/` (nine public-domain books and `library.json`, their precomputed details). Rerun it after changing `storyMeta` in `src/story.js`; a test checks they match.
- Icons: `npm run icons` (GPU marbled paper + gold frame + a gold full moon straight on the paper, no plate; each size drawn at its own size); fonts: `npm run fonts` (see `tools/copy-fonts.mjs`)
- Scratch dev scripts (gitignored) go in `tools/scratch/` so `@playwright/test` resolves, e.g. a marbling contact sheet.
- Voice files: `node tools/make-voice.mjs` (its header says what to install first); only to move to a newer voice library.
- Load in Chrome: chrome://extensions → Developer mode → Load unpacked → this folder. Shortcut Alt+M.

## Conventions & constraints
- No remote scripts/fonts/CDNs and no inline `<script>` (MV3 CSP). Fonts are vendored OFL woff2 in `fonts/`.
- Pagination (see `src/reader.js` header): the story is laid out once in the hidden `#measure` multicol flow; each visible page renders only its blocks, shifted by the measured offset and clipped after its last line. Never put the full story into visible pages: four 80k-word strips repaint on every turn (that was 1 s+ per flip).
- Keep the turning leaf laid out while idle (`visibility`, not `display:none`).
- Page turns bend (`turnAnimations` in `src/reader.js`): the leaf is cut into strips at `FOLDS` (outer strips are clones, removed on render) with per-fold rotation `CURL`; covers turn flat. Opacity on the leaf or a joint would flatten the 3D, so fades go on the faces.
- The library is dark only (owner removed the light library); only the reader pages have light/dark.
- Buttons get a ripple from one delegated listener (`initRipple` in `src/ui.js`, selector `RIPPLE`).
- Reading position is stored as `{ block, frac }`, never a page number, so text size / window size changes keep the place.
- Covers are one blueprint (owner's choice): gold-veined marbled paper + gold Cinzel title centred on a calm "title pool" (two plain, rimless drops of one ink laid last in every recipe; the second centre must sit inside the first or a sliver shows), a third on a framed plate. Papers are images, words are HTML on top; never bake text into a paper. Interface headings use Inter, never a serif display face (owner dislikes it).
- Navigation: the logo is Home (`views.showHome`), even with a library open; there are no open buttons in the navbar (owner's choice), only the Home drop zone.
- Spines (`spineHTML`): titles over 18 characters take two lines on books at least 44 px thick; author names over 11 characters become initials and a surname.
- Home without `showDirectoryPicker` (`#empty.demo-only`) hides the drop zone and makes the demo button gold.
- Bookcase hover: a book turns fully (rotateY -90deg) to face the room and slides back when the pointer leaves its shelf; the preview keeps the last hovered book.
- Reader text: paragraphs are spaced (margin), never first-line indented (owner's choice). A new book opens shut on its cover and waits; a started book opens at its saved place.
- Reader pages: 1 = front cover, 2 = inside cover, 3 = title page, 4.. = text, then inside back cover and back cover (see `src/reader.js` header). The first and last pages must stay the covers.
- Covers are deterministic: series by word count (`SERIES` in `src/covers.js`) picks the marbling pattern AND the colour family (`FAMILIES` in `src/marble.js`: short green, novelette blue, novella red, novel purple; owner wants colour by length); a hash of title|author picks the variant in the family and the recipe. Inks in a family stay close in value (no pastel blobs); ink texture comes from noise at the source point (`streak`), plus gold flecks.
- Title pool: full size in the reader ("l" papers), 0.86 in the gallery/shelf ("s"); the owner found it too big in the gallery. Titles set small linking words (the, in, at, of…) on their own smaller line (`titleHTML`).
- Grid cards show only length and progress (title and author are on the cover). Hover swings the cover open on its spine (rotateY) over a `.card-pages` page block, never a lift. No `content-visibility` on cards: it clipped the hover.
- Home sample books are bare (no titles) at their original overlapping positions (owner's choice); bare papers use art size "b", drawn with no title pool.
- Title plates (front and back cover) have scooped curved corners via CSS `corner-shape: scoop` plus a thin outer rule (`::before`) following the same curve, as in the chosen design. Changing palettes or recipes changes every existing cover; do it deliberately and bump `MARBLE_VERSION` so cached papers are redrawn.
- Marbling cost: keep a cover under ~30 ms on an integrated GPU (2 samples, JPEG, op counts ~100–130). Tests run Chromium with GPU flags (`playwright.config.mjs`); heavy recipes make the whole suite slow.
- Listening (`src/listen.js`): never add elements around the text to mark it; use `rangeIn` + the `voice` highlight, or the page layout changes. A passage's place is `{ block, start }`, counted in `readText()` of the block's element. Tests use `tests/fake-voice-worker.js` through `mc.tts.config`, never the real model.
- The orb (`src/orb.js`) reads loudness from the WAV, never through Web Audio: routing the `<audio>` elements into an AudioContext could silence the voice.
- Brown noise and the gradient start undimmed (owner's choice: true colours). Readability over them comes from the blur behind `.rbar` / `.rfoot`, so don't remove it. The gradient's colours, timing and grain are those of Midnight Passages.
- Don't switch the graphics voice to fp16 (163 MB): it is as fast but audibly distorted (30 dB of rumble, clipping). q8 on the processor ran at 0.1–0.25× reading speed on the owner's laptop while busy; fp32 on its graphics chip at 1.5–2.3×.
- Changing how sentences are split: bump `SPEECH_VERSION`, or old saved audio is mixed in.
- Shortcuts: library `/ v ← → ↑ ↓ Enter`; reader `← → Space PageUp/Down Home End t + - c f m a l , . Esc`; anywhere `s` (book sounds). Add new ones, don't remap.
- UI titles and labels use Title Case.
- Commits: gitmoji + conventional type (user's `gitmoji-commit` skill).

## Boundaries
- `demo/` is generated and public. Read any book you add for slurs and dated wording first, and keep Project Gutenberg's name and header out of it.
- `tests/fixtures/` is generated (`tools/make-fixtures.mjs`); don't hand-edit.
- `fonts/`, `voice/` and `icons/*.png` are vendored/generated binaries.
- The user's real stories are private; never copy them into the repo or screenshots. The two included scenes in `ambience/` were added by the owner and are fine to commit; screenshots still use a generated video.

## Where to look for more
- `README.md` — install, features, story format, shortcuts.
- `context/ARCHITECTURE.md` — module map and data flow.
- `context/PROGRESS_TRACKER.md` — current state, next steps and session log.
- `context/UI_TOKENS.md` — colours, fonts, page and cover design values.
- `design-references/` — the owner's design references: `chosen-design.jpeg` (the approved home and cover look), the other Gemini options, and before/after screenshots. The two `marbled-*-reference.png` files (third-party book covers) and the two `old-*.png` screenshots (real story titles) are gitignored and kept only locally.
