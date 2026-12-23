// Turning a picture on its side when nobody can see all of it: `n` rooms hold one row of blocks each.
// Block (row, column) has to end up at (column, row). One door per room, one parcel at a time.

/** Returns the steps. Each step is a list of parcels that travel at the same moment. */
export function turnPlan(n, way) {
  const steps = [];
  if (way === "one") {
    // Room 0 collects the whole turned picture: everyone's first block, then everyone's second...
    for (let column = 0; column < n; column++) {
      for (let row = 1; row < n; row++) steps.push([{ row, column, from: row, to: 0 }]);
    }
  } else {
    // Everyone swaps at once. In step k, room r sends to the room k places further on.
    for (let k = 1; k < n; k++) {
      steps.push(Array.from({ length: n }, (_, from) => ({ row: from, column: (from + k) % n, from, to: (from + k) % n })));
    }
  }
  return steps;
}

/** Follows the plan and says which room holds each block at the end. */
export function deliverAll(n, steps) {
  const holder = Array.from({ length: n }, (_, row) => Array(n).fill(row));
  for (const step of steps) for (const { row, column, to } of step) holder[row][column] = to;
  return holder;
}
