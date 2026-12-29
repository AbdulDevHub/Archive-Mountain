# Unified Design System: Kix x 3D Studio (Miniature Hybrid)

Kept as written. The short version, and what to borrow, is in [README.md](./README.md#kix-x-3d-studio). The shoe hangs as a live piece in the [Design Museum](../Design%20Museum/index.html#studio).

## 1. Aesthetic & Core Philosophy
Combine an **editorial streetwear storefront** (Kix) with a **full-bleed floating 3D studio** (3D Swag Customizer).
- Clean, high-contrast minimalist UI so the 3D product and user-selected colorways pop.
- Single-viewport studio feel (`100vh`) with a sleek collapsible store/checkout panel—no cluttered dashboards.

## 2. Color Tokens (CSS Variables / Tailwind)
- `--bg-canvas`: `#F4F4F5` (neutral light-studio backdrop for 3D lighting)
- `--surface-panel`: `rgba(255, 255, 255, 0.80)` with `backdrop-filter: blur(12px)` (glassmorphic floating panels)
- `--surface-solid`: `#FFFFFF` (product cards, cart drawer, size grid)
- `--border-subtle`: `rgba(17, 17, 17, 0.10)`
- `--ink-primary`: `#111111` (headings, primary CTAs, active chips)
- `--ink-secondary`: `#52525B` (labels, prices, metadata)
- `--accent-dynamic`: Bound to the active 3D product swatch color (default `#EFBD48` or `#111111` on monochrome items)

## 3. Typography
- **Display / Headings:** Bold, tight-tracking geometric sans-serif (`Inter` or `Plus Jakarta Sans`, `font-weight: 800`, `letter-spacing: -0.04em`). Uppercase micro-labels (`11px`, `tracking-widest`, `font-weight: 600`) for part selectors and prices.
- **Body & UI:** Clean sans-serif (`14px` base, `line-height: 1.5`).

## 4. Layout Architecture (Miniature Single-Page App)
1. **Top Navigation Bar (Minimal, Fixed):**
   - Left: Minimalist geometric wordmark (**KIX STUDIO**).
   - Center: Product switcher pills (`Sneaker` | `Tee` — lets the user toggle between the two hero archetypes in one viewport).
   - Right: Share/Reset icon button + Cart badge button (`Bag (0)`).
2. **Landing State (Overlay on 3D Canvas):**
   - Left-aligned bold headline, 1-line subtitle, and a single pill CTA (`Customize Now`) while the 3D model slowly orbits in the center-right.
3. **Customizer State (Full-Bleed 3D Stage + Floating Rails):**
   - **Left Floating Glass Rail:** Compact icon tabs opening a popover panel for:
     - *Color Swatch Picker* (preset curated palette + custom hex picker)
     - *Part Selector* (when Sneaker is active: `Upper`, `Sole`, `Laces`)
     - *Graphic / Texture Input* (file upload for logo/decal + text prompt box for AI/procedural pattern)
   - **Bottom Floating Pill Bar:** Quick toggles (`Show Logo` | `Full Texture` | `Auto-Rotate`).
   - **Right Floating Mini-PDP Card:** Product title, live price, compact size selector grid (`7–12` or `S–XL`), and a solid `#111111` `Add to Bag` button that saves the exact color/part configuration.
4. **Slide-Over Cart Drawer:**
   - Displays saved items with a mini color-dot preview of the custom parts, coupon input, subtotal, and a simulated checkout confirmation.

## 5. Motion & 3D Rules
- **3D Scene:** Use React Three Fiber + Drei with soft studio lighting (`Environment` preset or soft directional + ambient light) and subtle contact shadows under the model.
- **Camera & Transitions:** Smoothly damp camera position/model scale between Landing and Customizer states using `maath` / Framer Motion (`ease: [0.22, 1, 0.36, 1]`, `duration: 0.45s`).
- **Component Style:** Rounded pills (`rounded-full`) for navigation/toggles, crisp medium-radius cards (`rounded-2xl`) for glass panels, and generous padding (`p-4` to `p-6`) to keep the canvas breathing.
