// Runs a task on several workers at once, one experiment at a time.

const pool = [];

/** Shared memory needs a page that is cut off from other sites. See tools/serve.mjs. */
export const canShare = typeof SharedArrayBuffer === "function" && globalThis.crossOriginIsolated === true;

export const shared = (Kind, length) => new Kind(new SharedArrayBuffer(length * Kind.BYTES_PER_ELEMENT));

export const now = () => performance.timeOrigin + performance.now();

let queue = Promise.resolve();

/** Waits for its turn, so that two experiments never disturb each other's times. */
export function alone(experiment) {
  const turn = queue.then(experiment);
  queue = turn.catch(() => {});
  return turn;
}

/** Gives each worker its job and collects the results, in the same order. */
export async function together(jobs) {
  while (pool.length < jobs.length) pool.push(new Worker(new URL("./lab-worker.js", import.meta.url), { type: "module" }));
  const gate = canShare ? shared(Int32Array, 1) : null;
  try {
    return await Promise.all(
      jobs.map(
        (job, me) =>
          new Promise((resolve, reject) => {
            pool[me].onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data.result));
            pool[me].onerror = () => reject(new Error("A worker stopped."));
            pool[me].postMessage({ gate, me, workers: jobs.length, ...job });
          }),
      ),
    );
  } catch (error) {
    // The others may be waiting for the one that broke, so start again with new workers.
    for (const worker of pool.splice(0)) worker.terminate();
    throw error;
  }
}

/** From the first start to the last end, in milliseconds. */
export const span = (results) => Math.max(...results.map((r) => r.end)) - Math.min(...results.map((r) => r.start));
