import { shared, together } from "../lab.js";
import { brightness } from "../painting.js";
import { APART } from "../sync.js";
import { edgeWeights } from "../tasks.js";
import { $, choose, lesson, ms, timeline } from "./ui.js";

const REACH = 3;
const weights = edgeWeights(REACH);
const split = choose($("edge-split"), "edge-split", { rows: "Blocks Of Rows", turns: "Every 4th Row", columns: "Columns", tiny: "Tiny Tiles", large: "Larger Tiles" }, () => go());
$("edge-wait").addEventListener("change", () => go());

const FLAT = [243, 242, 248];
const DARKER = [37, 36, 63];
const BRIGHTER = [244, 114, 48];

/** Pale where nothing changes, dark or orange on the two sides of an edge. */
function paint(data, at, v) {
  const to = v < 0 ? DARKER : BRIGHTER;
  const t = Math.min(1, (Math.abs(v) * 2) ** 0.7);
  for (let c = 0; c < 3; c++) data[at + c] = FLAT[c] + (to[c] - FLAT[c]) * t;
  data[at + 3] = 255;
}

const go = lesson("edges", async (image) => {
  const { width, height } = image;
  const n = width * height;
  const grey = brightness(image, shared(Float32Array, n));
  const tiles = split() === "tiny" || split() === "large";
  const run = async (wait) => {
    const range = shared(Float32Array, 2);
    range.set([Infinity, -Infinity]);
    const done = shared(Uint8ClampedArray, n);
    const job = { task: "edges", grey, width, height, weights, reach: REACH, found: shared(Float32Array, n), done, range, sync: shared(Int32Array, 3 * APART), split: tiles ? "tiles" : split(), tile: split() === "tiny" ? 2 : 32, together: wait };
    const team = await together(Array(4).fill(job));
    return { team, done, flat: (-range[0] / (range[1] - range[0])) * 255 };
  };
  const waiting = await run(true);
  const wait = $("edge-wait").checked;
  const { team, done } = wait ? waiting : await run(false);

  const picture = new ImageData(width, height);
  let wrong = 0;
  for (let i = 0; i < n; i++) {
    paint(picture.data, i * 4, (done[i] - waiting.flat) / 128);
    if (Math.abs(done[i] - waiting.done[i]) > 4) wrong++;
  }
  $("edge-picture").getContext("2d").putImageData(picture, 0, 0);

  const total = timeline(
    $("edge-time"),
    { filter: "Step 1, Filter", wait: "Waiting For The Others", stretch: "Step 2, Stretch" },
    team.map((r, i) => ({
      name: `Worker ${i + 1}`,
      blocks: [
        { kind: "filter", start: r.start, end: r.found },
        { kind: "wait", start: r.found, end: r.resumed },
        { kind: "stretch", start: r.resumed, end: r.end },
      ],
    })),
  );
  $("edge-note").textContent = wait
    ? `Done in ${ms(total)}. ` +
      {
        rows: "Rows lie next to each other in memory, so each worker reads its own stretch.",
        turns: "Rows are dealt out like cards. That helps when some parts are slower than others, but here every pixel is the same work.",
        columns: "Every worker reads a bit of every row, so all of them touch the same stretches of memory.",
        tiny: "Workers take the next tile of 2 by 2 pixels from a queue. Nobody runs out of work, but each tile means a trip to the lock.",
        large: "Workers take the next tile of 32 by 32 pixels from a queue. That takes about 250 times fewer trips to the lock than tiny tiles.",
      }[split()]
    : wrong
      ? `Without the meeting, ${Math.round((wrong / n) * 100)}% of the pixels came out in the wrong shade. Workers who finished early used a darkest and brightest value that weren't final${tiles ? ", and some stretched pixels that nobody had filtered yet" : ""}.`
      : "The picture came out right this time, but only because nobody was early enough to use the wrong numbers.";
}, { shares: true });
