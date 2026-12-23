import { cut, share, summarise } from "./schedule.js";

const crew = []; // Workers stay around between runs.

function hire(count) {
  while (crew.length < count) {
    crew.push({ worker: new Worker(new URL("./worker.js", import.meta.url), { type: "module" }), seed: null });
  }
  return crew.slice(0, count);
}

function prepare(member, seed) {
  if (member.seed === seed) return Promise.resolve();
  return new Promise((resolve, reject) => {
    member.worker.onmessage = () => {
      member.seed = seed;
      resolve();
    };
    member.worker.onerror = () => reject(new Error("A worker could not start."));
    member.worker.postMessage({ type: "prepare", seed });
  });
}

/** Paints the picture for real and reports when each piece started and ended. */
export async function paint(job) {
  try {
    return await run(job);
  } catch (error) {
    // A broken worker never answers again, so the next try starts with a new crew.
    for (const member of crew.splice(0)) member.worker.terminate();
    throw error;
  }
}

async function run({ seed, workers, split, grid, width, height }) {
  const team = hire(workers);
  await Promise.all(team.map((member) => prepare(member, seed)));

  const pieces = cut(width, height, grid);
  const { lists, queue } = share(pieces, workers, split);
  const records = [];
  let next = 0;

  return new Promise((resolve, reject) => {
    const zero = performance.timeOrigin + performance.now();
    const send = (member, list) => member.worker.postMessage({ type: "paint", seed, width, height, pieces: list });
    team.forEach((member, w) => {
      member.worker.onerror = () => reject(new Error("A worker stopped."));
      member.worker.onmessage = ({ data }) => {
        if (next < queue.length) send(member, [queue[next++]]);
        const start = Math.max(0, data.start - zero);
        records.push({ ...pieces[data.id], worker: w, start, end: Math.max(start, data.end - zero), pixels: data.pixels });
        if (records.length === pieces.length) {
          records.sort((a, b) => a.end - b.end);
          resolve({ records, workers, split, width, height, ...summarise(records, workers) });
        }
      };
    });
    team.forEach((member, w) => lists[w].length && send(member, lists[w]));
  });
}
