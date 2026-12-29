# 🖼️ Design Museum

Walk through rooms of design ideas saved from projects that are gone. The pieces on the walls work, and each has a placard that says what to borrow, what to avoid and how to build it.

**[Visit the museum →](https://archive-mountain.netlify.app/Designs/Design%20Museum/index.html)**

![The museum's lobby, with thirteen small framed pictures](Screenshot.png)

## The Rooms

1. **One Light For The Whole Page**: a black hole lights everything under it, and follows your mouse
2. **The Staggered Page Wipe**: three sheets of colour hide the page change
3. **One Colour, Everywhere**: one hue slider recolours a whole page
4. **Your Picture On The Product**: any picture slides behind a phone case, without leaving your computer
5. **A Mascot For Quiet Moments**: a hippo that only appears when the page would feel empty
6. **Toys That Knock Back**: floating shapes that spin, change colour and make a sound
7. **Rules That Tick Themselves Off**: the line under a field is its strength bar
8. **Saved Camera Shots**: scroll between three views of a camera, then turn it yourself
9. **Scrolling Pours The Drink**: a glass that fills only while you scroll
10. **Snow On The Edge**: snow that settles on a card
11. **Into The Cart**: Add To Cart flies the ball out of the 3D stage and into the cart, from the Slam Dunk 3D Style design system
12. **A Desktop For A Homepage**: a portfolio that is a computer screen, where letters and dock icons swell near the mouse, from the jsmfolio portfolio
13. **Tap The Shoe To Colour It**: a 3D shoe that is its own menu, where you tap the upper, sole or laces and pick a colour, from the Kix x 3D Studio design system

Walk with the arrow keys, the mouse wheel or the map on the floor. Copy The Recipe puts the main lines of code for a room on your clipboard.

## Add A Room

The museum is where design ideas go when a project is retired, or when another site has something worth keeping.

1. Write the longer notes in [`Designs/Inspiration/README.md`](../Inspiration/README.md).
2. Add the room to the list in `rooms.js`: copy a neighbour and change every field. Pick the one idea that is worth touching, and give it a wall colour its neighbours don't have.
3. Add the live piece as `exhibits/<id>.js`. It exports `mount(stage)`, and may return `start`, `stop` and `wheel`. No time for one yet? Put a picture in this folder and give the room `picture: "pictures/<id>.webp"` and an `alt` text instead. It hangs in the frame until the piece is built.
4. Run `node --test`, add the room to the list above and retake `Screenshot.png`.

The lobby, the floor map and the room count follow the list by themselves.

## Run It

There is nothing to install or build. Serve the repo's root folder with any static server, since the snow room uses [`Effects/Snow Drift`](../../Effects/Snow%20Drift/). `node --test` in this folder checks the rooms.

## How It's Made

Plain JavaScript and CSS, with no libraries. The black hole, the toys, the camera, the ball and the shoe are drawn by small WebGL shaders.

- `rooms.js` holds the text, colours and recipe of each room
- `museum.js` builds the rooms and does the walking
- `exhibits/` has one file per piece, and `exhibits/helpers.js` what they share

The longer design notes are in [`Designs/Inspiration`](../Inspiration/README.md). The black hole and page wipe ideas come from templates by Sanidhya Kumar Verma (MIT), the camera shots and pouring drink from JavaScript Mastery tutorials, and the desktop from their [jsmfolio](https://jsmfolio.netlify.app/) demo site. All the pieces here were written from scratch.
