import { shared, together } from "../lab.js";
import { SHOP } from "../tasks.js";
import { $, choose, lesson, ms, timeline, times, whole } from "./ui.js";

const SPACES = 3;
const BURST = [45, 1, 1, 1, 1, 1, 1, 1];
const GAPS = [5, ...BURST.slice(1), ...BURST, ...BURST];
const VISITS = Array.from({ length: 4 }, (_, w) => Array.from({ length: 8 }, (_, i) => ((i + w * 2) % 7 === 3 ? "change" : "look")));
const results = {};

const shopWay = choose($("shop-way"), "shop", { asking: "Keep Asking", asleep: "Sleep Until The Bell" }, showShop);
const roomWay = choose($("room-way"), "room", { alone: "One At A Time", readers: "Readers Together" }, showRoom);

lesson("waiting", async () => {
  for (const way of ["asking", "asleep"]) {
    const shop = shared(Int32Array, 64);
    const framer = { task: "frame", shop, spaces: SPACES, asleep: way === "asleep", ms: 14 };
    const [door, ...framers] = await together([{ task: "deliver", shop, spaces: SPACES, gaps: GAPS }, framer, framer, framer]);
    results[way] = { door, framers, away: shop[SHOP.away] };
  }
  for (const way of ["alone", "readers"]) {
    const job = { task: "visit", room: shared(Int32Array, 4), readersTogether: way === "readers", visits: VISITS, ms: 4 };
    results[way] = await together(Array(4).fill(job));
  }
  showShop();
  showRoom();
}, { shares: true });

function showShop() {
  const r = results[shopWay()];
  if (!r) return;
  const waiting = shopWay();
  const lanes = r.framers.map((f, i) => ({ name: `Framer ${i + 1}`, blocks: f.blocks }));
  const total = timeline($("shop-time"), { work: "Framing", [waiting]: waiting === "asking" ? "Asking" : "Asleep" }, lanes);
  const looks = r.framers.reduce((sum, f) => sum + f.looks, 0);
  const idle = r.framers.flatMap((f) => f.blocks).filter((b) => b.kind === waiting).reduce((sum, b) => sum + b.end - b.start, 0);
  $("shop-note").textContent =
    `${r.door.arrivals.length} pictures came in ${ms(total)}, and ${r.away || "none"} ${r.away === 1 ? "was" : "were"} turned away at a full shelf. ` +
    (waiting === "asking"
      ? `The framers asked ${whole(looks)} times whether there was work, which kept their cores busy for ${ms(idle)} without framing anything.`
      : `The framers looked only ${whole(looks)} times. For ${ms(idle)} they slept and left their cores free for others.`);
}

function showRoom() {
  if (!results.readers) return;
  const kinds = { look: "Reading", change: "Writing", queue: "Waiting Outside" };
  const lanes = (r) => r.map((x, i) => ({ name: `Worker ${i + 1}`, blocks: x.blocks }));
  const length = (r) => {
    const blocks = r.flatMap((x) => x.blocks);
    return Math.max(...blocks.map((b) => b.end)) - Math.min(...blocks.map((b) => b.start));
  };
  timeline($("room-time"), kinds, lanes(results[roomWay()]));
  const faster = length(results.alone) / length(results.readers);
  $("room-note").textContent =
    roomWay() === "alone"
      ? `Everyone queues, even those who only want to read. All the visits took ${ms(length(results.alone))}.`
      : `Readers don't disturb each other, so they go in together. Only a writer needs the room empty. The same visits took ${ms(length(results.readers))}, so they went ${faster.toFixed(1)} times as fast.`;
}
