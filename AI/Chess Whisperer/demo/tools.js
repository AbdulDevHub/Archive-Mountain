// Small helpers shared by the 3D files
import * as THREE from "three";

export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** How far t is between a and b, from 0 to 1 */
export const part = (t, a, b) => clamp((t - a) / (b - a));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
export const easeOut = (t) => 1 - (1 - t) ** 3;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7;
/** Random, but the same on every visit, so the hill always looks the same */
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** Makes a stone material */
export const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...more });
/** Adds a shape to a parent */
export function add(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
/** Ends a shader the way Three.js ends its own */
export const END = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";
