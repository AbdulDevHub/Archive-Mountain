// Locks and meeting points for workers that share memory, built from the few steps a processor
// can do without being interrupted (Atomics). Every function takes an Int32Array on shared memory
// and the place in it to use. No browser code in here, so the tests can run it in Node.

/** Numbers this far apart sit in different blocks of memory (64 bytes), so cores don't fight over them. */
export const APART = 16;

/* A lock: 0 is free, 1 is taken, 2 is taken with others asleep outside. */

export function lock(a, at) {
  if (Atomics.compareExchange(a, at, 0, 1) === 0) return;
  while (Atomics.exchange(a, at, 2) !== 0) Atomics.wait(a, at, 2);
}

export function unlock(a, at) {
  if (Atomics.exchange(a, at, 0) === 2) Atomics.notify(a, at, 1);
}

/* A bell to sleep next to (a condition variable). Hold the lock when you go to sleep. */

export function sleep(a, bell, door) {
  const heard = Atomics.load(a, bell);
  unlock(a, door);
  Atomics.wait(a, bell, heard); // returns at once if the bell rang in between
  lock(a, door);
}

export function ring(a, bell, sleepers = 1) {
  Atomics.add(a, bell, 1);
  Atomics.notify(a, bell, sleepers);
}

/* A meeting point (a barrier): nobody goes on until everybody has come. Uses two places. */

export function meet(a, at, everyone) {
  const round = Atomics.load(a, at + 1);
  if (Atomics.add(a, at, 1) === everyone - 1) {
    Atomics.store(a, at, 0);
    ring(a, at + 1, Infinity);
  } else {
    while (Atomics.load(a, at + 1) === round) Atomics.wait(a, at + 1, round);
  }
}

/** Like `meet`, but wide awake, so that everyone starts within a few millionths of a second. */
export function startLine(a, at, everyone) {
  Atomics.add(a, at, 1);
  while (Atomics.load(a, at) < everyone);
}

/* A read-write lock: many may look at once, but a change needs the room empty.
   Uses four places: the door, the bell, who is inside (-1 for a writer) and writers waiting. */

export function beginLook(a, at) {
  lock(a, at);
  while (a[at + 2] < 0 || a[at + 3] > 0) sleep(a, at + 1, at); // let a waiting writer go first
  a[at + 2]++;
  unlock(a, at);
}

export function endLook(a, at) {
  lock(a, at);
  if (--a[at + 2] === 0) ring(a, at + 1, Infinity);
  unlock(a, at);
}

export function beginChange(a, at) {
  lock(a, at);
  a[at + 3]++;
  while (a[at + 2] !== 0) sleep(a, at + 1, at);
  a[at + 3]--;
  a[at + 2] = -1;
  unlock(a, at);
}

export function endChange(a, at) {
  lock(a, at);
  a[at + 2] = 0;
  ring(a, at + 1, Infinity);
  unlock(a, at);
}
