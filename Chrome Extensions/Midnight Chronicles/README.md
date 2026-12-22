# Midnight Chronicles: A Bookcase And Page-Turning Reader For Your Markdown Stories

**[Try it in the browser](https://archive-mountain.netlify.app/Chrome%20Extensions/Midnight%20Chronicles/index.html)** with the demo library, or install it as an extension below.

A Chrome extension that turns a folder of markdown stories into a shelf of designed books. Pick one, and it opens into a two-page book that turns like paper, with your ambience video playing behind it.

![Home screen](docs/screenshots/empty.png)

## Project Overview
- **Home:** the Cozy Country Cottage scene plays behind a glass panel where you drop a folder or a story (or browse for one), beside three sample books. Click the logo to come back Home any time; a button there returns to the open library. The navbar is a row of separate pill buttons, and the cottage stays softly in view behind the shelves.
- **Demo library:** Try The Demo Library on Home opens nine classic books, from a five-minute story to a full novel, so you can see the shelves and the reader without any files of your own. It never replaces your remembered folder. Browsers that can't open folders (Firefox, Safari and most phones) show only the demo.
- **Icon:** sapphire marbling with gold veins, a thin gold frame and a gold full moon laid straight on the paper, bright enough to stand out on a dark tab strip.
- **Library:** open a folder (stories at its root, author pictures in `profile/`) or a single `.md` file. The last folder reopens next time.
- **Covers:** every cover follows one design. A jewel-toned marbled paper with gold veins, painted on your graphics card the way real marbling is made (ink drops over gold, combs, waves and swirls), with the title in gold carved capitals (Cinzel) on a calm pool of plain ink that pushes the veins aside, so it stays easy to read. About a third of the covers set the title on a framed label plate with curved, scooped corners. Length picks both the pattern and the colour: short stories are green, novelettes blue, novellas red and novels purple. The exact shade and the marbling come from the title and author, so a cover never changes. Small linking words in a title ("in the", "of") are set smaller on their own line. Each paper is drawn once and cached; the words are laid on top, so they never trigger a redraw.

  | Series | Words | Paper |
  | --- | --- | --- |
  | Short Story | under 7,500 | green veined agate stones |
  | Novelette | 7,500–17,500 | blue rolling bands |
  | Novella | 17,500–40,000 | red flame-like streams |
  | Novel | 40,000+ | purple whorls |

  Spines are thicker for longer stories and wrap the same paper, with the title on a dark gilt-edged label. Long titles take two lines on a thick spine, and long author names shorten to initials ("A. C. Doyle").
- **Two views:** a 2D grid, or a 3D bookcase. In the bookcase, hovering a book slides it out and turns it all the way round to face you (the books beside it step aside); move off the shelf and it slides back, and the panel beside the shelves shows it large. Click to start reading. In the grid, hovering a book swings its cover open a little, showing the first page. Drag the large book in the bookcase panel to spin it.
- **Sort and search:** by name, last read or word count, ascending or descending. Search matches titles, authors and descriptions.
- **Reader:** the first page is the front cover and the last is the back cover, which carries the story's description. A new book waits shut on its cover until you turn it; a started one opens where you left off. Inside are the inside cover, which shows the author's picture, and the title page; paragraphs are spaced, not indented; the story ends on a "The End" endpaper. Chapters open on a fresh page with their tagline. Pages bend as they turn: the free edge lifts first and trails as the page floats down, the paper darkens as it turns away, and it casts a soft shadow on the page below (covers turn flat, like boards). Narrow windows show one page at a time.
- **Turning pages:** arrow keys, clicking a page, the mouse wheel (sideways too), or grabbing a page and dragging it over. Let go early and it falls back. In the library a sideways wheel scrolls up and down.
- **Always-dark library** with a soft ripple on every button. **Light or dark pages**, adjustable text size, a contents list, a thin progress line with chapter marks, and fullscreen. Your place is saved as you read and restored when you come back, even after resizing.
- **Book sounds:** soft page-turn, open, close and slide sounds (press **S** or the speaker button to turn them off).
- **Ambience:** two scenes are included (Cozy Country Cottage and Smoothed Brown Noise) and play with their sound behind the book. You can also add your own folder of videos, switch scenes, and set volume, mute and background dim.

| Library | Reading |
| --- | --- |
| ![Bookcase view](docs/screenshots/shelf.png) | ![Front cover](docs/screenshots/reader-cover.png) |
| ![Grid view](docs/screenshots/grid.png) | ![Inside cover and title page](docs/screenshots/reader-open.png) |
| ![Dragging a page](docs/screenshots/reader-drag.png) | ![Two-page spread](docs/screenshots/reader-light.png) |

## Install
1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. Click the toolbar icon or press **Alt+M**.

## Story Format
```markdown
---
title: The Lantern Keeper
author: Ada Marlowe
description: A keeper of lights waits for a ship that never comes.
---

## Chapter 1 - The Light On The Point

### Every night she climbed the stairs.

Story text goes here…
```
- Frontmatter is optional. Without it, the file name becomes the title.
- Chapters and taglines are optional. A story with no headings is paginated as one continuous text.
- Use `* * *` or `---` for a scene break, and `*italic*` or `**bold**` for emphasis.

Folder layout:
```
Stories/
  The Lantern Keeper.md
  Cartographer of Ash.md
  profile/
    Ada Marlowe.jpg     ← matched to "author: Ada Marlowe" (case-insensitive)
```

## Shortcuts
| Where | Keys |
| --- | --- |
| Library | `/` search · `V` grid/bookcase · arrow keys move along the shelves · `Enter` open |
| Reader | `←` `→` / `Space` / `PageUp` `PageDown` turn · `Home` `End` · `T` light/dark pages · `+` `−` text size · `C` contents · `F` fullscreen · `A` ambience · `M` mute · `Esc` back |

You can also click the left or right page, or use the mouse wheel, to turn pages.

## Development
```
npm install
npx playwright install chromium
npm test
npm run serve
```
`npm test` generates sample stories (1k–80k words) and author pictures, then runs the Playwright suite. The suite includes loading the folder as an unpacked extension. See `AGENTS.md` and `context/` for how the code is organised.

The demo books are public-domain texts, built by `node tools/make-demo.mjs`.

Fonts: Literata, Cinzel and Inter (SIL Open Font License, see `fonts/`).
