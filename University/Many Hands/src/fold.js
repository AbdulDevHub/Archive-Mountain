// Adding up on a GPU: numbers are added in rounds until one is left. Threads run in teams that
// move in step, so a team with some threads busy and some idle wastes the idle ones.

/** Which thread adds which other number to its own, round by round, and what the row looks like after. */
export function foldRounds(numbers, way) {
  const row = numbers.slice();
  const n = row.length;
  const rounds = [];
  for (let k = 1; k < n; k *= 2) {
    const step = way === "pairs" ? k : n / 2 / k;
    const pairs = [];
    if (way === "pairs") for (let at = 0; at < n; at += step * 2) pairs.push({ thread: at, at, from: at + step });
    else for (let at = 0; at < step; at++) pairs.push({ thread: at, at, from: at + step });
    for (const { at, from } of pairs) row[at] += row[from];
    rounds.push({ pairs, row: row.slice() });
  }
  return rounds;
}

/** Teams where some threads work while others stand by. */
export function splitTeams(pairs, threads, team) {
  let split = 0;
  for (let t = 0; t < threads; t += team) {
    const busy = pairs.filter((p) => p.thread >= t && p.thread < t + team).length;
    if (busy > 0 && busy < team) split++;
  }
  return split;
}
