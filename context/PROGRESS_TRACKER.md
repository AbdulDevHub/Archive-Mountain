# Progress Tracker

Where the project stands, so a new session can pick up without rediscovering it. Update "Current state",
"In progress" and "Next steps" after meaningful work, and add a dated line to the session log (newest
first). Collapse stale log entries into "Earlier history" instead of deleting them.

## Current state (2026-12-09)
v1.0.0 built and tested (`npm test`: 14 Playwright tests incl. an unpacked-extension load).
- Folder library (root `.md` stories + `profile/` author pictures), single-file open, drag-and-drop, last folder restored.
- Generated covers in 4 word-count series; spines sized by length.
- 2D grid and 3D bookcase (empty shelves fill the window) with pinned, draggable 3D preview; sort by name / last read / word count; search.
- Reader: cover-opening animation, inside cover with author picture, title page, two-page spread with 3D page flip (single page under 900 px), chapter openers with taglines, light/dark pages, text size, contents, scrubber, fullscreen, progress saved and resumed (`{block, frac}`).
- Ambience: folder picked once, video + sound behind the book, picker, volume, mute, dim; resumes each video's time.
- Measured (headless Chromium, 80k-word fixture): open ≈ 0.8 s (hidden behind the cover animation), page turn ≈ 10 ms, text-size relayout ≈ 0.7 s.

## In progress
- Nothing. Not yet tried by the user with their real stories or their real ambience videos (two large .webm files).

## Next steps
- User will review in a new session and request improvements.
- Check pagination on the user's real stories (no frontmatter, no chapters, odd formatting).
- Known limit: progress is keyed by file name, so two different stories with the same file name share progress.
- Ideas: bookmarks/highlights, custom cover images (e.g. `covers/<story>.jpg`), per-book reading stats; phone preview takes most of the first screen (could be more compact).

## Session log
- 2026-12-09: Review fixes: indent classes baked in (page slices no longer depend on sibling selectors), per-block line height for split blocks, close-during-load cancels the open, drop ignored while reading, bookcase keys only on the bookcase, `~~~` is a scene break not a fence, phone layout overflow, empty shelves fill the bookcase. Git repo initialised.
- 2026-12-09: Initial build. Switched pagination from four full-story column strips (1 s+ per flip) to a hidden measuring flow + per-page slices.
