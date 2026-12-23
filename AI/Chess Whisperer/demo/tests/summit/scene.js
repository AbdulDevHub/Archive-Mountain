// The hillside board. Like ../../scene.js it only shows things: whoever calls it decides every move.
import * as THREE from "three";
import * as sound from "./sound.js";
import { createPaper } from "./paper.js";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const part = (t, a, b) => clamp((t - a) / (b - a));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- Pieces ----------

// Outlines turned on an eight-sided lathe: [radius, height]
export const LINES = {
  p: [[0, 0], [0.33, 0], [0.33, 0.1], [0.2, 0.2], [0.12, 0.42], [0.21, 0.47], [0.13, 0.53], [0.2, 0.66], [0.14, 0.79], [0, 0.84]],
  r: [[0, 0], [0.37, 0], [0.37, 0.12], [0.25, 0.22], [0.2, 0.58], [0.3, 0.67], [0.3, 0.78], [0.18, 0.78], [0, 0.72]],
  b: [[0, 0], [0.36, 0], [0.36, 0.11], [0.22, 0.22], [0.12, 0.54], [0.23, 0.6], [0.13, 0.66], [0.21, 0.8], [0.13, 0.96], [0.03, 1.06], [0.06, 1.11], [0, 1.16]],
  q: [[0, 0], [0.39, 0], [0.39, 0.12], [0.25, 0.23], [0.14, 0.68], [0.26, 0.74], [0.16, 0.8], [0.3, 1.02], [0.14, 1.04], [0.09, 1.12], [0, 1.16]],
  k: [[0, 0], [0.4, 0], [0.4, 0.12], [0.27, 0.23], [0.16, 0.72], [0.28, 0.78], [0.17, 0.84], [0.28, 1.06], [0.18, 1.14], [0, 1.18]],
  n: [[0, 0], [0.37, 0], [0.37, 0.12], [0.26, 0.23], [0, 0.26]],
};
export const HORSE = [[-0.24, 0], [0.22, 0], [0.24, 0.13], [0.15, 0.31], [0.18, 0.37], [0.35, 0.29], [0.42, 0.37], [0.36, 0.5], [0.19, 0.66], [0.13, 0.84], [0.05, 0.72], [-0.08, 0.7], [-0.22, 0.54], [-0.29, 0.28]];
const MANE = [[-0.2, 0.06], [-0.27, 0.3], [-0.2, 0.55], [-0.06, 0.72], [-0.12, 0.79], [-0.3, 0.6], [-0.38, 0.3], [-0.31, 0.04]];
const BANDS = { p: [[0.34, 0.05]], r: [[0.38, 0.06], [0.31, 0.7]], b: [[0.37, 0.05], [0.24, 0.6]], q: [[0.4, 0.06], [0.27, 0.74]], k: [[0.41, 0.06], [0.29, 0.78]], n: [[0.38, 0.06]] };
export const HEIGHT = { p: 0.84, r: 0.84, n: 1.06, b: 1.14, q: 1.16, k: 1.34 };

function merge(list) {
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g)), out = new THREE.BufferGeometry();
  const all = new Float32Array(flat.reduce((n, g) => n + g.attributes.position.array.length, 0));
  let at = 0;
  for (const g of flat) { all.set(g.attributes.position.array, at); at += g.attributes.position.array.length; }
  out.setAttribute("position", new THREE.BufferAttribute(all, 3));
  out.computeVertexNormals();
  return out;
}
const outline = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
const shapes = {}, shards = {};
/** [stone, coloured trim] */
function shapeOf(type) {
  if (shapes[type]) return shapes[type];
  const body = [new THREE.LatheGeometry(LINES[type].map(([x, y]) => new THREE.Vector2(x, y)), 8)];
  const trim = BANDS[type].map(([r, y]) => new THREE.CylinderGeometry(r, r, 0.055, 8, 1, true).translate(0, y, 0));
  const cut = (points, depth, bevel) => new THREE.ExtrudeGeometry(outline(points), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel * 1.7, bevelSegments: 1 }).translate(0, 0.24, -depth / 2).rotateY(Math.PI / 2);
  if (type === "n") { body.push(cut(HORSE, 0.15, 0.035)); trim.push(cut(MANE, 0.08, 0.02)); }
  if (type === "r") for (let i = 0; i < 4; i++) body.push(new THREE.BoxGeometry(0.2, 0.15, 0.12).translate(0, 0.84, 0.22).rotateY((i * TAU) / 4 + TAU / 16));
  if (type === "q") for (let i = 0; i < 8; i++) trim.push(new THREE.OctahedronGeometry(0.06).translate(0, 1.07, 0.27).rotateY((i * TAU) / 8));
  if (type === "k") trim.push(new THREE.OctahedronGeometry(0.12).scale(0.8, 1.2, 0.8).translate(0, 1.27, 0));
  return (shapes[type] = [merge(body), merge(trim)]);
}
/** The same piece broken into solid chunks: each triangle is joined to the middle of its chunk */
function shardsOf(type, count = 20) {
  if (shards[type]) return shards[type];
  const p = shapeOf(type)[0].attributes.position, tri = [], tall = HEIGHT[type];
  const split = (a, b, c, deep) => {
    const e = [a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)], i = e.indexOf(Math.max(...e));
    if (!deep || e[i] < 0.26) return tri.push([a, b, c]);
    const [x, y, z] = [[a, b, c], [b, c, a], [c, a, b]][i], m = x.clone().add(y).multiplyScalar(0.5);
    split(x, m, z, deep - 1); split(m, y, z, deep - 1);
  };
  for (let i = 0; i < p.count; i += 3) split(...[0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k)), 3);
  const seeds = Array.from({ length: count }, (_, i) => { const a = i * 2.4; return V(Math.cos(a) * 0.24, ((i + 0.5) / count) * tall, Math.sin(a) * 0.24); });
  const groups = seeds.map(() => []);
  for (const t of tri) { const m = t[0].clone().add(t[1]).add(t[2]).divideScalar(3); let best = 0; seeds.forEach((s, i) => { if (s.distanceToSquared(m) < seeds[best].distanceToSquared(m)) best = i; }); groups[best].push(t); }
  return (shards[type] = groups.filter((g) => g.length).map((g) => {
    const mid = V(0, 0, 0); g.flat().forEach((v) => mid.add(v)); mid.divideScalar(g.length * 3);
    const heart = V(mid.x * 0.35, mid.y, mid.z * 0.35), pos = [];
    for (const [a, b, c] of g) for (const v of [a, b, c, b, a, heart, c, b, heart, a, c, heart]) pos.push(v.x - mid.x, v.y - mid.y, v.z - mid.z);
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    return { geo, mid };
  }));
}

const DAY = { top: "#3f86d6", mid: "#a9d3f0", low: "#ffe2c0", sun: "#fff0c4", fog: "#e9dfe4", cloud: "#fff4ea", light: "#ffe6bd", power: 3.1, fill: 1.55 };
const DUSK = { top: "#191a45", mid: "#6a3a78", low: "#ff8658", sun: "#ffb46a", fog: "#8d4f74", cloud: "#c07f98", light: "#ff9d6b", power: 2.2, fill: 1 }; // while pieces fight
const END = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";

export function createScene({ canvas, tags, sheet, tap, press, onBattle = () => {} }) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  let sharp = Math.min(devicePixelRatio, 1.75);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 260);
  const time = { value: 0 }, tint = {}, day = {}, dusk = {};
  for (const k in DAY) if (typeof DAY[k] === "string") { day[k] = new THREE.Color(DAY[k]); dusk[k] = new THREE.Color(DUSK[k]); tint[k] = { value: day[k].clone() }; }
  const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...more });
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };

  // ---------- Sky, peaks and clouds ----------
  scene.fog = new THREE.Fog(DAY.fog, 24, 105);
  const sunAt = V(0.42, 0.13, -1).normalize();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { top: tint.top, mid: tint.mid, low: tint.low, sun: tint.sun, sunAt: { value: sunAt } },
    vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sun, sunAt;
      void main() { vec3 n = normalize(d); float h = max(n.y, 0.); vec3 c = mix(mix(low, mid, smoothstep(0., .17, h)), top, smoothstep(.1, .55, h));
        float s = max(dot(n, sunAt), 0.); c += sun * (pow(s, 12.) * .22 + pow(s, 140.) * .5 + smoothstep(.9985, .9989, s)); gl_FragColor = vec4(c, 1.); ${END} }`,
  }));
  scene.add(dome);

  /** A jagged cone, coloured by height so the snow line is uneven */
  function crag(r1, r2, h, sides, paint, rows = 5) {
    const g = new THREE.CylinderGeometry(r1, r2, h, sides, rows), p = g.attributes.position, moved = {};
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(2)).join(), y = p.getY(i) / h + 0.5;
      const [a, b, c] = (moved[key] ??= [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]), k = y > 0.99 ? 0.05 : mix(r2, r1, y) * 0.34;
      p.setXYZ(i, p.getX(i) + a * k, p.getY(i) + (y > 0.01 && y < 0.99 ? (b * h) / rows / 1.4 : 0), p.getZ(i) + c * k);
    }
    const flat = g.toNonIndexed(), q = flat.attributes.position, tones = [];
    for (let i = 0; i < q.count; i += 3) { const y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3 / h + 0.5, c = paint(y + (rnd() - 0.5) * 0.16); for (let k = 0; k < 3; k++) tones.push(c.r, c.g, c.b); }
    flat.setAttribute("color", new THREE.Float32BufferAttribute(tones, 3)); flat.computeVertexNormals();
    return flat;
  }
  const painted = std("#ffffff", { vertexColors: true });
  const [snow, stone, shade] = ["#ffffff", "#a497bd", "#8779a8"].map((c) => new THREE.Color(c));
  for (const [x, z, h, r] of [[-24, -44, 34, 19], [-3, -58, 36, 21], [20, -50, 28, 17], [44, -46, 30, 19], [-52, -40, 34, 22], [-58, -4, 26, 18], [62, -14, 26, 19], [58, 28, 22, 18], [-50, 40, 22, 18], [6, 66, 24, 22]]) {
    const m = add(crag(0.01, r, h, 9, (y) => (y > 0.62 ? snow : y > 0.36 ? stone : shade), 6), painted, x, h / 2 - 9, z); m.castShadow = m.receiveShadow = false;
  }
  // Only a few clouds: some low in the valley, some far off
  const fluff = std(DAY.cloud, { emissive: "#ffc9b0", emissiveIntensity: 0.2 }), sky = new THREE.Group(), blob = new THREE.IcosahedronGeometry(1, 1); scene.add(sky);
  for (const [x, y, z, s] of [[13, -4.5, -25, 2.1], [3, -6, -32, 2.6], [25, -5.5, -17, 2.2], [31, -6, -34, 3], [21, -7, 8, 2], [-30, 15, -36, 2.2], [13, 19, -46, 2.6], [37, 12, -30, 2], [-44, 11, 10, 2.2], [46, 13, 22, 2.4], [18, 14, 46, 2.2]])
    for (const [a, b, k] of [[-1.5, -0.1, 0.8], [0, 0.2, 1.25], [1.6, -0.1, 0.9]]) { const m = add(blob, fluff, x + a * s, y + b * s, z + a * 0.3, sky); m.scale.set(k * s * 1.3, k * s * 0.6, k * s * 0.8); m.castShadow = m.receiveShadow = false; }
  const wing = new THREE.BufferGeometry(); wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, -0.16, 0, 0, 0.16, 0.75, 0, 0.05], 3)); wing.computeVertexNormals();
  const feather = new THREE.MeshBasicMaterial({ color: "#4a3a63", side: THREE.DoubleSide });
  const birds = [0, 1, 2].map((i) => { const b = new THREE.Group(); b.add(new THREE.Mesh(wing, feather), new THREE.Mesh(wing, feather)); b.children[1].scale.x = -1; b.userData = i; scene.add(b); return b; });

  // ---------- The hillside ----------
  // The board stands on a level shoulder of the mountain: the hill climbs on the left and drops to an open valley on the right and behind
  const GROUND = -0.36, smooth = (t) => t * t * (3 - 2 * t);
  const trail = (z) => -1.6 + Math.sin(z * 0.34 + 1) * 1.5 + (z + 5) * 0.5; // the path that winds up the slope
  function heightAt(x, z) {
    const cx = x + 0.7, cz = z - 0.2, away = Math.hypot(cx * 0.92, cz), edge = smooth(part(away, 7.8, 17));
    const climb = -cx * 0.4 - Math.max(0, cz) * 0.2 - 1.6 - smooth(part(-cz, 9, 24)) * smooth(part(cx, -16, 4)) * 7, bumps = Math.sin(x * 0.42 + 1) * Math.cos(z * 0.37) * 0.8 + Math.sin(x * 0.17 - z * 0.21) * 1.5 + Math.sin(x * 0.9 + z * 0.7) * 0.28;
    return GROUND + edge * (Math.max(-14, climb > 0 ? Math.min(6.5, climb) : climb * 1.5) + bumps);
  }
  const turf = ["#86bb6c", "#80b567", "#8bbf70", "#7bb064"].map((c) => new THREE.Color(c)), cliff = new THREE.Color("#9d8fb4");
  {
    const g = new THREE.PlaneGeometry(130, 130, 104, 104).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const squeeze = 0.35 + 0.65 * Math.min(1, Math.hypot(x, z) / 46); x = x * squeeze + (rnd() - 0.5) * 0.3; z = z * squeeze + (rnd() - 0.5) * 0.3; p.setXYZ(i, x, heightAt(x, z), z); } // finer near the board
    const flatG = g.toNonIndexed(), q = flatG.attributes.position, tones = []; flatG.computeVertexNormals(); const n = flatG.attributes.normal;
    for (let i = 0; i < q.count; i += 3) {
      const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3;
      const c = n.getY(i) < 0.8 ? cliff : turf[Math.floor(rnd() * 4)]; for (let k = 0; k < 3; k++) tones.push(c.r, c.g, c.b);
    }
    flatG.setAttribute("color", new THREE.Float32BufferAttribute(tones, 3)); add(flatG, painted).castShadow = false;
  }
  const bark = std("#6b4a3a"), leaf = [std("#3f8a5c"), std("#4d9a62")];
  for (const [x, z, s] of [[-6.6, -3.9, 1.5], [-7.4, -2.3, 1.05], [-5.2, -5.6, 1.25], [6.2, -4.3, 1.6], [6.9, -2.6, 1.1], [4.5, -6.2, 1.2], [-1.6, -6.7, 1.05], [1.2, -6.4, 0.8], [6.9, 1.2, 0.9], [6.4, 4, 0.75]]) {
    add(new THREE.CylinderGeometry(0.07 * s, 0.1 * s, 0.4 * s, 5), bark, x, -0.2 + 0.1 * s, z);
    for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry((0.52 - i * 0.12) * s, 0.62 * s, 7), leaf[i % 2], x, -0.3 + (0.62 + i * 0.36) * s, z).rotation.y = i + x;
    if (s > 1.2) add(new THREE.ConeGeometry(0.2 * s, 0.26 * s, 7), std("#ffffff"), x, -0.3 + 1.56 * s, z);
  }
  for (const [x, z, s] of [[5.6, -5.3, 0.6], [-4.9, -6.3, 0.5], [6.5, 2.8, 0.45], [7.3, -0.6, 0.7], [-2.9, 6.3, 0.4], [4.4, 6.1, 0.5]]) { const m = add(new THREE.IcosahedronGeometry(s, 0), std("#9a8fb0"), x, -0.25, z); m.scale.y = 0.7; m.rotation.set(x, z, 0); }

  for (let i = 0, z = -5.7; z > -30; i++, z -= 0.95) { // stepping stones up the slope
    const m = add(new THREE.CylinderGeometry(0.46, 0.52, 0.22, 7), std(i % 3 ? "#d8c6b4" : "#c9b3a6"), trail(z) + (i % 2 ? 0.2 : -0.2), 0, z); m.position.y = heightAt(m.position.x, z) + 0.05; m.rotation.y = i * 1.7; m.scale.set(1 + rnd() * 0.25, 1, 0.8 + rnd() * 0.2);
  }
  /** Scatters copies of a few shapes over the hill, away from the board, the path and the boulder */
  const put3 = new THREE.Object3D();
  function scatter(count, near, reach, parts, grow) {
    const spots = [];
    for (let tries = 0; spots.length < count && tries < count * 30; tries++) {
      const a = rnd() * TAU, d = near + rnd() ** 1.25 * reach, x = Math.cos(a) * d - 0.7, z = Math.sin(a) * d;
      if ((Math.abs(x) < 5.6 && Math.abs(z) < 5.6) || Math.hypot(x + 6.7, z - 1.4) < 3.4 || (z < -5 && Math.abs(x - trail(z)) < 1.3) || (near > 8 && z > 4 && d < 22)) continue; // and out of the camera's way
      spots.push([x, z, grow()]);
    }
    for (const [geo, mat, y, cast] of parts) {
      const all = new THREE.InstancedMesh(geo, mat, spots.length); all.castShadow = !!cast; all.receiveShadow = true;
      spots.forEach(([x, z, s], i) => { put3.position.set(x, heightAt(x, z) + y * s, z); put3.scale.setScalar(s); put3.rotation.y = x * 7; put3.updateMatrix(); all.setMatrixAt(i, put3.matrix); }); all.frustumCulled = false; scene.add(all);
    }
  }
  scatter(small ? 60 : 105, 10.5, 34, [[new THREE.CylinderGeometry(0.09, 0.13, 0.6, 5), bark, 0.1], [new THREE.ConeGeometry(0.62, 0.9, 7), leaf[0], 0.75, 1], [new THREE.ConeGeometry(0.48, 0.8, 7), leaf[1], 1.25, 1], [new THREE.ConeGeometry(0.32, 0.7, 7), leaf[0], 1.72, 1]], () => 1 + rnd() * 1.1);
  scatter(small ? 20 : 38, 8.5, 26, [[new THREE.IcosahedronGeometry(0.6, 0), std("#a99dbd"), 0.1, 1]], () => 0.4 + rnd() * 1.2);
  const blade = new THREE.ConeGeometry(0.05, 0.3, 3), petal = new THREE.OctahedronGeometry(0.075);
  scatter(small ? 120 : 260, 5.8, 11, [[blade, std("#5f9c52"), 0.12]], () => 0.7 + rnd() * 0.8);
  for (const color of ["#fff3e0", "#ffb84d", "#e0719a"]) scatter(small ? 18 : 34, 5.8, 10, [[blade, leaf[1], 0.08], [petal, std(color), 0.27]], () => 0.8 + rnd() * 0.6);

  // ---------- Light ----------
  const sun = new THREE.DirectionalLight("#fff", 3), fill = new THREE.HemisphereLight("#d5e8ff", "#c79a8c", 1.5);
  sun.position.set(6.5, 10, 6); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 32 });
  const flash = new THREE.PointLight("#ffd9a0", 0, 9, 1.6);
  scene.add(sun, fill, flash);

  // ---------- Board ----------
  const board = new THREE.Group(); scene.add(board);
  add(new THREE.BoxGeometry(9.4, 0.5, 9.4), std("#6b5a86"), 0, -0.34, 0); add(new THREE.BoxGeometry(8.3, 0.04, 8.3), std("#e39a3c"), 0, -0.09, 0, board);
  const pale = [std("#f8ead0"), std("#f3e1c3")], deep = [std("#8d74a8"), std("#84699f")];
  const where = (s) => V("abcdefgh".indexOf(s[0]) - 3.5, 0, 4.5 - +s[1]);
  const squares = [];
  for (let i = 0; i < 64; i++) {
    const name = "abcdefgh"[i % 8] + (8 - (i >> 3)), at = where(name); squares.push(name);
    add(new THREE.BoxGeometry(0.97, 0.2, 0.97), (((i % 8) + (i >> 3)) % 2 ? deep : pale)[rnd() > 0.5 ? 1 : 0], at.x, -0.1, at.z, board).castShadow = false;
  }
  const letters = document.createElement("canvas"); letters.width = letters.height = 1024;
  { const x = letters.getContext("2d"); x.fillStyle = "#f8ead0"; x.font = "600 32px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; for (let i = 0; i < 8; i++) { const at = 512 + (i - 3.5) * (1024 / 9.4); x.fillText("abcdefgh"[i], at, 994); x.fillText(8 - i, 30, at); } }
  const lettersMap = new THREE.CanvasTexture(letters); lettersMap.colorSpace = THREE.SRGBColorSpace; lettersMap.anisotropy = 8;
  add(new THREE.PlaneGeometry(9.4, 9.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: lettersMap, transparent: true, depthWrite: false }), 0, -0.085, 0).castShadow = false;

  const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const paints = { last: flat("#ffc145", 0.5), selected: flat("#ffb21f", 0.85), check: flat("#ff4b3a", 0.8) };
  const whole = new THREE.PlaneGeometry(0.97, 0.97).rotateX(-Math.PI / 2), dot = new THREE.CircleGeometry(0.17, 8).rotateX(-Math.PI / 2), hoop = new THREE.RingGeometry(0.39, 0.48, 8).rotateX(-Math.PI / 2), dotPaint = flat("#ff7a2f", 0.95);
  const marks = Object.fromEntries(squares.map((s) => { const at = where(s), base = add(whole, paints.last, at.x, 0.006, at.z, board), spot = add(dot, dotPaint, at.x, 0.014, at.z, board); base.visible = spot.visible = base.castShadow = spot.castShadow = false; base.renderOrder = 1; spot.renderOrder = 2; return [s, { base, spot }]; }));
  function mark({ last, selected, targets = [], occupied, check }) {
    for (const s of squares) {
      const { base, spot } = marks[s], kind = s === selected ? "selected" : s === check ? "check" : s === last?.from || s === last?.to ? "last" : null;
      base.visible = !!kind; if (kind) base.material = paints[kind];
      spot.visible = targets.includes(s); if (spot.visible) spot.geometry = occupied(s) ? hoop : dot;
    }
  }

  // ---------- The score sheet, pinned to a boulder ----------
  const easel = new THREE.Group(); easel.position.set(-6.75, -0.35, 1.7); easel.rotation.y = 0.3; scene.add(easel);
  const PW = 3.05, PH = 3.98, lean = new THREE.Group(); lean.rotation.x = -0.62; lean.position.set(0, 0.05, 0.5); easel.add(lean);
  { const slab = crag(1.75, 2.3, 4.6, 7, () => (rnd() > 0.5 ? stone : shade), 3); slab.scale(1.02, 1, 0.42); add(slab, painted, 0, 1.75, -1.02, lean); const back = add(new THREE.IcosahedronGeometry(1.5, 0), std("#7d7198"), 0.2, 0.3, -2.1, easel); back.scale.set(1.2, 0.9, 0.8); }
  const paper = createPaper(sheet, { LINES, HORSE, HEIGHT, still });
  const page = new THREE.CanvasTexture(sheet); page.colorSpace = THREE.SRGBColorSpace; page.anisotropy = 8;
  paper.changed(() => (page.needsUpdate = true));
  const leafGeo = new THREE.PlaneGeometry(PW, PH, 8, 10), rest = leafGeo.attributes.position.array.slice();
  const leafMesh = add(leafGeo, new THREE.MeshStandardMaterial({ map: page, roughness: 1, side: THREE.DoubleSide }), 0, 2.05, 0.18, lean);
  for (const x of [-1, 1]) add(new THREE.OctahedronGeometry(0.13), std("#d4553f"), x * (PW / 2 - 0.2), 2.05 + PH / 2 - 0.2, 0.26, lean);
  function flutter(t) { // the lower corners lift in the wind
    const p = leafGeo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], loose = part(-y, -0.6, PH / 2) ** 2 * (0.25 + Math.abs(x / PW) * 1.5); p.setZ(i, loose * (0.2 + 0.13 * Math.sin(t * 3.1 + x * 1.6) + 0.07 * Math.sin(t * 7.3 + y * 2))); }
    p.needsUpdate = true; leafGeo.computeVertexNormals();
  }
  flutter(0);
  /** Where a drawing on the sheet is in the world. On a phone the sheet sits below the picture, so ideas rise from there. */
  function onSheet([u, v]) { return tall ? V(0, 0.4, 6.2) : leafMesh.localToWorld(V((u - 0.5) * PW, (0.5 - v) * PH, 0.25)); }

  // ---------- Pieces on the board ----------
  const coat = { w: std("#fff0d2", { roughness: 0.75 }), b: std("#62479a", { roughness: 0.55 }) }, trim = { w: std("#e8963a", { roughness: 0.6 }), b: std("#e8963a", { roughness: 0.6 }) };
  let men = {};
  function makeMan(color, type) {
    const o = new THREE.Group(), [a, b] = shapeOf(type); o.rotation.order = "YXZ";
    add(a, coat[color], 0, 0, 0, o); add(b, trim[color], 0, 0, 0, o); o.userData = { color, type };
    return o;
  }
  const facing = (man) => (man.userData.color === "w" ? 0 : Math.PI) + (man.userData.type === "n" ? (man.position.x < 0 ? -0.75 : 0.75) * (man.userData.color === "w" ? 1 : -1) : 0);
  function stand(man, square) { man.position.copy(where(square)); man.rotation.set(0, facing(man), 0); man.scale.setScalar(1); }
  function put(square, color, type) { const man = makeMan(color, type); stand(man, square); board.add(man); men[square] = man; return man; }

  // ---------- Animation ----------
  let tweens = [];
  const clock = () => performance.now();
  /** Runs f(0…1) and resolves at the end, even in a background tab where nothing is painted */
  function tween(ms, f, delay = 0) {
    const length = still ? 1 : ms, wait = still ? 0 : delay;
    let t;
    const done = new Promise((resolve) => {
      t = { start: clock() + wait, length, f, over: false };
      t.end = () => { if (t.over) return; t.over = true; f(1); resolve(); };
      tweens.push(t); setTimeout(t.end, wait + length + 250);
    });
    done.end = t.end;
    return done;
  }

  // Dust and sparks
  const MAX = small ? 400 : 900, specks = { pos: new Float32Array(MAX * 3), look: new Float32Array(MAX * 2), tint: new Float32Array(MAX * 3), all: Array.from({ length: MAX }, () => ({ age: 9, life: 1, size: 1, v: V(0, 0, 0), pull: 0 })), next: 0 };
  const cloud = new THREE.BufferGeometry(); cloud.setAttribute("position", new THREE.BufferAttribute(specks.pos, 3)); cloud.setAttribute("look", new THREE.BufferAttribute(specks.look, 2)); cloud.setAttribute("tint", new THREE.BufferAttribute(specks.tint, 3));
  const scaleOf = { value: 1 };
  const haze = new THREE.Points(cloud, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { scaleOf },
    vertexShader: "attribute vec2 look; attribute vec3 tint; varying float o; varying vec3 c; uniform float scaleOf; void main() { o = look.y; c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = look.x * scaleOf / -p.z; }",
    fragmentShader: `varying float o; varying vec3 c; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .55, d) * o; if (a < .01) discard; gl_FragColor = vec4(c, a); ${END} }`,
  }));
  haze.frustumCulled = false; haze.renderOrder = 5; scene.add(haze);
  const tone = { dust: new THREE.Color("#f3dfc6"), spark: new THREE.Color("#ffd27a"), idea: new THREE.Color("#8ff0ff"), dark: new THREE.Color("#d2a6ff") };
  function puff(p, n, color, { spread = 0.2, up = 0.6, out = 0.6, high = 0.1, size = 0.3, life = 1, pull = 0 } = {}) {
    if (still) return;
    for (let i = 0; i < n; i++) {
      const k = (specks.next = (specks.next + 1) % MAX), s = specks.all[k], a = Math.random() * TAU, r = Math.sqrt(Math.random()) * spread;
      specks.pos.set([p.x + Math.cos(a) * r, p.y + Math.random() * high, p.z + Math.sin(a) * r], k * 3); specks.tint.set([color.r, color.g, color.b], k * 3);
      s.v.set(Math.cos(a) * out * (0.4 + Math.random()), up * (0.3 + Math.random()), Math.sin(a) * out * (0.4 + Math.random())); s.age = 0; s.life = life * (0.6 + Math.random() * 0.8); s.size = size * (0.5 + Math.random()); s.pull = pull;
    }
  }
  function driftSpecks(dt) {
    specks.all.forEach((s, k) => {
      s.age += dt / s.life; if (s.age > 1) { specks.look[k * 2 + 1] = 0; return; }
      s.v.y -= s.pull * dt; s.v.multiplyScalar(1 - Math.min(0.9, dt * 1.6));
      specks.pos[k * 3] += s.v.x * dt; specks.pos[k * 3 + 1] += s.v.y * dt; specks.pos[k * 3 + 2] += s.v.z * dt;
      specks.look[k * 2] = s.size * (s.pull ? 1 - s.age * 0.6 : 0.6 + s.age); specks.look[k * 2 + 1] = (1 - s.age) * (s.pull ? 1 : 0.55);
    });
    for (const a of ["position", "look", "tint"]) cloud.attributes[a].needsUpdate = true;
  }

  // Broken stone: it bounces on the board, then the wind pushes what is left off the summit
  let rubble = [];
  function shatter(man, dir, { power = 1, burst = 1 } = {}) {
    board.remove(man); if (still) return;
    const { type, color } = man.userData, spin = new THREE.Quaternion().setFromEuler(man.rotation);
    for (const { geo, mid } of shardsOf(type)) {
      const m = add(geo, coat[color], 0, 0, 0, board), off = mid.clone().applyQuaternion(spin); m.quaternion.copy(spin); m.position.copy(man.position).add(off);
      const v = V(off.x, 0, off.z).normalize().multiplyScalar((1.2 + Math.random() * 2.4) * burst).addScaledVector(dir, (1 + Math.random() * 3.4) * power); v.y = (1.4 + Math.random() * 3.6) * power;
      rubble.push({ m, v, spin: V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), turn: 5 + Math.random() * 12, age: 0, dir, taps: 0 });
    }
  }
  const twist = new THREE.Quaternion();
  function tumble(dt) {
    rubble = rubble.filter((r) => {
      const p = r.m.position, over = Math.abs(p.x) < 4.7 && Math.abs(p.z) < 4.7; r.age += dt; r.v.y -= 13 * dt;
      if (r.age > 1.3 && over) r.v.addScaledVector(r.dir, 10 * dt); // the wind
      p.addScaledVector(r.v, dt); r.m.quaternion.premultiply(twist.setFromAxisAngle(r.spin, r.turn * dt));
      if (over && p.y < 0.07 && r.v.y < 0) { if (r.v.y < -1.4 && r.taps++ < 2) sound.rattle(0, 0.7); p.y = 0.07; r.v.y *= -0.36; r.v.x *= 0.72; r.v.z *= 0.72; r.turn *= 0.6; }
      r.m.scale.setScalar(clamp((3.4 - r.age) * 1.6)); if (r.age < 3.4) return true;
      board.remove(r.m); return false;
    });
  }

  const ringMat = flat("#fff2cf", 0), ring = add(new THREE.RingGeometry(0.82, 1, 10).rotateX(-Math.PI / 2), ringMat, 0, 0.04, 0, board); ring.castShadow = false; ring.renderOrder = 4;
  let ringAge = 9, light = 0, shake = 0;
  function hit(p, power, color = tone.spark) {
    if (still) return;
    flash.position.set(p.x, 0.9, p.z); flash.color.copy(color); light = power; shake = Math.max(shake, 0.16 * power); ring.position.set(p.x, 0.04, p.z); ringAge = 0; ring.userData.size = power;
    puff(p, 46 * power, tone.dust, { spread: 0.35, out: 2.6, up: 0.8, size: 0.5, life: 0.95 }); puff(p, 34 * power, color, { spread: 0.2, out: 3.4, up: 4.4, high: 0.7, size: 0.09, life: 0.8, pull: 8 });
  }
  function slide(man, to, { ms, high } = {}) {
    const from = man.position.clone(), end = where(to), length = ms ?? Math.min(800, 340 + from.distanceTo(end) * 70), lift = high ?? (man.userData.type === "n" ? 1.2 : 0.25);
    return tween(length, (t) => { man.position.lerpVectors(from, end, ease(t)); man.position.y = Math.sin(t * Math.PI) * lift; }).then(() => { stand(man, to); sound.tap(); puff(man.position, 8, tone.dust, { spread: 0.3, out: 0.7, up: 0.2, size: 0.25, life: 0.6 }); });
  }

  // ---------- Battles ----------
  // Each attack is a story measured in seconds. `pace` lists [real seconds, speed of the story], so it can slow down at the hit.
  const glow = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const ATTACKS = {
    // The knight crouches, leaps high and comes down on its target
    n(man, lost, A, B, dir, full) {
      const yaw = Math.atan2(-dir.x, -dir.z), from = man.rotation.y, HIT = 1.4, once = {}; let turn = yaw - from; turn -= Math.round(turn / TAU) * TAU;
      const say = (name, f) => { if (!once[name]) { once[name] = true; f(); } };
      return {
        pace: [[1.15, 1], [0.5, 0.42], [0.1, 0.4], [0.09, 0], [0.55, 0.35], [1.25, 1]], hit: HIT, last: 2.9,
        step(s) {
          const crouch = part(s, 0.15, 0.6), up = part(s, 0.68, HIT), after = part(s, HIT, HIT + 0.5);
          man.rotation.y = from + turn * ease(part(s, 0, 0.35));
          if (s > 0.15) say("scrape", sound.scrape);
          if (s > 0.66) say("leap", () => { sound.leap(); puff(A, 22, tone.dust, { spread: 0.3, out: 1.5, up: 0.4, size: 0.4, life: 0.8 }); });
          if (s > 0.98) say("fall", () => sound.fall(full ? 0.95 : 0.2));
          if (s < HIT) {
            const k = up < 0.62 ? easeOut(up / 0.62) * 0.7 : 0.7 + ((up - 0.62) / 0.38) ** 2 * 0.3; // hangs in the air, then drops
            man.position.lerpVectors(A, B, k).addScaledVector(dir, -0.32 * ease(crouch) * (1 - up));
            man.position.y = up < 0.62 ? Math.sin((up / 0.62) * Math.PI * 0.5) * 2.5 : mix(2.5, 0.75, ((up - 0.62) / 0.38) ** 2);
            man.rotation.x = up ? (up < 0.55 ? mix(0.55, 0.35, up / 0.55) : mix(0.35, -0.5, ease((up - 0.55) / 0.45))) : -0.16 * Math.sin(crouch * Math.PI) + 0.4 * part(s, 0.45, 0.68);
            const press2 = up ? 1 + 0.16 * Math.sin(up * Math.PI) : 1 - 0.24 * Math.sin(crouch * Math.PI * 0.75); man.scale.set(1 / Math.sqrt(press2), press2, 1 / Math.sqrt(press2));
          } else {
            say("hit", () => { shatter(lost, dir, { power: full ? 1.15 : 0.9 }); hit(B, full ? 1.3 : 0.7); sound.smash(full ? 1 : 0.6); });
            man.position.copy(B); man.position.y = 0.75 * (1 - part(s, HIT, HIT + 0.09)); man.rotation.x = -0.5 * (1 - easeOut(after));
            const squash = 1 - 0.3 * Math.sin(after * Math.PI * 2.5) * (1 - after); man.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));
          }
        },
        look: (s) => man.position.clone().lerp(lost.position, 0.45).setY(0.6 + man.position.y * 0.68),
        end() {},
      };
    },
    // The bishop rises, gathers light and burns its target from a distance, then glides through the smoke
    b(man, lost, A, B, dir, full) {
      const HIT = 1.95, once = {}, say = (name, f) => { if (!once[name]) { once[name] = true; f(); } }, color = man.userData.color === "w" ? "#ffc35a" : "#b06bff", spark = man.userData.color === "w" ? tone.spark : tone.dark;
      const orb = add(new THREE.IcosahedronGeometry(0.2, 0), glow("#ffffff", 0.95), 0, 0, 0, board), halo = add(new THREE.IcosahedronGeometry(0.4, 1), glow(color, 0.5), 0, 0, 0, board);
      const rays = [[0.045, "#ffffff", 1], [0.12, color, 0.75], [0.24, color, 0.3]].map(([r, c, o]) => { const m = add(new THREE.CylinderGeometry(r, r, 1, 8, 1, true).rotateX(Math.PI / 2), glow(c, o), 0, 0, 0, board); m.visible = false; return m; });
      [orb, halo, ...rays].forEach((m) => { m.castShadow = m.receiveShadow = false; m.renderOrder = 6; });
      const hot = lost.children.map((m) => (m.material = m.material.clone())), base = lost.position.clone(), aim = V(0, 0, 0), tip = V(0, 0, 0), q = V(0, 0, 0);
      return {
        pace: [[1.45, 1], [0.6, 0.8], [0.08, 0], [0.6, 0.35], [1.55, 1]], hit: HIT, last: 3.7,
        step(s) {
          const lift = ease(part(s, 0.1, 0.8)), load = part(s, 0.5, 1.45), fire = part(s, 1.45, HIT), dash = ease(part(s, HIT + 0.3, HIT + 0.85));
          man.position.lerpVectors(A, B, dash).addScaledVector(dir, -0.45 * lift * (1 - dash)); man.position.y = 1.15 * lift * (1 - ease(part(s, HIT + 0.45, HIT + 1))) + Math.sin(s * 5) * 0.03 * lift * (1 - dash);
          man.rotation.y = facing(man) + lift * TAU * ease(part(s, 0.2, 1.4)); if (s > 1.4) man.rotation.y = facing(man);
          if (s > 0.12) say("lift", () => { sound.scrape(); puff(A, 14, tone.dust, { spread: 0.3, out: 0.9, up: 0.3, size: 0.35 }); });
          if (s > 0.5) say("charge", () => sound.charge(full ? 0.95 : 0.35));
          tip.copy(man.position).setY(man.position.y + 1.24); aim.copy(base).setY(0.5);
          const size = load * (1 - part(s, HIT, HIT + 0.2)); orb.visible = halo.visible = size > 0.01; orb.position.copy(tip); halo.position.copy(tip); orb.scale.setScalar(size * (1 + Math.sin(s * 40) * 0.1)); halo.scale.setScalar(size * (1.1 + Math.sin(s * 27) * 0.16)); orb.rotation.set(s * 5, s * 7, 0);
          if (load > 0 && load < 1 && Math.random() < 0.7) { const a = Math.random() * TAU; q.copy(tip).add(V(Math.cos(a) * 0.9, (Math.random() - 0.5) * 1.2, Math.sin(a) * 0.9)); puff(q, 1, spark, { spread: 0.05, out: 0, up: 0, size: 0.1, life: 0.4 }); const v = specks.all[specks.next].v; v.copy(tip).sub(q).multiplyScalar(3.4); }
          rays.forEach((m, i) => { m.visible = s > 1.45 && s < HIT; const grow = easeOut(part(s, 1.45, 1.53)); q.lerpVectors(tip, aim, grow); m.position.copy(tip).lerp(q, 0.5); m.scale.set(1 + Math.sin(s * 70 + i) * 0.22, 1 + Math.sin(s * 70 + i) * 0.22, Math.max(0.01, tip.distanceTo(q))); m.lookAt(board.localToWorld(q.clone())); });
          if (s > 1.45) say("beam", () => { sound.beam(full ? 0.62 : 0.25); shake = Math.max(shake, full ? 0.05 : 0.02); });
          if (s < HIT) {
            hot.forEach((m) => { m.emissive.set(color); m.emissiveIntensity = fire ** 2 * 1.8; }); lost.position.copy(base).add(V(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(fire * 0.09)); lost.scale.setScalar(1 + fire * 0.07);
            if (fire > 0) { light = 0.5 + fire * 0.5; flash.position.set(base.x, 0.8, base.z); flash.color.set(color); if (Math.random() < 0.5) puff(aim, 2, spark, { spread: 0.15, out: 2, up: 2.6, size: 0.09, life: 0.5, pull: 7 }); }
          } else say("hit", () => { lost.position.copy(base); shatter(lost, dir, { power: full ? 1 : 0.8, burst: full ? 1.7 : 1.2 }); hit(B, full ? 1.3 : 0.7, spark); sound.smash(full ? 0.95 : 0.55); });
          if (s > HIT + 1) say("land", () => { sound.tap(1.4); puff(B, 14, tone.dust, { spread: 0.3, out: 1, up: 0.3, size: 0.3, life: 0.7 }); });
        },
        look: (s) => man.position.clone().lerp(base, 0.55).setY(0.75 + man.position.y * 0.5),
        end() { [orb, halo, ...rays].forEach((m) => { board.remove(m); m.geometry.dispose(); m.material.dispose(); }); },
      };
    },
  };

  let mode = "full", bout = null, mood = 0, rate = 1;
  const shot = { weight: 0, want: 0, pos: V(0, 5, 5), aim: V(0, 0, 0), at: V(0, 0, 0), spin: 0 };
  /** Picks the camera spot with the clearest side view, and fades the few pieces still in the way */
  function frame(man, lost) {
    const a = man.position, b = lost.position, mid = a.clone().add(b).multiplyScalar(0.5).setY(0.6), along = b.clone().sub(a).setY(0).normalize(), away = (tall ? 5 : 4) + a.distanceTo(b) * 0.75, others = Object.values(men).filter((m) => m !== man && m !== lost);
    let best = null;
    for (let i = 0; i < 32; i++) for (const high of [0.2, 0.36, 0.55]) {
      const turn = (i / 32) * TAU, dir = V(Math.sin(turn) * Math.cos(high), Math.sin(high), Math.cos(turn) * Math.cos(high)), spot = mid.clone().addScaledVector(dir, away), blocked = [];
      let cost = Math.abs(dir.dot(along)) * 2.2 + high * 1.6 - dir.z * 0.9 + (spot.x < -4.6 && spot.z > -0.5 ? 3 : 0); // stay clear of the boulder
      for (const m of others) { // anything between the camera and the target counts double
        const hides = (goal) => { const line = goal.clone().sub(spot), k = m.position.clone().setY(0.5).sub(spot).dot(line) / line.lengthSq(); return k > -0.1 && k < 0.97 && spot.clone().addScaledVector(line, k).distanceTo(m.position.clone().setY(0.5)) < 0.8; };
        const target = hides(b.clone().setY(0.5)), start = hides(a.clone().setY(0.6)); if (target || start) { cost += target ? 0.9 : 0.4; blocked.push(m); }
      }
      if (!best || cost < best.cost) best = { cost, spot, blocked };
    }
    shot.pos.copy(best.spot); shot.at.copy(mid); shot.aim.copy(mid); shot.spin = Math.sign(V(0, 1, 0).cross(along).dot(best.spot.clone().sub(mid))) || 1;
    return best.blocked;
  }
  async function battle(man, lost, to) {
    const A = man.position.clone(), B = where(to), dir = B.clone().sub(A).setY(0).normalize(), full = mode === "full", moves = ATTACKS[man.userData.type](man, lost, A, B, dir, full);
    const hidden = full ? frame(man, lost) : [], veils = hidden.flatMap((m) => m.children.map((c) => { const real = c.material, veil = real.clone(); veil.transparent = true; c.material = veil; c.castShadow = false; return { c, real, veil }; }));
    const pace = full ? moves.pace : [[moves.last / 2.6, 2.6]], total = pace.reduce((n, [d]) => n + d, 0); let story = 0;
    if (full) { shot.want = 1; onBattle(true); sound.hush(true); }
    const run = tween(total * 1000, (t) => {
      let left = t * total, s = 0; rate = pace.at(-1)[1];
      for (const [d, speed] of pace) { const used = Math.min(left, d); s += used * speed; left -= used; if (left <= 0) { rate = speed; break; } }
      if (t === 1) s = Math.max(s, moves.last); story = s; moves.step(s);
      if (full) { shot.at.copy(moves.look(s)); veils.forEach(({ veil }) => (veil.opacity = 1 - 0.93 * part(t * total, 0, 0.4))); }
    });
    bout = { skip: () => run.end() }; await run; bout = null; rate = 1; moves.end(); stand(man, to);
    if (full) { shot.want = 0; onBattle(false); sound.hush(false); veils.forEach(({ c, real, veil }) => { c.material = real; c.castShadow = true; veil.dispose(); }); await tween(650, () => {}); }
  }

  // ---------- Ideas ----------
  let ghosts = [];
  /** Sketches the likeliest moves on the sheet, then lifts them off it as ghosts that show each move */
  async function imagine(ranked) {
    clearGhosts(true);
    const ideas = ranked.filter((r, i) => i === 0 || r.probability >= 0.01), room = {};
    const list = ideas.map(({ move, probability }) => {
      const m = new THREE.MeshStandardMaterial({ color: "#59d8f2", emissive: "#1e9fc4", emissiveIntensity: 0.9, transparent: true, opacity: 0, roughness: 0.5, flatShading: true });
      const o = new THREE.Group(), body = add(merge(shapeOf(move.piece)), m, 0, 0, 0, o); body.castShadow = false; o.userData = { color: move.color, type: move.piece }; o.rotation.order = "YXZ"; o.position.copy(where(move.from)); o.rotation.y = facing(o); o.visible = false; board.add(o);
      const tag = document.createElement("span"); tag.innerHTML = `<b>${move.san}</b> ${Math.max(1, Math.round(probability * 100))}%`; tag.style.opacity = 0; tags.append(tag);
      const g = { over: move.captured ? HEIGHT[move.captured] + 0.12 : 0, o, m, tag, move, solid: 0.34 + probability * 0.5, high: HEIGHT[move.piece] }; (room[move.to] ??= []).push(g); return g;
    });
    for (const pair of Object.values(room)) pair.forEach((g, i) => (g.aside = (i - (pair.length - 1) / 2) * 0.8)); // two ideas can share a square
    ghosts = list;
    ideas.forEach((_, i) => sound.scratch(still ? 0 : i * 0.42 + 0.05));
    await Promise.all([paper.think(ideas, (ms, f, delay) => tween(ms, f, delay)), ...list.map((g, i) => {
      const off = board.worldToLocal(onSheet(paper.spot(i))), from = where(g.move.from), to = where(g.move.to), top = V(mix(off.x, from.x, 0.45), 3.4, mix(off.z, from.z, 0.45)); to.x += g.aside; let last = 0;
      return tween(1700, (t) => {
        const lift = ease(part(t, 0, 0.5)), go = ease(part(t, 0.55, 1)); if (ghosts !== list) return; if (!last) { last = 0.001; g.o.visible = true; sound.rise(); }
        if (t < 0.55) { const u = 1 - lift; g.o.position.set(u * u * off.x + 2 * u * lift * top.x + lift * lift * from.x, u * u * off.y + 2 * u * lift * top.y, u * u * off.z + 2 * u * lift * top.z + lift * lift * from.z); }
        else { g.o.position.lerpVectors(from, to, go); g.o.position.y = Math.sin(go * Math.PI) * (g.move.piece === "n" ? 1.2 : 0.35) + g.over * go; }
        g.o.scale.setScalar(mix(0.3, 1, lift)); g.m.opacity = g.solid * Math.min(1, t * 5); g.tag.style.opacity = part(t, 0.75, 0.95);
        if (t - last > 0.03) { last = t; puff(g.o.position, 2, tone.idea, { spread: 0.12, out: 0.15, up: 0.15, high: 0.5, size: 0.11, life: 0.8 }); }
      }, 900 + i * 260);
    })]);
    return ghosts === list;
  }
  function clearGhosts(now, chosen) {
    const old = ghosts; ghosts = [];
    old.forEach((g) => {
      g.tag.remove(); const start = g.m.opacity, done = () => { board.remove(g.o); g.o.children[0].geometry.dispose(); g.m.dispose(); }; if (now) return done();
      if (g.move.lan !== chosen) puff(g.o.position, 14, tone.idea, { spread: 0.25, out: 0.5, up: 0.7, high: g.high, size: 0.13 });
      tween(380, (t) => { g.m.opacity = start * (1 - t); g.o.scale.setScalar(1 + t * 0.15); }).then(done);
    });
  }

  // ---------- What the page calls ----------
  function reset(position) {
    bout?.skip(); clearGhosts(true); tags.replaceChildren(); rubble.forEach((r) => board.remove(r.m)); rubble = []; Object.values(men).forEach((m) => board.remove(m)); men = {};
    for (const p of position.board().flat()) if (p) put(p.square, p.color, p.type);
    paper.clear();
  }
  let working = Promise.resolve();
  function play(move) {
    paper.choose(move); clearGhosts(false, move.lan);
    const man = men[move.from], square = move.isEnPassant() ? move.to[0] + move.from[1] : move.to, lost = move.captured && men[square]; if (!man) return Promise.resolve();
    if (lost) delete men[square]; delete men[move.from]; men[move.to] = man;
    working = working.then(async () => {
      if (lost && mode !== "off" && !still && ATTACKS[man.userData.type]) return battle(man, lost, move.to);
      const go = slide(man, move.to); if (lost) { await tween(260, () => {}); await tween(240, (t) => lost.scale.setScalar(1 - t)); board.remove(lost); } await go;
    });
    return working;
  }

  // ---------- Mouse and touch ----------
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(V(0, 1, 0), 0), spot = V(0, 0, 0); let isTarget = () => false;
  function pick(e) {
    const b = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
    const p = ray.ray.intersectPlane(ground, spot), col = p && Math.floor(p.x + 4), row = p && Math.floor(p.z + 4), square = p && col >= 0 && col < 8 && row >= 0 && row < 8 ? "abcdefgh"[col] + (8 - row) : null;
    if (square && isTarget(square)) return square;
    const first = ray.intersectObjects(Object.values(men), true)[0], front = first && Object.keys(men).find((s) => men[s] === first.object.parent);
    return front && (press(front) || isTarget(front) || !square) ? front : square;
  }
  canvas.addEventListener("click", (e) => { if (!bout) tap(pick(e)); });
  canvas.addEventListener("pointermove", (e) => { const b = canvas.getBoundingClientRect(); if (e.pointerType === "mouse") look.set(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1); const s = !bout && pick(e); canvas.style.cursor = s && (press(s) || isTarget(s)) ? "pointer" : "default"; });

  // ---------- Camera ----------
  const look = new THREE.Vector2(), sway = new THREE.Vector2(), v = V(0, 0, 0), home = V(0, 0, 0), homeAim = V(0, 0, 0);
  let far = 14, tilt = 0.6, W = 1, H = 1, tall = false, shift = 0, fov = 42, intro = still ? 0 : 1;
  const stay = (extra = 0, turn = 0, away = 1) => { const a = tilt + extra; home.set(Math.sin(turn) * Math.cos(a), Math.sin(a), Math.cos(turn) * Math.cos(a)).multiplyScalar(far * away).add(homeAim); };
  const aimCamera = () => { stay(); camera.position.copy(home); camera.lookAt(homeAim); camera.updateMatrixWorld(); };
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    renderer.setPixelRatio(sharp); renderer.setSize(W, H, false); tall = W / H < 1.15; easel.visible = !tall;
    tilt = tall ? 0.88 : 0.72; fov = tall ? 36 : 40; homeAim.set(tall ? 0 : -1.75, 0, 0); camera.aspect = W / H; camera.fov = fov; camera.clearViewOffset(); camera.updateProjectionMatrix();
    const corners = [[4.7, 0, 4.7], [-4.7, -0.5, 4.7], [4.7, -0.5, 4.7], [-4.2, 1.4, -4], [4.2, 1.4, -4], ...(tall ? [] : [[-8.7, 0, 2.8], [-8.4, 3.2, 0.2]])]; let lo = 6, hi = 60, low = 0;
    for (let i = 0; i < 22; i++) { far = (lo + hi) / 2; aimCamera(); let wide = 0, top = -9; low = 9; for (const c of corners) { v.set(...c).project(camera); wide = Math.max(wide, Math.abs(v.x)); top = Math.max(top, v.y); low = Math.min(low, v.y); } if (wide > 0.96 || top - low > (tall ? 1.5 : 1.36)) lo = far; else hi = far; }
    shift = ((low + 1) / 2) * H - (tall ? 12 : 88); scaleOf.value = (H * sharp) / (2 * Math.tan((fov * Math.PI) / 360));
  }
  new ResizeObserver(resize).observe(canvas);
  function lay(items) { // tags that would overlap are stacked
    const used = [], wide = small ? 72 : 96, high = small ? 24 : 32;
    for (const g of items) { v.copy(g.p); v.y += g.high + 0.32; board.localToWorld(v).project(camera); const x = clamp(((v.x + 1) / 2) * W, 50, W - 50), own = ((1 - v.y) / 2) * H; let y = Math.max(20, own); while (used.some(([a, b]) => Math.abs(a - x) < wide && Math.abs(b - y) < high)) y -= high + 1; used.push([x, y]); g.tag.style.setProperty("--stem", `${Math.max(0, own - y)}px`); g.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
  }

  let before = clock(), slow = 0;
  function draw(now) {
    requestAnimationFrame(draw); if (document.hidden) { before = now; return; }
    const gap = Math.min(100, now - before), dt = gap / 1000; before = now; if (!still) time.value += dt;
    slow = slow * 0.96 + gap * 0.04; if (slow > 30 && sharp > 0.8 && now > 6000) { sharp *= 0.8; slow = 16; resize(); }
    const running = tweens; tweens = []; for (const t of running) { if (t.over) continue; const k = clamp((now - t.start) / t.length); if (now >= t.start && k < 1) t.f(k); if (k >= 1) t.end(); else tweens.push(t); }
    const sdt = dt * rate; tumble(sdt); driftSpecks(sdt);

    shot.weight = clamp(shot.weight + Math.sign(shot.want - shot.weight) * Math.min(Math.abs(shot.want - shot.weight), dt / (shot.want ? 0.75 : 0.7))); mood += (shot.want - mood) * Math.min(1, dt * 3.5);
    for (const c in tint) tint[c].value.lerpColors(day[c], dusk[c], mood); scene.fog.color.copy(tint.fog.value); fluff.color.copy(tint.cloud.value); sun.color.copy(tint.light.value); sun.intensity = mix(DAY.power, DUSK.power, mood); fill.intensity = mix(DAY.fill, DUSK.fill, mood);
    light *= Math.exp(-dt * 5); flash.intensity = light * 46; ringAge += sdt; ring.scale.setScalar(0.3 + easeOut(clamp(ringAge / 0.7)) * 2.4 * (ring.userData.size ?? 1)); ringMat.opacity = 0.85 * (1 - clamp(ringAge / 0.7)); ring.visible = ringAge < 0.7;
    sky.rotation.y = time.value * 0.004; if (!still) flutter(time.value);
    birds.forEach((b, i) => { const a = time.value * 0.16 + i * 0.35, r = 13 + i * 1.6; b.position.set(Math.cos(a) * r - 2, 3.4 + i * 0.7 + Math.sin(a * 3) * 0.5, Math.sin(a) * r * 0.5 - 21); b.rotation.y = -a + Math.PI; const flap = Math.sin(time.value * 7 + i * 2) * 0.55; b.children[0].rotation.z = flap; b.children[1].rotation.z = -flap; });

    if (intro > 0) intro = Math.max(0, intro - dt / 2.8);
    const e = ease(intro), w = ease(shot.weight); sway.lerp(look, Math.min(1, dt * 2.5)); if (still) sway.set(0, 0);
    stay(-e * 0.42 - sway.y * 0.02, e * 0.7 - sway.x * 0.05 + (still ? 0 : Math.sin(time.value * 0.2) * 0.008), 1 + e * 0.55);
    if (shot.want) { shot.aim.lerp(shot.at, Math.min(1, dt * 7)); v.copy(shot.pos).sub(shot.aim).setY(0); shot.pos.addScaledVector(v.cross(V(0, 1, 0)).normalize(), dt * 0.32 * shot.spin); }
    camera.position.lerpVectors(home, shot.pos, w); camera.fov = mix(fov, 44, w); shake *= Math.exp(-dt * 5.5);
    camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; v.lerpVectors(homeAim, shot.aim, w); camera.lookAt(v);
    camera.setViewOffset(W, H, 0, -shift * (1 - w), W, H); camera.updateMatrixWorld();
    ghosts.forEach((g, n) => { if (!still) g.o.children[0].position.y = Math.sin(time.value * 2 + n * 2) * 0.03 + 0.03; });
    lay(ghosts.map((g) => ({ tag: g.tag, p: g.o.position, high: g.high })));
    renderer.render(scene, camera);
  }
  resize(); aimCamera(); requestAnimationFrame(draw);
  return {
    reset, play, mark, imagine, clearGhosts, paper, resize, wait: (ms) => new Promise((done) => setTimeout(done, ms)), targets: (f) => (isTarget = f),
    battles: (m) => (mode = m), skip: () => bout?.skip(), fighting: () => !!bout, settle: () => (intro = 0),
    layout: () => Object.entries(men).map(([s, m]) => s + m.userData.color + m.userData.type).sort().join(),
    spotOf: (s) => { v.copy(where(s)).project(camera); const b = canvas.getBoundingClientRect(); return [b.left + ((v.x + 1) / 2) * W, b.top + ((1 - v.y) / 2) * H]; },
  };
}
