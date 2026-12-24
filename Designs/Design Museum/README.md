# 🖼️ Design Museum

Walk through ten rooms of design ideas saved from projects that are gone. Every piece on the walls works, and each has a placard that says what to borrow, what to avoid and how to build it.

**[Visit the museum →](https://archive-mountain.netlify.app/Designs/Design%20Museum/index.html)**

![The museum's lobby, with ten small framed pictures](Screenshot.png)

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

Walk with the arrow keys, the mouse wheel or the map on the floor. Copy The Recipe puts the main lines of code for a room on your clipboard.

## Run It

There is nothing to install or build. Serve the repo's root folder with any static server, since the snow room uses [`Effects/Snow Drift`](../../Effects/Snow%20Drift/). `node --test` in this folder checks the rooms.

## How It's Made

Plain JavaScript and CSS, with no libraries. The black hole, the toys and the camera are drawn by small WebGL shaders.

- `rooms.js` holds the text, colours and recipe of each room
- `museum.js` builds the rooms and does the walking
- `exhibits/` has one file per piece, and `exhibits/helpers.js` what they share

The longer design notes are in [`Designs/Inspiration`](../Inspiration/README.md). The black hole and page wipe ideas come from templates by Sanidhya Kumar Verma (MIT), and the camera shots and pouring drink from JavaScript Mastery tutorials. All the pieces here were written from scratch.
