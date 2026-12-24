# Archive Mountain

This file is read by AI coding agents working in this repo. It holds terse, project-specific rules and commands.
After any meaningful change to this project, update this file, `context/PROGRESS_TRACKER.md`, and the "Project Overview" section of `README.md` to reflect the current state. Do this proactively, without being asked.

Verify: cd Gallery && npm test
Verify-full: cd Gallery && npm run build && npm test

## Overview
One monorepo holding every project, merged from seven repos with full history (Web Mountain, University, Automation, Mobile, Case-Cobra, Modern-AliExpress and the original Archive Mountain). Folders are grouped by type (`Websites/`, `Designs/`, `Effects/`, `Web Apps/`, `AI/`, `Desktop Apps/`, `Chrome Extensions/`, `Backend/`, `Experiments/`, `Mobile/`, `Automation/`, `University/`). The front page, `Gallery/`, is a 3D low-poly island with four valleys (Tools, Design, Apps, Games) showing only approved, deployable projects. A cave door on the island leads to `/inside/` ("Inside The Mountain"), a page with a picture and a GitHub link for everything that can't be deployed, plus papers and slides that open page by page. Live at https://archive-mountain.netlify.app.

## Tech stack
- `Gallery/`: TypeScript, Vite 8, Three.js, camera-controls, postprocessing, simplex-noise, Vitest. Uses npm.
- `Web Apps/CareerFlow/demo-site/`: Vite app that runs CareerFlow's real screens (`../app`) on sample data; published at `/projects/careerflow/`. Rules in `Web Apps/CareerFlow/AGENTS.md`.
- `Effects/Playground/`: static page that loads each effect's own folder in an iframe; the list is `Effects/Playground/effects.json`.
- `Web Apps/Anime Vault/`: Next.js static export, pnpm, no Tailwind. Data comes from the free AniList API in the browser (30 requests a minute, so `lib/anilist.ts` caches; adult titles are filtered out). `app/page.tsx` saves a first list at build time and still builds when AniList is down.
- `Websites/Bulk File Renamer/`: React, Vite. It renames the owner's real files: `src/renameInPlace.ts` must never overwrite a file and must undo itself on failure; `src/naming.ts` works out names and touches nothing. Test: `npm test` there.
- `Websites/DupeHunt/`: plain ES modules, no build; the finding is in `dupes.js`. Test: `node --test` there.
- `University/The-Twine-Interview/`: `index.html` plays the story in `story.js`, which `tools/make-story.mjs` makes from the original Twine file (`The Interview.html`), so never edit it by hand. When each line is spoken is in `tools/line-times.json`. The voices are real recordings (the narrator is the owner): keep `Scene Recordings/` as it is and remake `Voices/` with `tools/clean-voices.py`. The room, the hallway and the door move through `camera.js`; the door is timed to its sound in the recordings (`game.js`). Scoring is in `rules.js`. No people are drawn. Test: `node --test` there.
- `Designs/Design Museum/`: plain ES modules, no build. Text and recipes are in `rooms.js`; each room's live piece is `exhibits/<id>.js`, which exports `mount(stage)` and may return `start`, `stop` and `wheel`. The snow room loads `Effects/Snow Drift/snow-pile.js`, so keep that file in place. Rooms come from saved projects and from design systems the owner pastes in (Slam Dunk 3D Style is kept word for word in `Designs/Inspiration/Slam Dunk 3D Style.md`). This is where extracted design ideas go: whenever ideas are saved from a project or a site, write them in `Designs/Inspiration/README.md` and add a room (steps in the museum's README; a picture can hang until the live piece exists). Test: `node --test` there.
- `Websites/Type And Colour Studio/`: plain ES modules, no build. Moods and font pairs are in `moods.js`, the colour maths in `palette.js`; every spot on the map must stay readable, which the test checks. Check that a new Google font has the weights asked for (text fonts need 400 and 700). Test: `node --test` there.
- `Websites/QR Code Generator/`: plain ES modules, no build. In `js/draw.js` keep the squares touching: strict scanners read fewer codes with gaps. Scan-test any new shape or colour.
- `AI/Chess Whisperer/`: PyTorch group project (CSC413) imported from the team's repo, plus the owner's browser demo in `demo/`. `data/raw/` keeps a small file of 44,626 games (the report used 44,880) and `rebuild.py`, which remakes `data/processed/` from it; the team's private notes and chat were deleted, never add them back. In the demo, `app.js` and chess.js decide every move and `scene.js` (3D hill) only acts them out; the flat board is the fallback and also serves keyboards and screen readers. `battles.js` has one attack per piece type, `paper.js` the score sheet, `hill.js` the scenery, `sound.js` sounds made in code. The model waits for battles, but never longer than 9 seconds. Pieces stay chess pieces: no human figures or faces. `vendor/three.js` holds only the `THREE.*` names the demo uses; remake it with `demo/tests/make-three.mjs`. For tests: `?flat`, `?speed=8`, `?fen=…`; checks are in `demo/tests/`.
- `Chrome Extensions/Midnight Chronicles/`: MV3 extension, vanilla JS, no build; reads books aloud with a voice that runs in the browser; also published as a page with a demo library. Rules are in its own `AGENTS.md`.
- `University/Shadow In The Dark/`: plain ES modules, no build. The page assembles `Shadow In The Dark.s` and runs it, so game rules change in the `.s` file, never in JavaScript. Test: `npm test` there.
- `University/Boggle Game/`: plain ES modules, no build. `words.txt` is generated by `tools/make-words.mjs` (it filters out offensive words), so never edit it by hand. The original Java version is in `java/`. Test: `npm test` there.
- `University/Huffman-Zip/`: a static page and `huffman.py`, which must keep writing identical files (`FORMAT.md`; a test compares them). Test: `npm test` there (Node and uv).
- `University/Many Hands/`: plain ES modules, no build. Written from scratch; never add course code or handouts to it. The lake plus seven experiments (`src/lessons/`), all run on real workers or WebGPU, except the two marked as drawings. Shared memory needs the two headers that `netlify.toml` and `npm start` send; without them those experiments explain why they are off. Test: `npm test` there.
- `Websites/UNO/`: plain ES modules, no build. Rules live only in `src/rules.js`; the scene in `src/scene.js` just acts out the events they return. `vendor/three.js` holds only the Three.js parts the scene uses (its README says how to remake it). `?flat` forces the version without 3D, `?speed=10` speeds up play for tests. Test: `npm test` there.
- `University/Map-Plotting-Search/`: Pygame window, `uv run app.py`. Data comes from `tools/`; tests: see its README.
- Other gallery projects are static HTML/CSS/JS or framework apps built by `build.sh`. Bulk File Renamer, Gitmoji Helper and Flappy Bird build in place.
- Sub-projects outside the gallery keep their own tooling and READMEs.

## Commands
- Gallery: `cd Gallery && npm install`, `npm run dev` (also serves the rest of the repo), `npm test`, `npm run build` (output in `Gallery/dist/`, gitignored).
- Full deploy build: `bash build.sh` (Netlify runs it). Jobs run in parallel (`BUILD_JOBS`, default 4), each logging to `.build-logs/<name>.log`; then `Gallery/tools/assemble-site.mjs` copies only gallery projects into `_site/` (the publish dir). `bash build.sh <label>…` builds selected jobs only and skips assembly. Works in Git Bash on Windows.

## Conventions
- `Gallery/projects.json` is the single source for the gallery. Each entry needs `name`, `category` (`tools|design|apps|games`), `description` (one line, no trailing period), 1–4 `tags`, `href` and `image` (repo-relative, `/projects/<slug>/`, or a full URL). `Gallery/tests/data.test.ts` validates it. Valleys live only in `Gallery/src/data/sections.ts`.
- The island has no "All Projects" button (the owner wants people to explore). The summit flag is the link to GitHub.
- Every gallery project has an object on the island: add or remove its model in `Gallery/src/world/projects/models.ts` (keyed by slug, no human figures or faces) whenever `projects.json` changes. `Gallery/tests/spots.test.ts` checks it. Places are in `spots.ts`; add one there if a valley runs out.
- `Gallery/inside.json` is the single source for `/inside/`: layers of entries with `name`, `description`, 1+ `tags`, `folder` (repo path) and optional `lead` (large card). Papers also need `file` and `pages` (`wide` for slides, `audio` for a recording that plays in the reader). After adding an entry, give it a picture recipe in `Gallery/tools/make-inside-pictures.py` (the owner prefers a bold drawing in `inside_drawings.py` to a plain screenshot or a page of code) and run that script (its docstring has the command); it writes `Gallery/public/inside/`. `Gallery/tests/inside.test.ts` checks folders, pictures and full rows. Layer colours and the gem the mine cart collects are in `Gallery/src/ui/insidePage.ts` (rock dark enough for the cream text), and what stands on each ledge is in `Gallery/src/ui/cavern.ts`. A layer with over 20 papers shows five across.
- Before adding a paper or screenshot to `inside.json`, look at every page for private details (student numbers, UTORids, emails, teammates' names, health details, research participants). `University/Papers And Slides/` holds cleaned copies: remove such details from the PDF itself, not only from the pictures. Cropped screenshots in exported slides keep the full screenshot inside the PDF, so flatten each page to one picture.
- What gets deployed = the folder holding each static `href`, each `image`, every folder listed in `Effects/Playground/effects.json`, and the `APPS` outputs in `build.sh` (copied to `_site/projects/<slug>/`), and the gallery build itself, including the pictures in `Gallery/public/inside/`. Folders named `tests`, `test-results` or `design-references` are left out, and so are the paths in `SKIP_PATHS` (`Gallery/tools/assemble-site.mjs`). Nothing else in the repo is published.
- Adding a framework app: make its config read `BASE_PATH` (Vite `base`, Next `basePath` + `output: "export"`, Vue CLI `publicPath`, SvelteKit `paths.base`; CRA reads `PUBLIC_URL`), add a row to `APPS` in `build.sh`, and link it as `/projects/<slug>/`. `Gallery/tools/relocate.mjs` rewrites leftover root-absolute public paths after the build.
- Adding an effect: give it its own folder under `Effects/` with an `index.html`, then add it to `Effects/Playground/effects.json` and run `uv run --with pillow Effects/Playground/tools/make-thumbs.py` (the picture strip needs `thumbs/<slug>.webp`).
- The gallery is the site root (Vite `base: "/"`, `Gallery/public/` holds `brand/`, `inside/` and `robots.txt`). Gallery links are site-absolute (`toSiteUrl()` in `Gallery/src/data/projects.ts`).
- Gallery terrain maths are pure functions in `Gallery/src/world/terrain.ts`. Landmarks, trees, the camera and picking all use `heightAt()`; never sample the mesh.
- The island follows the visitor's clock and calendar (`world/lighting.ts`, `world/seasons.ts`). For tests and pictures, fix them with `?time=dawn|day|sunset|night&season=spring|summer|autumn|winter`. New materials: wrap in `withSnow()` if snow should lie on them; anything drawn unlit must be dimmed at night through `onNight()` (both in `world/shared.ts`). The notice board (`styles/panel.css`) reads the same choice from `data-time` and `data-season` on `<html>`, which `ui/skyMenu.ts` sets. In winter `ui/boardSnow.ts` loads `Effects/Snow Drift/snow-pile.js` onto the board's beam, so keep that file in place. In winter `ui/snowBank.ts` also lays `Effects/Snow Bank/snow-bank.js` (a snow bank and a snowman who throws snowballs) along the bottom of the island on screens 700px and wider, hidden while a board is open; keep that file in place too.
- The gallery must work at 390px wide with no horizontal scroll, respect reduced motion, and keep the no-WebGL directory (`?no3d`) working.
- Share tags: `Gallery/tools/add-share-tags.mjs` runs last in `build.sh` and gives each project page in `_site/` a description and share preview from `projects.json`, unless the page has its own. Don't add them by hand.
- SEO: meta tags in `Gallery/src/index.html` use `%PROJECT_COUNT%` / `%SITE_URL%` tokens. JSON-LD and `sitemap.xml` come from `projects.json` (`Gallery/src/data/seo.ts`). Regenerate `Gallery/public/brand/og-image.png` (1200×630) if the island's look changes: run `npm run dev -- --port 5199`, then `uv run --with playwright Gallery/tools/og-image.py Gallery/public/brand/og-image.png` (update the project count in the script first).
- Commits: gitmoji + conventional commits with the project folder as scope (e.g. `✨ feat(Gallery): ...`).

## Boundaries
- Keep history: move files with `git mv`; never rewrite pushed history (other contributors' commits and the contribution graph depend on it).
  Owner-approved exception on 2026-12-21: history was rewritten once to remove private ID numbers. Don't merge or push clones or branches from before that date.
- Build outputs (`_site/`, `Gallery/dist/`, apps' `dist/`/`out/`/`build/`, `.build-logs/`) are generated. Don't commit them.
- `AI/Chess Whisperer/`: only `demo/` is published.
- Don't commit `.env` files; several sub-projects have local ones.
- Never publish student numbers or UTORids (the owner's or a teammate's). Check text and PDFs when adding coursework.
- Cleared by the owner (don't ask again): files of deleted projects may stay in git history (reviewed 2026-12-21).
- Cleared by the owner to publish (don't ask again): the four authors' names in the Chess Whisperer report and proposal (also in its README). Never their emails.
- CSC367: its starter code bans sharing "as given or with any changes", so never add course code, edited or not. The owner's four written reports are cleared to publish (UTORid removed). Teammates' names are removed from newly added coursework.
- Cleared by the owner to publish (don't ask again): the owner's own heart readings in `Interaction Studio Labs.pdf`.
- Cleared by the owner to publish (don't ask again): the CSC384 written answers (the course changes its assignments every year).
- Cleared by the owner to publish (don't ask again): the Windows account name in the screenshots of `First Python Labs.pdf`.
- Cleared by the owner to publish (don't ask again): the reason given for abstract human figures in the `Websites/Xianxia Ascension` notes.
- `.github/workflows/sync-labels.yml` runs `Automation/GitHub Valley/update-all-labels.sh` daily and needs the `LABELS_TOKEN` repo secret.

## More
- `README.md`: overview and folder map.
- `Designs/Inspiration/README.md`: design notes and pictures kept from deleted projects; read it for ideas before a new design.
- `Gallery/README.md`: gallery features and architecture.
- `context/`: `PROGRESS_TRACKER.md` (status, next steps, session log), `CHESS_SUMMIT_PLAN.md` (plan for the next Chess Whisperer version), `ARCHITECTURE.md` (deploy layout and gallery data flow), `UI_TOKENS.md` (gallery colours and type).
- Nested `AGENTS.md`: `Automation/`, `Chrome Extensions/Midnight Chronicles/`, `Websites/Xianxia Ascension/`.
