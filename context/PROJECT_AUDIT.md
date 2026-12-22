# Project Audit (2026-12-21)

One proposed verdict per project: **keep**, **polish**, **redesign**, **merge** or **delete**. The owner approves each change first. Round one is done; the tables below keep the original verdicts.

How each was checked:
- **Used**: opened in a browser at 1440px and 390px, and its main feature tried.
- **Loaded**: opened at both widths only.
- **Read**: judged from its README and file list. Not built or run.

## Round One (owner's answers, done 2026-12-21)
- **Deleted**: AI Toolkit, Techno Explosion, Fancy Green, Drone Series, Skynet Eats, Video Background Website, Shine Effect, Rename Files, Job Board, GSAP-Practice, FastAPI, and the textbook only from `CS Documentaion`.
- **Kept by the owner**: Affirmations, Lemonade, Tip Calculator, the rest of `CS Documentaion`.
- **Fixed**: Console Wars animation, Midnight Passages, gallery descriptions, bookmarks tool (rewritten), Effects Playground (new layout), CareerFlow screenshots.
- **Open**: the two shops, CareerFlow hosting, Job-Pilot, polishing the effects.

## Round Two (owner's answers, done 2026-12-21)
- **Deleted, ideas kept in `Designs/Inspiration/`**: CaseCobra, Digital Hippo, Black Hole, 3D Svelte Portfolio, Animated CSS Login Form.
- **Deleted**: Modern AliExpress, Job-Pilot (ideas merged into CareerFlow), 3D Solar Portfolio, Anthony V1 Website Effects, Video.js, Balloon Spawn Effect, Ghost Eyes, Animated Input Border, Moving Squares Animation, Face Bomp, Momentum, File Redownloader (merged into Bulk File Renamer).
- **Added to the gallery**: CareerFlow (demo), Chess Whisperer, The Interview. Burst Pile joined the Playground.
- **Redesigned**: Discord Thread Extractor (was `Websites/Oneshot`), Gitmoji Helper, Chess Whisperer's demo.
- **Kept**: Recurrly (for now).

## Round Three (owner's answers, done 2026-12-21)
- **Effects**: all 25 stay. Magic Card joined the Playground (26).
- **Redesigned**: Button Gallery, Grid Spotlight, Spotlight Effect, Split Screen Slider.
- **Improved**: Chess Whisperer (pieces glide), Bulk File Renamer (dates choice, advice for Windows).
- **Deleted**: PWA Notes.
- **Left as they are**: Image Resizer, Screen Recorder.

## Round Four (owner's answers, first part done 2026-12-22)
- **Deleted**: Angular Webshop, Scenic Forests, Vuetify Image Gallery, Hackathon NestJS Backend, the Sketchfab userscript.
- **Combined**: the six beginner Android apps are in `Mobile/Android Codelabs/` with one README.
- **Moved or renamed**: Audio Generation (now in `Automation/Script Valley/`), Reddit Housing Research, and the scrapers (`Bookstore`, `Blogs`, `Dental Payer Lists`).
- **Tidied**: Huffman Zip (duplicate files), Map Plotting Search (Python cache files), the blog scraper (rewritten, works on all three sites), READMEs for Tampermonkey Valley and Gallery Bookmark Viewer.
- **Kept as they are**: Inventory Server, Space Invaders, Todoist, Hono Practice, Redis Learning, all five AI projects, ASCII Terminal Player, GitHub Valley, Script Valley, Midnight Chronicles.
- **To build**: a browser Boggle, a browser version of Shadow In The Dark, a page for work that can't be deployed, and a demo of Midnight Chronicles.
- **Open**: whether the eleven tooling experiments move to Dev Mountain.

## Fix First
| # | Problem | Where |
| --- | --- | --- |
| 1 | A course textbook PDF was tracked in the repo (removed in round one) | `University/CS Documentaion` |
| 2 | Both shop links in App Valley return 404, and neither project is in the owner's Vercel account any more | CaseCobra, Modern AliExpress |
| 3 | Menu links go to a doubled address (`/projects/techno-explosion/projects/techno-explosion/about/`) and 404; the subpages load when opened directly | Techno Explosion |
| 4 | It is atkinsio's GPL-3 tool, and still carries their Google Analytics tag and donation link | Link To Google Bookmarks |
| 5 | On phones the page is about 3,600px wide: the 860px breakpoint uses `1fr` where it needs `minmax(0, 1fr)` | Effects Playground |
| 6 | The browser blocks anime.js because the `integrity` hash is wrong, so the intro animation never runs | Console Wars |
| 7 | Stock reports return 503: `POLYGON_API_KEY` is not set on Netlify | AI Toolkit |
| 8 | Broken logo (`Favicon.png` doesn't exist), header says "Fiery Passages", 52px sideways scroll on phones | Midnight Passages |
| 9 | Gallery descriptions don't match the tool: Pastel is a gradient generator (not a Bootstrap portfolio), File Redownloader re-saves one uploaded file (not a list of URLs) | `Gallery/projects.json` |

Search and sharing: of the 26 gallery projects that load, 16 have no meta description and 25 have no share image.

## Gallery Projects (28)
| Project | Verdict | Checked | Why |
| --- | --- | --- | --- |
| Xianxia Ascension | Keep | Used | Lesson works; add a share image |
| War | Keep | Used | Works; add a description |
| Mock Email Generator | Keep | Used | PDF export works; add a description |
| AI Toolkit | Polish | Used | Agent and image tools answered; stocks needs its key (the other four tools not tried) |
| Effects Playground | Polish | Used | Phone layout; see effects below |
| Bulk File Renamer | Polish | Loaded | Good look; add a description; renaming itself not tried |
| DupeHunt | Polish | Used | Works; 7px sideways scroll on phones |
| Gitmoji Helper | Polish | Used | Matching works; the page is very plain |
| Midnight Passages | Polish | Loaded | See Fix First; narration not tried |
| Discord Thread Extractor | Polish | Used | Works; no viewport tag or main heading, folder is named `Oneshot` |
| QR Code Generator | Polish | Used | Works, but throws a script error on generate |
| Apple Homepage | Polish | Used | Both pages load; missing description and image text |
| GSAP Drinks | Polish | Loaded | Tab title is still "Vite + React"; 4 images without alt text |
| Pay Card | Polish | Loaded | Tab title is still "React App"; no heading |
| Pastel | Polish | Used | Move to Tools Valley, fix the description and script error, credit the original author |
| Console Wars | Polish | Used | Intro animation; exhibit scrolls 108px sideways on phones |
| Anime Vault | Polish | Used | Infinite scroll works; the README is nearly empty |
| Pokedex | Polish | Used | Works; 38 images without alt text |
| UNO | Polish | Used | Starts fine; shows an "Online" badge but play is local only |
| Flappy Bird | Polish | Used | Works; starts before you're ready, game-over text is cut off on phones |
| CaseCobra | Polish | Loaded | Redeploy, or take it out of the gallery until it is |
| Modern AliExpress | Polish | Loaded | Same as CaseCobra |
| 3D Solar Portfolio | Redesign | Loaded | Has the owner's name but rough styling; 315px sideways scroll on phones; 4.4 MB earth image (issue #4) |
| Black Hole | Redesign | Loaded | Good base, but still "John Doe"; put real content in (issue #25) |
| Link To Google Bookmarks | Redesign | Used | Replace with an original version, or drop it |
| File Redownloader | Merge | Used | One small feature; fold into Bulk File Renamer |
| Techno Explosion | Delete | Used | Template with placeholder text and a stranger's name; overlaps Black Hole |
| Fancy Green | Delete | Loaded | Template with another person's name and photo; 24+ dead links, 2 images fail |

The island itself: opening a valley works, all 24 tests pass. The no-3D page has one underlined link.

## Effects
| Effect | Verdict | Why |
| --- | --- | --- |
| 3D Cube Loader, 3D Image Transition, Blue Techno Fluid, Button Gallery, Diamond Photo Gallery, Escalade Loader, Fire Cursor, Gemini Loader, Grid Spotlight Effect, Hover Shine Effect, Ink Fluid, Loading Animation 2, Magical Hover Effect, Redirecting Loader, Split Screen Slider, Spotlight Effect, Touch Slider | Keep | All load in the Playground |
| Fluid Flame Effect | Polish | 4+ missing files (badges, icon font, texture) |
| Navigation Bar | Polish | Appears half off-screen at rest |
| Anime.js Sphere | Polish | Renders, but throws a script error |
| Anthony V1 Website Effects | Polish | Shows another developer's name; use neutral text and a credit |
| Jump And Slide, Shine Animation, Particles | Polish | Placeholder titles ("Title", "Document") |
| Video.js | Polish | Borrowed w3schools clip; more variations wanted (issue #72) |
| Sky Diving Parallax Cat | Polish | 23 MB background image; title is "Vite + React" |
| Burst Pile Effect | Polish | Demo runs; finish its checklist, then add to the Playground |
| Ghost Eyes, Magic Card, Animated Input Border, Moving Squares Animation | Merge | They run; add to the Playground |
| Balloon Spawn Effect | Merge | Remove the old event text, then add to the Playground |
| Shine Effect | Delete | Uses another site's logo; Hover Shine and Shine Animation cover it |

## Other Websites And Designs
| Project | Verdict | Checked | Why |
| --- | --- | --- | --- |
| PWA Notes | Keep | Loaded | Clean; could join Tools Valley |
| Face Bomp | Polish | Loaded | Could join Game Valley; 50px sideways scroll on phones |
| Momentum | Polish | Loaded | Works as a dashboard; no phone setup |
| Scenic Forests | Keep | Loaded | Course exercise; archive only |
| Vuetify Image Gallery | Keep | Read | Archive only; 3 open issues |
| 3D Svelte Portfolio | Redesign | Read | Can't render until its content moves into local files |
| Animated CSS Login Form | Merge | Read | Better as a Playground effect |
| Rename Files | Delete | Loaded | Replaced by Bulk File Renamer |
| Drone Series | Delete | Loaded | Course exercise; all 7 links dead, no title |
| Skynet Eats | Delete | Loaded | Script missing, garbled text, broken on phones |
| Video Background Website | Delete | Loaded | Its hosted icons are gone; broken on phones |

## Web Apps
| Project | Verdict | Checked | Why |
| --- | --- | --- | --- |
| CareerFlow | Polish | Read | Strongest undeployed app; needs env values |
| Digital Hippo | Polish | Read | Needs env values |
| Angular Webshop | Keep | Read | Archive only |
| Job-Pilot | Delete | Read | Tutorial build that overlaps CareerFlow |
| Job Board | Delete | Read | Crash-course copy |

## AI
| Project | Verdict | Checked | Why |
| --- | --- | --- | --- |
| Chess Whisperer | Polish | Loaded | The demo and model load (no game played); remove the underline and add it to the gallery now, swap in the 3D version later |
| My MCP Server, Rag-Demo, Vercel-AI-Chat | Keep | Read | Clear learning projects with full READMEs |
| Cli-Chat, LangChain-Practice | Keep | Read | Archive only |

## Backend, Desktop, Extensions And Automation
| Project | Verdict | Checked | Why |
| --- | --- | --- | --- |
| Hono-Practice, Redis-Learning, Scrapers | Keep | Read | Documented |
| Hackathon-Nestjs-Backend | Keep | Read | Tutorial build; archive only |
| FastAPI | Delete | Read | Not FastAPI (Cloudflare, Hono, Next.js), and only config and build output are tracked, no source |
| Image Resizer, Screen Recorder | Polish | Read | Open issues for a UI refresh and audio (#29, #30) |
| Midnight Chronicles | Keep | Read | Current and documented |
| Gallery Bookmark Viewer | Keep | Read | Modified store extension; the README says so |
| GitHub Valley, Script Valley | Keep | Read | In use |
| Tampermonkey Valley | Polish | Read | No README; scripts need updating (issue #64) |
| Project Valley (Audio Generation) | Merge | Read | Single project; fold into Script Valley |

## Experiments And Mobile
| Project | Verdict | Checked | Why |
| --- | --- | --- | --- |
| ASCII Terminal Player, Bots-And-Hooks, BullMQ-Demo, Bun-Playground, Github-Actions-Reference, N8N Workflows, Nextjs-OAuth, OpenTelemetry-Demo, Pino-Demo, VitestTesting, Webhook-Demo | Keep | Read | Documented references |
| Git-Practice | Merge | Read | Notes only; belongs in Dev Mountain |
| GSAP-Practice | Delete | Read | Tutorial starter; GSAP Drinks shows the same skill |
| Recurrly | Polish | Read | The one full mobile app; tutorial based |
| Affirmations, Lemonade, Tip Calculator | Delete | Read | Google codelab apps; two READMEs say "Solution Code" |
| DiceRoller, GreetingCard, HappyBirthday | Merge | Read | Combine as one "Android Codelabs" folder; no READMEs, IDE files tracked |

## University
| Project | Verdict | Checked | Why |
| --- | --- | --- | --- |
| Shadow In The Dark, Inventory-Server, Huffman-Zip, Space-Invaders | Keep | Read | Strong and documented |
| CS Labs | Keep | Read | Shows the coursework |
| The-Twine-Interview | Polish | Loaded | Runs in the browser; could join Game Valley (issue #48), large audio files |
| Boggle Game, Map-Plotting-Search, Todoist | Keep | Read | Archive only |
| Reddit-Data-Scrapping | Keep | Read | Archive only |
| CS Documentaion | Delete | Read | Remove the textbook; move the Java notes to Dev Mountain |

## Points To Settle
- **Folder typos**: rename `Course Assests` and update `.gitignore` in the same step, so nothing private becomes trackable. `CS Documentaion` goes away if the row above is approved.
