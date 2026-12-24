# UI Tokens

The gallery's design values, so new UI matches the bright frosted-glass look.
The source of truth is `Gallery/src/styles/theme.css` (`:root`) and `Gallery/src/data/sections.ts` (per-valley colours). Update this file when either changes.

## Base
- Text: `--ink #1b2a3a`, `--ink-soft #4d5f71`, `--ink-faint #7b8a99`
- Glass surfaces: `--glass rgba(255,255,255,.7)`, `--glass-strong .9`, 14px backdrop blur, `--glass-border rgba(255,255,255,.75)`
- `<html>` carries `data-time` (dawn, day, sunset, night) and `data-season`; the notice board's colours for each are in `Gallery/src/styles/panel.css`
- After dark `<html>` gets `is-night`: `--glass rgba(240,245,255,.86)`, `--glass-strong .95`, darker `--ink-faint #5d6c7c`
- Chosen option in the time and season menu: `#0b6a96` with white text
- Sky accent: `--summit #38bdf8`. The summit flag is white with a dark GitHub mark
- Radius: `--radius 18px`, `--radius-sm 12px`; pills use `999px`
- Fonts: `Outfit` (display: titles, labels, dock), `Inter` (body)
- Motion: `--ease-out cubic-bezier(.22,1,.36,1)`; all animation is disabled under `prefers-reduced-motion`
- Layout: `--gutter 16px` (12px under 640px), `--panel-w clamp(400px, 56vw, 980px)`; the panel becomes a bottom sheet at 860px and below

## Valley accents (`--accent` on cards, pills, labels, glow)
| Section | Accent | Meadow tint |
| --- | --- | --- |
| Tools Valley | `#e07a5f` | `#96c96b` |
| Design Valley | `#8b5cf6` | `#a8d46f` |
| App Valley | `#2f6fe0` | `#8cc47e` |
| Game Valley | `#ef476f` | `#7fb86c` |

## Inside The Mountain layers (`Gallery/src/ui/insidePage.ts`)
Flat rock colour, with lighter and darker facets on its top edge. Text on every layer is `--ink`; cards are white.
| Layer | Rock | Accent |
| --- | --- | --- |
| Course Projects (snow) | `#edf4fa` | `#2f6fe0` |
| Papers And Slides | `#d5ccc3` | `#8a5f3c` |
| Labs And Assignments | `#bcb1a7` | `#5b4bb5` |
| AI Projects | `#a9c795` | `#23724a` |
| Backend And Experiments | `#c9e0a0` | `#3a7220` |
| Tools You Install (sand) | `#f4e0ae` | `#b1482f` |
| Sea (footer) | `#8fdce0` | |

The cave door's accent is `#c8553d` (its label, dock link and cart).

## World palette
Sand `#f2dca4`, alpine grass `#93b47c`, rock `#a59789`, shallow sea `#6fe0d6`, deep sea `#1e6fa6`. The sky, sun and moon colours come from `daylightAt()` in `world/lighting.ts`; grass, leaves and snow for each season from `LOOKS` in `world/seasons.ts`.
