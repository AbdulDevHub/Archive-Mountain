# Effects

Small visual effects: cursors, WebGL fluids, loaders, hover states, sliders and layouts. Each one lives in its own folder with an `index.html`, so you can copy a folder straight into another site.

**[Try them in the Effects Playground →](https://archive-mountain.netlify.app/Effects/Playground/)**

The [Playground](./Playground) is one page that loads each effect's folder in a live preview, with a picture strip, keyboard arrows, deep links (`#fire-cursor`) and links to the source. Its list is [`Playground/effects.json`](./Playground/effects.json): add an entry there to show a new effect, then run `Playground/tools/make-thumbs.py` for its picture.


Sky Diving Parallax Cat and Pay Card are React apps, so the full build compiles them and the Playground loads the built pages.
