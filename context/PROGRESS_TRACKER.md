# Progress Tracker

Where the project stands, so a new session can pick up without rediscovering it. Update "Current state",
"In progress" and "Next steps" after meaningful work, and add a dated line to the session log (newest
first). Collapse stale log entries into "Earlier history" instead of deleting them.

## Current state (2026-12-09)
v1.2 in the working tree, not yet committed (`npm test`: 19 Playwright tests incl. an unpacked-extension load, ~30 s).
- Folder library (root `.md` stories + `profile/` author pictures), single-file open, drag-and-drop, last folder restored.
- Home: cozy-cottage scene video behind a glass panel (open-book drop zone, Open Folder / Open Story pills) and three bare sample covers; navbar is separate frosted pills, logo only (no app name).
- Covers: one blueprint from the owner's chosen reference: gold-veined jewel marbling (GPU, 4 patterns by word count, 12 palettes, `MARBLE_VERSION` 2) with a gold Cinzel title, a third on a framed plate. Spines wrap the same paper with gilt-edged labels.
- 2D grid and 3D bookcase: hover pulls a book out and turns it; the books to its right step aside so the cover never overlaps them; pinned preview.
- Reader: opens on the shut front cover, which swings open onto the inside cover (author card) and title page; ends on a "The End" endpaper and the back cover (description on a plate). Two-page spread with 3D flip and drag-to-turn, light/dark pages, text size, contents, progress line, fullscreen, progress saved as `{block, frac}`.
- Book sounds (CC0, `sounds/`), toggle with S or the speaker button.
- Ambience: two included scenes in `ambience/` (default Cozy Country Cottage), optional own folder.

## In progress
- Waiting on the owner's feedback on the new covers and home screen; more cover designs to come after. Not committed or pushed; no remote yet.

## Next steps
- Owner to judge the covers and home in Chrome; then add more cover designs (the blueprint takes new paper recipes and title layouts).
- Owner to try it with real stories; check pagination on odd formatting.
- Known limit: progress is keyed by file name, so two different stories with the same file name share progress.
- Ideas: bookmarks/highlights, custom cover images, reading stats, compact phone preview.

## Session log
- 2026-12-09: Redesign from the owner's chosen Gemini mock-up: gold-veined marbled covers with gold Cinzel titles (framed plate on a third), Fraunces dropped for Inter in the interface, home over the cottage video with a glass panel and pill navbar, bookcase neighbours step aside for a pulled-out cover, reader starts on the front cover and ends on the back cover.
- 2026-12-09: Review fixes: drag released at either end no longer replays the flip; pointer captured on press; pages turn only from their own side; a folder scene waiting for permission is kept (Add Your Own Videos reconnects); lost WebGL context never caches a blank paper and failed covers retry; hover needs real mouse movement; S ignores key repeat; stronger cover title scrim. Ambience videos committed (owner OK).
- 2026-12-09: Feedback round: removed bookcase top faces and filler shelf; hover selects; marbled GPU covers (Stripe Press look) replace SVG art; thicker/thinner spines; book sounds; drag-to-turn pages; progress line instead of a scrubber; built-in ambience scenes; new icon. Cover cost cut from ~550 ms to ~21 ms (fewer ops, 2 samples, JPEG instead of WebP).
- 2026-12-09: Review fixes: indent classes baked in (page slices no longer depend on sibling selectors), per-block line height for split blocks, close-during-load cancels the open, drop ignored while reading, bookcase keys only on the bookcase, `~~~` is a scene break not a fence, phone layout overflow, empty shelves fill the bookcase. Git repo initialised.
- 2026-12-09: Initial build. Switched pagination from four full-story column strips (1 s+ per flip) to a hidden measuring flow + per-page slices.
