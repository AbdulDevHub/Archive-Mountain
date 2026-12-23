import { canShare, shared, span, together } from "../lab.js";
import { APART } from "../sync.js";
import { $, bars, lesson, ms, times } from "./ui.js";

const SIZES = Array.from({ length: 13 }, (_, i) => 2 ** (14 + i)); // 16 KB to 64 MB
const GAPS = { near: 1, apart: 2 * APART, own: 0 };
const size = (bytes) => (bytes < 2 ** 20 ? `${bytes / 1024} KB` : `${bytes / 2 ** 20} MB`);

const fillWalk = bars($("walk"), {
  rows: { name: "Along The Rows", note: "The next number is right next door." },
  columns: { name: "Down The Columns", note: "The next number is 8 KB away." },
});
const fillTally = bars($("tally"), {
  near: { name: "Counts Side By Side", note: "4 counts share one block of memory." },
  apart: { name: "Counts 128 Bytes Apart", note: "Each count has a block to itself." },
  own: { name: "Kept In Hand", note: "Written to memory once, at the end." },
});

let ladder;
addEventListener("resize", () => ladder && drawLadder(ladder));

lesson("memory", async () => {
  const [walk] = await together([{ task: "walk", size: 2048 }]);
  fillWalk({ rows: { parts: [walk.rows], text: ms(walk.rows) }, columns: { parts: [walk.columns], text: ms(walk.columns) } });

  [ladder] = await together([{ task: "ladder", sizes: SIZES, steps: 4e5 }]);
  drawLadder(ladder);

  let near = 0;
  if (canShare) {
    const best = {};
    for (let round = 0; round < 2; round++) {
      for (const [key, gap] of Object.entries(GAPS)) {
        const time = span(await together(Array(4).fill({ task: "tally", cells: shared(Int32Array, 8 * APART), gap, times: 1e7 })));
        best[key] = Math.min(time, best[key] ?? Infinity);
      }
    }
    near = best.near / best.apart;
    fillTally(Object.fromEntries(Object.entries(best).map(([key, t]) => [key, { parts: [t], text: ms(t) }])));
  } else $("tally").textContent = "This part needs shared memory, which is switched off here.";

  const far = ladder.at(-1).ns / Math.min(...ladder.map((l) => l.ns));
  $("memory-note").textContent =
    `The same sum took ${times(walk.columns / walk.rows)} as long down the columns. A step through 64 MB took ${times(far)} as long as one through the closest memory.` +
    (near > 1.15 ? ` And 4 workers who never touched each other's counts still took ${times(near)} as long, just because the counts were neighbours.` : "");
});

function drawLadder(steps) {
  const box = $("ladder");
  const W = Math.max(280, Math.min(720, box.clientWidth));
  const H = Math.round(170 + W * 0.22);
  const [left, right, top, bottom] = [52, 16, 28, 48];
  const highest = Math.max(...steps.map((s) => s.ns));
  const tick = [2, 5, 10, 20, 50, 100, 200, 500].find((t) => highest / t <= 5) ?? 1000;
  const most = Math.ceil(highest / tick) * tick;
  const x = (i) => left + (i / (steps.length - 1)) * (W - left - right);
  const y = (ns) => H - bottom - (ns / most) * (H - top - bottom);
  let art = "";
  for (let ns = 0; ns <= most; ns += tick) art += `<line x1="${left}" x2="${W - right}" y1="${y(ns)}" y2="${y(ns)}" stroke="#dedbe9"/><text x="${left - 8}" y="${y(ns) + 5}" text-anchor="end">${ns} ns</text>`;
  steps.forEach((s, i) => {
    if (i % 4 === 0) art += `<text x="${x(i)}" y="${H - bottom + 22}" text-anchor="${i === steps.length - 1 ? "end" : "middle"}">${size(s.bytes)}</text>`;
  });
  art += `<text x="${(left + W - right) / 2}" y="${H - 4}" text-anchor="middle">Memory In Use</text>`;
  art += `<polyline points="${steps.map((s, i) => `${x(i)},${y(s.ns)}`)}" fill="none" stroke="#6a4ce2" stroke-width="2" stroke-linejoin="round"/>`;
  art += steps.map((s, i) => `<circle cx="${x(i)}" cy="${y(s.ns)}" r="4" fill="#6a4ce2" stroke="#fff" stroke-width="2"/>`).join("");
  const table = steps.map((s) => `<tr><th scope="row">${size(s.bytes)}</th><td>${s.ns.toFixed(1)} ns</td></tr>`).join("");
  const open = box.querySelector("details")?.open ? " open" : "";
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Time for one step: ${steps[0].ns.toFixed(1)} nanoseconds with 16 KB in use, ${steps.at(-1).ns.toFixed(1)} with 64 MB.">${art}<line class="cross" y1="${top}" y2="${H - bottom}" stroke="#56546f" visibility="hidden"/></svg><p class="chart-tip" hidden></p><details${open}><summary>Show The Numbers</summary><table><thead><tr><th scope="col">Memory In Use</th><th scope="col">Time Per Step</th></tr></thead><tbody>${table}</tbody></table></details>`;

  const svg = box.querySelector("svg");
  const cross = box.querySelector(".cross");
  const tip = box.querySelector(".chart-tip");
  svg.addEventListener("pointermove", (event) => {
    const real = svg.getBoundingClientRect();
    const at = ((event.clientX - real.left) / real.width) * W;
    const i = Math.max(0, Math.min(steps.length - 1, Math.round(((at - left) / (W - left - right)) * (steps.length - 1))));
    cross.setAttribute("x1", x(i));
    cross.setAttribute("x2", x(i));
    cross.setAttribute("visibility", "visible");
    tip.hidden = false;
    tip.textContent = `${size(steps[i].bytes)}: ${steps[i].ns.toFixed(1)} ns`;
    tip.style.left = `${(x(i) / W) * real.width + (i > 6 ? -10 : 10)}px`;
    tip.style.top = "4px";
    tip.style.transform = i > 6 ? "translateX(-100%)" : "";
  });
  svg.addEventListener("pointerleave", () => {
    cross.setAttribute("visibility", "hidden");
    tip.hidden = true;
  });
}
