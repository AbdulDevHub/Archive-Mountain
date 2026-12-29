# Design Inspiration

Design notes from projects that used to live in this repo. The projects are gone; this keeps what made them look good, so future designs can borrow the ideas. The full code is still in git history. Snowfall, Slam Dunk 3D Style, Jsmfolio and Kix x 3D Studio, at the end, are looks kept for future designs: Snowfall's effects are still in the repo, Slam Dunk and Kix x 3D Studio are full design systems written down for future product pages, and Jsmfolio is a live site by somebody else. The [Design Museum](../Design%20Museum/) shows one idea from each as a live piece. New notes go here first, then get a room there ([how to add one](../Design%20Museum/README.md#add-a-room)).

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

## Black Hole

![Black Hole](./Black%20Hole.webp)

**The idea:** the page starts under a black hole. A looping video of glowing matter hangs over the top edge and the headline sits in its light. The video is kept here: [`Black Hole Hero.webm`](./Black%20Hole%20Hero.webm).

- **The hero effect:** the video is turned upside down (`rotate-180`), pinned to the top, pulled up 340px so only the lower half of the ring shows, and stretched with `object-fit: cover`. It is muted, loops and sits behind everything.
- **Colour:** near-black space, violet borders `#7042f88b`, lilac text `#b49bff`, small touches of purple to cyan.
- **Stars:** about 1,700 tiny white 3D points in a ball around the camera, turning slowly behind the whole page.
- **Surfaces:** see-through violet buttons with a soft inner glow (`inset 0 0 12px #bf97ff3d`), and one frosted pill above the headline.
- **Entrances:** text slides in from the left at 0.5s, 0.8s and 1s, the picture from the right.
- **Small delight:** a padlock whose top lifts open on hover.

**Borrow:** the video hanging over the top edge, one light source for the whole page, the star field.
**Avoid:** a new background video in every section (heavy, and they compete), gradient text, showing nothing until the video loads. Today the ring could be drawn live with a shader, which would be sharper and react to the mouse.

Based on a template by Sanidhya Kumar Verma (MIT, see the licence file beside this one).

## CaseCobra

![CaseCobra](./CaseCobra.webp)

**The idea:** show the customer's own photo on the product at once. The phone case is the design; the page stays white and quiet.

- **Colour:** pale slate page `#f8fafc` with a fine grain, near-black text, one green `#16a34a`. In the headline, "Custom" sits on a solid green block like a sticker.
- **Product trick:** a phone frame image with a see-through middle; any photo slides in behind it. One component gives endless previews.
- **Proof wall:** three columns of customer phones scroll at different speeds, fading out at the top and bottom.
- **Shopping flow:** three clear steps (add image, customise, summary) with a snake drawing in a different pose for each. The live preview stays on the left and the options on the right.
- **Finish:** confetti when the finished case appears.

**Borrow:** the frame-over-photo trick, the mascot marking each step, the live preview beside the options.
**Avoid:** made-up star ratings and reviews.

## Digital Hippo

![Digital Hippo](./Digital%20Hippo.webp)

**The idea:** a calm shop where the products bring the colour. Everything else is white, grey and one blue.

- **Colour:** white, pale grey bands `#f9fafb`, blue `#2563eb` for buttons and two headline words.
- **Hero:** one large centred sentence, one line under it, two buttons, then real products straight away.
- **Product cards:** no borders or boxes, just the picture, name and price. Each has a small image slider and appears a moment after the one before it, with grey placeholders while loading.
- **Mascot:** a friendly hippo appears only in quiet moments: the empty cart, the "check your email" page and the thank-you page.
- **Perks row:** three promises with an icon in a pale blue circle.

**Borrow:** products right under the headline, mascot art for empty and waiting pages, matching placeholders.
**Avoid:** the perks row by habit; it only works when the promises are real.

## 3D Svelte Portfolio

![3D Svelte Portfolio](./3D%20Svelte%20Portfolio.webp)

**The idea:** your name, very large, beside a handful of floating toys you can poke.

- **Colour:** slate navy with one soft blue glow from the top centre, light grey first name, darker grey surname, yellow for the job title and tags.
- **Type:** Urbanist, extra bold, tight, up to 13rem. The two lines of the name overlap slightly.
- **Shapes:** a large gem in the middle with a pill, ball, ring and diamond around it at different depths. Each floats at its own speed.
- **Play:** clicking a shape spins it, changes its colour and material, and plays one of three soft knocks.
- **Entrance:** letters drop in one by one in random order with a springy wobble.
- **Skills:** each skill is a giant row of the same word repeated; rows slide in opposite directions as you scroll, and only the middle word is coloured.
- **Project list:** plain text rows; a preview picture follows the mouse and tilts with its speed.

**Borrow:** shapes that answer a click with sound, the picture that follows the mouse, the sliding word rows.
**Avoid:** sound without a mute button, and hiding project pictures from phones, which have no hover.

## Animated Login Form

![Password strength bar](./Login%20Form.webp)

**The idea:** the form reacts as you type, so you never need an error message.

- **Fields:** no boxes, only a dashed line. On focus a violet line `#d16dff` draws across it from the left in half a second and the label floats up and shrinks.
- **Strength bar:** four blocks that light up in turn, from red through yellow to green.
- **Rules list:** each password rule flips from a cross to a tick the moment it is met.

**Borrow:** the line that draws itself, and rules that tick off live.
**Polish it further:** put the strength bar inside the field's own line so there is one element instead of three, show only the rules still missing, make the eye a real button (it only worked on hover), and use calmer colours than pure red and green.

## Apple Homepage

![Apple Homepage](./Apple%20Homepage.webp)

**The idea:** the product is the page. A 3D phone or laptop stays on screen while you scroll, and the camera moves around it instead of the page changing.

- **Colour:** pure black, white headings, grey body text `#86868b` with only the key phrase in white, one blue `#0071e3` for the button. Black hides the edges of the 3D canvas, so the product seems to float in the page.
- **Type:** SF Pro, semibold, one short sentence per section at 60 to 72px. Small grey text sits directly under it.
- **Camera shots:** three saved positions (front, underside, screen), each with a camera point and a point to look at. Scrolling blends from one to the next with a 2 second catch-up, so it feels weighty. Phones have their own set of shots.
- **Light band:** the sound section turns near-white `#fbfbfd` behind the same phone. One change of background wakes up a dark page.
- **Try me:** a button flies the camera to a close-up and then lets you turn the phone yourself. An "Exit" button flies back.
- **Colour and size switcher:** two grey pills under the laptop. The model changes at once.
- **Feature sync:** the laptop turns one full circle while a different video plays on its screen for each of five features.
- **Logo mask:** a video fills the screen, then shrinks into the shape of the logo before the text arrives.
- **Drifting pictures:** seven screenshots start in a pile and slide apart as you pass.

**Borrow:** saved camera shots tied to scrolling, handing the object to the visitor, grey text with one white phrase, a single light band.
**Avoid:** heavy models with no loading picture, several pinned sections in a row (it feels stuck), gradient text, swatches that are not real buttons (a keyboard can't reach them).

The Mac page follows a JavaScript Mastery tutorial.

## GSAP Drinks

![GSAP Drinks](./GSAP%20Drinks.webp)

**The idea:** scrolling pours the drink. The glass is a video that only moves when you do.

- **Colour:** black with a fine film grain over it, soft gold `#e7d393` for drink names, white for the rest. The leaves and the drinks bring the only strong colour.
- **Type:** Modern Negra, a curvy display face, with one word at 20% of the screen width. Mona Sans for everything small. The size jump does all the work.
- **Scroll video:** the hero video is pinned and its time follows the scroll position, forwards and back. It needs a video with a keyframe on every frame, or it stutters.
- **Leaves:** cut-out leaves hang over the left and right edges and drift in opposite directions, which gives depth with two pictures.
- **Mask reveal:** a photo starts inside a small glass-shaped cut-out and grows until it fills the screen, while the lists around it fade.
- **Entrances:** headline letters rise from below, 0.06s apart, with a sharp slow-down at the end (`expo.out`).
- **Menu:** one drink at a time, large, with the names of the previous and next drinks beside the arrows, so you know where each arrow goes.
- **Picture grid:** two rows of different widths (3-6-3, then 8-4) with the same grain on top, so mixed photos look like one set.

**Borrow:** a video driven by scrolling, cut-outs hanging over the edges, the growing mask, arrows that name what comes next.
**Avoid:** entrances of 1.8s, made-up ratings and customer numbers, decorative fonts for small text, and demo fonts (Modern Negra here was the unlicensed demo).

Follows a JavaScript Mastery tutorial.

## Snowfall

![Snow Drift](../../Effects/Snow%20Drift/Screenshot.png)

**The idea:** a quiet winter night. A warm near-black sky, soft snow settling on the main card, and one ember accent. The drift is something to play with: snow piles up and you can roll it into snowballs ([`Effects/Snow Drift`](../../Effects/Snow%20Drift/)).

- **Colour:** night `#1A1A19`, raised `#242422`, card `#2E2E2C`, borders `#3B3B38`, snow `#F3F2ED` with shade `#D9D8D1`, text `#F5F4EF` and `#ADABA3`, one ember `#E07A55` (hover `#F0A283`). The neutrals lean warm so the snow feels soft.
- **Type:** Fraunces 300 for headlines (tracking -0.02em, 40 to 64px) over Inter 400 and 500 for everything else.
- **Shape:** card radius 18px, tiles 14px, round buttons, 1px borders. Depth comes from the step between night, raised and card, not from shadows.
- **Motifs:** a snow drift over the top edge of the main card, one or two snowballs resting on it, a six-arm ember snowflake before the headline, sparse slow flakes.

**Borrow:** the drift on the main card, and one warm accent on a cool scene.
**Avoid:** more than two snowballs at rest, flakes dense enough to hide text, and ember on more than one or two things per screen.

## Slam Dunk 3D Style

![Slam Dunk 3D Style](./Slam%20Dunk%203D%20Style.webp)

**The idea:** a product page where the product is a real 3D object on a dark stage, and scrolling walks you round it. The signature moment: Add To Cart sends the ball out of the 3D scene and into the cart icon in the header. The full system is in [Slam Dunk 3D Style.md](./Slam%20Dunk%203D%20Style.md), and the cart flight hangs in the museum ([Into The Cart](../Design%20Museum/index.html#cart)).

- **Stack:** React 19, React Three Fiber in one full-window canvas, GSAP for scroll. Everything is made in code (pebbled surface from noise, GLSL nebula, Web Audio sounds), so the whole page stays under 3 MB.
- **Tokens:** `--bg-canvas` (dark, so rim light and seams read), `--surface-overlay` (glass cards over the canvas), `--text-primary`, `--text-secondary`, `--accent-primary` (a warm sport colour for Add To Cart), `--state-focus` (hover, focus rings, the badge pulse). Hex values are left open.
- **Layout:** editorial headlines over short technical copy, a 1200px band, and a hook that re-measures the 3D framing on every screen size so the HTML stays lined up with the object.
- **Sections:** hero, materials (scroll turns and scales the ball, then a close look at the pebbles and seams), a narrative stage with camera moves, then a podium with variants and Add To Cart.
- **Cart flight:** project the ball's 3D centre to screen pixels, measure the cart icon at click time, fly a light clone along a Bezier curve whose top is clamped inside the screen, shrink and spin it on the way, play a whoosh and a pop, then bounce the icon, bump the badge and glow it. Quick clicks each send their own ball.
- **Frame pacing:** lower the pixel ratio and the shader work when frames get slow.

**Borrow:** the cart flight, measured fresh every time, and sounds made in code instead of files.
**Avoid:** locking the button during a flight, a straight-line path, and a stage so bright the rim light disappears.

## Jsmfolio

![Jsmfolio](./Jsmfolio.webp)

**The idea:** the portfolio is a computer. There is no page to scroll, only a desktop with a menu bar, folders, a dock and windows you drag around. Each app holds one part of a normal portfolio. The live copy in the museum is [A Desktop For A Homepage](../Design%20Museum/index.html#desktop).

- **Apps as sections:** the file window holds the projects, the browser the articles, the photo app the gallery, the terminal the skills and the address book the contact links. Each project is a folder with a text file, a link, a picture and a design file inside.
- **Wallpaper colours:** violet `#5239cc` to `#2315a4` in the sky, deep blue `#012a96` and `#0137b4` below, a pale ridge `#3f6abe` and near-black `#020a53` in the folds. The headline is `#e5e7eb`.
- **Window colours:** white with `#f9fafb` bars and side panels, `#dbeafe` behind the selected row, window lights `#ff6157`, `#ffc030` and `#2acb42`, folders `#71cdf5`. The dark theme is `#1e1e1e` with `#323232` bars and `#464646` for the selected row. The wallpaper stays the same in both.
- **Type:** Georama for the welcome only: one thin line at 30px, then one italic word at 128px. Everything else is a plain sans (it looks like Inter) at about 14px, and the terminal is monospace.
- **Swelling letters:** the letters near the mouse go from weight 400 to 900, and in the thin line from 100 to about 500. The effect fades over about 280px and the word grows by a tenth.
- **Dock:** 45px icons that grow by 25% and rise about 15px, with the next icon up by about 7%. A pale blue label sits above the one you point at.
- **Windows:** they open a little apart from each other, so you see there are several, and come to the front when opened.
- **On a phone:** the desktop turns into a phone's home screen with two app icons and a dock of four. Windows become full screens with Go Back at the top.

**Borrow:** one falloff curve for the letters and the icons, a metaphor that is kept all the way down to phones, one large word on a quiet page.
**Avoid:** folders and menu words that are not real buttons (a keyboard can't reach them), windows that can be dragged so far left that their close button is gone, and Apple's own icons and wallpaper. The museum's copy draws its own.

A demo site by [JavaScript Mastery](https://jsmastery.com/), live at [jsmfolio.netlify.app](https://jsmfolio.netlify.app/). Colours and sizes were measured from the page on 2026-12-28, not read from its code.

## Kix x 3D Studio

![Kix x 3D Studio](./Kix%20x%203D%20Studio.webp)

**The idea:** a streetwear shop and a 3D studio in one screen. Nothing scrolls. The shoe waits beside a headline, then comes to the middle while glass panels slide in around it, and the page stays black and white so the shopper's colours do the talking. The full system is in [Kix x 3D Studio.md](./Kix%20x%203D%20Studio.md), and the shoe hangs in the museum ([Tap The Shoe To Colour It](../Design%20Museum/index.html#studio)).

- **Stack:** React Three Fiber and Drei, with soft studio light and a contact shadow. `maath` or Framer Motion for the moves.
- **Colour:** canvas `#F4F4F5`, glass panels at 80% white with a 12px blur, solid white cards, borders at 10% ink, ink `#111111` and `#52525B`. One accent, bound to the swatch in hand (`#EFBD48` to start, `#111111` when the product has no colour).
- **Type:** Inter or Plus Jakarta Sans. Headlines at 800 with -0.04em tracking, 14px body, and 11px spaced capitals for part names and prices.
- **Two states, one stage:** a landing (headline, one line, one Customize Now pill, the shoe turning slowly) and a customizer. The same model moves between them in 0.45s with `[0.22, 1, 0.36, 1]`.
- **Customizer:** a glass rail on the left (colours, parts, a picture or pattern), a small product card on the right (name, price, sizes, Add To Bag), a pill of switches at the bottom.
- **Bag:** a drawer that keeps the exact pair, shown as one dot of colour per part.

**Borrow:** one stage for the shop and the editor, an accent that comes from the product, and colour dots as a receipt.
**Avoid:** Drei's `Environment` presets on a live site (they load from a CDN, and Drei's own docs say not to use them in production; host the light file yourself), and three floating panels on a phone, where they cover the product. The museum's copy folds them into one sheet.
**Decide first:** what the accent colours. The system names the token but gives it no job, since buttons and active chips are ink. The museum uses it for the bag's counter and the glow on the floor. Pick one kind of motion too: a damped camera has no fixed length, so it can't also run for exactly 0.45s on a curve.
