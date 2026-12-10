# UI Tokens

Design values used across the library, covers and reader, so new UI matches the existing look. The
source of truth is the CSS; keep this list in step when a token changes. Titles and labels use Title Case.

## Fonts (vendored in `fonts/`, OFL)
- UI and interface headings: Inter (`--font-ui`, `--font-display`). The owner dislikes bookish serif display type in the interface, so no serif headings there.
- Book world (covers, spines, title page, chapter names, drop caps, endpapers): Cinzel carved capitals (`--font-book`).
- Reading: Literata (`--font-read`), default 18 px, range 14–26, line-height 1.62, justified with hyphenation.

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
- Navbar and home buttons are separate frosted pills (`.pill`, `.pill-btn`, `.pill-round`, `.pill-gold`; 40 px high, radius 999 px), never one full-width bar. Glass tokens: `--glass --glass-hover --glass-panel --glass-line --on-glass --on-glass-muted --veil-books`.
- The library sits over `ambience/cozy-cottage.webm`: playing (light blur) on the home screen, a blurred still under `--veil-books` behind the shelves.

## Reader pages (`styles/reader.css`, `#reader[data-page]`)
| Token | Light | Dark |
| --- | --- | --- |
| `--paper` | #f6f0e2 | #1c1c21 |
| `--ink` / `--ink-soft` | #2a2520 / #8a7f70 | #d9d2c4 / #7f786c |
| `--ink-accent` (drop caps, chapter labels) | #8c4a24 | #d7a866 |
Page aspect ≈ 0.64–0.68 (w/h); spread from 900 px wide; page flip 760 ms; cover opening: 0.62 s rise, then a 1.2 s turn after 0.7 s.

## Covers (`src/covers.js`, `src/marble.js`, `styles/covers.css`)
- One blueprint for every cover (the owner's chosen reference): jewel-toned marbled paper with gold veins. 12 palettes `[deep base, ink1, ink2, ink3, gold #d9b45a]`; gold (slot 4) is shaded as metal leaf in the shader. Per-cover vars `--base --paper --ink --accent --leather --gilt --title --ts`.
- Series → paper: Short Story = agate (veined stones), Novelette = flow (rolling bands), Novella = tide (diagonal streams), Novel = whorl (big swirls).
- Type: Cinzel 700 uppercase, centred a little above the middle, gold gradient fill with a dark stroke and drop shadow, size `--ts` (fits the longest word and about four lines, 5.5–14cqw); author in small spaced Cinzel along the foot. About a third of covers (`plate`) put the title on a dark panel with a gold double rule.
- Back cover (reader): same paper, description on a framed plate, series name at the foot.
- Papers render at 380×570 (shelf, grid, preview) and 760×1140 (reader cover and endpaper).
- Spine width `round(14 + 82·t^0.6)` px (t = words 1k→80k), height 78–100% by series; all spines wrap the paper, with title and author on dark gilt-edged labels.
- Progress line: 1 px hairline, gold fill with glow, chapter ticks.
