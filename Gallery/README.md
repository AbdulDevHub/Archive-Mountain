# Archive Mountain Gallery: A Low-Poly 3D Island Portfolio

![Archive Mountain island](./Screenshot.png)

The front page of [Archive Mountain](https://github.com/AbdulDevHub/Archive-Mountain). It shows the projects worth opening in a browser as a daytime island. The summit means "all projects", and each of the four valleys around it is one section of the portfolio, with its own landmark. Click a valley and the camera flies in while that section's cards slide out beside it.

Built with **TypeScript, Three.js, Vite and camera-controls**. There are no model or texture files: the terrain, buildings, trees, birds and even the sound are generated in code.

| Valley | Landmark | Section |
| --- | --- | --- |
| Tools Valley | Village with smoking chimneys | Browser tools that do one job well |
| Design Valley | Windmill over tulip fields | The Effects Playground, landing pages and components |
| App Valley | Castle with corner towers and waving pennants | A job tracker and API-driven apps |
| Game Valley | Lighthouse, pier, rope bridge | Chess, card and word games, a horror game and an arcade game |

## Inside The Mountain

A cave door in the hillside leads to `/inside/`, a second page for work that has no live version: coursework, papers, servers, experiments and apps you install. You scroll down a cross-section of the mountain, from the snowy peak to the sea, with one layer of rock per kind of work. Each card has a picture and opens its folder on GitHub. Papers and slides open page by page in a reader, which can also play a recording.

- The words come from `inside.json`. `ui/insidePage.ts` turns them into plain HTML at build time, so the page needs no JavaScript or WebGL to work.
- The peak and the jagged rock edges are SVG, drawn from a seeded random mesh in `ui/strata.ts`.
- `tools/make-inside-pictures.py` makes every picture: existing screenshots, excerpts from the real source, captured terminal output (`tools/inside-captures/`), small drawings from project data, and paper pages.

## Features

- **Fly-to navigation**: valleys, labels, the dock and the arrow keys all move the camera. The side panel (a draggable bottom sheet on phones) shows that section's cards, and the camera shifts so the panel never covers what you're looking at.
- **Deep links and Back**: `#apps` opens a valley and `#tools/dupehunt` also highlights a card. The browser's Back button flies you back out.
- **Search** (`/` or `Ctrl+K`): ranked across names, blurbs and tech tags. Picking a result flies to the project and highlights its card.
- **Hover previews**: hovering a valley makes it glow and shows a tooltip with its count and three screenshots.
- **A living island**: drifting clouds, circling gulls, a hot-air balloon, a sailboat, a waving summit flag, chimney smoke and a turning windmill. The sun follows your local time but stays in daylight.
- **Optional soundscape**: wind, birdsong and a whoosh on each flight, all made with the Web Audio API. It's off by default and your choice is remembered.
- **Search-friendly**: the build fills in the meta and Open Graph/Twitter tags, generates JSON-LD structured data (`WebSite` plus an `ItemList` of every project) and writes a sitemap, all from `projects.json` (`src/data/seo.ts`). Icons, the web manifest and the 1200×630 social image live in `public/brand/` (served at `/brand`).
- **Works everywhere**: phones get a lighter quality tier. A frame-rate watchdog drops post-processing if the device struggles. The reduced-motion setting turns flights into cuts. Browsers without WebGL (or `?no3d`) get a plain, pre-rendered project directory, which is also what crawlers see.

## How it works

```
Gallery/projects.json
      │  validated + normalised
      ▼
src/data ──► src/main.ts ──► router (URL hash) ──► applyRoute()
                 │                                   ├─► World.focusSection()  (camera + glow)
                 │                                   └─► Panel.showSection()   (cards)
                 └─ Dock, Search, Labels, clicks on the island ──► router.navigate()
```

- **Terrain is a pure function.** `world/terrain.ts` exports `heightAt(x, z)`: a cone-shaped mountain, a beach shelf, ridges raised everywhere, then four valleys carved down to gently sloping floors along their axes, plus fractal simplex noise. The same function places landmarks and trees, aims the camera, and handles picking, so the code doesn't need the mesh to answer questions about the island.
- **Low-poly look.** `world/island.ts` displaces a grid with `heightAt` and splits it into separate triangles. Each face gets one colour (sand, then a valley-tinted meadow, then rock, then snow). Hover glow is a small `onBeforeCompile` patch to three's standard material, driven by a per-face "which valley" attribute.
- **Picking without raycasting 100k triangles.** `world/picking.ts` marches the pointer ray against `heightAt` and refines the hit by bisection. `partAt()` then turns the hit point into summit, valley, cave door or sea using its angle around the island.
- **Camera.** `camera/CameraRig.ts` wraps camera-controls. It handles the intro descent through the clouds, overview, fly-to-valley, idle auto-rotate, and a focal offset that keeps the subject centred in the part of the screen the panel leaves free.
- **One card renderer, two outputs.** `ui/directory.ts` renders cards to HTML strings. The browser uses it for the panel, and a Vite plugin uses it at build time to pre-render the full directory into `index.html`.

## File map

```
src/
  inside/              the Inside The Mountain page (index.html, paper reader)
  main.ts              wiring: WebGL check, routes, shortcuts, sound toggle
  router.ts            hash routes (#apps, #tools/dupehunt, #all)
  data/                sections.ts (valley config), projects.ts and inside.ts (typed, validated JSON)
  camera/CameraRig.ts  every camera move
  world/
    World.ts           renderer, scene, render loop, pointer input, post-processing
    terrain.ts         pure height/valley maths
    island.ts          terrain mesh, face colours, hover glow shader patch
    picking.ts         pointer ray -> summit / valley / sea
    lighting.ts sky.ts water.ts quality.ts labels.ts
    landmarks/         village, castle, windmill, lighthouse, cave (+ kit.ts helpers)
    ambient/           trees (instanced), clouds, birds, balloon / sailboat / summit flag
  ui/                  panel, dock, search (+ searchIndex), tooltip, directory and inside page renderers, strata (SVG rock)
  audio/ambience.ts    Web Audio soundscape
  styles/              theme tokens, scene overlay, panel, search, directory
tests/                 Vitest: terrain, picking, data, router, search, daylight, inside page
```

## Develop

```bash
cd Gallery
npm install
npm run dev      # http://localhost:5173 (serves the rest of the repo too, so screenshots and project links work)
npm test         # unit tests
npm run build    # type-check + production build to Gallery/dist
```

Add or edit projects in `projects.json`: `name`, `category` (a section id), `description`, `tags`, `href` and `image`. The tests check that every entry is valid and that its screenshot exists.

On Netlify, the root `build.sh` builds this folder and copies it to the root of the published site.
