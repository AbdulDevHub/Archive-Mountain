# UI Tokens

Design values used across the library, covers and reader, so new UI matches the existing look. The
source of truth is the CSS; keep this list in step when a token changes. Titles and labels use Title Case.

## Fonts (vendored in `fonts/`, OFL)
- UI: Inter (`--font-ui`) · Display / covers / titles: Fraunces (`--font-display`) · Reading: Literata (`--font-read`), default 18 px, range 14–26, line-height 1.62, justified with hyphenation.

## Library (`styles/base.css`, `html[data-theme]`)
| Token | Dark (default) | Light |
| --- | --- | --- |
| `--bg` | #0b0d17 | #f3eee4 |
| `--surface` / `--surface-2` | #151829 / #1d2135 | #fffdf8 / #ebe4d6 |
| `--line` | #2a2f48 | #d9d0bf |
| `--text` / `--muted` | #ece7dc / #9a9fb6 | #1e1b18 / #6d655a |
| `--accent` | #e3b66b (gold) | #9a5b25 |
| `--wood` / `--wood-2` / `--wood-edge` | #2a1d14 / #3b2a1d / #5a4030 | #8a6141 / #a77a55 / #c79a70 |
Radius 10–12 px for controls; easing `--ease-out: cubic-bezier(.2,.8,.2,1)`.

## Reader pages (`styles/reader.css`, `#reader[data-page]`)
| Token | Light | Dark |
| --- | --- | --- |
| `--paper` | #f6f0e2 | #1c1c21 |
| `--ink` / `--ink-soft` | #2a2520 / #8a7f70 | #d9d2c4 / #7f786c |
| `--ink-accent` (drop caps, chapter labels) | #8c4a24 | #d7a866 |
Page aspect ≈ 0.64–0.68 (w/h); spread from 900 px wide; page flip 760 ms; cover opening 1.9 s.

## Covers (`src/covers.js`, `src/marble.js`, `styles/covers.css`)
- Stripe Press–style marbled papers: 12 palettes `[dark base, ink1, ink2, light, accent]`; per-cover vars `--base --paper --ink --accent --leather --gilt(#d9b66e) --title`.
- Series → paper: Short Story = suminagashi rings on light paper (italic title), Novelette = stone, Novella = nonpareil/chevron, Novel = bouquet/curl.
- Type: Fraunces 500 at 7.6cqw, title bottom-left, author bottom-right; cream seal square top-right with a crescent.
- Papers render at 380×570 (shelf, grid, preview) and 760×1140 (reader cover and endpaper).
- Spine width `round(14 + 82·t^0.6)` px (t = words 1k→80k), height 78–100% by series; 36% marbled spines, the rest leather with gilt rules.
- Progress line: 1 px hairline, gold fill with glow, chapter ticks.
