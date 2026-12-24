# Design System Specification — Slam Dunk 3D Style

Kept as written. The short version, and what to borrow, is in [README.md](./README.md#slam-dunk-3d-style). The cart flight hangs as a live piece in the [Design Museum](../Design%20Museum/index.html#cart).

## 1. Stack & Runtime Architecture
- **Framework:** React 19
- **3D Layer:** Three.js via React Three Fiber (`@react-three/fiber`) inside a persistent, full-viewport `<Canvas>`
- **Motion:** GSAP (scroll-driven timelines and section choreography)
- **Procedural Assets (Zero Heavy Media Downloads):**
  - Procedural pebbled leather/surface texture generated via noise and bump math (no static high-res texture maps)
  - Custom GLSL shaders (including a nebula-style backdrop/effect)
  - Real-time Web Audio API synthesis for UI and cart interaction sounds (no external audio files)
- **Payload Budget:** Keep total bundle and asset footprint lightweight (target `< 3 MB`)

## 2. Color & Surface Tokens
Define semantic CSS custom properties in `src/styles/tokens.css` (exact hex codes are not locked — set values during implementation):
- `--bg-canvas`: High-contrast dark or shader-driven stage so rim lighting, surface seams, and shader effects read clearly
- `--surface-overlay`: Translucent elevated/glass overlay cards that sit above the 3D canvas without obscuring the hero focal point
- `--text-primary`: High-contrast foreground ink for display headlines and primary copy
- `--text-secondary`: Muted ink for metadata, technical labels, and supporting descriptions
- `--accent-primary`: Warm sport/product-inspired accent for primary CTAs (e.g., Add to Cart) and active states
- `--state-focus`: Hover, focus-ring, and cart-badge pulse states

## 3. Typography & Layout Rhythm
- **Hierarchy:** Editorial display headlines paired with concise technical/narrative copy and compact interactive controls
- **Containers:** Centered max-width content bands (`max-width: 1200px` for hero framing)
- **Viewport Sync:** Dedicated React layout-measurement hook that continuously recalculates 3D scene bounds and camera framing across mobile, laptop, and 4K viewports so 2D HTML overlays stay aligned with the 3D subject

## 4. Section Cadence & Scroll Choreography
1. **Hero Showcase:** Clean product entry with the 3D hero subject framed immediately inside the viewport.
2. **Physics & Materiality:** Scroll-scrubbed rotation, scale transitions (oversized/half-bleed roll-over), and close-up inspection of procedural bump/seam detail.
3. **Aerodynamics / Narrative Stage:** Camera angle shifts and repositioned 3D framing synced with floating editorial copy.
4. **Podium / Product Showcase & Conversion:** Centered resting pose, real-time customization/variant controls, and primary Add to Cart action.

## 5. Signature Interactions
- **Adaptive Frame Pacing:** Dynamic resolution scaling (DPR adjustment) and reduced per-frame shader math when frame times degrade.
- **3D-to-DOM Shopping Cart Flight (Hero Interaction):**
  - **Coordinate Projection:** Read the 3D product's current world-space anchor and project it into 2D viewport pixel coordinates via the active Three.js camera (`vector.project(camera)` mapped to window width/height).
  - **Target Measurement:** Query the header cart icon's live screen position using `getBoundingClientRect()` at click time so resizing, scrolling, or responsive layout shifts never send the item to the wrong corner.
  - **Curved Arc Trajectory:** Spawn a lightweight proxy/clone element at the projected start point and animate it along a quadratic/cubic Bezier arc toward the cart icon's center rather than a straight linear path.
  - **Responsive Arc Clamping:** Scale the curve's apex/control point proportionally to viewport dimensions and clamp it inside safe screen margins so the ball does not overshoot or clip on narrow mobile viewports.
  - **Motion & Depth Polish:** Synchronize continuous scale-down, subtle spin/rotation, and slight ease-in/out pacing during flight so the clone appears to recede from the 3D stage into the 2D header UI.
  - **Audio Feedback (Web Audio API):** Synthesize a crisp, real-time click/whoosh/pop sound effect directly in the browser on trigger — zero external audio files.
  - **Cart Icon Arrival State:** On animation completion, remove the proxy element, trigger a brief bounce/scale pulse on the cart icon, update the item count badge, and apply a subtle `--state-focus` glow ring.
  - **Hover & Repeat-Click Guards:** Pair the Add to Cart button and cart icon with tactile hover transitions, and ensure rapid successive clicks spawn independent flight animations without breaking state or locking the button.
