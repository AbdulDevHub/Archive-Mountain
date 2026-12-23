# Progress Tracker

Where the project stands, so a new session can pick up without rediscovering it. Update "Current state",
"In progress" and "Next steps" after meaningful work, and add a dated line to the session log (newest
first). Collapse stale log entries into "Earlier history" instead of deleting them.

## Current state (2026-12-23)
v1.5 on the branch `chronicles-listen`, waiting for the owner to try it; v1.3 is on `main` (`npm test`: 28 Playwright tests incl. an unpacked-extension load, ~25 s). Lives in the Archive Mountain repo and is published as a page in its gallery.
- Folder library (root `.md` stories + `profile/` author pictures), single-file open, drag-and-drop, last folder restored.
- Home: cozy-cottage scene video behind a glass panel (open-book drop zone with an "or Browse Folders" chip and an "open a single story" link, Back To Library button when one is open) and three bare sample covers. Navbar: logo (goes Home), search, then sort, view and sounds on the right (library is dark only; the light library was removed); no open buttons. The cottage keeps playing, lightly blurred, behind the library.
- Demo library: nine public-domain books behind a Home button (`demo/`, built by `tools/make-demo.mjs`). Browsers without folder access show only the demo.
- Icon: sapphire marbling, thin gold frame and a gold full moon straight on the paper, drawn by `tools/make-icons.mjs` for tab, toolbar and navbar.
- Styled gold scrollbars and Chrome customizable-select drop-downs (`appearance: base-select`). Sideways wheel scrolls the library vertically (as in Lumen Gallery) and turns pages in the reader.
- Covers: one blueprint from the owner's chosen reference: gold-veined jewel marbling (GPU, 4 patterns by word count, 12 palettes, `MARBLE_VERSION` 7, colour family by series) with a gold Cinzel title (small linking words on their own line) on a calm ink pool (smaller in the gallery), a third on a framed plate. Spines wrap the same paper with gilt-edged labels.
- 2D grid and 3D bookcase: hover pulls a book out and turns it fully to face the room, sliding back when the pointer leaves the shelf; the books to its right step aside; pinned preview. The last shelf board rests on the frame (no gap row).
- Reader: a new book opens shut on its front cover and waits for a turn (started books open at their place); then the inside cover (author card) and title page; paragraphs spaced, not indented; ends on a "The End" endpaper and the back cover (description on a plate). Two-page spread with a bending 3D page turn (lifting edge, per-strip shading, cast shadow; covers flat) and drag-to-turn, light/dark pages, text size, contents, progress line, fullscreen, progress saved as `{block, frac}`.
- Ripple on every button (`initRipple`).
- Book sounds (CC0, `sounds/`), toggle with S or the speaker button.
- Listening: the Midnight Passages voices read the book aloud, the sentence is highlighted, pages turn by themselves (`src/listen.js`), and a small orb in the corner moves with the voice (`src/orb.js`). `.txt` stories open too.
- Ambience: two included videos in `ambience/` (default Cozy Country Cottage) and the Flowing Gradient from Midnight Passages, optional own folder. Each scene keeps its own dimming.

## In progress
- Waiting on the owner's feedback on the fifth round (curved plate corners, grid covers open on hover, bare home samples restored).

## Next steps
- Once the owner has tried listening: delete `Websites/Midnight Passages`, take it out of `build.sh`, `Gallery/projects.json` and the docs (the owner agreed on 2026-12-23).
- Owner to judge the covers and home in Chrome; then add more cover designs (the blueprint takes new paper recipes and title layouts).
- Owner to try it with real stories; check pagination on odd formatting (paragraphs now spaced, not indented).
- Known limit: progress is keyed by file name, so two different stories with the same file name share progress.
- Ideas: bookmarks/highlights, custom cover images, reading stats, compact phone preview.

## Session log
- 2026-12-23: Owner tried listening and asked for four things: the Midnight Passages gradient as a scene; a small orb that moves with the voice; the brown noise in its true light brown (the dimming and blur had muted it, so it and the gradient start with none, and the bars soften the scene behind them instead); and the top voices marked with what they are good at. All 28 voices stay: each is a small separate file fetched on first use.
- 2026-12-23: Listening added from Midnight Passages (its waveform screen and audio-file import were left out, as agreed). The owner wants the same voices and engines it had; the graphics chip is the default where there is one, because the processor can't keep up. `.txt` stories.
- 2026-12-22: Demo library and Home button; demo-only Home for browsers without folder access; phone layout of the drop zone fixed; spine titles wrap or shrink and author names shorten instead of being cut off; screenshots refreshed.
- 2026-12-10: Round 5: home sample books back to bare and overlapping (bare papers skip the title pool, art size "b"); scooped plate corners (corner-shape) on front and back covers; grid hover now swings the cover open over a page block instead of lifting.
- 2026-12-10: Owner feedback round 4: full-moon icon; colour family by series (green/blue/red/purple, variant by hash); ink streak texture and gold flecks; fewer, bolder veins; lighter title type with small linking-word lines; title pool smaller in the gallery; grid cards drop title/author, page block on the right only, hover no longer clipped; home sample books titled like the chosen design.
- 2026-12-10: Owner feedback round: bending page turn (strips at fold lines, edge leads then trails, per-strip light, cast shadow, flat covers, slower easing); icon is marble + gold book with no plate; covers get a calm title pool (`MARBLE_VERSION` 3); button ripple; light library removed (reader light/dark pages kept). Screenshots refreshed.
- 2026-12-09: Owner feedback round: cover-style icon; Home via the logo with a mock-up style browse chip, navbar open buttons and folder pill removed, sort/view moved right; bookcase books turn fully and slide back on leaving the shelf; no gap row under the last shelf; new books wait on the cover; spaced, unindented paragraphs; sideways wheel; gold scrollbars; styled drop-downs; cottage scene behind the library.
- 2026-12-09: Redesign from the owner's chosen Gemini mock-up: gold-veined marbled covers with gold Cinzel titles (framed plate on a third), Fraunces dropped for Inter in the interface, home over the cottage video with a glass panel and pill navbar, bookcase neighbours step aside for a pulled-out cover, reader starts on the front cover and ends on the back cover.
- 2026-12-09: Review fixes: drag released at either end no longer replays the flip; pointer captured on press; pages turn only from their own side; a folder scene waiting for permission is kept (Add Your Own Videos reconnects); lost WebGL context never caches a blank paper and failed covers retry; hover needs real mouse movement; S ignores key repeat; stronger cover title scrim. Ambience videos committed (owner OK).
- 2026-12-09: Feedback round: removed bookcase top faces and filler shelf; hover selects; marbled GPU covers (Stripe Press look) replace SVG art; thicker/thinner spines; book sounds; drag-to-turn pages; progress line instead of a scrubber; built-in ambience scenes; new icon. Cover cost cut from ~550 ms to ~21 ms (fewer ops, 2 samples, JPEG instead of WebP).
- 2026-12-09: Review fixes: indent classes baked in (page slices no longer depend on sibling selectors), per-block line height for split blocks, close-during-load cancels the open, drop ignored while reading, bookcase keys only on the bookcase, `~~~` is a scene break not a fence, phone layout overflow, empty shelves fill the bookcase. Git repo initialised.
- 2026-12-09: Initial build. Switched pagination from four full-story column strips (1 s+ per flip) to a hidden measuring flow + per-page slices.
