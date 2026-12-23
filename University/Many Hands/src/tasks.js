// What one worker does in each lesson. Every task gets its number (`me`), how many workers there
// are (`workers`) and usually some shared memory. No browser code, so the tests can run it in Node.

import { APART, beginChange, beginLook, endChange, endLook, lock, meet, ring, sleep, startLine, unlock } from "./sync.js";

const now = () => performance.timeOrigin + performance.now();

function work(ms) {
  const until = performance.now() + ms;
  while (performance.now() < until);
}

/** A fair share of `n` things in one run: from (included) and to (not included). */
export const part = (n, me, workers) => [Math.floor((n * me) / workers), Math.floor((n * (me + 1)) / workers)];

/* Counting Together */

export function count({ me, workers, gate, shades, totals, locks, way }) {
  const [from, to] = part(shades.length, me, workers);
  startLine(gate, 0, workers);
  const start = now();
  if (way === "none") {
    for (let i = from; i < to; i++) totals[shades[i]] += 1; // read, add, write: three steps
  } else if (way === "one") {
    for (let i = from; i < to; i++) {
      lock(locks, 0);
      totals[shades[i]] += 1;
      unlock(locks, 0);
    }
  } else if (way === "each") {
    for (let i = from; i < to; i++) {
      const s = shades[i];
      lock(locks, s * APART);
      totals[s] += 1;
      unlock(locks, s * APART);
    }
  } else if (way === "atomic") {
    for (let i = from; i < to; i++) Atomics.add(totals, shades[i], 1);
  } else {
    const mine = new Int32Array(totals.length);
    for (let i = from; i < to; i++) mine[shades[i]] += 1;
    for (let s = 0; s < mine.length; s++) Atomics.add(totals, s, mine[s]);
  }
  return { start, end: now() };
}

/* Memory Likes Neighbours */

/** Adds up a square of numbers along the rows, then down the columns. Milliseconds, best of three. */
export function walk({ size }) {
  const a = new Int32Array(size * size).fill(1);
  const best = { rows: Infinity, columns: Infinity };
  let sum = 0;
  for (let round = 0; round < 3; round++) {
    let t = performance.now();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) sum += a[y * size + x];
    best.rows = Math.min(best.rows, performance.now() - t);
    t = performance.now();
    for (let x = 0; x < size; x++) for (let y = 0; y < size; y++) sum += a[y * size + x];
    best.columns = Math.min(best.columns, performance.now() - t);
  }
  return { ...best, sum };
}

/** Follows a random trail through more and more memory. Each step has to finish before the next can start. */
export function ladder({ sizes, steps }) {
  let seed = 7;
  const random = (n) => (seed = (seed * 48271) % 2147483647) % n;
  return sizes.map((bytes) => {
    let ns = Infinity;
    const stops = bytes / 64; // one stop per block of memory
    const order = Int32Array.from({ length: stops }, (_, i) => i);
    for (let i = stops - 1; i > 0; i--) {
      const j = random(i); // never i itself, which makes one trail through every stop
      [order[i], order[j]] = [order[j], order[i]];
    }
    const next = new Int32Array(stops * APART);
    for (let i = 0; i < stops; i++) next[i * APART] = order[i] * APART;
    let at = 0;
    for (let i = 0; i < Math.min(stops, steps); i++) at = next[at];
    for (let round = 0; round < 2; round++) {
      const t = performance.now();
      for (let i = 0; i < steps; i++) at = next[at];
      ns = Math.min(ns, ((performance.now() - t) * 1e6) / steps);
    }
    return { bytes, ns, at };
  });
}

/** Every worker counts for itself. What differs is where in memory its count sits. */
export function tally({ me, workers, gate, cells, gap, times }) {
  const at = me * gap;
  startLine(gate, 0, workers);
  const start = now();
  if (gap) for (let i = 0; i < times; i++) cells[at] += 1;
  else {
    let mine = 0;
    for (let i = 0; i < times; i++) mine += 1;
    cells[me * APART] = mine;
  }
  return { start, end: now() };
}

/* Don't Keep Asking */

/** Places in the shop's shared memory. */
export const SHOP = { door: 0, bell: 16, waiting: 32, first: 33, closed: 34, away: 35, shelf: 48 };

export function deliver({ shop, spaces, gaps }) {
  const nap = new Int32Array(new SharedArrayBuffer(4));
  const arrivals = [];
  gaps.forEach((gap, id) => {
    if (gap < 5) work(gap); // naps this short can last far longer than asked
    else Atomics.wait(nap, 0, 0, gap);
    lock(shop, SHOP.door);
    const full = shop[SHOP.waiting] === spaces;
    if (full) shop[SHOP.away]++;
    else shop[SHOP.shelf + ((shop[SHOP.first] + shop[SHOP.waiting]++) % spaces)] = id;
    unlock(shop, SHOP.door);
    if (!full) ring(shop, SHOP.bell);
    arrivals.push({ at: now(), full });
  });
  lock(shop, SHOP.door);
  shop[SHOP.closed] = 1;
  unlock(shop, SHOP.door);
  ring(shop, SHOP.bell, Infinity); // everyone wakes up, sees that it's over and goes home
  return { arrivals };
}

export function frame({ shop, spaces, asleep, ms }) {
  const blocks = [];
  let looks = 0;
  for (;;) {
    const start = now();
    lock(shop, SHOP.door);
    looks++;
    while (shop[SHOP.waiting] === 0 && !shop[SHOP.closed]) {
      if (asleep) sleep(shop, SHOP.bell, SHOP.door);
      else {
        unlock(shop, SHOP.door);
        lock(shop, SHOP.door);
      }
      looks++; // look again: somebody quicker may have taken it
    }
    const found = shop[SHOP.waiting] > 0;
    if (found) {
      shop[SHOP.first] = (shop[SHOP.first] + 1) % spaces;
      shop[SHOP.waiting]--;
    }
    unlock(shop, SHOP.door); // the slow part happens outside the lock
    const taken = now();
    blocks.push({ kind: asleep ? "asleep" : "asking", start, end: taken });
    if (!found) return { blocks, looks };
    work(ms);
    blocks.push({ kind: "work", start: taken, end: now() });
  }
}

/** Looks things up in a shared book, and now and then writes in it. */
export function visit({ me, workers, gate, room, readersTogether, visits, ms }) {
  const blocks = [];
  startLine(gate, 0, workers);
  for (const kind of visits[me]) {
    const asked = now();
    if (!readersTogether) lock(room, 0);
    else if (kind === "look") beginLook(room, 0);
    else beginChange(room, 0);
    const start = now();
    work(ms);
    const end = now();
    if (!readersTogether) unlock(room, 0);
    else if (kind === "look") endLook(room, 0);
    else endChange(room, 0);
    blocks.push({ kind: "queue", start: asked, end: start }, { kind, start, end });
    work(ms / 3);
  }
  return { blocks };
}

/* Two Steps, One Meeting */

/** Weights that pick out edges: a soft bump minus its surroundings (a Laplacian of Gaussian). */
export function edgeWeights(reach, sigma = 1.1) {
  const size = reach * 2 + 1;
  const w = new Float32Array(size * size);
  for (let y = -reach; y <= reach; y++) {
    for (let x = -reach; x <= reach; x++) {
      const r = (x * x + y * y) / (2 * sigma * sigma);
      w[(y + reach) * size + x + reach] = (1 - r) * Math.exp(-r);
    }
  }
  const extra = w.reduce((a, b) => a + b) / w.length;
  return w.map((v) => v - extra); // a flat area gives exactly nothing
}

/** One pixel of the filter. Past the border, the last pixel counts again. */
export function edgeAt(grey, width, height, weights, reach, x, y) {
  let sum = 0;
  let k = 0;
  for (let j = y - reach; j <= y + reach; j++) {
    const row = (j < 0 ? 0 : j >= height ? height - 1 : j) * width;
    for (let i = x - reach; i <= x + reach; i++) sum += grey[row + (i < 0 ? 0 : i >= width ? width - 1 : i)] * weights[k++];
  }
  return sum;
}

export function edges({ me, workers, gate, grey, width, height, weights, reach, found, done, range, sync, split, tile, together }) {
  let low = Infinity;
  let high = -Infinity;
  const pixel = (x, y) => {
    const v = edgeAt(grey, width, height, weights, reach, x, y);
    found[y * width + x] = v;
    if (v < low) low = v;
    if (v > high) high = v;
  };
  const [top, bottom] = part(height, me, workers);
  const [left, right] = part(width, me, workers);
  if (together) startLine(gate, 0, workers);
  const start = now();

  if (split === "rows") {
    for (let y = top; y < bottom; y++) for (let x = 0; x < width; x++) pixel(x, y);
  } else if (split === "columns") {
    for (let y = 0; y < height; y++) for (let x = left; x < right; x++) pixel(x, y);
  } else if (split === "turns") {
    for (let y = me; y < height; y += workers) for (let x = 0; x < width; x++) pixel(x, y);
  } else {
    const across = Math.ceil(width / tile);
    const tiles = across * Math.ceil(height / tile);
    for (;;) {
      lock(sync, 0);
      const next = sync[1]++;
      unlock(sync, 0);
      if (next >= tiles) break;
      const x0 = (next % across) * tile;
      const y0 = Math.floor(next / across) * tile;
      for (let y = y0; y < Math.min(height, y0 + tile); y++) for (let x = x0; x < Math.min(width, x0 + tile); x++) pixel(x, y);
    }
  }
  const foundAll = now();

  // Put my darkest and brightest next to everybody else's.
  lock(sync, APART);
  if (low < range[0]) range[0] = low;
  if (high > range[1]) range[1] = high;
  unlock(sync, APART);
  if (together) meet(sync, APART * 2, workers);
  lock(sync, APART);
  const [dark, bright] = range;
  unlock(sync, APART);

  const resumed = now();
  const scale = 255 / (bright - dark || 1);
  const paint = (x, y) => (done[y * width + x] = Math.round((found[y * width + x] - dark) * scale));
  if (split === "columns") for (let y = 0; y < height; y++) for (let x = left; x < right; x++) paint(x, y);
  else if (split === "turns") for (let y = me; y < height; y += workers) for (let x = 0; x < width; x++) paint(x, y);
  else for (let y = top; y < bottom; y++) for (let x = 0; x < width; x++) paint(x, y);
  return { start, found: foundAll, resumed, end: now() };
}

/* Matching Two Lists. A member is one number: twice their id, plus 1 if they have a gold card. */

function byComparing(members, sales) {
  let gold = 0;
  for (const id of sales) {
    for (const m of members) {
      if (m >> 1 === id) {
        gold += m & 1;
        break;
      }
    }
  }
  return gold;
}

function bySorting(members, sales) {
  const m = members.slice().sort();
  const s = sales.slice().sort();
  let gold = 0;
  let i = 0;
  for (const id of s) {
    while (i < m.length && m[i] >> 1 < id) i++;
    if (i < m.length && m[i] >> 1 === id) gold += m[i] & 1;
  }
  return gold;
}

function byLookingUp(members, sales) {
  const bits = Math.max(1, Math.ceil(Math.log2(members.length * 2 + 1)));
  const last = (1 << bits) - 1;
  const spot = (id) => Math.imul(id, 0x9e3779b1) >>> (32 - bits);
  const table = new Int32Array(last + 1).fill(-1);
  for (const m of members) {
    let at = spot(m >> 1);
    while (table[at] !== -1) at = (at + 1) & last; // taken: try the next place
    table[at] = m;
  }
  let gold = 0;
  for (const id of sales) {
    for (let at = spot(id); table[at] !== -1; at = (at + 1) & last) {
      if (table[at] >> 1 === id) {
        gold += table[at] & 1;
        break;
      }
    }
  }
  return gold;
}

/** Cuts a list into piles by member id, so that each pile can be matched on its own. */
export function intoPiles(list, idOf, ids, piles) {
  const pile = (value) => Math.floor((idOf(value) * piles) / ids);
  const sizes = new Int32Array(piles);
  for (const value of list) sizes[pile(value)]++;
  const out = Array.from(sizes, (size) => new Int32Array(size));
  const filled = new Int32Array(piles);
  for (const value of list) {
    const p = pile(value);
    out[p][filled[p]++] = value;
  }
  return out;
}

const METHODS = { compare: byComparing, sort: bySorting, lookup: byLookingUp };

export function match({ members, sales, method }) {
  const start = now();
  const gold = METHODS[method](members, sales);
  return { gold, start, end: now() };
}
