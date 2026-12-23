import { shared, span, together } from "../lab.js";
import { brightness } from "../painting.js";
import { APART } from "../sync.js";
import { $, bars, lesson, ms, times, whole } from "./ui.js";

const WAYS = {
  none: { name: "No Rules", note: "Everyone adds straight to the shared totals." },
  one: { name: "One Lock", note: "Only the worker holding the lock may add." },
  each: { name: "A Lock Per Shade", note: "Workers wait only when they need the same shade." },
  atomic: { name: "One Unbroken Step", note: "The processor reads, adds and writes in one go." },
  own: { name: "Own Counts First", note: "Everyone counts alone, then the 4 lists are added up." },
};
const SHADES = 8;
let picked = "none";
let results;
let right;

const fill = bars($("count-ways"), WAYS, (way) => {
  picked = way;
  if (results) show();
});

lesson("counting", async (image) => {
  const n = image.width * image.height;
  const grey = brightness(image, new Float32Array(n));
  const shades = shared(Uint8Array, n);
  right = Array(SHADES).fill(0);
  grey.forEach((g, i) => right[(shades[i] = Math.min(SHADES - 1, g >> 5))]++);

  const found = {};
  for (let round = 0; round < 3; round++) {
    for (const way of Object.keys(WAYS)) {
      const totals = shared(Int32Array, SHADES);
      const job = { task: "count", shades, totals, locks: shared(Int32Array, SHADES * APART), way };
      const time = span(await together(Array(4).fill(job)));
      found[way] = { time: Math.min(time, found[way]?.time ?? Infinity), totals: [...totals], lost: n - totals.reduce((a, b) => a + b) };
    }
  }
  results = found;
  fill(Object.fromEntries(Object.entries(results).map(([way, r]) => [way, { parts: [r.time], text: `${ms(r.time)}, ${r.lost ? `${whole(r.lost)} lost` : "none lost"}` }])));
  show();
}, { shares: true });

function show() {
  const { time, totals, lost } = results[picked];
  const all = right.reduce((a, b) => a + b);
  const top = Math.max(...right);
  $("shades").innerHTML = right
    .map((r, i) => {
      const grey = Math.round(((i + 0.5) / SHADES) * 255);
      const missing = Math.max(0, r - totals[i]);
      return `<li title="${whole(totals[i])} counted of ${whole(r)}"><span class="lost" style="height:${(missing / top) * 100}%"></span><span class="counted" style="height:${(Math.min(r, totals[i]) / top) * 100}%"></span><i style="background:rgb(${grey} ${grey} ${grey})"></i></li>`;
    })
    .join("");
  $("shades").setAttribute("aria-label", `Pixels in 8 shades from dark to bright. ${whole(all - lost)} of ${whole(all)} were counted.`);
  const slower = time / results.own.time;
  const slow = slower > 1.15 ? ` It took ${times(slower)} as long as counting alone first.` : "";
  $("count-note").textContent = {
    none: lost
      ? `${whole(lost)} of ${whole(all)} pixels went missing. Run it again and the number changes, which makes mistakes like this so hard to find.`
      : "Nothing went missing this time, but that was luck. Run it again.",
    one: `Every pixel is counted, but the workers spend their time queueing for one lock.${slow}`,
    each: `Eight locks mean shorter queues. Taking a lock for every single pixel still costs a lot.${slow}`,
    atomic: `No lock at all, yet the workers still pass the same few totals back and forth.${slow}`,
    own: "The best sharing is hardly any. The workers meet once, at the very end.",
  }[picked];
}
