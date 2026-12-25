# Snow Drift

Snow falls and slowly piles up on a dark card. Drag across the drift to roll a snowball that grows as it picks up snow, then drop it over either side and it tumbles off. Let go on the drift and the ball stays there until you pick it up again.

![Snow Drift](./Screenshot.png)

## Files

- `index.html`: the demo page (a message card under a drift, with Add snow and Clear buttons).
- `snow-pile.js`: the whole effect, one function with no libraries. It draws on a canvas over the scene.

## Use it on another page

Give the scene `position: relative; overflow: hidden`, put a full-size canvas in it with `pointer-events: none`, and lay an invisible strip with `touch-action: none` over the top of the card for dragging (see `.grab-zone` and `.snow` in `index.html`). Then:

```js
const pile = createSnowPile({
  host: document.querySelector(".scene"),   // what the snow covers
  card: document.querySelector("#card"),    // what the snow settles on
  zone: document.querySelector(".grab-zone"),
  canvas: document.querySelector(".snow"),
  // optional: flakes, fallRate, maxDepth, maxBall, and the colours snow, shade, low, ballLow, ballEdge, shadow
  // (snow and shade as six-digit hex)
  // optional extras: snowman (0 to 1 along the card) puts a snowman on the drift, with snowmanScale, label and the
  // colours scarf, scarfDark, nose, coal, stick; push: true lets a passing mouse push the snow aside (plow sets how wide)
});
pile.addSnow(10); // pile.roll(0.1, 0.7) sends a snowball along by itself; pile.throwSnowball(); pile.clear(); pile.pause(); pile.resume(); pile.destroy();
```

Leave out `canvas` and it makes its own. Works with a mouse, a pen or a finger.

## How it works

- The drift is a row of 4px columns. A flake that lands adds a soft bump of snow where it hits; steep slopes slide sideways and snow at the ends spills off, so the drift keeps a rounded shape. It is drawn from a blurred copy of the columns.
- Nearer flakes are bigger, faster and brighter. Far ones fall behind the card.
- The held ball eases toward the pointer and takes a little snow from each column it rolls over, so it grows and leaves a dip. Let go past either end and it falls with the speed you threw it, shedding crumbs.
- With `push`, the mouse is a round plough when no button is down: snow above its bottom edge is dropped just ahead of it. It skims, always leaving a thin layer, so a press straight after still finds snow and rolls a snowball.
- With `snowman`, a snowman stands on columns nothing else digs or piles. Click him (or Tab to him and press Enter) and he winds up and throws a snowball that bursts on the drift. He comes from the [Snow Bank](../Snow%20Bank/) effect, which puts him in a bank along the bottom of a page instead.

With Reduce Motion on, no snow falls, the drift starts full and a dropped ball disappears instead of falling. Rolling still works, because it only moves when you do.

Colours and type come from the Snowfall notes in [`Designs/Inspiration`](../../Designs/Inspiration/README.md#snowfall).
