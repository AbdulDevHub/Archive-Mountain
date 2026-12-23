// Who paints what. No browser code in here, so the tests can run it in Node.

export const SPLITS = {
  strips: { name: "One Strip Each", note: "The picture is cut into equal shares" },
  turns: { name: "Take Turns", note: "Pieces are dealt out like cards before the start" },
  next: { name: "Take The Next Piece", note: "Finish one, then ask for another" },
  shrink: { name: "Shrinking Batches", note: "Big batches first, single pieces near the end" },
};

export const PIECES = {
  big: { name: "Big", columns: 8, rows: 5 },
  medium: { name: "Medium", columns: 16, rows: 9 },
  tiny: { name: "Tiny", columns: 96, rows: 54 },
};

/** Cuts the picture into pieces, left to right and top to bottom. */
export function cut(width, height, { columns, rows }) {
  const pieces = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const x = Math.round((c * width) / columns);
      const y = Math.round((r * height) / rows);
      pieces.push({
        id: pieces.length,
        x,
        y,
        w: Math.round(((c + 1) * width) / columns) - x,
        h: Math.round(((r + 1) * height) / rows) - y,
      });
    }
  }
  return pieces;
}

/**
 * Shares the pieces out before the start: one list per worker.
 * With "next" and "shrink" the lists hold a first batch, and the rest wait in the queue.
 */
export function share(pieces, workers, split) {
  const lists = Array.from({ length: workers }, () => []);
  if (split === "strips") {
    lists.forEach((list, w) => {
      const from = Math.round((w * pieces.length) / workers);
      const to = Math.round(((w + 1) * pieces.length) / workers);
      list.push(...pieces.slice(from, to));
    });
    return { lists, queue: [] };
  }
  if (split === "turns") {
    pieces.forEach((piece, i) => lists[i % workers].push(piece));
    return { lists, queue: [] };
  }
  const queue = pieces.slice();
  for (const list of lists) list.push(...queue.splice(0, batch(split, queue.length, workers)));
  return { lists, queue };
}

/** How many pieces a worker takes at once when `left` are still waiting. */
export function batch(split, left, workers) {
  return split === "shrink" ? Math.ceil(left / workers / 2) : Math.min(1, left);
}

/** Adds up a run. Each record is { id, worker, start, end } in milliseconds. */
export function summarise(records, workers) {
  const lanes = Array.from({ length: workers }, () => ({ pieces: 0, busy: 0, finish: 0 }));
  for (const { worker, start, end } of records) {
    const lane = lanes[worker];
    lane.pieces += 1;
    lane.busy += end - start;
    lane.finish = Math.max(lane.finish, end);
  }
  const total = Math.max(...lanes.map((l) => l.finish));
  const busy = lanes.reduce((sum, l) => sum + l.busy, 0);
  return { lanes, total, busy, used: busy / (total * workers) };
}
