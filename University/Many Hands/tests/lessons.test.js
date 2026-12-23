import test from "node:test";
import assert from "node:assert/strict";
import { Worker } from "node:worker_threads";
import { APART } from "../src/sync.js";
import { SHOP, edgeAt, edgeWeights, intoPiles, match, part } from "../src/tasks.js";
import { deliverAll, turnPlan } from "../src/turn.js";
import { foldRounds, splitTeams } from "../src/fold.js";

const shared = (Kind, n) => new Kind(new SharedArrayBuffer(n * Kind.BYTES_PER_ELEMENT));
const url = new URL("../src/tasks.js", import.meta.url).href;

/** Real threads, like the page uses. */
function together(jobs) {
  const gate = shared(Int32Array, 1);
  const code = `const { parentPort, workerData } = require("node:worker_threads");
    import(${JSON.stringify(url)}).then((tasks) => parentPort.postMessage(tasks[workerData.task](workerData)));`;
  return Promise.all(
    jobs.map(
      (job, me) =>
        new Promise((resolve, reject) => {
          const worker = new Worker(code, { eval: true, workerData: { gate, me, workers: jobs.length, ...job } });
          worker.once("message", resolve);
          worker.once("error", reject);
        }),
    ),
  );
}
const crew = (n, job) => together(Array.from({ length: n }, () => job));

test("shares cover everything once", () => {
  for (const n of [0, 1, 7, 540]) {
    let next = 0;
    for (let me = 0; me < 4; me++) {
      const [from, to] = part(n, me, 4);
      assert.equal(from, next);
      next = to;
    }
    assert.equal(next, n);
  }
});

test("every safe way of counting loses nothing", async () => {
  const shades = shared(Uint8Array, 80000);
  for (let i = 0; i < shades.length; i++) shades[i] = (i * 7) % 11 % 8;
  const right = new Int32Array(8);
  for (const s of shades) right[s]++;
  await Promise.all(
    ["one", "each", "atomic", "own"].map(async (way) => {
      const totals = shared(Int32Array, 8);
      await crew(4, { task: "count", shades, totals, locks: shared(Int32Array, 8 * APART), way });
      assert.deepEqual([...totals], [...right], way);
    }),
  );
});

test("the shop frames or turns away every picture, asleep or not", async () => {
  await Promise.all(
    [true, false].map(async (asleep) => {
      const shop = shared(Int32Array, 64);
      const gaps = Array.from({ length: 30 }, (_, i) => (i % 5 ? 1 : 12));
      const framer = { task: "frame", shop, spaces: 3, asleep, ms: 4 };
      const [door, ...framers] = await together([{ task: "deliver", shop, spaces: 3, gaps }, framer, framer, framer]);
      const framed = framers.flatMap((f) => f.blocks).filter((b) => b.kind === "work").length;
      assert.equal(framed + shop[SHOP.away], 30);
      assert.equal(door.arrivals.filter((a) => a.full).length, shop[SHOP.away]);
      assert.equal(shop[SHOP.waiting], 0);
    }),
  );
});

test("readers may overlap each other, but never a change", async () => {
  const visits = Array.from({ length: 4 }, (_, w) => Array.from({ length: 10 }, (_, i) => ((i + w * 3) % 6 ? "look" : "change")));
  const inside = (r) => r.flatMap((x) => x.blocks).filter((b) => b.kind !== "queue");
  const clash = (a, b) => a !== b && a.start < b.end && b.start < a.end;
  const [strict, loose] = await Promise.all(
    [false, true].map((rw) => crew(4, { task: "visit", room: shared(Int32Array, 8), readersTogether: rw, visits, ms: 3 })),
  );
  const s = inside(strict);
  assert.equal(s.length, 40);
  assert.ok(!s.some((a) => s.some((b) => clash(a, b))));
  const l = inside(loose);
  assert.equal(l.length, 40);
  assert.ok(!l.some((a) => a.kind === "change" && l.some((b) => clash(a, b))));
  assert.ok(l.some((a) => l.some((b) => clash(a, b))), "some readers were in the room together");
});

test("the edge filter gives the same picture however it is split", async () => {
  const [width, height, reach] = [61, 43, 3];
  const grey = shared(Float32Array, width * height);
  for (let i = 0; i < grey.length; i++) grey[i] = ((i * 37) % 255) * ((i % width) / width);
  const weights = edgeWeights(reach);
  assert.ok(Math.abs(weights.reduce((a, b) => a + b)) < 1e-4);
  const flat = new Float32Array(width * height).fill(90);
  assert.ok(Math.abs(edgeAt(flat, width, height, weights, reach, 0, 0)) < 1e-2);

  const pictures = await Promise.all(
    [1, 4].flatMap((n) =>
      ["rows", "turns", "columns", "tiles"].map(async (split) => {
        const range = shared(Float32Array, 2);
        range.set([Infinity, -Infinity]);
        const done = shared(Uint8ClampedArray, width * height);
        await crew(n, { task: "edges", grey, width, height, weights, reach, found: shared(Float32Array, width * height), done, range, sync: shared(Int32Array, 48), split, tile: 5, together: true });
        return done;
      }),
    ),
  );
  assert.equal(Math.max(...pictures[0]), 255);
  assert.equal(Math.min(...pictures[0]), 0);
  for (const p of pictures) assert.deepEqual(p, pictures[0]);
});

test("all ways of matching agree, whole or split by number", () => {
  const members = Int32Array.from({ length: 500 }, (_, i) => (((i * 271) % 500) * 3) * 2 + (i % 4 === 0 ? 1 : 0));
  const sales = Int32Array.from({ length: 3000 }, (_, i) => (i * 7919) % 1600);
  const gold = new Set([...members].filter((m) => m & 1).map((m) => m >> 1));
  const right = [...sales].filter((id) => gold.has(id)).length;
  assert.ok(right > 0);
  for (const method of ["compare", "sort", "lookup"]) {
    assert.equal(match({ members, sales, method }).gold, right, method);
    const m = intoPiles(members, (v) => v >> 1, 1600, 4);
    const s = intoPiles(sales, (v) => v, 1600, 4);
    const sum = m.reduce((total, pile, w) => total + match({ members: pile, sales: s[w], method }).gold, 0);
    assert.equal(sum, right, `${method}, split`);
  }
  assert.equal(match({ members: new Int32Array(0), sales, method: "lookup" }).gold, 0);
});

test("both ways of turning the picture deliver every block, one parcel per door", () => {
  for (const n of [2, 3, 4, 6]) {
    const one = turnPlan(n, "one");
    const all = turnPlan(n, "all");
    assert.equal(one.length, n * (n - 1));
    assert.equal(all.length, n - 1);
    assert.ok(deliverAll(n, one).flat().every((room) => room === 0));
    deliverAll(n, all).forEach((row) => row.forEach((room, column) => assert.equal(room, column)));
    for (const step of [...one, ...all]) {
      assert.equal(new Set(step.map((p) => p.to)).size, step.length);
      assert.equal(new Set(step.map((p) => p.from)).size, step.length);
    }
  }
});

test("folding and pairing add up to the same, but only folding keeps teams whole", () => {
  const numbers = Array.from({ length: 16 }, (_, i) => ((i * 7) % 9) + 1);
  const sum = numbers.reduce((a, b) => a + b);
  for (const way of ["pairs", "fold"]) {
    const rounds = foldRounds(numbers, way);
    assert.equal(rounds.length, 4);
    assert.equal(rounds.at(-1).row[0], sum);
  }
  const split = (way) => foldRounds(numbers, way).slice(0, 2).map((r) => splitTeams(r.pairs, 16, 4));
  assert.deepEqual(split("pairs"), [4, 4]);
  assert.deepEqual(split("fold"), [0, 0]);
});
