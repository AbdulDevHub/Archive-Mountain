import { paint } from "./crew.js";
import { PIECES, SPLITS } from "./schedule.js";
import { WIDTH, HEIGHT } from "./render.js";
import { drawChart } from "./chart.js";
import { COLOURS } from "./colours.js";
import { alone } from "./lab.js";
import { noPainting, share as sharePainting } from "./painting.js";
import "./lessons/index.js";

const REPLAY = 7000; // how long a replay takes, in milliseconds
const FLASH = 420; // how long a finished piece keeps its worker's colour

const $ = (id) => document.getElementById(id);
const picture = $("picture").getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const choice = { workers: 4, split: "strips", size: "medium" };
let seed = 2;
let run = null;
let previous = null;
let moment = 0;
let playing = false;
let busy = false;
let again = false;
let focus = -1; // the worker being pointed at

/* Choices */

function radio(group, value, label) {
  return `<input type="radio" name="${group}" value="${value}" ${String(choice[group]) === String(value) ? "checked" : ""}>${label}`;
}

function pattern(split) {
  const owner = {
    strips: (i) => Math.floor(i / 8),
    turns: (i) => i % 3,
    next: (i) => [0, 1, 2, 0, 1, 0, 2, 0, 1, 0, 2, 1, 1, 2, 0, 2, 1, 0, 2, 0, 1, 2, 0, 1][i],
    shrink: (i) => [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 0, 0, 0, 1, 1, 2, 0, 1, 2][i],
  }[split];
  let out = "";
  for (let i = 0; i < 24; i++) {
    out += `<rect x="${(i % 6) * 10}" y="${Math.floor(i / 6) * 10}" width="9" height="9" fill="${COLOURS[owner(i)]}"/>`;
  }
  return `<svg viewBox="0 0 59 39" aria-hidden="true">${out}</svg>`;
}

$("workers").innerHTML = COLOURS.map(
  (colour, i) => `<label style="--worker:${colour}">${radio("workers", i + 1, `<span>${i + 1}</span>`)}</label>`,
).join("");
$("splits").innerHTML = Object.entries(SPLITS)
  .map(([key, s]) => `<label>${radio("split", key, `${pattern(key)}<b>${s.name}</b>`)}</label>`)
  .join("");
$("sizes").innerHTML = Object.entries(PIECES)
  .map(([key, p]) => `<label>${radio("size", key, `<span>${p.name}</span>`)}</label>`)
  .join("");

function showCrew() {
  [...$("workers").children].forEach((label, i) => label.classList.toggle("on", i < choice.workers));
  $("split-note").textContent = SPLITS[choice.split].note;
}

let wait;
$("choices").addEventListener("change", ({ target }) => {
  choice[target.name] = target.name === "workers" ? Number(target.value) : target.value;
  showCrew();
  clearTimeout(wait);
  wait = setTimeout(start, 250);
});
$("choices").addEventListener("submit", (event) => {
  event.preventDefault();
  start();
});
$("new-scene").addEventListener("click", () => {
  seed = (seed % 60) + 1;
  start();
});

/* A real run */

const seconds = (ms) => `${(ms / 1000).toFixed(2)} s`;

async function start() {
  if (busy) {
    again = true;
    return;
  }
  busy = true;
  stop();
  $("play").disabled = $("time").disabled = $("race").disabled = true;
  $("headline").textContent = "Painting For Real";
  $("caption").textContent = "The replay starts as soon as the last piece is done.";
  try {
    do {
      again = false;
      const settings = { seed, workers: choice.workers, split: choice.split, grid: PIECES[choice.size], width: WIDTH, height: HEIGHT };
      const result = await alone(() => paint(settings));
      if (!again) show(result);
    } while (again);
  } catch {
    fail();
  }
  busy = false;
  $("race").disabled = false;
  $("play").disabled = $("time").disabled = !run;
}

function fail() {
  noPainting();
  $("headline").textContent = "The Workers Couldn't Start";
  $("caption").textContent = "This page needs a browser that supports module workers. Try a current version of Chrome, Edge, Firefox or Safari.";
}

function show(result) {
  previous = run?.seed === seed ? run.total : null;
  run = { ...result, seed };
  for (const r of run.records) {
    const tile = new ImageData(r.pixels, r.w, r.h);
    r.tile = tile;
    r.pixels = null;
  }
  finished.getContext("2d").clearRect(0, 0, WIDTH, HEIGHT);
  for (const r of run.records) finished.getContext("2d").putImageData(r.tile, r.x, r.y);
  sharePainting(finished.getContext("2d").getImageData(0, 0, WIDTH, HEIGHT));
  slowest = Math.max(...run.records.map((r) => r.end - r.start));
  describe();
  buildLanes();
  $("play").disabled = $("time").disabled = false;
  if (calm.matches) seek(run.total);
  else {
    seek(0);
    play();
  }
}

function describe() {
  const { lanes, total, workers, split } = run;
  const change = previous ? previous - total : 0;
  $("headline").textContent = `${workers === 1 ? "1 Worker" : `${workers} Workers`}, ${(total / 1000).toFixed(2)} Seconds`;
  const versus =
    previous && Math.abs(change) > total * 0.03 ? ` That is ${seconds(Math.abs(change))} ${change > 0 ? "faster" : "slower"} than your last try.` : "";
  let why;
  if (workers === 1) {
    why = "One worker never waits for anyone, but has to paint every piece alone.";
  } else {
    const first = lanes.reduce((a, l, i) => (l.finish < lanes[a].finish ? i : a), 0);
    const last = lanes.reduce((a, l, i) => (l.finish > lanes[a].finish ? i : a), 0);
    const idle = total - lanes[first].finish;
    if (idle > total * 0.15) {
      why = `Worker ${first + 1} was done after ${seconds(lanes[first].finish)} and then had nothing to do for ${seconds(idle)}, while worker ${last + 1} was still painting.`;
      if (split === "strips") why += " Sky is quick to paint. Mountains and their reflections are slow.";
    } else {
      why = idle < 10 ? "Everyone finished at almost the same moment." : `Everyone finished within ${seconds(idle)} of each other, so nobody waited long.`;
    }
    const gaps = workers * total - lanes.reduce((s, l) => s + l.busy + (total - l.finish), 0);
    if ((split === "next" || split === "shrink") && gaps > workers * total * 0.08) {
      why += ` But ${Math.round((gaps / (workers * total)) * 100)}% of their time went on asking for the next piece.`;
    }
  }
  $("caption").textContent = why + versus;
}

/* Replay */

const finished = new OffscreenCanvas(WIDTH, HEIGHT); // the whole picture
finished.getContext("2d", { willReadFrequently: true });
const so_far = new OffscreenCanvas(WIDTH, HEIGHT); // what is painted at this moment
let painted = 0;
let slowest = 1; // milliseconds for the slowest piece

function draw() {
  const brush = so_far.getContext("2d");
  const { records } = run;
  if (painted > 0 && records[painted - 1].end > moment) {
    brush.clearRect(0, 0, WIDTH, HEIGHT);
    painted = 0;
  }
  while (painted < records.length && records[painted].end <= moment) {
    const r = records[painted++];
    brush.drawImage(finished, r.x, r.y, r.w, r.h, r.x, r.y, r.w, r.h);
  }

  picture.globalAlpha = 1;
  picture.clearRect(0, 0, WIDTH, HEIGHT);
  picture.globalAlpha = 0.16;
  picture.drawImage(finished, 0, 0);
  picture.globalAlpha = 1;
  picture.drawImage(so_far, 0, 0);

  const flash = (FLASH / REPLAY) * run.total;
  const who = $("who").checked;
  const heat = $("heat").checked;
  for (const r of records) {
    if (r.start > moment) continue;
    const own = focus < 0 || r.worker === focus;
    let strength = 0;
    if (r.end > moment) strength = 0.85;
    else if (focus >= 0) strength = own ? 0.45 : 0;
    else if (who) strength = 0.5;
    if (r.end <= moment && moment < run.total) strength = Math.max(strength, 0.85 * (1 - (moment - r.end) / flash));
    if (strength > 0.01) {
      picture.globalAlpha = strength;
      picture.fillStyle = COLOURS[r.worker];
      picture.fillRect(r.x, r.y, r.w, r.h);
    }
    if (heat && r.end <= moment) {
      picture.globalAlpha = 0.85 * ((r.end - r.start) / slowest);
      picture.fillStyle = "#d3103f";
      picture.fillRect(r.x, r.y, r.w, r.h);
    }
    if (focus >= 0 && !own) {
      picture.globalAlpha = 0.6;
      picture.fillStyle = "#e8e6f1";
      picture.fillRect(r.x, r.y, r.w, r.h);
    }
  }
  picture.globalAlpha = 1;
  $("lanes").style.setProperty("--now", moment / run.total);
}

function seek(ms) {
  moment = Math.max(0, Math.min(run.total, ms));
  $("time").value = (moment / run.total) * 1000;
  $("time").setAttribute("aria-valuetext", seconds(moment));
  $("clock").textContent = `${seconds(moment)} of ${seconds(run.total)}`;
  draw();
}

function play() {
  if (moment >= run.total) moment = 0;
  playing = true;
  $("play").textContent = "Pause";
  let last = performance.now();
  requestAnimationFrame(function step(now) {
    if (!playing) return;
    seek(moment + ((now - last) / REPLAY) * run.total);
    last = now;
    if (moment >= run.total) stop();
    else requestAnimationFrame(step);
  });
}

function stop() {
  playing = false;
  $("play").textContent = "Play";
}

$("play").addEventListener("click", () => (playing ? stop() : play()));
$("time").addEventListener("input", ({ target }) => {
  stop();
  seek((target.value / 1000) * run.total);
});
for (const box of [$("who"), $("heat")]) box.addEventListener("change", () => run && draw());

/* Lanes */

function buildLanes() {
  painted = 0;
  so_far.getContext("2d").clearRect(0, 0, WIDTH, HEIGHT);
  focus = -1;
  $("lanes").innerHTML = run.lanes
    .map((lane, i) => {
      const share = Math.round((lane.busy / run.total) * 100);
      return `<div class="lane" data-worker="${i}" style="--worker:${COLOURS[i]}"><b>Worker ${i + 1}</b><div class="bar"><canvas></canvas></div><span>${lane.pieces} ${lane.pieces === 1 ? "piece" : "pieces"}, busy ${share}%</span></div>`;
    })
    .join("");
  drawLanes();
}

function drawLanes() {
  if (!run) return;
  $("lanes").querySelectorAll("canvas").forEach((canvas, w) => {
    const ratio = devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const c = canvas.getContext("2d");
    c.scale(ratio, ratio);
    c.fillStyle = COLOURS[w];
    for (const r of run.records) {
      if (r.worker !== w) continue;
      const x = (r.start / run.total) * width;
      const wide = ((r.end - r.start) / run.total) * width;
      c.fillRect(x, 0, wide > 4 ? wide - 1 : wide, height);
    }
  });
}
new ResizeObserver(drawLanes).observe($("lanes"));

$("lanes").addEventListener("pointerover", ({ target, pointerType }) => {
  const lane = target.closest(".lane");
  if (!lane || pointerType === "touch") return;
  focus = Number(lane.dataset.worker);
  if (!playing) draw();
});
$("lanes").addEventListener("pointerleave", () => {
  focus = -1;
  if (run && !playing) draw();
});

$("picture").addEventListener("pointermove", (event) => {
  const box = event.target.getBoundingClientRect();
  const x = ((event.clientX - box.left) / box.width) * WIDTH;
  const y = ((event.clientY - box.top) / box.height) * HEIGHT;
  const r = run?.records.find((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);
  $("tip").hidden = !r;
  if (!r) return;
  $("tip").textContent = `Worker ${r.worker + 1}, ${(r.end - r.start).toFixed(1)} ms`;
  $("tip").style.left = `${Math.max(80, Math.min(box.width - 80, event.clientX - box.left))}px`;
  $("tip").style.top = `${Math.max(50, event.clientY - box.top)}px`;
});
$("picture").addEventListener("pointerleave", () => ($("tip").hidden = true));

/* Race */

$("race").addEventListener("click", async () => {
  if (busy) return;
  busy = true;
  stop();
  const controls = [...document.querySelectorAll("#choices input, #choices button"), $("race"), $("play"), $("time")];
  controls.forEach((c) => (c.disabled = true));
  const times = { strips: Array(8).fill(Infinity), next: Array(8).fill(Infinity) };
  const small = { seed, grid: PIECES.medium, width: 480, height: 270 };
  const up = [1, 2, 3, 4, 5, 6, 7, 8];
  // Up, then back down, keeping the better time: other programs only ever slow a run.
  const rounds = [...up, ...up.toReversed()].flatMap((workers) => ["strips", "next"].map((split) => ({ workers, split })));
  let single = Infinity; // one worker, painting everything
  try {
    $("race").textContent = "Getting Ready";
    await alone(() => paint({ ...small, workers: 8, split: "next" }));
    for (const [i, { workers, split }] of rounds.entries()) {
      $("race").textContent = `Timing ${i + 1} Of ${rounds.length}`;
      const { total, busy: work } = await alone(() => paint({ ...small, workers, split }));
      // One worker can land on a slow core, which would flatter everyone else. All the painting
      // in a run, added up, is also what one worker would need, so use the quickest sum.
      single = Math.min(single, work);
      times[split][workers - 1] = Math.min(times[split][workers - 1], total);
    }
    const series = ["strips", "next"].map((key) => ({
      name: SPLITS[key].name,
      times: times[key].map((t, i) => (i ? t : single)),
      faster: times[key].map((t, i) => (i ? single / t : 1)),
    }));
    drawChart($("chart"), series);
    const best = Math.max(...series[1].faster);
    const at = series[1].faster.indexOf(best) + 1;
    const cores = navigator.hardwareConcurrency;
    // Amdahl's law, backwards: which fixed part, done by one worker alone, would explain this result?
    const fixed = at > 1 ? Math.round(((1 / best - 1 / at) / (1 - 1 / at)) * 100) : 0;
    $("race-note").textContent =
      `The best result was ${best.toFixed(1)} times faster, with ${at} ${at === 1 ? "worker" : "workers"} taking the next piece. ` +
      `It falls short of the dashed line mostly because workers share one processor's power and memory, and many processors mix fast and slow cores.` +
      (fixed > 0 ? ` It's as if ${fixed}% of the job could never be shared, which is Amdahl's law.` : "") +
      (cores ? ` Your browser reports ${cores} cores.` : "");
  } catch {
    fail();
  }
  controls.forEach((c) => (c.disabled = !run && (c === $("play") || c === $("time"))));
  $("race").textContent = "Time Them Again";
  busy = false;
  if (again) start(); // a choice made just before the race
});

drawChart($("chart"), null);
showCrew();
start();
