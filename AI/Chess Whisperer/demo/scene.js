// The 3D lake. It only shows things: app.js decides every move and tells this file what happened.
import * as THREE from "three";

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- Pieces ----------

// Outlines turned on a lathe: [radius, height]. The third list is where the gold bands go.
const LINES = {
  p: [[0, 0], [0.32, 0], [0.33, 0.07], [0.25, 0.13], [0.15, 0.22], [0.11, 0.42], [0.2, 0.47], [0.12, 0.51], [0.17, 0.58], [0.19, 0.67], [0.15, 0.77], [0, 0.83]],
  r: [[0, 0], [0.36, 0], [0.37, 0.09], [0.28, 0.15], [0.21, 0.25], [0.19, 0.6], [0.28, 0.68], [0.28, 0.8], [0.19, 0.8], [0.19, 0.74], [0, 0.74]],
  b: [[0, 0], [0.35, 0], [0.36, 0.08], [0.27, 0.15], [0.16, 0.26], [0.11, 0.62], [0.22, 0.67], [0.13, 0.72], [0.19, 0.82], [0.18, 0.94], [0.08, 1.08], [0.04, 1.1], [0.06, 1.15], [0, 1.2]],
  q: [[0, 0], [0.38, 0], [0.39, 0.09], [0.29, 0.16], [0.18, 0.29], [0.13, 0.8], [0.25, 0.86], [0.15, 0.92], [0.28, 1.18], [0.2, 1.2], [0.1, 1.25], [0.08, 1.32], [0, 1.37]],
  k: [[0, 0], [0.39, 0], [0.4, 0.09], [0.3, 0.16], [0.19, 0.3], [0.14, 0.88], [0.27, 0.94], [0.16, 1], [0.26, 1.26], [0.22, 1.32], [0.07, 1.37], [0.12, 1.47], [0, 1.64]],
  n: [[0, 0], [0.36, 0], [0.37, 0.09], [0.28, 0.15], [0.23, 0.25], [0, 0.27]],
};
const BANDS = { p: [[0.2, 0.47]], r: [[0.36, 0.1], [0.28, 0.68]], b: [[0.35, 0.09], [0.22, 0.67]], q: [[0.38, 0.1], [0.25, 0.86]], k: [[0.39, 0.1], [0.27, 0.94]], n: [[0.36, 0.1]] };
const HORSE = [[-0.2, 0], [0.2, 0], [0.22, 0.2], [0.14, 0.36], [0.17, 0.42], [0.33, 0.36], [0.39, 0.45], [0.32, 0.57], [0.18, 0.7], [0.1, 0.87], [0.04, 0.78], [-0.08, 0.74], [-0.2, 0.56], [-0.25, 0.3]];
// Kings, queens and bishops are squat, so they don't hide the pawns behind them
const SQUASH = { p: 1, r: 0.92, n: 0.92, b: 0.84, q: 0.8, k: 0.76 };
const HEIGHT = { p: 0.83, r: 0.83, n: 1, b: 1.01, q: 1.1, k: 1.25 };

function merge(list) {
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
  const out = new THREE.BufferGeometry();
  for (const name of ["position", "normal"]) {
    const all = new Float32Array(flat.reduce((n, g) => n + g.attributes[name].array.length, 0));
    let at = 0;
    for (const g of flat) { all.set(g.attributes[name].array, at); at += g.attributes[name].array.length; }
    out.setAttribute(name, new THREE.BufferAttribute(all, 3));
  }
  return out;
}
const shapes = {};
function shapeOf(type) {
  if (shapes[type]) return shapes[type];
  const body = [new THREE.LatheGeometry(LINES[type].map(([x, y]) => new THREE.Vector2(x, y)), 40)];
  const gold = BANDS[type].map(([r, y]) => new THREE.TorusGeometry(r, 0.018, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0));
  if (type === "n") {
    const head = new THREE.Shape(HORSE.map(([x, y]) => new THREE.Vector2(x, y)));
    body.push(new THREE.ExtrudeGeometry(head, { depth: 0.14, bevelEnabled: true, bevelSize: 0.035, bevelThickness: 0.06, bevelSegments: 4 }).translate(0, 0.24, -0.07).rotateY(Math.PI / 2));
  }
  if (type === "r") for (let i = 0; i < 6; i++) body.push(new THREE.BoxGeometry(0.11, 0.12, 0.09).translate(0, 0.84, 0.235).rotateY((i * TAU) / 6));
  if (type === "q") for (let i = 0; i < 8; i++) gold.push(new THREE.SphereGeometry(0.05, 12, 8).translate(0, 1.21, 0.25).rotateY((i * TAU) / 8));
  return (shapes[type] = [merge(body), merge(gold)].map((g) => g.scale(1, SQUASH[type], 1)));
}

/** A material that can turn into mist: `cut` 0 is whole, 1 is gone. `rim` makes it a glowing ghost. */
function misty(material, glow = "#ffffff", rim = 0) {
  const u = { uCut: { value: 0 }, uGlow: { value: new THREE.Color(glow) }, uRim: { value: rim } };
  material.userData.mist = u;
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vSpot; uniform float uCut; uniform float uRim; uniform vec3 uGlow;
        float h3(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
          return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        float keep = 1.; if (uCut > 0.) { keep = (n3(vSpot * 6. + 4.) * .65 + n3(vSpot * 15.) * .35) * .55 + clamp(1. - vSpot.y / 1.7, 0., 1.) * .45; if (keep < uCut) discard; }`)
      .replace("#include <opaque_fragment>", `float edge = uCut > 0. ? smoothstep(.13, 0., keep - uCut) : 0.;
        outgoingLight += uGlow * edge * 1.2;
        float skim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 1.6) * uRim;
        outgoingLight += uGlow * skim; diffuseColor.a = clamp(diffuseColor.a * (1. + skim * 1.8) + edge * uRim * .5, 0., 1.);
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => "misty";
  return material;
}

// ---------- Sky, lake and mountains ----------

// The day starts as a violet dawn and is bright by about move 25
const DAY = [
  { top: "#1f2b5c", mid: "#8a5f95", low: "#f4a58a", sun: "#ffb27a", deep: "#1b2f52", far: "#a78aa8", near: "#2f3f69", light: "#ffc3a0", power: 2.1, fill: 0.85 },
  { top: "#4a7fb8", mid: "#e5b9a4", low: "#ffd9a8", sun: "#ffe0a0", deep: "#24566f", far: "#b7b6bb", near: "#3d6177", light: "#ffe0b4", power: 2.8, fill: 1.05 },
  { top: "#3f9bd1", mid: "#a9dbe6", low: "#f2f1dc", sun: "#fffbe6", deep: "#1f7486", far: "#a9cfd0", near: "#3f7f82", light: "#fff4dc", power: 3.1, fill: 1.25 },
].map((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, typeof v === "string" ? new THREE.Color(v) : v])));

const END = "\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n";

export function createScene({ canvas, tags, room, speed = 1, tap, press, drop }) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  let sharp = Math.min(devicePixelRatio, 1.75);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 260);
  const board = new THREE.Group(); // turns around when you play Black
  scene.add(board);
  const time = { value: 0 };
  const sky = Object.fromEntries(["top", "mid", "low", "sun", "deep", "far", "near", "light"].map((k) => [k, { value: DAY[0][k].clone() }]));
  const sunAt = { value: new THREE.Vector3() };

  const dome = new THREE.Mesh(new THREE.SphereGeometry(180, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { top: sky.top, mid: sky.mid, low: sky.low, sun: sky.sun, sunAt },
    vertexShader: "varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec3 d; uniform vec3 top, mid, low, sun, sunAt;
      void main() { vec3 n = normalize(d); float h = max(n.y, 0.);
        vec3 c = mix(low, mid, smoothstep(0., .16, h)); c = mix(c, top, smoothstep(.1, .5, h));
        float s = max(dot(n, sunAt), 0.); c += sun * (pow(s, 14.) * .32 + pow(s, 160.) * .5 + smoothstep(.9991, .9994, s) * .9);
        gl_FragColor = vec4(c, 1.); ${END} }`,
  }));
  scene.add(dome);

  // Mountains like layers of an ink painting: each ridge fades into the mist at its foot
  const ridge = (radius, height, layer, k) => {
    const n = 260, pos = [], up = [];
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU, x = Math.sin(a) * radius, z = Math.cos(a) * radius;
      const wave = (f, p) => 1 - Math.abs(Math.sin(a * f + p));
      const h = height * (0.22 + 0.62 * wave(3, k) ** 1.6 + 0.3 * wave(7, k * 2.3) ** 2 + 0.1 * wave(19, k * 5) + 0.05 * wave(41, k));
      pos.push(x, -0.5, z, x, h, z); up.push(0, 1);
    }
    const index = [];
    for (let i = 0; i < n; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("up", new THREE.Float32BufferAttribute(up, 1));
    g.setIndex(index);
    const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { far: sky.far, near: sky.near, low: sky.low, layer: { value: layer }, tall: { value: height } },
      vertexShader: "attribute float up; varying float y; void main() { y = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform vec3 far, near, low; uniform float layer, tall; varying float y;
        void main() { vec3 c = mix(near, far, layer); c = mix(mix(low, c, .35), c, smoothstep(0., tall * .62, y)); gl_FragColor = vec4(c, 1.); ${END} }`,
    }));
    scene.add(mesh);
  };
  ridge(120, 50, 1, 0.4); ridge(88, 28, 0.66, 1.9); ridge(62, 13, 0.33, 3.1); ridge(46, 5, 0, 4.4);

  // Rock towers standing in the mist behind the board, close enough to stay in view while you play
  const rock = new THREE.ShaderMaterial({
    uniforms: { near: sky.near, far: sky.far, low: sky.low, sun: sky.light, sunAt },
    vertexShader: "varying vec3 w, n; void main() { vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * p; }",
    fragmentShader: `varying vec3 w, n; uniform vec3 near, far, low, sun, sunAt;
      void main() { float lit = clamp(dot(normalize(n), normalize(vec3(-.75, .5, .25))) * .6 + .4, 0., 1.);
        vec3 c = mix(near * .5, mix(near, sun, .32), lit); c = mix(c, far, clamp((-w.z - 9.) / 34., 0., .75));
        gl_FragColor = vec4(mix(mix(low, c, .1), c, smoothstep(-.4, 3.4, w.y)), 1.); ${END} }`,
  });
  const needles = rock.clone(); needles.uniforms = { ...rock.uniforms, near: sky.deep, sun: sky.near };
  const pine = new THREE.ConeGeometry(0.3, 1.15, 7), feet = [];
  for (const [x, z, h, r] of [[-9.5, -10.5, 5.2, 1.9], [-13.5, -15, 8.4, 2.5], [-5.4, -15.5, 4.6, 1.5], [8.6, -11.5, 4.4, 1.7], [12.4, -15.5, 7.6, 2.4], [4.8, -18, 5.6, 1.9], [18.5, -18, 9.4, 2.9], [-20.5, -19, 9.8, 3], [-0.6, -21.5, 5.2, 2], [-17, -7, 5, 1.9], [16.5, -7.5, 5.4, 2]]) {
    const line = []; for (let i = 0; i <= 26; i++) { const y = i / 26; line.push(new THREE.Vector2(r * (1 - y ** 5) ** 0.5 * (1.12 - y * 0.34 + Math.sin(y * 9 + x) * 0.05) + (i === 26 ? 0 : 0.01), y * h - 0.6)); }
    const g = new THREE.LatheGeometry(line, 36), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = 1 + 0.13 * Math.sin(a * 3 + x + y * 0.5) + 0.07 * Math.sin(a * 8 + y * 1.4 + z) + 0.03 * Math.sin(a * 17 + y * 3); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, rock); m.position.set(x, 0, z); scene.add(m); feet.push([x, z, r]);
    for (let i = 0; i < 6; i++) { const a = rnd() * TAU, q = rnd() * r * 0.62, t = new THREE.Mesh(pine, needles); t.position.set(x + Math.cos(a) * q, h - 0.35 - (q / r) ** 2 * 1.5, z + Math.sin(a) * q); t.scale.setScalar(0.7 + rnd() * 0.7); scene.add(t); }
  }

  // Lake: a mirror bent by small waves and by rings from every piece that lands
  const rings = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -99, 0));
  let ringAt = 0;
  const lakeSize = small ? 512 : 1024;
  const lake = new THREE.Reflector(new THREE.PlaneGeometry(400, 400), {
    textureWidth: lakeSize, textureHeight: lakeSize, multisample: small ? 0 : 2, clipBias: 0.003,
    shader: {
      name: "Lake",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, time: { value: 0 }, deep: { value: null }, low: { value: null }, rings: { value: null } },
      vertexShader: "uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 w; void main() { vUv = textureMatrix * vec4(position, 1.); w = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform vec3 deep, low; uniform vec4 rings[8]; varying vec4 vUv; varying vec3 w;
        void main() {
          vec2 p = w.xz; vec2 n = .5 * vec2(sin(p.y * 2.3 + time * .9 + sin(p.x * .7)), cos(p.x * 1.6 - time * .7 + sin(p.y * .9))) + .5 * vec2(sin(p.x * .6 + p.y * 5.1 + time * 1.3), cos(p.y * 3.7 - time));
          n *= .006; float crest = 0.;
          for (int i = 0; i < 8; i++) { vec2 v = p - rings[i].xy; float d = length(v) + .001, age = time - rings[i].z; if (age > 6. || age < 0.) continue;
            float r = sin(d * 4.2 - age * 11.) * exp(-abs(d - age * 2.7 - 1.) * .75) * exp(-age * .55) * rings[i].w; n += v / d * r * .03; crest += r; }
          vec2 uv = vUv.xy / vUv.w + n; vec3 mirror = texture2D(tDiffuse, uv).rgb;
          float dist = length(p - cameraPosition.xz), skim = 1. - normalize(cameraPosition - w).y;
          vec3 c = mix(deep, mirror, mix(.42, .92, skim * skim)); c += max(crest, 0.) * .16 * low;
          c = mix(c, low, smoothstep(26., 70., dist) * .75); gl_FragColor = vec4(c, 1.); ${END} }`,
    },
  });
  Object.assign(lake.material.uniforms, { time, deep: sky.deep, low: sky.low, rings: { value: rings } });
  lake.rotation.x = -Math.PI / 2; lake.position.y = -0.52;
  scene.add(lake);
  const ripple = (x, z, strength = 1) => rings[(ringAt = (ringAt + 1) % 8)].set(x, z, time.value, still ? 0 : strength);

  // Soft mist drifting low over the water
  const paint = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const puffMap = paint(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 2, 64, 64, 63); g.addColorStop(0, "rgba(255,255,255,.9)"); g.addColorStop(0.5, "rgba(255,255,255,.32)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const banks = Array.from({ length: small ? 12 : 20 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false, opacity: 0.3 }));
    const a = (i / 20) * TAU * 1.4 + rnd(), d = 10 + rnd() * 22;
    s.userData = { x: Math.sin(a) * d, z: -Math.abs(Math.cos(a) * d) - 3, p: rnd() * TAU, o: 0.16 + rnd() * 0.24 };
    s.position.set(s.userData.x, 0.1 + rnd() * 1.1, s.userData.z);
    s.scale.set(11 + rnd() * 12, 1.4 + rnd() * 2, 1);
    scene.add(s);
    return s;
  });

  for (const [x, z, r] of feet) for (let i = 0; i < 2; i++) { // and a bank around the foot of every tower
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, transparent: true, depthWrite: false }));
    s.userData = { x: x + (i - 0.5) * r * 1.4, z: z + r + 0.4, p: rnd() * TAU, o: 0.62, near: true };
    s.position.set(s.userData.x, -0.25 + i * 0.35, s.userData.z); s.scale.set(r * 4.6, 1.9 + rnd() * 0.8, 1); scene.add(s); banks.push(s);
  }

  // ---------- Light ----------
  const sun = new THREE.DirectionalLight("#fff", 2);
  sun.position.set(-7, 9, 2.5); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 26 });
  const fill = new THREE.HemisphereLight("#dfe6ff", "#6c7da0", 1);
  scene.add(sun, fill);
  { // a soft studio for the glaze to reflect
    const s = new THREE.Scene(); s.background = new THREE.Color("#7d86a6");
    const card = (color, power, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    card("#ffffff", 3, 0, 6, 0.1, 7, 5); card("#ffc9a4", 4, -5, 1.5, -5, 5, 2); card("#cfe4ff", 2, 6, 2, 3, 2, 5);
    const maker = new THREE.PMREMGenerator(renderer);
    scene.environment = maker.fromScene(s, 0.04).texture; maker.dispose();
  }

  // ---------- Board ----------
  const std = (color, roughness, more) => new THREE.MeshStandardMaterial({ color, roughness, ...more });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(9.3, 0.44, 9.3), std("#163f4d", 0.22)); slab.position.y = -0.25;
  const inlay = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.02, 8.2), std("#d9a95a", 0.3, { metalness: 0.9 })); inlay.position.y = -0.028;
  slab.receiveShadow = true;
  scene.add(slab);
  board.add(inlay);
  const light = std("#f1eadb", 0.28), dark = std("#5c9aa5", 0.24);
  const tile = new THREE.BoxGeometry(0.985, 0.08, 0.985);
  const where = (s) => new THREE.Vector3("abcdefgh".indexOf(s[0]) - 3.5, 0, 4.5 - +s[1]);
  const squares = [];
  for (let i = 0; i < 64; i++) {
    const name = "abcdefgh"[i % 8] + (8 - (i >> 3)), m = new THREE.Mesh(tile, ((i % 8) + (i >> 3)) % 2 ? dark : light);
    m.position.copy(where(name)).setY(-0.04); m.receiveShadow = true; board.add(m); squares.push(name);
  }
  const letters = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 9.3), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
  letters.rotation.x = -Math.PI / 2; letters.position.y = -0.026; letters.renderOrder = 1; scene.add(letters);
  let human = "w";
  function writeLetters() {
    letters.material.map?.dispose();
    letters.material.map = paint(1024, 1024, (x) => {
      x.fillStyle = "#f3dcb4"; x.font = "600 34px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
      for (let i = 0; i < 8; i++) { const at = 512 + (i - 3.5) * (1024 / 9.3); x.fillText("abcdefgh"[human === "w" ? i : 7 - i], at, 991); x.fillText(human === "w" ? 8 - i : i + 1, 33, at); }
    });
    letters.material.needsUpdate = true;
  }

  // Marks on the squares
  const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const paints = { last: flat("#f2b64a", 0.5), selected: flat("#ffcf5c", 0.85), check: flat("#ff4b3a", 0.75) };
  const whole = new THREE.PlaneGeometry(0.985, 0.985).rotateX(-Math.PI / 2);
  const dot = new THREE.CircleGeometry(0.17, 28).rotateX(-Math.PI / 2), hoop = new THREE.RingGeometry(0.4, 0.48, 40).rotateX(-Math.PI / 2);
  const dotPaint = flat("#ff9d2e", 0.95);
  const marks = Object.fromEntries(squares.map((name) => {
    const base = new THREE.Mesh(whole, paints.last), spot = new THREE.Mesh(dot, dotPaint);
    base.position.copy(where(name)).setY(0.006); spot.position.copy(where(name)).setY(0.014);
    base.visible = spot.visible = false; base.renderOrder = 1; spot.renderOrder = 2; board.add(base, spot);
    return [name, { base, spot }];
  }));
  const frame = new THREE.Shape([[-0.49, -0.49], [0.49, -0.49], [0.49, 0.49], [-0.49, 0.49]].map(([x, y]) => new THREE.Vector2(x, y)));
  frame.holes.push(new THREE.Path([[-0.4, -0.4], [-0.4, 0.4], [0.4, 0.4], [0.4, -0.4]].map(([x, y]) => new THREE.Vector2(x, y))));
  const focus = new THREE.Mesh(new THREE.ShapeGeometry(frame).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1a0f2e", depthWrite: false, transparent: true }));
  focus.visible = false; focus.renderOrder = 3; board.add(focus);

  // ---------- Pieces on the board ----------
  const glaze = { w: misty(std("#fbf7ee", 0.2), "#fff2d8"), b: misty(std("#0a2f3e", 0.14), "#8fe3f2") };
  const gold = misty(std("#e0ac55", 0.25, { metalness: 0.95 }), "#ffe0a0");
  let men = {};
  function makeMan(color, type) {
    const o = new THREE.Group(), [body, bands] = shapeOf(type);
    o.add(new THREE.Mesh(body, glaze[color]), new THREE.Mesh(bands, gold));
    o.children.forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
    o.userData = { color, type };
    return o;
  }
  function stand(man, square) {
    man.position.copy(where(square));
    man.rotation.set(0, 0, 0);
    if (man.userData.type === "n") man.rotation.y = (man.userData.color === "w" ? Math.PI : 0) + (man.position.x < 0 ? 1 : -1) * (man.userData.color === "w" ? -1 : 1);
  }
  function put(square, color, type) {
    const man = makeMan(color, type);
    stand(man, square); board.add(man); men[square] = man;
    return man;
  }

  // ---------- Animation ----------
  let tweens = [];
  const clock = () => performance.now();
  /** Runs f(0…1) and resolves at the end, even in a background tab where nothing is painted */
  function tween(ms, f, delay = 0) {
    const length = still ? 1 : ms / speed, wait = still ? 0 : delay / speed;
    return new Promise((resolve) => {
      const t = { start: clock() + wait, length, f, over: false };
      t.end = () => { if (t.over) return; t.over = true; f(1); resolve(); };
      tweens.push(t);
      setTimeout(t.end, wait + length + 250);
    });
  }

  // Specks of mist
  const MAX = small ? 500 : 1100;
  const specks = { pos: new Float32Array(MAX * 3), look: new Float32Array(MAX * 3), vel: new Float32Array(MAX * 3), tint: new Float32Array(MAX * 3), born: new Float32Array(MAX).fill(-99), life: new Float32Array(MAX).fill(1), next: 0 };
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute("position", new THREE.BufferAttribute(specks.pos, 3));
  cloud.setAttribute("look", new THREE.BufferAttribute(specks.look, 3)); // size, opacity, unused
  cloud.setAttribute("tint", new THREE.BufferAttribute(specks.tint, 3));
  const scaleOf = { value: 1 };
  const haze = new THREE.Points(cloud, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: puffMap }, scaleOf },
    vertexShader: "attribute vec3 look; attribute vec3 tint; varying float o; varying vec3 c; uniform float scaleOf; void main() { o = look.y; c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = look.x * scaleOf / -p.z; }",
    fragmentShader: `uniform sampler2D map; varying float o; varying vec3 c; void main() { float a = texture2D(map, gl_PointCoord).a * o; if (a < .004) discard; gl_FragColor = vec4(c, a); ${END} }`,
  }));
  haze.frustumCulled = false; haze.renderOrder = 5; board.add(haze);
  const tone = { w: new THREE.Color("#fff6e4"), b: new THREE.Color("#8fdcec"), warm: new THREE.Color("#ffd08a") };
  function puff(p, n, color, { spread = 0.2, up = 0.5, high = 0.8, size = 0.4, life = 1.6 } = {}) {
    if (still) return;
    for (let i = 0; i < n; i++) {
      const k = specks.next = (specks.next + 1) % MAX, a = Math.random() * TAU, r = Math.sqrt(Math.random()) * spread;
      specks.pos.set([p.x + Math.cos(a) * r, p.y + Math.random() * high, p.z + Math.sin(a) * r], k * 3);
      specks.vel.set([Math.cos(a) * 0.25 + 0.12, up * (0.4 + Math.random()), Math.sin(a) * 0.25 - 0.1], k * 3);
      specks.tint.set([color.r, color.g, color.b], k * 3);
      specks.look[k * 3 + 2] = size * (0.5 + Math.random());
      specks.born[k] = time.value; specks.life[k] = life * (0.6 + Math.random() * 0.7);
    }
  }
  function driftSpecks(dt) {
    for (let k = 0; k < MAX; k++) {
      const age = (time.value - specks.born[k]) / specks.life[k];
      if (age > 1 || age < 0) { specks.look[k * 3 + 1] = 0; continue; }
      for (let j = 0; j < 3; j++) specks.pos[k * 3 + j] += specks.vel[k * 3 + j] * dt;
      specks.look[k * 3] = specks.look[k * 3 + 2] * (0.6 + age * 1.6);
      specks.look[k * 3 + 1] = Math.sin(Math.min(1, age * 1.15 + 0.12) * Math.PI) * 0.34;
    }
    for (const a of ["position", "look", "tint"]) cloud.attributes[a].needsUpdate = true;
  }

  /** Turns a piece into mist and takes it off the board */
  async function dissolve(man, ms = 900) {
    const { color, type } = man.userData, own = [glaze[color], gold].map((m) => misty(m.clone(), color === "w" ? "#fff2d8" : "#8fe3f2"));
    man.children.forEach((m, i) => { m.material = own[i]; m.castShadow = false; });
    let last = 0;
    await tween(ms, (t) => {
      own.forEach((m) => (m.userData.mist.uCut.value = Math.max(0.001, t * 1.02)));
      if (t - last > 0.05 && t < 0.95) { last = t; const p = man.position.clone(); p.y += HEIGHT[type] * (1 - t) * 0.8; puff(p, 9, tone[color], { spread: 0.24, high: 0.3, up: 0.7, size: 0.42 }); }
    });
    board.remove(man); own.forEach((m) => m.dispose());
  }
  async function appear(man, ms = 700) {
    const { color } = man.userData, real = man.children.map((m) => m.material), own = real.map((m) => misty(m.clone(), color === "w" ? "#fff2d8" : "#8fe3f2"));
    man.children.forEach((m, i) => (m.material = own[i]));
    await tween(ms, (t) => own.forEach((m) => (m.userData.mist.uCut.value = Math.max(0.001, 1.01 - t))));
    man.children.forEach((m, i) => (m.material = real[i])); own.forEach((m) => m.dispose());
  }
  function landed(man, strength = 1) {
    const p = board.localToWorld(man.position.clone());
    ripple(p.x, p.z, strength);
    puff(man.position, 10, tone[man.userData.color], { spread: 0.38, high: 0.05, up: 0.12, size: 0.5, life: 0.9 });
  }
  function slide(man, to, { ms, high } = {}) {
    const from = man.position.clone(), end = where(to), far = from.distanceTo(end);
    const lift = high ?? (man.userData.type === "n" ? 1.25 : 0.28), length = ms ?? Math.min(900, 380 + far * 75);
    return tween(length, (t) => { man.position.lerpVectors(from, end, ease(t)); man.position.y = from.y * (1 - t) + Math.sin(t * Math.PI) * lift; }).then(() => { stand(man, to); landed(man, 0.7 + HEIGHT[man.userData.type] * 0.5); });
  }

  // ---------- Thoughts ----------
  let ghosts = [];
  /** Shows moves as shapes of mist that leave the real pieces. The likelier the move, the more solid the shape. */
  async function imagine(ranked, { mine = false } = {}) {
    clearGhosts(true);
    const list = ranked.filter((r, i) => i === 0 || r.probability >= 0.01).map(({ move, probability }) => {
      const type = move.promotion ?? move.piece, warm = mine;
      const m = misty(std(warm ? "#ffcf8a" : "#1c7f96", 0.4, { transparent: true, opacity: 0, emissive: warm ? "#8a5316" : "#0d5468", emissiveIntensity: 0.6 }), warm ? "#fff0cf" : "#c9f6ff", 1);
      const o = new THREE.Group(), body = new THREE.Mesh(merge(shapeOf(type).map((g) => g.clone())), m);
      o.add(body); o.userData = { color: move.color, type }; stand(o, move.from); board.add(o);
      const tag = document.createElement("span");
      tag.innerHTML = `<b>${move.san}</b> ${Math.max(1, Math.round(probability * 100))}%`;
      tag.style.opacity = 0; tags.append(tag);
      return { o, m, tag, move, solid: 0.2 + probability * 0.7, high: HEIGHT[type] };
    });
    ghosts = list;
    const room = {}; // two ideas can share a square, so stand them side by side
    for (const g of list) (room[g.move.to] ??= []).push(g);
    for (const pair of Object.values(room)) pair.forEach((g, i) => (g.aside = (i - (pair.length - 1) / 2) * 0.46));
    await Promise.all(list.map((g, i) => {
      const from = where(g.move.from), to = where(g.move.to); to.x += g.aside; let last = 0;
      return tween(950, (t) => {
        const e = ease(t); g.o.position.lerpVectors(from, to, e); g.o.position.y = Math.sin(t * Math.PI) * (g.move.piece === "n" ? 1.2 : 0.4);
        g.m.opacity = g.solid * easeOut(t); g.m.userData.mist.uCut.value = Math.max(0.001, 0.75 * (1 - easeOut(t)));
        g.tag.style.opacity = clamp(t * 3 - 1.6);
        if (t - last > 0.045) { last = t; puff(g.o.position, 3, mine ? tone.warm : tone.b, { spread: 0.16, high: g.high * 0.7, up: 0.16, size: 0.34, life: 1.1 }); }
      }, i * 170);
    }));
    return ghosts === list;
  }
  /** Blows the imagined pieces away, except the one that is about to be played */
  function clearGhosts(now, chosen) {
    const old = ghosts; ghosts = [];
    old.forEach((g) => {
      g.tag.remove();
      const start = g.m.opacity, cut = g.m.userData.mist.uCut, done = () => { board.remove(g.o); g.o.children[0].geometry.dispose(); g.m.dispose(); };
      if (now) return done();
      const keep = g.move.lan === chosen;
      if (!keep) puff(g.o.position, 16, tone[g.move.color], { spread: 0.25, high: g.high, up: 0.35, size: 0.4 });
      tween(keep ? 750 : 600, (t) => { g.m.opacity = start * (1 - t * (keep ? 1 : 0.4)); if (!keep) { cut.value = Math.max(0.001, t * 1.02); g.o.position.x += t * 0.006; } }).then(done);
    });
  }

  // ---------- What app.js calls ----------
  let day = 0, dayGoal = 0, working = Promise.resolve();
  const chain = (job) => (working = working.then(job, job));

  function reset(chess, side) {
    clearGhosts(true); tags.replaceChildren();
    Object.values(men).forEach((m) => board.remove(m)); men = {};
    for (const p of chess.board().flat()) if (p) put(p.square, p.color, p.type);
    if (side !== human || !letters.material.map) {
      const turned = side !== human; human = side; writeLetters();
      if (turned) { const from = board.rotation.y, to = side === "w" ? 0 : Math.PI; tween(1300, (t) => (board.rotation.y = from + (to - from) * ease(t))); ripple(0, 0, 2); }
    }
    if (!still) Object.values(men).forEach((m) => { const z = m.position.x * 0.12 + 0.5; tween(520, (t) => (m.position.y = (1 - easeOut(t)) * 0.9 * (t < 1 ? 1 : 0)), z * 260); });
    dayGoal = 0;
  }
  /** If anything got out of step (a skipped animation, for example), put every piece where the game says it is */
  function repair(chess) {
    const real = {};
    for (const p of chess.board().flat()) if (p) real[p.square] = p;
    for (const s in men) if (!real[s] || real[s].type !== men[s].userData.type || real[s].color !== men[s].userData.color) { board.remove(men[s]); delete men[s]; }
    for (const s in real) if (men[s]) { if (men[s] !== held?.man) stand(men[s], s); } else put(s, real[s].color, real[s].type);
  }
  const rookPath = (move) => { const rank = move.from[1]; return move.isKingsideCastle() ? [`h${rank}`, `f${rank}`] : move.isQueensideCastle() ? [`a${rank}`, `d${rank}`] : null; };
  const takenOn = (move) => (move.isEnPassant() ? move.to[0] + move.from[1] : move.to);

  /** Acts out one move. `carried` means you already dragged the piece there. */
  function play(move, { carried = false, ply = 0 } = {}) {
    clearGhosts(false, move.lan);
    const man = men[move.from], lost = move.captured && men[takenOn(move)];
    if (!man) return Promise.resolve();
    if (lost) delete men[takenOn(move)];
    delete men[move.from]; men[move.to] = man;
    const rook = rookPath(move), castle = rook && men[rook[0]];
    if (castle) { delete men[rook[0]]; men[rook[1]] = castle; }
    dayGoal = clamp(ply / 50);
    return chain(async () => {
      const jobs = [slide(man, move.to, carried ? { ms: 140, high: 0 } : {})];
      if (lost) jobs.push(tween(carried ? 1 : 260, () => {}).then(() => dissolve(lost)));
      if (castle) jobs.push(slide(castle, rook[1], { high: 1 }));
      await jobs[0]; if (castle) await jobs.at(-1);
      if (move.promotion && men[move.to] === man) { // unless the move was taken back meanwhile
        const next = makeMan(move.color, move.promotion); stand(next, move.to);
        men[move.to] = next;
        board.remove(man); board.add(next); puff(next.position, 50, tone.warm, { spread: 0.4, high: 1.2, up: 0.8 }); await appear(next, 800);
      }
    });
  }
  /** Takes one move back */
  function unplay(move, ply = 0) {
    const man = men[move.to]; if (!man) return Promise.resolve();
    delete men[move.to];
    let mover = man;
    if (move.promotion) { board.remove(man); mover = makeMan(move.color, "p"); stand(mover, move.to); board.add(mover); }
    men[move.from] = mover;
    const back = move.captured && put(takenOn(move), move.color === "w" ? "b" : "w", move.captured);
    const rook = rookPath(move), castle = rook && men[rook[1]];
    if (castle) { delete men[rook[1]]; men[rook[0]] = castle; }
    dayGoal = clamp(ply / 50);
    if (back) appear(back);
    return chain(() => Promise.all([slide(mover, move.from), castle && slide(castle, rook[0], { high: 1 })]));
  }
  function mark({ last, selected, targets = [], occupied, check }) {
    for (const s of squares) {
      const { base, spot } = marks[s], kind = s === selected ? "selected" : s === check ? "check" : s === last?.from || s === last?.to ? "last" : null;
      base.visible = !!kind; if (kind) base.material = paints[kind];
      spot.visible = targets.includes(s); if (spot.visible) spot.geometry = occupied(s) ? hoop : dot;
    }
  }
  /** A short note over a square, such as "It guessed that" */
  function say(square, text, good) {
    const tag = document.createElement("span"); tag.className = "note-tag"; tag.textContent = text; tags.append(tag);
    const p = where(square); if (good) { const w = board.localToWorld(p.clone()); ripple(w.x, w.z, 2.2); puff(p, 26, tone.warm, { spread: 0.45, high: 0.2, up: 0.5 }); }
    const note = { tag, p, high: 1.55 }; notes.push(note);
    setTimeout(() => { tag.remove(); notes = notes.filter((n) => n !== note); }, 1900 / speed);
  }
  let notes = [];
  /** The losing king lies down, and the sun comes all the way up */
  function finish(loser) {
    dayGoal = 1;
    const king = Object.values(men).find((m) => m.userData.type === "k" && m.userData.color === loser);
    if (king) chain(() => tween(1100, (t) => { king.rotation.z = -1.42 * (t < 0.7 ? ease(t / 0.7) : 1 + Math.sin(((t - 0.7) / 0.3) * Math.PI) * -0.05); king.position.y = 0.3 * easeOut(t); }).then(() => landed(king, 2.5)));
  }

  // ---------- Mouse and touch ----------
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spot = new THREE.Vector3();
  let held = null, isTarget = () => false;
  function aim(e) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
    const p = ray.ray.intersectPlane(ground, spot) && board.worldToLocal(spot.clone());
    const col = p && Math.floor(p.x + 4), row = p && Math.floor(p.z + 4);
    return { p, square: p && col >= 0 && col < 8 && row >= 0 && row < 8 ? "abcdefgh"[col] + (8 - row) : null };
  }
  function pick(e) { // a tall piece can hide what stands behind it, so prefer whatever has a move to make
    const { square } = aim(e);
    if (square && isTarget(square)) return square;
    const hit = ray.intersectObjects(Object.values(men), true)[0];
    const front = hit && Object.keys(men).find((s) => men[s] === hit.object.parent);
    return front && (press(front) || !square || !press(square)) ? front : square;
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || held || !e.isPrimary) return;
    const square = pick(e);
    held = { square, x: e.clientX, y: e.clientY, man: square && press(square) ? men[square] : null, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!e.isPrimary) return;
    const b = canvas.getBoundingClientRect(); if (e.pointerType === "mouse") look.x = ((e.clientX - b.left) / b.width) * 2 - 1, look.y = ((e.clientY - b.top) / b.height) * 2 - 1;
    if (!held) { const s = pick(e); canvas.style.cursor = s && (press(s) || isTarget(s)) ? "pointer" : "default"; return; }
    if (!held.man) return;
    if (!held.moved) { if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 6) return; held.moved = true; tap(held.square, true); canvas.style.cursor = "grabbing"; }
    const { p } = aim(e); if (p) held.man.position.set(clamp(p.x, -4.4, 4.4), 0.35, clamp(p.z, -4.4, 4.4));
  });
  const letGo = (e, cancelled) => {
    const h = held; held = null; if (!h) return;
    if (!h.moved) { if (!cancelled) tap(h.square); return; }
    const to = cancelled ? null : aim(e).square;
    if (!to || !drop(h.square, to)) slide(h.man, h.square, { ms: 260, high: 0 });
  };
  canvas.addEventListener("pointerup", (e) => e.isPrimary && letGo(e));
  canvas.addEventListener("pointercancel", (e) => e.isPrimary && letGo(e, true));

  // ---------- Camera ----------
  const look = new THREE.Vector2(), sway = new THREE.Vector2(), v = new THREE.Vector3();
  let far = 14, tilt = 0.5, W = 1, H = 1, free = 1, shift = 0, intro = still ? 0 : 1;
  const place = (extraTilt = 0, turn = 0, away = 1) => { const a = tilt + extraTilt; camera.position.set(Math.sin(turn) * Math.cos(a), Math.sin(a), Math.cos(turn) * Math.cos(a)).multiplyScalar(far * away); camera.lookAt(0, 0, 0); camera.updateMatrixWorld(); };
  /** Fits the whole board into the free part of the window, low enough to leave room for the mountains */
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    const box = room(); free = box.width;
    renderer.setPixelRatio(sharp); renderer.setSize(W, H, false);
    const tallView = free / H < 1.05;
    tilt = tallView ? 1.02 : H < 500 ? 0.95 : 0.82; camera.aspect = free / H; camera.fov = tallView ? 34 : 42; camera.clearViewOffset(); camera.updateProjectionMatrix();
    const corners = [[-4.65, 0, 4.65], [4.65, 0, 4.65], [-4.2, 1.5, -4], [4.2, 1.5, -4], [-4.65, -0.4, 4.65], [4.65, -0.4, 4.65]];
    let lo = 6, hi = 60, low = 0;
    for (let i = 0; i < 22; i++) {
      far = (lo + hi) / 2; place(); let wide = 0, top = -9; low = 9;
      for (const c of corners) { v.set(...c).project(camera); wide = Math.max(wide, Math.abs(v.x)); top = Math.max(top, v.y); low = Math.min(low, v.y); }
      if (wide > 0.95 || top - low > (tallView ? 1.5 : H < 500 ? 1.68 : 1.42)) lo = far; else hi = far;
    }
    shift = ((low + 1) / 2) * H - box.bottom; // how far to slide the picture down
    camera.setViewOffset(free, H, 0, -shift, W, H);
    scaleOf.value = (H * sharp) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  }
  new ResizeObserver(resize).observe(canvas);

  function lay(items) { // tags that would overlap are stacked
    const used = [], wide = small ? 66 : 92, tall = small ? 24 : 32;
    for (const g of items) {
      v.copy(g.p); v.y += g.high + 0.32; board.localToWorld(v).project(camera);
      const x = clamp(((v.x + 1) / 2) * W, 50, W - 50); const own = ((1 - v.y) / 2) * H; let y = Math.max(20, own);
      while (used.some(([a, b]) => Math.abs(a - x) < wide && Math.abs(b - y) < tall)) y -= tall + 1;
      used.push([x, y]); g.tag.style.setProperty("--stem", `${Math.max(0, own - y)}px`); g.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    }
  }

  let before = clock(), slow = 0;
  function draw(now) {
    if (dead) return;
    requestAnimationFrame(draw);
    if (document.hidden) { before = now; return; }
    const gap = Math.min(100, now - before), dt = gap / 1000; before = now; time.value += dt * (still ? 0 : 1);
    slow = slow * 0.96 + gap * 0.04; // on a slow computer, draw fewer pixels
    if (slow > 30 && sharp > 0.8 && now > 6000) { sharp *= 0.8; slow = 16; resize(); }
    const running = tweens; tweens = [];
    for (const t of running) { if (t.over) continue; const k = clamp((now - t.start) / t.length); if (now >= t.start) t.f(k); if (k >= 1) t.end(); else tweens.push(t); }

    day += (dayGoal - day) * Math.min(1, dt * (still ? 100 : 0.5));
    const i = Math.min(1, Math.floor(day * 2)), k = day * 2 - i, a = DAY[i], b = DAY[i + 1];
    for (const c in sky) sky[c].value.lerpColors(a[c], b[c], k);
    sun.color.copy(sky.light.value); sun.intensity = a.power + (b.power - a.power) * k; fill.intensity = a.fill + (b.fill - a.fill) * k; scene.environmentIntensity = 0.6 + day * 0.2;
    fill.color.copy(sky.top.value).lerp(tone.w, 0.55); fill.groundColor.copy(sky.deep.value).lerp(tone.w, 0.25);
    sunAt.value.set(-0.24 + day * 0.1, 0.075 + day * 0.24, -1).normalize();
    banks.forEach((s) => { const u = s.userData; s.position.x = u.x + Math.sin(time.value * (u.near ? 0.12 : 0.05) + u.p) * (u.near ? 0.7 : 5); s.material.color.copy(sky.low.value).lerp(tone.w, 0.45); s.material.opacity = u.o * (1.05 - day * 0.5) * (1 + intro * 1.5); });

    if (intro > 0) intro = Math.max(0, intro - (dt * speed) / 3.4);
    const e = ease(intro); sway.lerp(look, Math.min(1, dt * 2.5)); if (still) sway.set(0, 0);
    place(-e * 0.42 - sway.y * 0.022, -sway.x * 0.05 + e * 0.75 + (still ? 0 : Math.sin(time.value * 0.18) * 0.008), 1 + e * 0.7);
    ghosts.forEach((g, n) => { if (!still) g.o.children[0].position.y = Math.sin(time.value * 2 + n * 2) * 0.03 + 0.03; });
    driftSpecks(dt);
    lay([...ghosts.map((g) => ({ tag: g.tag, p: g.o.position, high: g.high })), ...notes]);
    renderer.render(scene, camera);
  }
  let dead = false;
  canvas.addEventListener("webglcontextlost", () => { dead = true; canvas.dispatchEvent(new Event("gone")); });
  resize(); place(); requestAnimationFrame(draw);

  return {
    reset, repair, play, unplay, mark, imagine, clearGhosts, say, finish, resize,
    count: () => board.children.filter((o) => o.userData.type).length,
    fallen: () => Object.values(men).filter((m) => m.rotation.z).length,
    layout: () => Object.entries(men).map(([s, m]) => s + m.userData.color + m.userData.type).sort().join(),
    wait: (ms) => tween(ms, () => {}),
    focus: (square) => { focus.visible = !!square; if (square) focus.position.copy(where(square)).setY(0.02); },
    targets: (f) => (isTarget = f),
    day: (d) => { day = dayGoal = d; intro = 0; },
    spotOf: (square) => { v.copy(where(square)); board.localToWorld(v).project(camera); const b = canvas.getBoundingClientRect(); return [b.left + ((v.x + 1) / 2) * W, b.top + ((1 - v.y) / 2) * H]; },
  };
}
