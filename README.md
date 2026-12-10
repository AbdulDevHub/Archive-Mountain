# Midnight Chronicles: A Bookcase And Page-Turning Reader For Your Markdown Stories

A Chrome extension that turns a folder of markdown stories into a shelf of designed books. Pick one, and it opens into a two-page book that turns like paper, with your ambience video playing behind it.

![Home screen](docs/screenshots/empty.png)

## Project Overview
- **Home:** the Cozy Country Cottage scene plays behind a glass panel where you drop a folder or a story (or browse for one), beside three sample books. Click the logo to come back Home any time; a button there returns to the open library. The navbar is a row of separate pill buttons, and the cottage stays softly in view behind the shelves.
- **Icon:** a small book cover of its own: sapphire marbling with gold veins, a gold frame and a crescent moon over an open book, bright enough to stand out on a dark tab strip.
- **Library:** open a folder (stories at its root, author pictures in `profile/`) or a single `.md` file. The last folder reopens next time.
- **Covers:** every cover follows one design. A jewel-toned marbled paper with gold veins, painted on your graphics card the way real marbling is made (ink drops over gold, combs, waves and swirls), with the title in gold carved capitals (Cinzel). About a third of the covers set the title on a framed plate. The pattern depends on length, and the colours and marbling come from the title and author, so a cover never changes. Each paper is drawn once and cached; the words are laid on top, so they never trigger a redraw.

  | Series | Words | Paper |
  | --- | --- | --- |
  | Short Story | under 7,500 | veined agate stones |
  | Novelette | 7,500–17,500 | long rolling bands |
  | Novella | 17,500–40,000 | diagonal flame-like streams |
  | Novel | 40,000+ | big whorls |

  Spines are thicker for longer stories and wrap the same paper, with the title on a dark gilt-edged label.
- **Two views:** a 2D grid, or a 3D bookcase. In the bookcase, hovering a book slides it out and turns it all the way round to face you (the books beside it step aside); move off the shelf and it slides back, and the panel beside the shelves shows it large. Click to start reading. Drag the large book to spin it.
- **Sort and search:** by name, last read or word count, ascending or descending. Search matches titles, authors and descriptions.
- **Reader:** the first page is the front cover and the last is the back cover, which carries the story's description. A new book waits shut on its cover until you turn it; a started one opens where you left off. Inside are the inside cover, which shows the author's picture, and the title page; paragraphs are spaced, not indented; the story ends on a "The End" endpaper. Chapters open on a fresh page with their tagline. Pages turn with a 3D flip, and narrow windows show one page at a time.
- **Turning pages:** arrow keys, clicking a page, the mouse wheel (sideways too), or grabbing a page and dragging it over. Let go early and it falls back. In the library a sideways wheel scrolls up and down.
- **Light or dark pages**, adjustable text size, a contents list, a thin progress line with chapter marks, and fullscreen. Your place is saved as you read and restored when you come back, even after resizing.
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

Fonts: Literata, Cinzel and Inter (SIL Open Font License, see `fonts/`).
