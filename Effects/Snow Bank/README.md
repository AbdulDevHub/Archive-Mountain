# Snow Bank

A bank of snow lies along the bottom of the page, with a snowman standing in it. Move the mouse through the snow (or drag a finger) to push it out of the way, and click the snowman to make him throw a snowball. The X clears the snow away.

![Snow Bank](./Screenshot.png)

## Files

- `index.html`: the demo page (a headline over the bank, with a close button and a Let it snow button to bring it back).
- `snow-bank.js`: the whole effect, one function with no libraries. It draws on a canvas and adds its own canvas, push strip and snowman button to the host.

## Use it on another page

Give the host `position: fixed` (or absolute) along the bottom of the page, `overflow: hidden` and `pointer-events: none`, so only the snow and the snowman take the pointer (see `.bank` in `index.html`). Then:

```js
const bank = createSnowBank({
  host: document.querySelector(".bank"),
  // optional: flakes, depth, maxDepth, plow (how wide the pointer pushes), inset, snowmanAt (0 to 1, or null),
  // scale, label (the snowman button's name), and the colours snow, shade, low, speck, scarf, scarfDark, nose,
  // coal, stick, shadow (shade as six-digit hex)
});
bank.throwSnowball(); // bank.addSnow(10); bank.pause(); bank.resume(); bank.destroy();
```

The snowman is a real button, so Tab reaches him and Enter makes him throw. Give `.snow-bank__snowman:focus-visible` an outline.

## How it works

- The bank is a row of 3px columns. The pointer is a round plough: snow above its bottom edge is taken out and dropped just ahead of it, so pushing builds a ridge and leaves a dip. Steep slopes slide sideways a little, and flakes that land fill the dips back in without growing the bank.
- The snowman stands on columns the plough leaves alone. He is drawn before the bank, so the snow covers his base.
- A throw winds his left arm up over his head, swings it forward and lets go. The snowball's arc is worked out to land on a random spot of the bank, with its top kept inside the host, and it bursts into crumbs and a small heap where it lands. Quick clicks queue up to three more throws.

With Reduce Motion on, no snow falls, and a snowball lands at once instead of flying. Pushing still works, because it only moves when you do.

Colours and type come from the Snowfall notes in [`Designs/Inspiration`](../../Designs/Inspiration/README.md#snowfall). It sits beside [Snow Drift](../Snow%20Drift/), which piles snow on a card.
