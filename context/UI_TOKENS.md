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

## Covers (`src/covers.js`, `styles/covers.css`)
- Per-cover vars: `--bg --fg --a1 --a2 --a3` from 6 colourways per series.
- Series: Short Story (Pocket: sun rings), Novelette (Meridian: waveform, caps sans), Novella (Tessellate: Bauhaus tiles), Novel (Nocturne: night sky, gold rules).
- Cover text sized in `cqw`; spine width 20–66 px by word count; shelf height 250 px (190 px under 900 px wide).
