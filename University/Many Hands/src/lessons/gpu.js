import { foldRounds, splitTeams } from "../fold.js";
import { GPU_WAYS, filterOnGpu, openGpu, sumOnGpu } from "../gpu.js";
import { brightness } from "../painting.js";
import { edgeAt, edgeWeights } from "../tasks.js";
import { $, bars, choose, lesson, ms, times, whole } from "./ui.js";

const REACH = 3;
const THREADS = 16;
const TEAM = 4;
const NUMBERS = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3];

const fill = bars($("gpu-ways"), GPU_WAYS);
const foldWay = choose($("fold-way"), "fold-way", { pairs: "Neighbours First", fold: "Fold In Half" }, drawFold);

lesson("gpu", async (image) => {
  const gpu = await openGpu();
  if (!gpu) {
    $("gpu-ways").hidden = true;
    $("gpu-note").textContent = "This browser can't reach a graphics card. Current versions of Chrome and Edge usually can. The drawing below works everywhere.";
    return;
  }
  const { width, height } = image;
  const grey = brightness(image, new Float32Array(width * height));
  const weights = edgeWeights(REACH);
  const { ways, trip } = await filterOnGpu(gpu, { grey, width, height, weights, reach: REACH });
  fill(Object.fromEntries(Object.entries(ways).map(([way, r]) => [way, { parts: [r.ms], text: ms(r.ms) }])));

  // One worker does a tenth of the rows, so the page doesn't freeze.
  const start = performance.now();
  const out = new Float32Array(width);
  for (let y = 0; y < height; y += 10) for (let x = 0; x < width; x++) out[x] = edgeAt(grey, width, height, weights, REACH, x, y);
  const processor = (performance.now() - start) * 10;

  const { info, limits } = gpu;
  const card = [info.vendor, info.architecture].filter(Boolean).join(" ");
  $("gpu-card").textContent =
    `${card ? `Your browser calls your card "${card}". ` : ""}It lets a page start teams of up to ${whole(limits.maxComputeInvocationsPerWorkgroup)} threads, ` +
    `which share ${whole(limits.maxComputeWorkgroupStorageSize / 1024)} KB of fast memory.`;

  const order = Object.keys(ways).sort((a, b) => ways[a].ms - ways[b].ms);
  const [best, worst] = [ways[order[0]].ms, ways[order.at(-1)].ms];
  $("gpu-note").textContent =
    `On your graphics card, "${GPU_WAYS[order[0]].name}" was ${times(worst / best)} faster than "${GPU_WAYS[order.at(-1)].name}", with the same sums. ` +
    `One processor core would need about ${ms(processor)}. Filtering one picture and fetching the result takes ${ms(trip)}` +
    (trip > best * 3 ? `, and only ${ms(best)} of that is filtering. A graphics card pays off when it gets a lot to do per trip.` : ".");

  const numbers = Uint32Array.from(grey, Math.round);
  const folded = await sumOnGpu(gpu, numbers);
  const right = numbers.reduce((a, b) => a + b);
  $("fold-real").textContent =
    `Your graphics card just did this for real, in teams of 256. It folded the brightness of all your pixels from ${folded.counts.map(whole).join(" to ")}. ` +
    `The sum is ${whole(folded.sum)}, ${folded.sum === right ? "the same as the processor gets" : `but the processor gets ${whole(right)}`}.`;
});

function drawFold() {
  const rounds = foldRounds(NUMBERS, foldWay());
  let split = 0;
  const row = (name, numbers, pairs, note) => {
    const cells = numbers.map((n, t) => {
      const state = !pairs ? "" : pairs.some((p) => p.thread === t) ? "busy" : pairs.some((p) => p.from === t) ? "given" : "idle";
      return `<i class="${state}">${state === "idle" || state === "given" ? "" : n}</i>`;
    });
    const teams = Array.from({ length: THREADS / TEAM }, (_, t) => `<span>${cells.slice(t * TEAM, (t + 1) * TEAM).join("")}</span>`);
    return `<li><b>${name}</b><div aria-hidden="true">${teams.join("")}</div><small>${note}</small></li>`;
  };
  const rows = rounds.map(({ pairs, row: numbers }, i) => {
    const mixed = splitTeams(pairs, THREADS, TEAM);
    split += mixed;
    return row(`Round ${i + 1}`, numbers, pairs, `${mixed || "No"} ${mixed === 1 ? "team" : "teams"} partly idle`);
  });
  $("fold").innerHTML = row("Start", NUMBERS, null, "16 threads, 4 per team") + rows.join("");
  $("fold-note").textContent =
    foldWay() === "pairs"
      ? `Every thread adds its neighbour's number. The sum is right, but a team moves in step, so its idle threads have to sit through each round: ${split} times in all.`
      : `The front half adds the back half. Now whole teams work while other whole teams are free for something else. Only ${split} teams were partly idle.`;
}
drawFold();
