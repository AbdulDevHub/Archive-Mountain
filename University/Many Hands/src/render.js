// Draws a mountain lake, one pixel at a time. Every pixel sends a ray into the scene:
// sky is quick, mountains take many small steps, and water takes the trip twice.

export const WIDTH = 960;
export const HEIGHT = 540;

const TOP = 2.9; // nothing in the scene is higher than this
const FAR = 34;
const SUN = unit([-0.8, 0.34, -0.2]); // lights the slopes
const GLOW = unit([-0.62, 0.12, 0.76]); // brightens the sky

// The rough shape of the ground is measured once per scene, before any clock starts.
const CELL = 0.04;
const MAP_W = 1300;
const MAP_H = 900;
const MAP_X = (-MAP_W / 2) * CELL;

function unit([x, y, z]) {
  const n = Math.hypot(x, y, z);
  return [x / n, y / n, z / n];
}

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function makeNoise(seed) {
  const table = new Float32Array(65536);
  let s = (seed * 2654435761) >>> 0 || 1;
  for (let i = 0; i < table.length; i++) {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    table[i] = s / 4294967296;
  }
  return (x, z) => {
    const xi = Math.floor(x);
    const zi = Math.floor(z);
    let u = x - xi;
    let v = z - zi;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    const x0 = xi & 255;
    const x1 = (xi + 1) & 255;
    const z0 = (zi & 255) << 8;
    const z1 = ((zi + 1) & 255) << 8;
    const a = table[z0 | x0];
    const b = table[z1 | x0];
    return mix(a + (table[z0 | x1] - a) * u, b + (table[z1 | x1] - b) * u, v);
  };
}

const scenes = new Map();

export function makeScene(seed) {
  if (scenes.has(seed)) return scenes.get(seed);
  const noise = makeNoise(seed);

  // Ground height. More layers give finer rock.
  function height(x, z, layers) {
    let sum = 0;
    let size = 0.5;
    let px = x * 0.36 + 40;
    let pz = z * 0.36 + 40;
    let last = 1;
    for (let i = 0; i < layers; i++) {
      const ridge = 1 - Math.abs(noise(px, pz) * 2 - 1);
      sum += ridge * ridge * size * last;
      last = 0.35 + ridge * 0.75;
      const t = px * 1.62 - pz * 1.18;
      pz = px * 1.18 + pz * 1.62;
      px = t;
      size *= 0.46;
    }
    // The lake lies in front, the range rises behind it.
    const shore = 7.2 + (noise(x * 0.5 + 9, 3) - 0.5) * 3.2;
    const rise = smooth(shore - 1.5, shore + 6.5, z);
    const sides = smooth(2.2, 7.5, Math.abs(x + 0.4)) * smooth(2, 6, z) * 0.45;
    return sum * 3.1 * Math.max(rise, sides) - 0.22;
  }

  const map = new Float32Array(MAP_W * MAP_H);
  for (let j = 0; j < MAP_H; j++) {
    for (let i = 0; i < MAP_W; i++) map[j * MAP_W + i] = height(MAP_X + i * CELL, j * CELL, 5);
  }
  function rough(x, z) {
    const gx = Math.min(MAP_W - 1.001, Math.max(0, (x - MAP_X) / CELL));
    const gz = Math.min(MAP_H - 1.001, Math.max(0, z / CELL));
    const i = gx | 0;
    const j = gz | 0;
    const u = gx - i;
    const v = gz - j;
    const at = j * MAP_W + i;
    const a = map[at] + (map[at + 1] - map[at]) * u;
    const b = map[at + MAP_W] + (map[at + MAP_W + 1] - map[at + MAP_W]) * u;
    return a + (b - a) * v;
  }

  const scene = { height, rough, noise };
  if (scenes.size > 1) scenes.clear();
  scenes.set(seed, scene);
  return scene;
}

function skyColour(dx, dy, dz, out) {
  const up = clamp(dy * 2.1);
  const glow = Math.max(0, dx * GLOW[0] + dy * GLOW[1] + dz * GLOW[2]);
  const warm = glow ** 5;
  out[0] = mix(0.98, 0.36, up ** 0.6) + warm * 0.2;
  out[1] = mix(0.76, 0.47, up ** 0.7) + warm * 0.1;
  out[2] = mix(0.67, 0.74, up ** 0.8) - warm * 0.04;
  const disc = smooth(0.9986, 0.9993, glow);
  out[0] = mix(out[0], 1, disc);
  out[1] = mix(out[1], 0.95, disc);
  out[2] = mix(out[2], 0.82, disc);
}

// How far a ray travels before it meets the ground, or -1 for open sky.
function march(rough, ox, oy, oz, dx, dy, dz) {
  let t = 0.05;
  let before = 0;
  for (let i = 0; i < 230 && t < FAR; i++) {
    const y = oy + dy * t;
    if (y > TOP && dy >= 0) return -1;
    const gap = y - rough(ox + dx * t, oz + dz * t);
    if (gap < 0.0012 * t) {
      let lo = before;
      let hi = t;
      for (let k = 0; k < 6; k++) {
        const m = (lo + hi) / 2;
        if (oy + dy * m < rough(ox + dx * m, oz + dz * m)) hi = m;
        else lo = m;
      }
      return hi;
    }
    before = t;
    t += Math.max(0.01 + t * 0.0012, gap * 0.45);
  }
  return -1;
}

function groundColour(scene, x, y, z, t, dx, dy, dz, out) {
  const { height, rough, noise } = scene;
  const e = 0.004 + t * 0.0011;
  const nx = height(x - e, z, 8) - height(x + e, z, 8);
  const nz = height(x, z - e, 8) - height(x, z + e, 8);
  const n = Math.hypot(nx, 2 * e, nz);
  const up = (2 * e) / n;
  const facing = Math.max(0, (nx * SUN[0] + 2 * e * SUN[1] + nz * SUN[2]) / n);

  // Is another mountain in the way of the sun?
  let light = 1;
  let s = 0.06;
  for (let i = 0; i < 46 && light > 0.02; i++) {
    const py = y + SUN[1] * s;
    if (py > TOP) break;
    const gap = py - rough(x + SUN[0] * s, z + SUN[2] * s);
    light = Math.min(light, clamp((gap * 14) / s + 0.1));
    s += Math.max(0.03, gap * 0.5);
  }

  const speckle = noise(x * 9, z * 9);
  let r = mix(0.36, 0.5, speckle);
  let g = mix(0.31, 0.4, speckle);
  let b = mix(0.36, 0.42, speckle);
  const forest = smooth(0.62, 0.3, y + speckle * 0.22) * smooth(0.45, 0.75, up);
  r = mix(r, 0.17, forest);
  g = mix(g, 0.33, forest);
  b = mix(b, 0.27, forest);
  const snow = smooth(0.95, 1.35, y + (speckle - 0.5) * 0.4) * smooth(0.42, 0.68, up);
  r = mix(r, 0.96, snow);
  g = mix(g, 0.95, snow);
  b = mix(b, 0.98, snow);

  const sun = facing * light * 1.7;
  const air = 0.42 + up * 0.22;
  r *= sun * 1.2 + air * 0.82;
  g *= sun * 0.86 + air * 0.86;
  b *= sun * 0.6 + air * 1.16;

  const fog = 1 - Math.exp(-((t / 21) ** 2) * 1.1);
  skyColour(dx, Math.max(0.02, dy * 0.4), dz, out);
  out[0] = mix(r, out[0], fog);
  out[1] = mix(g, out[1], fog);
  out[2] = mix(b, out[2], fog);
}

function trace(scene, dx, dy, dz, out) {
  const ox = 0;
  const oy = 0.62;
  const oz = 0;
  const water = dy < 0 ? -oy / dy : Infinity;
  const t = march(scene.rough, ox, oy, oz, dx, dy, dz);
  if (t >= 0 && t < water) {
    groundColour(scene, dx * t, oy + dy * t, dz * t, t, dx, dy, dz, out);
    return;
  }
  if (water === Infinity || water > 60) {
    skyColour(dx, dy, dz, out);
    return;
  }

  // Water: bend the ray with a few ripples and look again.
  const x = dx * water;
  const z = dz * water;
  const calm = 0.02 / (1 + water * 0.12);
  const wx = (scene.noise(x * 7, z * 20) - 0.5) * calm + (scene.noise(x * 19 + 5, z * 47) - 0.5) * calm * 0.7;
  const wz = (scene.noise(x * 6 + 31, z * 24) - 0.5) * calm * 2.2;
  const ry = Math.abs(dy) + wz;
  const [mx, my, mz] = unit([dx + wx, Math.max(0.004, ry), dz]);
  const hit = march(scene.rough, x, 0.002, z, mx, my, mz);
  if (hit >= 0) groundColour(scene, x + mx * hit, my * hit, z + mz * hit, hit + water, mx, my, mz, out);
  else skyColour(mx, my, mz, out);

  const mirror = 0.35 + 0.6 * (1 - Math.min(1, Math.abs(dy) * 2.2)) ** 2;
  out[0] = mix(0.09, out[0], mirror);
  out[1] = mix(0.21, out[1], mirror);
  out[2] = mix(0.31, out[2], mirror);
}

/** Paints one piece of the picture and returns its pixels (RGBA). */
export function renderPiece(seed, piece, width = WIDTH, height = HEIGHT) {
  const scene = makeScene(seed);
  const pixels = new Uint8ClampedArray(piece.w * piece.h * 4);
  const colour = [0, 0, 0];
  let at = 0;
  for (let py = piece.y; py < piece.y + piece.h; py++) {
    for (let px = piece.x; px < piece.x + piece.w; px++) {
      const u = ((px + 0.5) / width - 0.5) * 1.12;
      const v = (0.47 - (py + 0.5) / height) * 0.63;
      const n = 1 / Math.sqrt(u * u + v * v + 1);
      trace(scene, u * n, v * n, n, colour);
      pixels[at++] = clamp(colour[0]) * 255;
      pixels[at++] = clamp(colour[1]) * 255;
      pixels[at++] = clamp(colour[2]) * 255;
      pixels[at++] = 255;
    }
  }
  return pixels;
}
