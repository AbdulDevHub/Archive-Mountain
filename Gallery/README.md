# Archive Mountain Gallery: A Low-Poly 3D Island Portfolio

![Archive Mountain island](./Screenshot.png)

The front page of [Archive Mountain](https://github.com/AbdulDevHub/Archive-Mountain). It shows the projects worth opening in a browser as an island that follows your own time of day and season. Each of the four valleys around the mountain is one section of the portfolio, with its own landmark, and the flag on the summit opens the source on GitHub. Click a valley and the camera flies in while that section's cards slide out beside it.

Built with **TypeScript, Three.js, Vite and camera-controls**. There are no model or texture files: the terrain, buildings, trees, birds and even the sound are generated in code.

| Valley | Landmark | Section |
| --- | --- | --- |
| Tools Valley | Village with smoking chimneys | Browser tools that do one job well |
| Design Valley | Windmill over tulip fields | The Effects Playground, the Design Museum, the Type And Colour Studio, Pastel and Console Wars |
| App Valley | Castle with corner towers and waving pennants | A job tracker, two catalogues, a parallel painter and a bookcase that reads aloud |
| Game Valley | Lighthouse, pier, rope bridge | Chess, card and word games, a typing quest, a horror game and an arcade game |

Every project also has a small object of its own in its valley: a chessboard for Chess Whisperer, a campfire for UNO, a mailbox for the Mock Email Generator.

## Inside The Mountain

A cave door in the hillside leads to `/inside/`, a second page for work that has no live version: coursework, papers, servers, experiments and apps you install. You walk in through the mine door and scroll down to an underground lake, with one layer of rock per kind of work. Your mouse carries a lantern's light along the walls. Each card has a picture and opens its folder on GitHub. Papers and slides open page by page in a reader, which can also play a recording.

- The words come from `inside.json`. `ui/insidePage.ts` turns them into plain HTML at build time, so the page needs no JavaScript or WebGL to work.
- The cave roof and the jagged rock edges are SVG, drawn from a seeded random mesh in `ui/strata.ts`. The mine door, lanterns, crystals and carts are drawn in `ui/cavern.ts`.
- `tools/make-inside-pictures.py` makes every picture: illustrations of what a project does (`tools/inside_drawings.py`), existing screenshots, and paper pages.
- A mine cart along the bottom shows how far down you are (`inside/mineCart.ts`). It rolls from the door to the lake as you scroll and picks up one gem per layer. Pull it, or click the track, to jump.

## Features

- **Fly-to navigation**: valleys, labels, the dock and the arrow keys all move the camera. The side panel (a draggable bottom sheet on phones) is a wooden notice board with a painted view of the valley (`ui/valleyScene.ts`) and that section's cards pinned to it. In winter, snow piles up on its beam and can be rolled into a snowball (`ui/boardSnow.ts`). The view, the wood and the trimmings follow the same time and season as the island, and the camera shifts so the panel never covers what you're looking at.
- **Deep links and Back**: `#apps` opens a valley and `#tools/dupehunt` also highlights a card. The browser's Back button flies you back out.
- **Search** (`/` or `Ctrl+K`): ranked across names, blurbs and tech tags. Picking a result flies to the project and highlights its card.
- **An object for every project**: hover one to see what it is, click it to open the project. On a phone the first tap shows a card. Hovering a card in the panel lights up its object on the island.
- **Your time and season**: dawn, day, sunset and a starry night follow your clock, with sunset earlier in winter and later in summer. Spring brings blossom, summer nights have fireflies, autumn turns the leaves and grows pumpkins, and winter snow settles while you watch. In winter a snow bank also lies along the bottom of the screen (`ui/snowBank.ts`, the Snow Bank effect): push the snow aside with the pointer, or click the snowman and he throws a snowball. Its X clears it until next winter. The sun button picks any other time or season, and `?time=night&season=winter` links straight to one.
- **Hover previews**: hovering a valley makes it glow and shows a tooltip with its count and three screenshots.
- **A living island**: drifting clouds, circling gulls, a hot-air balloon, a sailboat, a summit flag that opens the source on GitHub, chimney smoke and a turning windmill. After dark the windows light up and the lighthouse beam sweeps the shore.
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
- **Low-poly look.** `world/island.ts` displaces a grid with `heightAt` and splits it into separate triangles. Each face gets one colour, a valley-tinted meadow or rock. An `onBeforeCompile` patch to three's standard material then paints what should not follow the triangles: the beach, the snow, the season's grass and the hover glow.
- **Light and seasons.** `daylightAt(hour)` (`world/lighting.ts`) and `LOOKS` (`world/seasons.ts`) are plain data. `World` eases every light, colour and snow level towards them, and swings the sun round with the camera so the side you look at is the lit one. `world/shared.ts` holds the values many materials share: snow on roofs, and lamps that brighten at night.
- **Project objects.** `world/projects/models.ts` describes each object as a list of coloured shapes, and `merge` bakes each list into one mesh. `spots.ts` gives each landmark a list of places, which a section's projects fill in the order of `projects.json`.
- **Picking without raycasting 100k triangles.** `world/picking.ts` marches the pointer ray against `heightAt` and refines the hit by bisection. `partAt()` then turns the hit point into valley, cave door or sea using its angle around the island. Project objects are checked first, as balls the ray may pass through (`spotOnRay`), and the flag has a larger invisible target.
- **Camera.** `camera/CameraRig.ts` wraps camera-controls. It handles the intro descent through the clouds, overview, fly-to-valley, idle auto-rotate, and a focal offset that keeps the subject centred in the part of the screen the panel leaves free.
- **One card renderer, two outputs.** `ui/directory.ts` renders cards to HTML strings. The browser uses it for the panel, and a Vite plugin uses it at build time to pre-render the full directory into `index.html`.

## File map

```
src/
  inside/              the Inside The Mountain page (index.html, paper reader)
  main.ts              wiring: WebGL check, routes, shortcuts, sound toggle
  router.ts            hash routes (#apps, #tools/dupehunt)
  data/                sections.ts (valley config), projects.ts and inside.ts (typed, validated JSON)
  camera/CameraRig.ts  every camera move
  world/
    World.ts           renderer, scene, render loop, pointer input, post-processing
    terrain.ts         pure height/valley maths
    island.ts          terrain mesh, face colours, hover glow shader patch
    picking.ts         pointer ray -> flag / valley / cave / sea
    lighting.ts sky.ts water.ts weather.ts seasons.ts shared.ts quality.ts labels.ts
    projects/          one object per project: models.ts, spots.ts (where they stand), parts.ts (shapes)
    landmarks/         village, castle, windmill, lighthouse, cave (+ kit.ts helpers)
    ambient/           trees (instanced), clouds, birds, balloon / sailboat / summit flag
  ui/                  panel, dock, search (+ searchIndex), time and season menu, tooltip, directory and inside page renderers, strata (SVG rock)
  audio/ambience.ts    Web Audio soundscape
  styles/              theme tokens, scene overlay, panel, search, directory
tests/                 Vitest: terrain, picking, project objects, data, router, search, daylight and seasons, inside page
```

## Develop

```bash
cd Gallery
npm install
npm run dev      # http://localhost:5173 (serves the rest of the repo too, so screenshots and project links work)
npm test         # unit tests
npm run build    # type-check + production build to Gallery/dist
```

Add or edit projects in `projects.json`: `name`, `category` (a section id), `description`, `tags`, `href` and `image`. Then give the project an object in `src/world/projects/models.ts`, keyed by its slug. The tests check that every entry is valid, that its screenshot exists and that it has an object.

On Netlify, the root `build.sh` builds this folder and copies it to the root of the published site.
