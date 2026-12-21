# Gemini "Nano Banana" burst-pile effect

Seen on gemini.google.com (Nano Banana 3 launch takeover, Dec 2026). When you click/expand, hundreds of 3D-rendered objects (bananas, banana bread, sundaes, strawberries, chocolate) pop out and tumble down to fill the whole screen as a pile, behind the prompt box. Polaroid-style example images float on top.

## How Gemini builds it (inspected in DevTools)

- **Not canvas, not video.** It's ~320 plain DOM nodes driven by JS 2D physics.
- Structure:
  ```
  div.burst-pile-layer     position:absolute; inset:0; contain: layout style paint; pointer-events:none; z-index:0
    div.burst-pile-body    position:absolute; top:0; left:0; contain: size layout style
                           style.transform = translate3d(x, y, 0) rotate(θ rad)   ← updated every frame
      span.burst-body-pop  (scale-in "pop" wrapper when the body spawns)
        span               transform: scaleX(-1) on some bodies for variety
          img.webp         object-fit:contain; pointer-events:none;
                           filter: drop-shadow(0 3px 6px rgba(0,0,0,.15))
  ```
- ~18 distinct sprites (transparent WebP, ~60×45 px each), reused with random rotation and mirroring.
- Each body is ~60–80 px wide. The pile looks dense because the bodies collide and stack, not because of overlap.
- The background behind the pile is a dark navy radial "glow" wash, so the yellow pops.
- Performance tricks: `transform` only (GPU-composited), `contain` on the layer and bodies, `pointer-events:none`, and `-webkit-user-drag:none` on images.

## Recipe to recreate

1. Full-screen absolutely positioned layer with `pointer-events:none`, sitting behind the UI.
2. On click, spawn N bodies at the click point (or the top) with random velocity, spin, sprite and mirroring.
3. Run a physics step in `requestAnimationFrame`: gravity, wall and floor bounce, circle-circle collision so they **pile up**, plus damping so they settle.
4. Write only `el.style.transform = translate3d(...) rotate(...)` per frame.
5. Pop-in: a CSS keyframe on a wrapper span (scale 0 → 1.15 → 1).
6. For a real project, swap the hand-rolled physics for **matter-js** or **@dimforge/rapier2d** (better stacking and stability).

See `index.html` for a working version that uses emoji as placeholders. Don't reuse Google's sprite assets; use your own transparent PNGs/WebPs.

## To-Do

Parked for later; not in the Effects Playground yet.

- [ ] Replace the emoji placeholders with our own transparent sprites.
- [ ] Check the mirroring: the `pop` animation's `transform` likely overrides the inline `scaleX(-1)`, so put the mirror on an inner span.
- [ ] Add a `prefers-reduced-motion` fallback and pause the loop once the pile settles.
- [ ] Consider matter-js or Rapier for steadier stacking.
- [ ] Add it to `Effects/Playground/effects.json`.
