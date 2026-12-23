# Architecture

How Archive Mountain is deployed and how the 3D gallery is put together, so code lands in the right layer.
Read this before changing the deploy setup, `projects.json`'s shape, or gallery modules. Update it when those boundaries change.
`Gallery/README.md` has the longer, reader-facing version.

## Deploy layout
- Netlify runs `bash build.sh` and publishes `_site/` (`netlify.toml`). Nothing outside `_site/` is deployed, so the code of University, Mobile, backend and cut projects is never published. Their pictures and a few papers are, as images on `/inside/`.
- `build.sh` builds in parallel: Bulk File Renamer, Gitmoji Helper and Flappy Bird (in place), the Gallery, and the framework apps in its `APPS` table (Anime Vault, Pay Card, Sky Diving Parallax Cat, Xianxia Ascension, the CareerFlow demo). Each app builds with `BASE_PATH=/projects/<slug>/`; `Gallery/tools/relocate.mjs` fixes root-absolute public paths in the output.
- Then `Gallery/tools/assemble-site.mjs` copies `Gallery/dist/` to the root of `_site/`, plus, for every `Gallery/projects.json` entry, the folder holding its static `href` and its `image`, and every effect folder in `Effects/Playground/effects.json`. `build.sh` copies each app's output to `_site/projects/<slug>/`. No rewrites or `_redirects` are needed.
- The gallery builds with `base: "/"`. `Gallery/public/` (brand icons, manifest, OG image, `robots.txt`) lands at the site root next to the generated `sitemap.xml`. Project links and screenshots are site-absolute repo paths.
- `Gallery/tools/add-share-tags.mjs` runs last and adds missing descriptions and share previews to the project pages in `_site/`.
- The gallery build has two pages, `src/index.html` and `src/inside/index.html` (`rolldownOptions.input` in `Gallery/vite.config.ts`).
- CareerFlow needs a server, Postgres and Redis, so only its demo is published: `Web Apps/CareerFlow/demo-site/` builds the app's real screens with the data client swapped for browser storage.

## Inside The Mountain (`/inside/`)
```
inside.json ─► data/inside.ts (parse, validate, slug) ─► ui/insidePage.ts (HTML, build time only) ─► dist/inside/index.html
     └─► tools/make-inside-pictures.py ─► public/inside/<slug>.webp and <slug>/<page>.webp
```
- The page is fully pre-rendered. `inside/main.ts` only adds the paper reader and the menu highlight, and neither browser bundle may import `data/inside.ts` (it would ship the whole list). The island reads its count from `data-inside-count`.
- The way in: `world/landmarks/cave.ts` at `CAVE_ANGLE` / `CAVE_T` (`terrain.ts`), its label, the last dock link and the `?no3d` header.

## Gallery data flow
```
projects.json ─► data/projects.ts (parse, validate, slug, toSiteUrl) ─► main.ts
main.ts: router (hash) ─► applyRoute ─► World.focusSection / focusOverview  (camera + valley glow)
                                    └─► Panel.showSection                   (cards via ui/directory.ts)
ui/skyMenu.ts (clock, calendar or a choice) ─► World.setMoment(hour, season) ─► light, sky, sea, ground, trees, weather
card hover ─► World.previewProject; object click ─► opens the project
inputs ─► router.navigate: island clicks (World ► picking.ts), labels, dock, search, arrow keys, Esc
```
- **Layers**: `data/` (pure config and validation), `world/` (three.js only, no DOM UI apart from CSS2D labels), `camera/` (camera-controls wrapper), `ui/` (DOM only, no three.js), `main.ts` (the only module that connects them).
- **Pure, tested modules**: `world/terrain.ts`, `world/picking.ts`, `world/lighting.ts` (`daylightAt`), `world/seasons.ts`, `world/projects/spots.ts`, `router.ts`, `ui/searchIndex.ts`, `ui/directory.ts`, `data/*`.
- `ui/directory.ts` runs both in the browser and in `vite.config.ts` (the build-time pre-render), so it must stay DOM-free.
- Valley order, colours and landmarks live only in `data/sections.ts`. Landmark builders are in `world/landmarks/`, each returning `{ group, update(dt, time), setSeason? }`. Project objects are plain data in `world/projects/models.ts`.
