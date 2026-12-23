// The low-poly pieces, and the same pieces broken into chunks
import * as THREE from "three";
import { TAU, V } from "./tools.js";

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

export function merge(list) {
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
export function shapeOf(type) {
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
export function shardsOf(type, count = 20) {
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
