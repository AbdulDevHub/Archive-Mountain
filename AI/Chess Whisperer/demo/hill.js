// The place: a grassy shoulder of a mountain, with a slope on the left and a valley on the right
import * as THREE from "three";
import { END, TAU, V, add, mix, part, rnd, std, still } from "./tools.js";

export const DAY = { top: "#3f86d6", mid: "#a9d3f0", low: "#ffe2c0", sun: "#fff0c4", fog: "#e9dfe4", cloud: "#fff4ea", light: "#ffe6bd", power: 3.1, fill: 1.55 };
export const DUSK = { top: "#191a45", mid: "#6a3a78", low: "#ff8658", sun: "#ffb46a", fog: "#8d4f74", cloud: "#c07f98", light: "#ff9d6b", power: 2.2, fill: 1 }; // while pieces fight

/** Builds the hill. `tint` holds the colours of the sky, which the caller changes as the mood changes. */
export function buildHill(scene, { small, tint }) {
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
    const m = add(scene, crag(0.01, r, h, 9, (y) => (y > 0.62 ? snow : y > 0.36 ? stone : shade), 6), painted, x, h / 2 - 9, z); m.castShadow = m.receiveShadow = false;
  }
  // Only a few clouds: some low in the valley, some far off
  const fluff = std(DAY.cloud, { emissive: "#ffc9b0", emissiveIntensity: 0.2 }), sky = new THREE.Group(), blob = new THREE.IcosahedronGeometry(1, 1); scene.add(sky);
  for (const [x, y, z, s] of [[13, -4.5, -25, 2.1], [3, -6, -32, 2.6], [25, -5.5, -17, 2.2], [31, -6, -34, 3], [21, -7, 8, 2], [-30, 15, -36, 2.2], [13, 19, -46, 2.6], [37, 12, -30, 2], [-44, 11, 10, 2.2], [46, 13, 22, 2.4], [18, 14, 46, 2.2]])
    for (const [a, b, k] of [[-1.5, -0.1, 0.8], [0, 0.2, 1.25], [1.6, -0.1, 0.9]]) { const m = add(sky, blob, fluff, x + a * s, y + b * s, z + a * 0.3); m.scale.set(k * s * 1.3, k * s * 0.6, k * s * 0.8); m.castShadow = m.receiveShadow = false; }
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
    flatG.setAttribute("color", new THREE.Float32BufferAttribute(tones, 3)); add(scene, flatG, painted).castShadow = false;
  }
  const bark = std("#6b4a3a"), leaf = [std("#3f8a5c"), std("#4d9a62")];
  for (const [x, z, s] of [[-6.6, -3.9, 1.5], [-7.4, -2.3, 1.05], [-5.2, -5.6, 1.25], [6.2, -4.3, 1.6], [6.9, -2.6, 1.1], [4.5, -6.2, 1.2], [-1.6, -6.7, 1.05], [1.2, -6.4, 0.8], [6.9, 1.2, 0.9], [6.4, 4, 0.75]]) {
    add(scene, new THREE.CylinderGeometry(0.07 * s, 0.1 * s, 0.4 * s, 5), bark, x, -0.2 + 0.1 * s, z);
    for (let i = 0; i < 3; i++) add(scene, new THREE.ConeGeometry((0.52 - i * 0.12) * s, 0.62 * s, 7), leaf[i % 2], x, -0.3 + (0.62 + i * 0.36) * s, z).rotation.y = i + x;
    if (s > 1.2) add(scene, new THREE.ConeGeometry(0.2 * s, 0.26 * s, 7), std("#ffffff"), x, -0.3 + 1.56 * s, z);
  }
  for (const [x, z, s] of [[5.6, -5.3, 0.6], [-4.9, -6.3, 0.5], [6.5, 2.8, 0.45], [7.3, -0.6, 0.7], [-2.9, 6.3, 0.4], [4.4, 6.1, 0.5]]) { const m = add(scene, new THREE.IcosahedronGeometry(s, 0), std("#9a8fb0"), x, -0.25, z); m.scale.y = 0.7; m.rotation.set(x, z, 0); }

  for (let i = 0, z = -5.7; z > -30; i++, z -= 0.95) { // stepping stones up the slope
    const m = add(scene, new THREE.CylinderGeometry(0.46, 0.52, 0.22, 7), std(i % 3 ? "#d8c6b4" : "#c9b3a6"), trail(z) + (i % 2 ? 0.2 : -0.2), 0, z); m.position.y = heightAt(m.position.x, z) + 0.05; m.rotation.y = i * 1.7; m.scale.set(1 + rnd() * 0.25, 1, 0.8 + rnd() * 0.2);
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

  return {
    crag, painted, stone, shade,
    move(time) {
      if (still) return;
      sky.rotation.y = time * 0.004;
      birds.forEach((b, i) => {
        const a = time * 0.16 + i * 0.35, r = 13 + i * 1.6, flap = Math.sin(time * 7 + i * 2) * 0.55;
        b.position.set(Math.cos(a) * r - 2, 3.4 + i * 0.7 + Math.sin(a * 3) * 0.5, Math.sin(a) * r * 0.5 - 21);
        b.rotation.y = -a + Math.PI; b.children[0].rotation.z = flap; b.children[1].rotation.z = -flap;
      });
    },
    colour: () => fluff.color.copy(tint.cloud.value),
  };
}
