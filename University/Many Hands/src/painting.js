// The newest painting of the lake. The lessons below it work on this picture.

const listeners = [];
const refusals = [];
let newest;
let broken = false;

export function share(image) {
  newest = image;
  broken = false;
  for (const listener of listeners) listener(image);
}

/** Calls back now, if there is a painting, and again for every new one. */
export function onPainting(listener) {
  listeners.push(listener);
  if (newest) listener(newest);
}

/** How bright each pixel is, from 0 to 255, written into `into`. */
export function brightness({ data }, into) {
  for (let i = 0; i < into.length; i++) into[i] = 0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2];
  return into;
}

/** The newest painting, or the first one as soon as it's done. */
export function painting() {
  if (newest) return Promise.resolve(newest);
  if (broken) return Promise.reject(new Error("There is no painting to work on."));
  return new Promise((resolve, reject) => {
    listeners.push(resolve);
    refusals.push(reject);
  });
}

/** Says that the painting failed, so nobody waits for it. */
export function noPainting() {
  broken = true;
  for (const refuse of refusals.splice(0)) refuse(new Error("There is no painting to work on."));
}
