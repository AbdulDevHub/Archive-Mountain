# UNO: A Card Game By The Fire

UNO against up to three computer players, or a friend on the same screen, played around a 3D campfire. When a card lands, the fire flares and its colour sweeps out over the ground, up the mountains and into the sky.

![The campsite during a game](Screenshot.png)

## Features

- **The scene shows the colour in play.** The whole valley takes on the colour you have to match.
- **Shapes as well as colours.** Red is a triangle, yellow a circle, green a square and blue a diamond.
- **Calling UNO.** Press UNO! when you play your second-last card. Forget, and the computers catch you after a few seconds. Computers forget too, and you can catch them.
- **Fair computers.** They look only at their own cards and at how many cards the next player holds.
- **Works without 3D.** If the browser can't draw the scene, the same game runs on a flat table.
- **Mouse, touch or keyboard.** Arrows choose a card, Enter plays it, D draws, K keeps a drawn card, U calls UNO, C catches.

## House Rules

- You can play a drawn card at once if it fits, or keep it.
- Draw cards don't stack, and a Wild Draw Four can be played at any time.
- With two players, Reverse skips the other player.

## Run It

There is no build step. Serve this folder with any static server, for example:

```
npx serve .
```

Run the tests with `npm test`.

## How It Is Made

| File | What it does |
|---|---|
| `src/rules.js` | The rules and the computer players, with no drawing |
| `src/scene.js` | The 3D campsite, the flying cards and the colour wave |
| `src/cards.js` | Draws the card faces |
| `src/main.js` | Turns, buttons and messages |
| `src/sound.js` | Sounds made in the browser |
| `vendor/three.js` | Only the parts of [Three.js](https://threejs.org) 0.187 the scene uses (MIT) |

`vendor/three.js` is a bundle of the `THREE.*` names in `src/scene.js`. If the scene needs another one, make the bundle again with a tool such as Rolldown.

Fonts: Lilita One and Outfit, both under the SIL Open Font License.

UNO is a trademark of Mattel. This is a personal practice project with its own card designs.
