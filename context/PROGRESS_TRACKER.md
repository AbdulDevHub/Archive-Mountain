# Progress Tracker

The running status of Archive Mountain for AI coding sessions and the owner.
Update it after meaningful work: refresh "Current state", move finished items out of "In progress", and add a dated session-log entry (newest first).
When old log entries stop being useful, fold them into "Earlier history" instead of deleting them.

## Current state
- One repo for everything: Web Mountain, University Mountain, Automation Mountain, Mobile Mountain, Case-Cobra and Modern-AliExpress were merged into Archive Mountain with full history (every commit keeps its author and date; 33 duplicate commits from an earlier Archive→Web move were dropped so nothing counts twice on the contribution graph).
- Folders are grouped by type (see `README.md`). The gallery (`Gallery/`) is the front page at https://archive-mountain.netlify.app and shows 28 approved projects in four valleys: Tools, Design, Apps, Games. A cave door leads to Inside The Mountain (`/inside/`): 41 projects and labs that can't be deployed, plus 44 papers and slide decks in two layers (Papers And Slides, Essays And Coursework).
- Combined sites: the Effects Playground (`Effects/Playground/`, 27 effects) and the Apple Homepage (`Designs/Apple Homepage/`, Mac + iPhone pages, the iPhone page ported from WebGi to React Three Fiber).
- Deploy: `build.sh` builds everything, then `Gallery/tools/assemble-site.mjs` copies only gallery projects into `_site/` (Netlify's publish dir).
- Xianxia Ascension (`Websites/Xianxia Ascension/`, a 3D Xianxia touch-typing trainer, React Three Fiber + pnpm) joined via `git subtree add` with its full history; built by `build.sh` as `/projects/xianxia-ascension/` and shown in the Games valley. Its own rules live in its `AGENTS.md`.

## In progress
- Netlify site `archive-mountain` now builds from this repo (publish `_site`).
- CaseCobra and Modern AliExpress are deleted from the repo; any Vercel projects left for them can go too (owner, in the dashboard).
- All 39 issues from the merged repos are transferred here (#33–#71, labels re-applied since transfers drop them). The owner deletes the 6 old repos by hand.

## Next steps
- **Dev Mountain**: the owner is thinking of moving the tooling experiments there as guides, and wants an Angular guide.
- **Midnight Passages**: its voices now read books aloud in Midnight Chronicles, on the local branch `chronicles-listen`. Next: the owner tries it; then delete `Websites/Midnight Passages` and take it off the island (agreed 2026-12-23), and ask before merging and pushing.
- **Later, the owner's idea**: once the effects are sorted, use the favourites (Fluid Flame first) as design references for the AI on future websites.
- **Pay Card**: its look may be reused for a checkout page in another project.
- **Job-Pilot leftovers**: the gitignored `.insforge/` is still on the owner's disk. Never commit it.
- Other points to settle:
  - Two `University/` folder names have typos (`Course Assests`, `CS Documentaion`); `.gitignore` depends on the first one.
  - Goals from the owner's task list: every remaining project cleaned and polished, repo and site SEO, and the 3D island perfected.
- Owner: ask GitHub Support to purge the old unreachable commits (history rewritten 2026-12-21), and back up the gitignored files: `University/Course Assests/` and the private parts of `AI/Chess Whisperer/`.
- CareerFlow (full app): deploy on Vercel once the owner provides env vars (`DATABASE_URL`, `REDIS_URL`, `AUTH_SECRET`, GitHub OAuth).
- Optional: add `@types/three` to the Apple Homepage so `tsc -b` passes (the MacBook code had type errors before the merge).

## Session log
- **2026-12-23 (Snow Drift)**: New effect in the Playground: snow piles up on a card, and dragging across the drift rolls a snowball that grows and can be dropped over the side. One script with no libraries (`Effects/Snow Drift/snow-pile.js`). Its colours and type are written up as Snowfall in `Designs/Inspiration/`.
- **2026-12-23 (Chess Whisperer on the hill)**: The game now stands on a mountain hillside. Every piece type has its own battle, checkmate has a scene, sounds are made in code, and the model pencils its ideas on a score sheet before they rise as ghosts. It grew from a sketch the owner liked.
- **2026-12-22 (Chess Whisperer on the lake)**: The demo is now a 3D porcelain board on a misty lake (on branch `chess-3d`, not published: the owner then chose the Summit look instead). The model's three likeliest moves appear as ghost pieces, taken pieces dissolve into mist, landings ripple the water, and the violet dawn brightens as the game goes on. The flat board stays as the fallback.
- **2026-12-22 (UNO by the fire)**: Rebuilt from scratch around a low-poly 3D campfire; the owner chose this look. The colour in play sweeps from the fire over the ground, mountains and sky. New: up to three computer players, calling and catching UNO, card movement, sounds, keyboard play and a version without 3D. The old single-file React game is in git history.
- **2026-12-22 (Chess Whisperer papers)**: Added the final report (built from its LaTeX source) and the proposal. The team's names stay, as in the project's README; email addresses were removed.
- **2026-12-22 (Many Hands)**: New page where 1 to 8 Web Workers paint a ray-marched mountain lake, with a slow replay of the real timings and a speed-up chart. Written from scratch, in App Valley.
- **2026-12-22 (Essays And Coursework)**: Added 28 more of the owner's papers, most of them in a new `essays` layer that shows five across, and the first Python programs (`University/CS Labs/CCT111 - Python/`). Private details were removed from every copy.
- **2026-12-22 (More papers inside the mountain)**: Added eight papers and slide decks from the owner's course folder, and a podcast that plays in the reader. The copies in `University/Papers And Slides/` have private details removed.
- **2026-12-22 (Huffman Zip and Map Plotting Search, from scratch)**: Huffman Zip is now a page that draws the tree as a hanging mobile, plus a Python tool that writes identical files; it moved from Inside The Mountain to Tools Valley. Map Plotting Search is a new Pygame window with its own made-up calls and a map from Toronto's open data.
- **2026-12-22 (Boggle in the browser)**: Rebuilt the Java console game as a page with 3D dice you drag across, a sand timer, turns for up to four players and a search that finds every word. The Java version moved to `University/Boggle Game/java/`. It left Inside The Mountain for Game Valley.
- **2026-12-22 (Shadow In The Dark and Midnight Chronicles on the island)**: Shadow In The Dark plays in the browser: the page assembles the real `.s` file and runs it on a RISC-V processor in JavaScript. Fixed the freezing shadow, the random numbers and undo in the assembly itself. Midnight Chronicles got a demo library of nine public-domain books and moved from Inside The Mountain to App Valley.
- **2026-12-22 (Inside The Mountain)**: Built `/inside/`, a scroll through the mountain's layers with a picture and link for every project that can't be deployed, and a reader for papers and slides. Added the cave door to the island. Pictures come from `Gallery/tools/make-inside-pictures.py`.
- **2026-12-22 (Audit round four, tidying)**: Deleted four old practice projects and one userscript, combined the six Android codelabs, moved Audio Generation into Script Valley, renamed the misspelled "Scrapping" folders and rewrote the blog scraper so all three sites work.
- **2026-12-22 (Issue cleanup)**: Closed the issues of deleted projects (#2, #4, #21, #22, #23, #25, #72). The daily label sync works (its secret is set).
- **2026-12-21 (Audit round three)**: The owner kept all effects. Added Magic Card to the Playground, rebuilt Button Gallery, Grid Spotlight, Spotlight Effect and Split Screen Slider, and deleted PWA Notes. Chess pieces glide. Bulk File Renamer: found why ZIPs from the live site lost dates. Windows marks them as from the internet and resets modified dates while extracting; unblocking the ZIP first avoids it, so the app now says so.
- **2026-12-21 (Audit round two)**: Deleted 17 projects and kept the good design ideas in `Designs/Inspiration/`. CareerFlow got a browser demo (`demo-site/`) plus skill matching and dashboard filters from Job-Pilot. Rebuilt the Discord Thread Extractor (new reader with tests), the Gitmoji Helper page and the chess demo (drag, hints, move list, a count of how often it guesses you). Bulk File Renamer can rename in place and set dates to now. The Interview is playable online (sound shrunk from 111 MB to 4 MB). Every gallery page gets a description and share preview at build time. Many small fixes to effects and older pages. Renaming in place never overwrites a file and undoes itself on failure (`npm test` in Bulk File Renamer). Removed the Google tracking inherited with two fluid effects.
- **2026-12-21 (Audit round one)**: Removed the AI Toolkit (and its Netlify functions), Techno Explosion, Fancy Green, Drone Series, Skynet Eats, Video Background Website, Shine Effect, Rename Files, Job Board, GSAP-Practice, FastAPI and the assembly textbook. Design notes from the two templates are in `Designs/Inspiration/`. Rebuilt the Effects Playground around a large preview and a picture strip, wrote an original Links To Bookmarks tool, fixed Midnight Passages (name, logo, phones), the Console Wars animation and two gallery descriptions, and hid the owner's email in the CareerFlow screenshots.
- **2026-12-21 (Chess Whisperer, Midnight Chronicles)**: Added both with `git subtree add` and full history (Chess Whisperer from the team's `main` at `706b05a`). Published the owner's chess demo and removed local folder paths from its model file.
- **2026-12-21 (University)**: Added the four CSC384 assignments to `University/CS Labs/`. Fall 2026 course folders are in the gitignored `University/Course Assests/`.
- **2026-12-21 (Script Valley)**: Added a general web page image downloader (`image-extract.py`), the Images Combine grid scripts and the Burst Pile Effect demo (not in the Playground yet). Next: move more projects in, then audit every project (keep, polish, redesign, merge or delete).
- **2026-11-14 (Xianxia Ascension)**: Added the Xianxia typing trainer from its own repo with `git subtree add --prefix "Websites/Xianxia Ascension"` (7 commits kept), made its Vite base read `BASE_PATH`, added it to `build.sh` APPS and to the Games valley.
- **2026-11-05 (consolidation)**: Grill session, then the merge. Decisions: one public repo; flat layout by type; the gallery keeps only projects the owner approved one by one ("quality over quantity"); effects and AI apps each become one site; 3D Apple + MacBook pages merged; Console Wars added; rebranded to Archive Mountain on the renamed Netlify site; issues transferred with all states, no extra labels; the owner deletes old repos manually. Cut from the gallery (still in the repo): Rename Files, Face Bomp, PWA Notes, DhikrForest, Skynet Eats, Drone Series, Scenic Forests, Momentum, Video Background Website, Glisten AI, Vuetify Image Gallery, Animated CSS Login Form, Ghost Eyes, Moving Squares, Animated Input Border, Magic Card, Shine Effect, Balloon Spawn, Filmverse, Job Board, Angular Webshop and all Chrome extensions.
- **2026-11-05 (earlier, Web Mountain)**: Moved 15 Archive projects into Web Mountain, added App Valley, SEO, loader and hover-card fixes.
- **2026-11-04 (Web Mountain)**: Built the 3D island gallery (Vite + TS + Three.js, daytime low-poly, radial valleys, side panel / bottom sheet).

## Earlier history
- Web Mountain began as a static grid (`index.html` + `projects.json`) over the project folders. AI Valley was rebuilt from 18 Scrimba course projects into 6 Vite apps, now the AI Toolkit.
