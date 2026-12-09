# Midnight Chronicles: A Bookcase And Page-Turning Reader For Your Markdown Stories

A Chrome extension that turns a folder of markdown stories into a shelf of designed books. Pick one, and it opens into a two-page book that turns like paper, with your ambience video playing behind it.

![Bookcase view](docs/screenshots/shelf.png)

## Project Overview
- **Library:** open a folder (stories at its root, author pictures in `profile/`) or a single `.md` file. The last folder reopens next time.
- **Covers:** every story gets a generated cover. The series depends on length, and the colours and artwork come from the title, so a cover never changes.

  | Series | Words | Look |
  | --- | --- | --- |
  | Short Story | under 7,500 | sun rings and horizon lines, italic serif |
  | Novelette | 7,500–17,500 | waveform skyline, bold capitals |
  | Novella | 17,500–40,000 | Bauhaus tiles over a type panel |
  | Novel | 40,000+ | night sky with gold rules |

  Longer stories also get thicker spines.
- **Two views:** a 2D grid, or a 3D bookcase. In the bookcase, the selected book slides out and turns to face you in a panel that stays put while you scroll the shelves. Drag the book to spin it.
- **Sort and search:** by name, last read or word count, ascending or descending. Search matches titles, authors and descriptions.
- **Reader:** the cover swings open onto the inside cover, which shows the author's picture, and the title page. Chapters open on a fresh page with their tagline. Pages turn with a 3D flip, and narrow windows show one page at a time.
- **Light or dark pages**, adjustable text size, a contents list, a page scrubber and fullscreen. Your place is saved as you read and restored when you come back, even after resizing.
- **Ambience:** choose a folder of videos once. The selected video plays with its sound behind the book. You can switch scenes and set the volume, mute and background dim.

| Grid | Reading |
| --- | --- |
| ![Grid view](docs/screenshots/grid.png) | ![Inside cover and title page](docs/screenshots/reader-open.png) |
| ![Page turning](docs/screenshots/reader-flip.png) | ![Two-page spread](docs/screenshots/reader-light.png) |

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

Fonts: Literata, Fraunces and Inter (SIL Open Font License, see `fonts/`).
