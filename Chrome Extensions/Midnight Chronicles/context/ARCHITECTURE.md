# Architecture

Module map, reader data flow and storage layout for Midnight Chronicles. Read this before moving code
between modules or touching pagination. Update it when a module's role, the pagination approach or a
storage key changes.

## Modules (`src/`)
| Module | Role |
| --- | --- |
| `main.js` | Entry: wires buttons, keyboard, drag-and-drop, restores the last folder; exposes `window.mc` for tests. |
| `library.js` | Sources: folder/file pickers, persisted handle + permission, reads `*.md` at the folder root, `profile/` (or `profiles/`, `author(s)/`) pictures matched to authors by normalized name, parsed-meta cache keyed by `size|lastModified`, progress store. `openDemo()` opens `demo/` from `library.json` and fetches a book's text only when it is read; ids start with `demo/`. |
| `story.js` | Frontmatter (`title`, `author`, `description`, `>`/`|` blocks), chapter detection (lowest heading level; a lone leading `#` is the title), `## Chapter 1 - Name` split, `###` right after a chapter = tagline, small prose markdown renderer, word counts. |
| `covers.js` | Series by word count (Short Story < 7.5k, Novelette < 17.5k, Novella < 40k, Novel) → marbling pattern; FNV-1a hash of title|author (or `story.seed`) → palette + recipe seed; one cover blueprint (paper image + gold title HTML on top, `plate` variant, `bare` for no words) and spine markup; title size; spine thickness from word count. `watchArt()` fills `[data-art]` elements (img src or `--art` var) as they near the viewport, through a one-at-a-time render queue (reader-sized "l" papers jump ahead) and the IndexedDB `covers` cache. |
| `marble.js` | GPU paper marbling (Jaffer's mathematical marbling): recipes of drop / rake / wave / swirl ops, inverted per pixel in a WebGL2 shader; gold veins from gold drops under each colour drop, shaded as metal leaf; 12 jewel palettes; JPEG output. Software GL renders smaller with 1 sample. |
| `sfx.js` | Web Audio book sounds (`sounds/*.wav`): context starts on the first pointer/key, random variant, ±7% pitch, per-sound throttle. |
| `libraryView.js` | Sorting (name / last read / word count, asc-desc), search, 2D grid, bookcase (JS-packed shelves with room kept for one pulled-out cover, hover selects after 70 ms, the selected spine pulls out with its cover face and the books to its right slide over by `--push`), home screen (scene video play/pause, three bare sample covers), pinned 3D preview with drag-to-rotate, bookcase keyboard nav. |
| `reader.js` | Book build, layout sizes, hidden-flow measuring, page slices, page-flip (WAAPI on the leaf; `manual` mode drives `currentTime` from the pointer for drag-to-turn), front/back cover states (`closedAt`, `closedMotion`: the shut book slides to centre, the boards fade), cover-opening animation, progress line with chapter ticks, progress saving, contents, reader keys. |
| `listen.js` | Listening: makes passages ahead (10 min), plays them on two alternating `<audio>` elements, keeps the book on the voice's page (`along` is false while the reader looks elsewhere), highlights, controls and voice panel, media keys. Hooks into the reader through `reader.setVoice(voiceHooks)`. |
| `orb.js` | The voice orb: a WebGL2 shader on a small canvas, driven by the loudness of three bands measured from the passage's WAV and looked up by playing time. Draws only while listening. |
| `speech.js` | Splits blocks into passages `{ block, start, end, text, pause }`; `readText` / `rangeIn` turn those positions back into DOM ranges. |
| `tts.js` | Starts the voice worker, download state, `speak(text, voice)`; `config` lets tests swap the worker. The worker is stopped 2 min after listening ends to free about 1 GB. |
| `clips.js` | Saved audio in its own database, silence trimming, WAV encoding. |
| `plainText.js` | `.txt` stories → metadata + markdown; reads UTF-16 files. |
| `ambience.js` | Scenes: built-in (`builtin:<id>`, files in `ambience/`, or the CSS gradient `#ambGradient`), the user's folder (`file:<name>`, only if permission is already granted) or `none`; play/pause, volume/mute/dim, per-scene resume time and dimming (`settings.dims`, else the scene's own `dim`, else `settings.dim`). |
| `db.js`, `settings.js`, `ui.js` | IndexedDB wrapper, localStorage settings, DOM helpers. |

## Reader data flow
1. `openReader(story)` reads the file, `parseStory()` → blocks (`{kind, html, words}`) + chapters.
2. `layout()` sets page size CSS vars on `#reader` (spread ≥ 900 px wide, else single page).
3. Fonts load, then all block HTML goes into `#measure` (hidden multicol, one column = one page).
4. `measure()` reads each block's fragments → `colInfo[col] = { start, end, offset, top, bottom }`. Split paragraphs: lines per column are counted from Range rects, because a continuing fragment's box is stretched to the column bottom.
5. Visible pages (`pg-l`, `pg-r`, leaf `face-front`/`face-back`) render `blockHtml[start..end]`, `translateY(top - offset)`, clipped at `bottom`.
6. Global page index: 0 nothing (left of the shut book), 1 front cover, 2 inside cover (author picture), 3 title page, 4.. text columns (`TEXT0`), then `R.endAt` inside back cover ("The End") and `R.endAt + 1` back cover. Spread k = pages 2k, 2k+1 (so the cover shows alone on the right, the back cover alone on the left); in a spread `R.endAt` is always a right-hand page. A single page starts at 1.

## Listening data flow
1. `toggleListening()` → `begin()`: `passagesOf(book.blocks)`, then `read(startingPassage())` and `makeAhead(run)` side by side.
2. `makeAhead` fills `N.clips` from the saved audio or the worker, one passage at a time, starting at the one being read. A new voice, engine or book starts a new `run`, which ends the old loop.
3. `read(i)` asks `reader.spotOf()` where the passage is (measured in the hidden flow), shows that page if the reader is following, highlights it, waits for its clip and plays it. A passage that runs over the page turns the page partway (`spot.share`).
4. The reader calls `voice.rendered()` after every page change and `voice.relaid()` after a new layout.

## Storage
- `localStorage["mc.settings"]`: view, sort, page theme, font size, ambience choice/volume/dim/dims/times.
- IndexedDB `midnight-chronicles-audio`: `clips` (`{key, blob, dur, size, at}`, key = voice, `SPEECH_VERSION`, pause and a hash of the text; capped at 1 GB). Separate from the library's database so no version upgrade can block on another tab.
- Cache `transformers-cache`: the voice model.
- IndexedDB `midnight-chronicles` (v2): `kv` (`libraryRoot`, `ambienceRoot` handles), `progress` (`{id, block, frac, pct, lastRead, finished, listen: {block, start}}` by file name), `meta` (parsed metadata cache), `covers` (marbled JPEG Blobs keyed `version|seed|pattern|size|quality`).
