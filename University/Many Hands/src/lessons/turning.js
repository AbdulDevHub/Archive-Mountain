import { onPainting } from "../painting.js";
import { turnPlan } from "../turn.js";
import { $, calm, choose } from "./ui.js";

const N = 4;
const rooms = $("rooms");
let step = 0;
let timer = 0;
let plan;

const way = choose($("turn-way"), "turn-way", { one: "One Room Collects", all: "Everyone Swaps" }, reset);
const block = (row, column) => rooms.querySelector(`[data-block="${row}${column}"]`);
const slot = (room, row, column) => rooms.querySelector(`[data-slot="${room}${row}${column}"]`);

onPainting((image) => {
  const canvas = Object.assign(document.createElement("canvas"), { width: 480, height: 480 });
  canvas.getContext("2d").putImageData(image, -(image.width - 480) / 2, -30);
  rooms.style.setProperty("--lake", `url(${canvas.toDataURL("image/jpeg", 0.85)})`);
});

function reset() {
  stop();
  step = 0;
  plan = turnPlan(N, way());
  const cells = [...Array(N).keys()];
  rooms.innerHTML = cells
    .map((room) => {
      const start = cells.map((c) => `<span data-from><i data-block="${room}${c}" style="--x:${c};--y:${room}"></i></span>`).join("");
      const ends = way() === "all" ? [room] : room === 0 ? cells : [];
      const end = ends.map((r) => cells.map((c) => `<span data-slot="${room}${r}${c}"></span>`).join("")).join("");
      return `<li><b>Room ${room + 1}</b><small>Starts With</small><div>${start}</div><small>Ends With</small><div>${end || "<em>Nothing</em>"}</div></li>`;
    })
    .join("");
  // Parcels for your own room never leave it.
  for (const c of cells) {
    if (way() === "all") put({ row: c, column: c, to: c }, false);
    else put({ row: 0, column: c, to: 0 }, false);
  }
  say();
}

/** Block (row, column) lands at (column, row), turned over. */
function put({ row, column, to }, move) {
  const piece = block(row, column);
  const before = piece.getBoundingClientRect();
  slot(to, column, row).append(piece);
  piece.classList.add("turned");
  if (!move || calm.matches) return;
  const after = piece.getBoundingClientRect();
  const wrap = piece.parentElement;
  wrap.animate([{ transform: `translate(${before.x - after.x}px, ${before.y - after.y}px)`, zIndex: 1 }, { transform: "none", zIndex: 1 }], { duration: 450, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
}

function next() {
  if (step >= plan.length) reset();
  for (const parcel of plan[step]) put(parcel, true);
  step++;
  say();
  if (step >= plan.length) stop();
}

function stop() {
  clearInterval(timer);
  timer = 0;
  $("turn-play").textContent = "Play";
}

function say() {
  const parcels = plan.slice(0, step).flat().length;
  const all = plan.flat().length;
  const done = step === plan.length;
  $("turn-step").textContent = `Step ${step} of ${plan.length}, ${parcels} of ${all} parcels delivered`;
  $("turn-note").textContent = !done
    ? "Each room can send one parcel and receive one parcel per step."
    : way() === "one"
      ? `It took ${step} steps, because every parcel had to come through one door. Room 1 also needs space for the whole picture.`
      : `The same ${all} parcels took ${step} steps, because all ${N} doors were busy in every step. Each room ends up with its own strip of the turned picture.`;
}

$("turn-play").addEventListener("click", () => {
  if (timer) return stop();
  next();
  if (step >= plan.length) return;
  timer = setInterval(next, 750);
  $("turn-play").textContent = "Pause";
});
$("turn-next").addEventListener("click", () => {
  stop();
  next();
});
reset();
