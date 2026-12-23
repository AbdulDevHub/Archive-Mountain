// The campsite: mountains, tents, the fire and the flying cards.
// The colour in play spreads outward from the fire over the ground, the
// mountains and the sky. One shared set of values (`wave`) drives all of it.

import * as THREE from "three";
import { picture } from "./cards.js";

const color = (hex) => new THREE.Color(hex);
// glow: fire and light. land: what the ground leans toward. sky: top, middle, horizon.
const MOODS = {
  none: { glow: "#ff8a3c", land: "#8a6fd0", sky: ["#150f3a", "#54307c", "#e8829a"] },
  red: { glow: "#ff4a35", land: "#ff4d52", sky: ["#2c0620", "#8c1638", "#ff6a4d"] },
  yellow: { glow: "#ffb91f", land: "#f7a823", sky: ["#4a1f0c", "#b8621a", "#ffd257"] },
  green: { glow: "#35d67c", land: "#22b573", sky: ["#04231f", "#0c6650", "#7be08f"] },
  blue: { glow: "#3d9dff", land: "#3183f0", sky: ["#050d3a", "#1746a6", "#6fc6ff"] },
};
for (const m of Object.values(MOODS)) {
  m.glow = color(m.glow);
  m.land = color(m.land);
  m.sky = m.sky.map(color);
}

const FIRE = new THREE.Vector3(0, 0, -1.5);
const TILT = 0.36; // the table stone leans toward you, so the cards are easy to read
const PILE = new THREE.Vector3(0.62, 0.72, 1.1);
const DECK = new THREE.Vector3(-0.62, 0.72, 1.1);
const CARD_W = 0.8;
const CARD_H = CARD_W * 1.48;
const FAR = 95; // the wave has reached everything by here
const EASE = (t) => 1 - (1 - t) ** 3;

function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createScene(canvas, { calm = false, speed = 1, clearLine = () => innerHeight } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  const rnd = random(7);

  // ---- the colour wave
  const wave = {
    uRadius: { value: FAR },
    uLandA: { value: MOODS.none.land.clone() },
    uLandB: { value: MOODS.none.land.clone() },
    uGlow: { value: MOODS.none.glow.clone() },
  };
  const sky = {
    uRadius: wave.uRadius,
    uGlow: wave.uGlow,
    uA: { value: MOODS.none.sky.map((c) => c.clone()) },
    uB: { value: MOODS.none.sky.map((c) => c.clone()) },
  };

  /** A flat-shaded material that takes on the colour in play as the wave passes. */
  const land = (hex, lean = 0.5) => {
    const m = new THREE.MeshLambertMaterial({ color: hex, flatShading: true });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, wave);
      s.uniforms.uLean = { value: lean };
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vAt;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vAt;\nuniform float uRadius, uLean;\nuniform vec3 uLandA, uLandB, uGlow;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float far = distance(vAt, vec3(0.0, 0.0, -1.5));
          float width = 1.5 + uRadius * 0.12;
          vec3 tint = mix(uLandA, uLandB, smoothstep(far - width * 0.5, far + width * 0.5, uRadius));
          float light = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
          diffuseColor.rgb = mix(diffuseColor.rgb, tint * (light * 2.1 + 0.015), uLean);
          float rim = 1.0 - smoothstep(0.0, width, abs(far - uRadius));`,
        )
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlow * rim * 0.5;");
    };
    m.customProgramCacheKey = () => "land";
    return m;
  };
  const plain = (hex) => new THREE.MeshLambertMaterial({ color: hex, flatShading: true });
  const add = (geometry, material, x = 0, y = 0, z = 0, parent = scene) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  // ---- sky and stars
  const dome = add(
    new THREE.SphereGeometry(120, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: sky,
      vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `varying vec3 vDir; uniform float uRadius; uniform vec3 uGlow, uA[3], uB[3];
        vec3 grade(vec3 c[3], float h){ return h < 0.16 ? mix(c[2], c[1], smoothstep(0.0, 0.16, h)) : mix(c[1], c[0], smoothstep(0.16, 0.6, h)); }
        void main(){
          float h = max(vDir.y, 0.0);
          float at = 52.0 + h * 62.0 + abs(vDir.x) * 5.0;
          float k = smoothstep(at - 7.0, at + 7.0, uRadius);
          vec3 c = mix(grade(uA, h), grade(uB, h), k);
          c += uGlow * (1.0 - smoothstep(0.0, 9.0, abs(at - uRadius))) * 0.28;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -2;
  const starAt = [];
  for (let i = 0; i < 260; i++) {
    const [a, h] = [Math.PI * (1 + rnd()), 0.2 + rnd() * 0.75];
    starAt.push(Math.cos(a) * Math.sqrt(1 - h * h) * 110, h * 110, Math.sin(a) * Math.sqrt(1 - h * h) * 110);
  }
  const starShape = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(starAt, 3));
  scene.add(new THREE.Points(starShape, new THREE.PointsMaterial({ color: "#fff4e0", size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.75 })));

  // ---- light
  const ambient = new THREE.HemisphereLight("#e6e0ff", "#6a5a80", 1.5);
  const moon = new THREE.DirectionalLight("#d9d0ff", 1.5);
  moon.position.set(-9, 12, 7);
  const glow = new THREE.PointLight(MOODS.none.glow, 40, 22, 1.7);
  glow.position.set(0, 1.5, -1.2);
  scene.add(ambient, moon, glow);

  // ---- ground: a dip around the camp that rises into hills
  const height = (x, z) => {
    const d = Math.hypot(x, z + 1);
    return Math.max(0, d - 8) * 0.09 + (Math.sin(x * 0.7) * Math.cos(z * 0.6) * 0.5 + 0.2) * Math.min(1, Math.max(0, d - 6) / 6);
  };
  const ground = new THREE.PlaneGeometry(110, 80, 44, 32).rotateX(-Math.PI / 2).translate(0, 0, -18);
  const p = ground.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (rnd() - 0.5) * 1.5;
    const z = p.getZ(i) + (rnd() - 0.5) * 1.5;
    p.setXYZ(i, x, height(x, z) + (rnd() - 0.5) * 0.1, z);
  }
  ground.computeVertexNormals();
  add(ground, land("#5a4a8c", 0.82));

  // ---- mountains with snow caps
  const rock = land("#7d5fae", 0.78);
  const snow = land("#f6f0ff", 0.22);
  for (const [x, z, r, h] of [[-17, -36, 13, 14], [-3, -48, 15, 12.5], [11, -44, 11, 10], [23, -37, 14, 16.5], [42, -36, 14, 13], [-37, -38, 15, 13], [-56, -34, 14, 11]]) {
    const cone = new THREE.ConeGeometry(r, h, 7, 5);
    const a = cone.attributes.position;
    const moved = new Map(); // points that share a place must move together
    for (let i = 0; i < a.count; i++) {
      const key = [a.getX(i), a.getY(i), a.getZ(i)].map((v) => v.toFixed(2)).join();
      if (!moved.has(key)) moved.set(key, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]);
      const m = moved.get(key);
      const k = a.getY(i) > h * 0.45 ? 0 : 1;
      a.setXYZ(i, a.getX(i) + m[0] * r * 0.22 * k, a.getY(i) + m[1] * h * 0.09 * k, a.getZ(i) + m[2] * r * 0.22 * k);
    }
    cone.computeVertexNormals();
    const turn = rnd() * 6;
    add(cone, rock, x, h / 2 - 1, z).rotation.y = turn;
    add(new THREE.ConeGeometry(r * 0.31, h * 0.3, 7), snow, x, h * 0.86 - 1, z).rotation.y = turn;
  }

  // ---- trees and stones
  const leaf = land("#2f6675", 0.68);
  const bark = land("#5a3b35", 0.3);
  const leaves = [new THREE.ConeGeometry(0.95, 1.5, 6), new THREE.ConeGeometry(0.75, 1.3, 6), new THREE.ConeGeometry(0.5, 1.1, 6)];
  const trunk = new THREE.CylinderGeometry(0.14, 0.18, 0.7, 5);
  const spots = [];
  for (let i = 0; i < 400 && spots.length < 46; i++) {
    const [x, z] = [(rnd() - 0.5) * 50, -6 - rnd() * 20];
    // Leave a clearing, and a gap in the middle to see the mountains through.
    if (Math.hypot(x, z + 1) < 8 || Math.abs(x) < -z * 0.3 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 1.5)) continue;
    spots.push([x, z]);
  }
  const trees = [trunk, ...leaves].map((g, i) => {
    const mesh = new THREE.InstancedMesh(g, i ? leaf : bark, spots.length);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  });
  const place = new THREE.Object3D();
  spots.forEach(([x, z], n) => {
    const s = 0.55 + rnd() * 0.45;
    const turn = rnd() * 6;
    [0.35, 1.3, 2.1, 2.85].forEach((y, i) => {
      place.position.set(x, height(x, z) - 0.1 + y * s, z);
      place.rotation.y = turn + i;
      place.scale.setScalar(s);
      place.updateMatrix();
      trees[i].setMatrixAt(n, place.matrix);
    });
  });
  // InstancedMesh positions are per tree, so the wave reaches each one through its own matrix.
  for (const m of [leaf, bark]) {
    const before = m.onBeforeCompile;
    m.onBeforeCompile = (s) => {
      before(s);
      s.vertexShader = s.vertexShader.replace("modelMatrix * vec4(position, 1.0)", "modelMatrix * instanceMatrix * vec4(position, 1.0)");
    };
    m.customProgramCacheKey = () => "trees";
  }

  // ---- the table stone
  const slab = land("#a99fce", 0.3);
  const table = add(new THREE.CylinderGeometry(1.7, 1.9, 0.3, 8).rotateY(Math.PI / 8).scale(1, 1, 0.62), slab, 0, 0.53, 1.1);
  table.rotation.x = TILT;
  add(new THREE.CylinderGeometry(1.2, 1.5, 0.6, 7), land("#6d6296", 0.5), 0, 0.15, 0.95).scale.z = 0.6;

  // ---- the fire
  const fire = new THREE.Group();
  fire.position.copy(FIRE);
  scene.add(fire);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const stone = add(new THREE.DodecahedronGeometry(0.2 + rnd() * 0.07), slab, Math.cos(a) * 0.95, 0.1, Math.sin(a) * 0.95, fire);
    stone.rotation.set(rnd() * 6, rnd() * 6, 0);
  }
  for (let i = 0; i < 3; i++) {
    const log = add(new THREE.CylinderGeometry(0.1, 0.12, 1.4, 6), plain("#7a4b33"), 0, 0.2, 0, fire);
    log.rotation.set(Math.PI / 2 - 0.2, (i / 3) * Math.PI * 2 + Math.PI / 6, 0, "YXZ");
  }
  const flames = [];
  const flame = (r, h, mix, x, z) => {
    const g = new THREE.ConeGeometry(r, h, 5, 3).translate(0, h / 2, 0);
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const y = a.getY(i) / h;
      const wide = 1 + Math.sin(Math.min(1, y * 1.5) * Math.PI) * 0.5;
      a.setXYZ(i, a.getX(i) * wide, a.getY(i), a.getZ(i) * wide);
    }
    const m = add(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.94 }), x, 0.06, z, fire);
    flames.push({ m, mix, phase: rnd() * 9, x, z });
  };
  flame(0.46, 1.75, 0, 0, -0.1);
  flame(0.3, 1.15, 0, -0.34, 0.05);
  flame(0.3, 1.25, 0, 0.36, 0);
  flame(0.3, 1.15, 0.45, 0.02, 0.26);
  flame(0.17, 0.72, 0.85, 0, 0.42);

  const soft = document.createElement("canvas");
  soft.width = soft.height = 128;
  const sg = soft.getContext("2d");
  const fade = sg.createRadialGradient(64, 64, 0, 64, 64, 64);
  fade.addColorStop(0, "rgba(255,255,255,1)");
  fade.addColorStop(0.35, "rgba(255,255,255,.35)");
  fade.addColorStop(1, "rgba(255,255,255,0)");
  sg.fillStyle = fade;
  sg.fillRect(0, 0, 128, 128);
  const softMap = new THREE.CanvasTexture(soft);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softMap, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.5 }));
  halo.position.set(0, 0.9, 0);
  fire.add(halo);

  const SPARKS = 46;
  const sparks = Array.from({ length: SPARKS }, () => ({ life: rnd(), a: rnd() * 6.3, r: rnd() * 0.4, speed: 0.25 + rnd() * 0.35 }));
  const sparkShape = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
  const sparkMat = new THREE.PointsMaterial({ size: 0.075, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending });
  const sparkPoints = new THREE.Points(sparkShape, sparkMat);
  sparkPoints.frustumCulled = false;
  fire.add(sparkPoints);

  // ---- tents, one for each opponent
  const TENTS = ["#e2725b", "#8fae5d", "#4d9fb0"];
  function makeTent(hex) {
    const g = new THREE.Group();
    const [w, h, d] = [1.35, 1.75, 1.3];
    const side = (points, material) => {
      const b = new THREE.BufferGeometry();
      b.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
      b.computeVertexNormals();
      material.side = THREE.DoubleSide;
      return add(b, material, 0, 0, 0, g);
    };
    const [A, B, C, D] = [[-w, 0, d], [w, 0, d], [w, 0, -d], [-w, 0, -d]];
    const [F, K] = [[0, h, d * 0.9], [0, h, -d * 0.8]];
    const cloth = plain(hex);
    side([A, F, D, D, F, K], cloth);
    side([B, C, F, C, K, F], cloth);
    side([C, D, K], cloth);
    side([A, [-0.42, 0, d], F, [0.42, 0, d], B, F], cloth);
    const inside = new THREE.MeshBasicMaterial({ color: "#ffd98a" });
    side([[-0.42, 0, d - 0.02], [0.42, 0, d - 0.02], [0, h, d * 0.9 - 0.02]], inside);
    return Object.assign(g, { inside });
  }
  const tents = TENTS.map(makeTent);
  tents.forEach((t) => scene.add(t));

  // ---- cards
  const textures = new Map();
  const texture = (card) => {
    const key = card ? `${card.color} ${card.value}` : "back";
    if (!textures.has(key)) {
      const t = new THREE.CanvasTexture(picture(card));
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      textures.set(key, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.5 }));
    }
    return textures.get(key);
  };
  const front = new THREE.PlaneGeometry(CARD_W, CARD_H);
  const behind = front.clone().rotateY(Math.PI);
  function makeCard(card) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(behind, texture(null)));
    const face = new THREE.Mesh(front, texture(card));
    g.add(face);
    g.setFace = (c) => (face.material = texture(c));
    scene.add(g);
    return g;
  }
  const flat = (turn = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(TILT - Math.PI / 2, 0, turn, "XYZ"));
  const flatDown = (turn = 0) => flat(turn).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI));

  /** A place in a pile on the leaning stone. Nudges stay in the slope, so a newer card is always on top. */
  const onStone = (pile, level, across = 0, up = 0) =>
    pile.clone().add(new THREE.Vector3(across, up * Math.sin(TILT) + level * 0.012 * Math.cos(TILT), -up * Math.cos(TILT) + level * 0.012 * Math.sin(TILT)));

  let seats = []; // { tent, spot, fan: [meshes] }
  let played = [];
  const stack = Array.from({ length: 6 }, (_, i) => {
    const c = makeCard(null);
    c.position.copy(onStone(DECK, i * 1.8));
    c.quaternion.copy(flatDown((rnd() - 0.5) * 0.06));
    return c;
  });

  // ---- movement
  const jobs = new Set();
  let spreading = null; // the colour wave, while it travels
  /** Runs `step(0..1)` over `ms` and resolves when done. */
  const animate = (ms, step, delay = 0, owner = null) =>
    new Promise((done) => {
      const job = { t: -delay / speed, ms: (calm ? Math.min(ms, 120) : ms) / speed, step, done };
      jobs.add(job);
      if (owner) {
        // A card follows one movement at a time: a new one replaces the old.
        const old = owner.userData.job;
        if (old && jobs.delete(old)) old.done();
        owner.userData.job = job;
      }
    });
  function fly(mesh, to, turn, { ms = 480, lift = 0.9, delay = 0, scale = 1 } = {}) {
    const [from, q, s] = [mesh.position.clone(), mesh.quaternion.clone(), mesh.scale.x];
    return animate(
      ms,
      (t) => {
        const k = EASE(t);
        mesh.position.lerpVectors(from, to, k).y += Math.sin(k * Math.PI) * (calm ? 0 : lift);
        mesh.quaternion.slerpQuaternions(q, turn, k);
        mesh.scale.setScalar(s + (scale - s) * k);
      },
      delay,
      mesh,
    );
  }

  let active = -1; // the opponent whose turn it is holds their cards up
  const isUp = (seat) => seats[active] === seat;
  const fanScale = (seat) => (isUp(seat) ? 0.95 : 0.74) * size;
  function fanPlaces(seat) {
    const n = seat.fan.length;
    const step = Math.min(0.26, 1.35 / Math.max(1, n - 1)) * size * (isUp(seat) ? 1.2 : 1);
    return seat.fan.map((_, i) => {
      const o = i - (n - 1) / 2;
      return {
        at: seat.spot.clone().add(new THREE.Vector3(o * step, (isUp(seat) ? 0.36 : 0.2) + 0.62 * size - Math.abs(o) * 0.03, 0.02 * i)),
        turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.16, 0, -o * 0.07)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI)),
      };
    });
  }
  const settle = (seat, ms = 260) =>
    Promise.all(fanPlaces(seat).map((f, i) => fly(seat.fan[i], f.at, f.turn, { ms, lift: 0, scale: fanScale(seat) })));

  function newRound(counts, topCard) {
    for (const s of seats) s.fan.forEach((m) => scene.remove(m));
    played.forEach((m) => scene.remove(m));
    jobs.forEach((j) => j !== spreading && (jobs.delete(j), j.done()));
    const order = counts.length === 1 ? [0] : counts.length === 2 ? [0, 2] : [0, 1, 2];
    tents.forEach((t, i) => (t.visible = order.includes(i)));
    active = -1;
    seats = counts.map((n, i) => ({ tent: tents[order[i]], place: order[i], spot: new THREE.Vector3(), fan: Array.from({ length: n }, () => makeCard(null)) }));
    layout();
    for (const s of seats) {
      s.fan.forEach((m) => {
        m.position.copy(DECK);
        m.quaternion.copy(flatDown());
        m.scale.setScalar(1);
      });
      settle(s, 620);
    }
    const first = makeCard(topCard);
    first.position.copy(PILE);
    first.quaternion.copy(flat(-0.08));
    played = [first];
  }

  let size = 1; // tents and their cards are smaller on a tall phone screen
  function layout() {
    size = camera.aspect < 0.8 ? 0.68 : 1;
    const wide = camera.aspect;
    const half = Math.tan((camera.fov * Math.PI) / 360) * wide;
    const at = (x, z) => {
      const reach = half * (camera.position.z - z) * 0.7;
      return [Math.sign(x) * Math.min(Math.abs(x), reach), z];
    };
    const side = size < 1 ? -4.2 : -2.4;
    const only = seats.length === 1;
    const places = only ? [at(-3.1, -3.6), at(2, -6), at(4.6, side)] : [at(-4.6, side), at(size < 1 ? 1.2 : wide > 1.8 ? 3.2 : 2.2, size < 1 ? -9 : -6.4), at(4.6, side)];
    tents.forEach((t, i) => {
      const [x, z] = places[i];
      t.position.set(x, height(x, z), z);
      t.rotation.y = -x * 0.1;
      t.scale.setScalar(size);
    });
    seats.forEach((s) => {
      const [x, z] = places[s.place];
      s.spot.set(x * 0.94, height(x, z), z + 1.75 * size);
      fanPlaces(s).forEach((f, i) => {
        const job = s.fan[i].userData.job;
        if (job && jobs.delete(job)) job.done(); // it was flying to the old place
        s.fan[i].position.copy(f.at);
        s.fan[i].quaternion.copy(f.turn);
        s.fan[i].scale.setScalar(fanScale(s));
      });
    });
  }

  /** Where a point on the screen sits, a little in front of the camera. */
  function fromScreen(x, y, deep = 4.4) {
    const v = new THREE.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(camera);
    return v.sub(camera.position).normalize().multiplyScalar(deep).add(camera.position);
  }
  function toScreen(v) {
    const q = v.clone().project(camera);
    return { x: ((q.x + 1) / 2) * innerWidth, y: ((1 - q.y) / 2) * innerHeight };
  }

  let flare = 0;
  let mood = "none";
  function setMood(name, { instant = false } = {}) {
    if (name === mood) {
      flare = calm ? 0 : 0.5;
      return;
    }
    mood = name;
    const to = MOODS[name];
    // If an older wave is still travelling, treat it as finished.
    wave.uLandA.value.copy(wave.uLandB.value);
    sky.uA.value.forEach((c, i) => c.copy(sky.uB.value[i]));
    wave.uLandB.value.copy(to.land);
    sky.uB.value.forEach((c, i) => c.copy(to.sky[i]));
    if (spreading) jobs.delete(spreading);
    if (instant || calm) {
      wave.uRadius.value = FAR + 30;
      wave.uGlow.value.copy(to.glow);
      return;
    }
    flare = 1;
    const from = wave.uGlow.value.clone();
    wave.uRadius.value = 0;
    spreading = {
      t: 0,
      ms: 1500,
      done() {},
      step(t) {
        wave.uGlow.value.lerpColors(from, to.glow, Math.min(1, t * 7));
        wave.uRadius.value = (0.12 * t + 0.88 * t * t) * (FAR + 30);
      },
    };
    jobs.add(spreading);
  }

  /** A card goes to the pile. `rect` is where it was on screen, for the player's own hand. */
  async function playCard(seat, card, rect) {
    let mesh;
    if (rect) {
      mesh = makeCard(card);
      mesh.position.copy(fromScreen(rect.x, rect.y));
      mesh.quaternion.copy(camera.quaternion);
    } else {
      const s = seats[seat];
      mesh = s.fan.splice(Math.floor(s.fan.length / 2), 1)[0];
      mesh.setFace(card);
      settle(s);
    }
    played.push(mesh);
    mesh.userData.nudge = [(rnd() - 0.5) * 0.12, (rnd() - 0.5) * 0.08];
    await fly(mesh, onStone(PILE, played.length, ...mesh.userData.nudge), flat((rnd() - 0.5) * 0.5), { ms: 520, lift: rect ? 0.5 : 1 });
    while (played.length > 8) scene.remove(played.shift());
    played.forEach((m, i) => m.position.copy(onStone(PILE, i, ...(m.userData.nudge ?? []))));
  }

  /** Cards leave the deck for an opponent, or fly to the player's hand at `rect`. */
  async function drawCards(seat, cards, rect) {
    const made = cards.map((c) => {
      const m = makeCard(rect ? c : null);
      m.position.copy(DECK).y += 0.14;
      m.quaternion.copy(flatDown());
      return m;
    });
    if (rect) {
      await Promise.all(made.map((m, i) => fly(m, fromScreen(rect.x + i * 26, rect.y), camera.quaternion, { ms: 460, delay: i * 110, lift: 0.3 })));
      made.forEach((m) => scene.remove(m));
      return;
    }
    const s = seats[seat];
    s.fan.push(...made);
    const places = fanPlaces(s);
    await Promise.all(s.fan.map((m, i) => fly(m, places[i].at, places[i].turn, { ms: 460, delay: Math.max(0, i - (s.fan.length - made.length)) * 90, lift: 0.5, scale: fanScale(s) })));
  }

  /** The deck gets thinner as it empties. */
  const setDeck = (count) => stack.forEach((c, i) => (c.visible = count > i * 15));

  // A bright arrow hangs over the tent whose turn it is.
  const arrow = add(new THREE.ConeGeometry(0.34, 0.62, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: "#fff6e6" }));
  arrow.visible = false;
  function setTurn(seat) {
    if (seat === active) return;
    const old = seats[active];
    active = seat;
    if (old) settle(old);
    if (seats[seat]) settle(seats[seat]);
  }

  // ---- the picture itself
  let quality = Math.min(devicePixelRatio || 1, 1.75);
  function resize() {
    const [w, h] = [innerWidth, innerHeight];
    renderer.setPixelRatio(quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tall = w / h < 0.8;
    camera.fov = tall ? 60 : 50;
    camera.position.set(0, tall ? 3.4 : 3.05, tall ? 8 : 7.4);
    camera.lookAt(0, tall ? 1.75 : 1.55, -1.6);
    // Slide the whole view up until the pile is clear of the cards in your hand.
    camera.clearViewOffset();
    camera.updateMatrixWorld();
    const low = toScreen(onStone(PILE, 0, 0, -CARD_H / 2 - 0.04)).y;
    const shift = Math.max(0, low - clearLine());
    if (shift) camera.setViewOffset(w, h, 0, shift, w, h);
    layout();
  }

  let last = performance.now();
  let clock = 0;
  let slow = 0;
  const white = color("#fff6dc");
  function frame(now) {
    const gap = Math.min(now - last, 100);
    last = now;
    clock += gap / 1000;
    for (const j of [...jobs]) {
      j.t += gap;
      if (j.t < 0) continue;
      j.step(Math.min(1, j.t / j.ms));
      if (j.t >= j.ms) {
        jobs.delete(j);
        j.done();
      }
    }
    const beat = calm ? 0 : 1;
    flare *= Math.exp(-gap / 420);
    const g = wave.uGlow.value;
    flames.forEach(({ m, mix, phase, x }) => {
      const t = clock * 5 + phase;
      m.material.color.copy(g).lerp(white, mix);
      m.scale.set(1 + Math.sin(t * 1.3) * 0.07 * beat, (1 + Math.sin(t) * 0.12 * beat + Math.sin(t * 2.3) * 0.06 * beat) * (1 + flare * 0.85), 1 + Math.cos(t) * 0.07 * beat);
      m.position.x = x + Math.sin(t * 0.7) * 0.03 * beat;
      m.rotation.y = Math.sin(t * 0.4) * 0.5 * beat;
    });
    glow.color.copy(g);
    glow.intensity = 34 + Math.sin(clock * 9) * 2.5 * beat + Math.sin(clock * 23) * 1.5 * beat + flare * 60;
    halo.material.color.copy(g);
    halo.scale.setScalar(5.2 + flare * 3);
    sparkMat.color.copy(g).lerp(white, 0.35);
    if (!calm) {
      const at = sparkShape.attributes.position;
      sparks.forEach((s, i) => {
        s.life += (gap / 1000) * s.speed * (1 + flare * 3);
        if (s.life > 1) Object.assign(s, { life: 0, a: Math.random() * 6.3, r: Math.random() * 0.4 });
        const spread = s.r + s.life * 0.5;
        at.setXYZ(i, Math.cos(s.a + s.life * 2) * spread, 0.5 + s.life * 3.4, Math.sin(s.a + s.life * 2) * spread);
      });
      at.needsUpdate = true;
    } else sparkPoints.visible = false;
    arrow.visible = !!seats[active];
    if (arrow.visible) {
      const t = seats[active].tent.position;
      arrow.position.set(t.x, t.y + 2.35 * size + Math.sin(clock * 5) * 0.12 * beat, t.z);
      arrow.rotation.y = clock * 1.6 * beat;
      arrow.scale.setScalar(size);
    }
    seats.forEach((s, i) => s.tent.inside.color.set(i === active ? "#fff0b8" : "#8a6448"));

    renderer.render(scene, camera);

    // On a slow device, draw fewer pixels.
    slow = slow * 0.95 + gap * 0.05;
    if (slow > 34 && quality > 0.8 && clock > 3) {
      quality = Math.max(0.75, quality * 0.75);
      slow = 16;
      resize();
    }
  }
  addEventListener("resize", resize);
  resize();
  setMood("none", { instant: true });
  renderer.setAnimationLoop(frame);

  return {
    resize, newRound, playCard, drawCards, setMood, setTurn, setDeck,
    spots: () => ({
      deck: toScreen(DECK),
      pile: toScreen(PILE),
      cardWidth: toScreen(PILE.clone().add(new THREE.Vector3(CARD_W / 2, 0, 0))).x - toScreen(PILE.clone().sub(new THREE.Vector3(CARD_W / 2, 0, 0))).x,
      seats: seats.map((s) => toScreen(s.spot.clone().add(new THREE.Vector3(0, 0.12, 0.1)))),
    }),
  };
}
