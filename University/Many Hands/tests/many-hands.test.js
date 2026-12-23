import test from "node:test";
import assert from "node:assert/strict";
import { batch, cut, share, summarise, PIECES, SPLITS } from "../src/schedule.js";
import { renderPiece } from "../src/render.js";

test("pieces cover every pixel exactly once", () => {
  for (const grid of [...Object.values(PIECES), { columns: 7, rows: 11 }]) {
    const seen = new Uint8Array(960 * 540);
    for (const p of cut(960, 540, grid)) {
      for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) seen[y * 960 + x] += 1;
    }
    assert.ok(seen.every((n) => n === 1));
  }
});

test("every piece is handed out once, whatever the split", () => {
  const pieces = cut(960, 540, PIECES.big);
  for (const split of Object.keys(SPLITS)) {
    for (let workers = 1; workers <= 8; workers++) {
      const { lists, queue } = share(pieces, workers, split);
      assert.equal(lists.length, workers);
      const ids = [...lists.flat(), ...queue].map((p) => p.id).sort((a, b) => a - b);
      assert.deepEqual(ids, pieces.map((p) => p.id));
    }
  }
});

test("shares made in advance differ by at most one piece", () => {
  const pieces = cut(960, 540, PIECES.medium);
  for (const split of ["strips", "turns"]) {
    const sizes = share(pieces, 7, split).lists.map((l) => l.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
  }
});

test("batches shrink to single pieces and always finish the queue", () => {
  let left = 144;
  const taken = [];
  while (left) {
    taken.push(batch("shrink", left, 4));
    left -= taken.at(-1);
  }
  assert.equal(taken[0], 18);
  assert.equal(taken.at(-1), 1);
  assert.deepEqual(taken, taken.toSorted((a, b) => b - a));
  assert.equal(batch("next", 5, 4), 1);
  assert.equal(batch("next", 0, 4), 0);
});

test("a run adds up", () => {
  const run = summarise(
    [
      { worker: 0, start: 0, end: 10 },
      { worker: 1, start: 0, end: 30 },
      { worker: 0, start: 12, end: 20 },
    ],
    2,
  );
  assert.equal(run.total, 30);
  assert.deepEqual(run.lanes.map((l) => l.busy), [18, 30]);
  assert.deepEqual(run.lanes.map((l) => l.pieces), [2, 1]);
  assert.equal(run.used, 48 / 60);
});

test("a piece looks the same alone as in the whole picture", () => {
  const whole = renderPiece(3, { x: 0, y: 0, w: 96, h: 54 }, 96, 54);
  const piece = { x: 40, y: 20, w: 17, h: 13 };
  const alone = renderPiece(3, piece, 96, 54);
  for (let y = 0; y < piece.h; y++) {
    const from = ((piece.y + y) * 96 + piece.x) * 4;
    assert.deepEqual(alone.slice(y * piece.w * 4, (y + 1) * piece.w * 4), whole.slice(from, from + piece.w * 4));
  }
});

test("sky is quicker to paint than mountains", () => {
  const time = (y) => {
    const t = performance.now();
    renderPiece(1, { x: 0, y, w: 960, h: 40 });
    return performance.now() - t;
  };
  time(200);
  assert.ok(time(0) * 1.5 < time(230));
});
