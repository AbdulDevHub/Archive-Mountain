# Progress Tracker

Where the project stands, so a new session can pick up without rediscovering it. Update "Current state",
"In progress" and "Next steps" after meaningful work, and add a dated line to the session log (newest
first). Collapse stale log entries into "Earlier history" instead of deleting them.

## Current state (2026-12-09)
v1.1 committed (`npm test`: 18 Playwright tests incl. an unpacked-extension load, ~20–30 s).
- Folder library (root `.md` stories + `profile/` author pictures), single-file open, drag-and-drop, last folder restored.
- Marbled covers drawn on the GPU (WebGL2), 4 papers by word count, 12 palettes, cached in IndexedDB; spines sized by length (leather or marbled).
- 2D grid and 3D bookcase: hover pulls a book out and turns it to show its cover; pinned preview; no filler shelves.
- Reader: cover opening, marbled endpaper with author card, title page, two-page spread with 3D flip and drag-to-turn, light/dark pages, text size, contents, thin progress line with chapter ticks, fullscreen, progress saved as `{block, frac}`.
- Book sounds (CC0, `sounds/`), toggle with S or the speaker button.
- Ambience: two included scenes in `ambience/` (default Cozy Country Cottage), optional own folder.
- New icon from the owner's art (`icons/source.png`).

## In progress
- Nothing. The owner will send more corrections in a new session. Not pushed; no remote yet.

## Next steps
- Owner to try it with real stories; check pagination on odd formatting.
- Known limit: progress is keyed by file name, so two different stories with the same file name share progress.
- Ideas: bookmarks/highlights, custom cover images, reading stats, compact phone preview.

## Session log
- 2026-12-09: Review fixes: drag released at either end no longer replays the flip; pointer captured on press; pages turn only from their own side; a folder scene waiting for permission is kept (Add Your Own Videos reconnects); lost WebGL context never caches a blank paper and failed covers retry; hover needs real mouse movement; S ignores key repeat; stronger cover title scrim. Ambience videos committed (owner OK).
- 2026-12-09: Feedback round: removed bookcase top faces and filler shelf; hover selects; marbled GPU covers (Stripe Press look) replace SVG art; thicker/thinner spines; book sounds; drag-to-turn pages; progress line instead of a scrubber; built-in ambience scenes; new icon. Cover cost cut from ~550 ms to ~21 ms (fewer ops, 2 samples, JPEG instead of WebP).
- 2026-12-09: Review fixes: indent classes baked in (page slices no longer depend on sibling selectors), per-block line height for split blocks, close-during-load cancels the open, drop ignored while reading, bookcase keys only on the bookcase, `~~~` is a scene break not a fence, phone layout overflow, empty shelves fill the bookcase. Git repo initialised.
- 2026-12-09: Initial build. Switched pagination from four full-story column strips (1 s+ per flip) to a hidden measuring flow + per-page slices.
