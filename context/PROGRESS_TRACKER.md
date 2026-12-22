# Progress Tracker

The running status of Archive Mountain for AI coding sessions and the owner.
Update it after meaningful work: refresh "Current state", move finished items out of "In progress", and add a dated session-log entry (newest first).
When old log entries stop being useful, fold them into "Earlier history" instead of deleting them.

## Current state
- One repo for everything: Web Mountain, University Mountain, Automation Mountain, Mobile Mountain, Case-Cobra and Modern-AliExpress were merged into Archive Mountain with full history (every commit keeps its author and date; 33 duplicate commits from an earlier Archive→Web move were dropped so nothing counts twice on the contribution graph).
- Folders are grouped by type (see `README.md`). The gallery (`Gallery/`) is the front page at https://archive-mountain.netlify.app and shows 25 approved projects in four valleys: Tools, Design, Apps, Games.
- Combined sites: the Effects Playground (`Effects/Playground/`, 26 effects) and the Apple Homepage (`Designs/Apple Homepage/`, Mac + iPhone pages, the iPhone page ported from WebGi to React Three Fiber).
- Deploy: `build.sh` builds everything, then `Gallery/tools/assemble-site.mjs` copies only gallery projects into `_site/` (Netlify's publish dir).
- Xianxia Ascension (`Websites/Xianxia Ascension/`, a 3D Xianxia touch-typing trainer, React Three Fiber + pnpm) joined via `git subtree add` with its full history; built by `build.sh` as `/projects/xianxia-ascension/` and shown in the Games valley. Its own rules live in its `AGENTS.md`.

## In progress
- Netlify site `archive-mountain` now builds from this repo (publish `_site`).
- Vercel: `case-cobra` and `modern-ali-express` have Root Directory `Web Apps/<name>` and an ignored-build-step, but are still Git-connected to their old repos. The owner must swap the repo in the Vercel dashboard (Settings → Git → Disconnect, then Connect `AbdulDevHub/Archive-Mountain`); the CLI needs a confirmation the agent isn't allowed to skip.
- All 39 issues from the merged repos are transferred here (#33–#71, labels re-applied since transfers drop them). The owner deletes the 6 old repos by hand.

## Next steps
- **Start here: finish the audit.** Round one (the easy fixes and deletes) is answered and done; see "Round One" in `context/PROJECT_AUDIT.md`. Round two is on the owner's private review page and needs their answers: the redesign, merge and polish rows. Delete nothing before approval.
- **Shops (CaseCobra, Modern AliExpress)**: the owner wants them running on this site, then wants to explore their design. Both links are dead. They need servers and accounts (login, database, payments), so the static site can only host a demo version. Waiting on the owner: demo here, or the real apps on Vercel.
- **CareerFlow**: the owner wants to see it running and may improve its design. Same choice as the shops (Next.js with Postgres and Redis).
- **Job-Pilot**: not deleted. The owner asked if it is the same project as CareerFlow; it is a separate JavaScript Mastery tutorial app. Waiting on the answer.
- **Remind the owner: polish some of the effects** in the Playground, now the new layout is done (candidates are in the audit's Effects table).
- Other points to settle:
  - CSC367 (local, in the gitignored `University/Course Assests/`): starter files forbid any distribution; decide whether anything can be shown.
  - Chess Whisperer: gallery project now, or wait for the 3D showcase below. Its demo has an underlined link (owner dislikes underlines).
  - Two `University/` folder names have typos (`Course Assests`, `CS Documentaion`); `.gitignore` depends on the first one.
  - Goals from the owner's task list: every remaining project cleaned and polished, repo and site SEO, and the 3D island perfected.
- Owner: ask GitHub Support to purge the old unreachable commits (history rewritten 2026-12-21), and back up the gitignored files: `University/Course Assests/` and the private parts of `AI/Chess Whisperer/`.
- Chess Whisperer: build the 3D play-against-the-model showcase the owner planned, reusing `demo/model/` and the move-picking code in `demo/app.js`.
- Optional: regenerate `Gallery/public/brand/og-image.png` and `Gallery/Screenshot.png` now the gallery has 25 projects (update the count in `Gallery/tools/og-image.py` first).
- 3D Svelte Portfolio: its Prismic repo only has two starter pages and no `settings` document, so it can't render. It is set up to prerender statically under `/projects/3d-svelte-portfolio/`; it needs its content recreated (or moved into local files) before it can join Design Valley.
- CareerFlow and Digital Hippo: deploy on Vercel from their folders once the owner provides env vars (CareerFlow: `DATABASE_URL`, `REDIS_URL`, `AUTH_SECRET`, GitHub OAuth; Digital Hippo: Payload secret, MongoDB URL, Stripe, Resend), then add them to App Valley.
- Video.js effect: build out more variations (issue #72).
- TODO: Burst Pile Effect (`Effects/Burst Pile Effect/`, inspired by the Gemini Nano Banana 3 launch): finish the demo, then add it to the Effects Playground. Checklist in its README.
- `LABELS_TOKEN` secret must be added to this repo for the daily label sync workflow.
- Roll the Stripe test key that is in the public history of `Web Apps/Angular Webshop`.
- Optional: add `@types/three` to the Apple Homepage so `tsc -b` passes (the MacBook code had type errors before the merge).

## Session log
- **2026-12-21 (Audit round one)**: Removed the AI Toolkit (and its Netlify functions), Techno Explosion, Fancy Green, Drone Series, Skynet Eats, Video Background Website, Shine Effect, Rename Files, Job Board, GSAP-Practice, FastAPI and the assembly textbook. Design notes from the two templates are in `Designs/Inspiration/`. Rebuilt the Effects Playground around a large preview and a picture strip, wrote an original Links To Bookmarks tool, fixed Midnight Passages (name, logo, phones), the Console Wars animation and two gallery descriptions, and hid the owner's email in the CareerFlow screenshots.
- **2026-12-21 (Chess Whisperer, Midnight Chronicles)**: Added both with `git subtree add` and full history (Chess Whisperer from the team's `main` at `706b05a`). Published the owner's chess demo and removed local folder paths from its model file.
- **2026-12-21 (University)**: Added the four CSC384 assignments to `University/CS Labs/`. Fall 2026 course folders are in the gitignored `University/Course Assests/`. Audit TODO: CSC367 code carries a licence that forbids distribution, so decide there whether any of it can be shown.
- **2026-12-21 (Script Valley)**: Added a general web page image downloader (`image-extract.py`), the Images Combine grid scripts and the Burst Pile Effect demo (not in the Playground yet). Next: move more projects in, then audit every project (keep, polish, redesign, merge or delete).
- **2026-11-14 (Xianxia Ascension)**: Added the Xianxia typing trainer from its own repo with `git subtree add --prefix "Websites/Xianxia Ascension"` (7 commits kept), made its Vite base read `BASE_PATH`, added it to `build.sh` APPS and to the Games valley.
- **2026-11-05 (consolidation)**: Grill session, then the merge. Decisions: one public repo; flat layout by type; the gallery keeps only projects the owner approved one by one ("quality over quantity"); effects and AI apps each become one site; 3D Apple + MacBook pages merged; Console Wars added; rebranded to Archive Mountain on the renamed Netlify site; issues transferred with all states, no extra labels; the owner deletes old repos manually. Cut from the gallery (still in the repo): Rename Files, Face Bomp, PWA Notes, DhikrForest, Skynet Eats, Drone Series, Scenic Forests, Momentum, Video Background Website, Glisten AI, Vuetify Image Gallery, Animated CSS Login Form, Ghost Eyes, Moving Squares, Animated Input Border, Magic Card, Shine Effect, Balloon Spawn, Filmverse, Job Board, Angular Webshop and all Chrome extensions.
- **2026-11-05 (earlier, Web Mountain)**: Moved 15 Archive projects into Web Mountain, added App Valley, SEO, loader and hover-card fixes.
- **2026-11-04 (Web Mountain)**: Built the 3D island gallery (Vite + TS + Three.js, daytime low-poly, radial valleys, side panel / bottom sheet).

## Earlier history
- Web Mountain began as a static grid (`index.html` + `projects.json`) over the project folders. AI Valley was rebuilt from 18 Scrimba course projects into 6 Vite apps, now the AI Toolkit.
