# Design Inspiration

Design notes from two portfolio templates that used to live in this repo. The templates are gone (they showed other people's names and content); this keeps what made them look good, so future designs can borrow the ideas. The full code is still in git history.

## Techno Explosion

![Techno Explosion](./Techno%20Explosion.png)

**The idea:** a movie poster you can navigate. One figure, one burst of colour, very little text, and every page fills exactly one screen.

- **Colour:** deep navy `#131424`, grey-violet `#393A47`, one hot red `#F13024`. Red marks the active page and a few key words, nothing else.
- **Type:** Sora for everything. Headings 60px semibold, body light weight at 60% white with loose 1.8 line height.
- **Depth:** four layers: gradient wash, explosion image blended with `color-dodge` so it glows, a slow particle web (`#e68e2e` dots, `#f5d393` lines), then a cut-out portrait on top.
- **Navigation:** a slim glass pill of icons on the right edge with name tooltips. On phones it becomes a full-width bar at the bottom.
- **Page changes:** three violet panels (`#2e2257`, `#3b2d71`, `#4b3792`) sweep across, each 0.2s after the last.
- **Entrances:** text drops in from above, the portrait rises from below, 0.1s to 0.2s apart.
- **Signature detail:** a slowly spinning circle of text around an arrow, used as the main button.

**Borrow:** the blended layers, the edge navigation, the staggered page wipe.
**Avoid:** 1.4s entrances (too slow after the first visit), scrolling locked on every page, small text over busy artwork.

Based on a template by Sanidhya Kumar Verma (MIT, see the licence file beside this one).

## Fancy Green

![Fancy Green](./Fancy%20Green.png)

**The idea:** one colour, used everywhere, down to the jacket in the photo. The portrait matches the palette, so the page feels art-directed.

- **Colour:** green-black `#070d06`, raised surfaces `#091807` and `#1c2f1a`, borders `#243b21`, muted text `#869285`, bright green `#52c234` to `#03a003`. Even the "neutral" greys are tinted green.
- **Type:** Poppins. Headings 60px bold with tight 65px lines, body 15px.
- **Buttons:** the main one is a left-to-right green gradient, the second a quiet dark green with a thin border.
- **Glow:** a soft radial green light behind key areas, at about 10% strength.
- **Movement:** the job title types itself out, numbers roll up like an odometer, icons grow slightly on hover.
- **Layout:** text left, portrait right, then a row of three large numbers overlapping the bottom of the hero.

**Borrow:** matching the photo to the palette, tinted neutrals, the overlapping number row.
**Avoid:** animating every section on scroll, gradient text, changing the font size to fit the typed words.
