# UI Tokens

> Design variables for Ascension's overlay UI and per-realm 3D palettes.
> Code source of truth: CSS variables in `src/index.css` and `src/scene/realms/palettes.ts`. Keep this file in sync when they change.

## Overlay UI
- Surface: translucent ink `rgba(12, 14, 22, 0.55)` + `backdrop-filter: blur(14px)`, 1px border `rgba(255,236,200,0.14)`.
- Text: `#f4ead8` (primary), `#b9ad98` (muted). Accent gold `#e8b45a`, jade `#5fd0b4`, qi glow `#9fe8ff`.
- Fonts: display `Cinzel` (realm names, headings), body `Inter`; Chinese realm names `Noto Serif SC`.
- Radius 14px panels / 999px pills. Spacing scale 4/8/12/16/24/32.
- Breakpoint: ≤ 720px → habit panel becomes a bottom sheet.

## Realm palettes (sky top → horizon, fog, accent)
1. Mortal Valley (凡人谷): `#3b2a1e → #f2a65a`, fog `#6b5440`, accent `#ffcf7a` (golden dusk).
2. Qi Condensation (炼气): `#2b2f5a → #d9c6e8`, fog `#9d8fb8`, accent `#f29ac2` (blossom pink).
3. Foundation (筑基): `#2f5a6b → #cfe7ea`, fog `#9cc3c6`, accent `#ffb35c` (lanterns).
4. Golden Core (金丹): `#3d6fd1 → #dfeefb`, fog `#cfe2f5`, accent `#e8b45a`.
5. Nascent Soul (元婴): `#5a52c7 → #f1eefe`, fog `#e6e2fb`, accent `#9fe8ff`.
6. Immortal Summit (仙): `#050407 → #2a1606`, fog `#140b05`, accent `#ff9a2e` (black and gold).
