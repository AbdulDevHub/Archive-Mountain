import * as THREE from "THREEPATH";
const V = THREE.Vector3, still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const GAME = [
  { you: ["e2", "e4"], say: "e4", it: [["c5", "c7", "c5", 0.305], ["e5", "e7", "e5", 0.296], ["e6", "e7", "e6", 0.147]] },
  { you: ["g1", "f3"], say: "Nf3", it: [["d6", "d7", "d6", 0.469], ["Nc6", "b8", "c6", 0.276], ["e6", "e7", "e6", 0.166]] },
  { you: ["f1", "b5"], say: "Bb5", it: [["Bd7", "c8", "d7", 0.74], ["Nd7", "b8", "d7", 0.209], ["Nc6", "b8", "c6", 0.05]] },
];
const at = (s) => new V("abcdefgh".indexOf(s[0]) - 3.5, 0, 4.5 - +s[1]);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Outlines turned on a lathe: [radius, height]
const LINE = {
  p: [[0, 0], [.32, 0], [.33, .07], [.25, .13], [.15, .22], [.11, .42], [.2, .47], [.12, .51], [.17, .58], [.19, .67], [.15, .77], [0, .83]],
  r: [[0, 0], [.36, 0], [.37, .09], [.28, .15], [.21, .25], [.19, .6], [.28, .68], [.28, .8], [.19, .8], [.19, .74], [0, .74]],
  b: [[0, 0], [.35, 0], [.36, .08], [.27, .15], [.16, .26], [.11, .62], [.22, .67], [.13, .72], [.19, .82], [.18, .94], [.08, 1.08], [.04, 1.1], [.06, 1.15], [0, 1.2]],
  q: [[0, 0], [.38, 0], [.39, .09], [.29, .16], [.18, .29], [.13, .8], [.25, .86], [.15, .92], [.28, 1.18], [.2, 1.2], [.1, 1.25], [.08, 1.32], [0, 1.37]],
  k: [[0, 0], [.39, 0], [.4, .09], [.3, .16], [.19, .3], [.14, .88], [.27, .94], [.16, 1], [.26, 1.26], [.22, 1.32], [.07, 1.37], [.12, 1.47], [0, 1.64]],
  n: [[0, 0], [.36, 0], [.37, .09], [.28, .15], [.23, .25], [0, .27]],
};
const HORSE = [[-.2, 0], [.2, 0], [.22, .2], [.14, .36], [.17, .42], [.33, .36], [.39, .45], [.32, .57], [.18, .7], [.1, .87], [.04, .78], [-.08, .74], [-.2, .56], [-.25, .3]];
const cache = {};
function shape(type, seg) {
  const key = type + seg;
  if (cache[key]) return cache[key];
  const flat = seg < 12, parts = [];
  let g = new THREE.LatheGeometry(LINE[type].map(([x, y]) => new THREE.Vector2(x, y)), seg);
  parts.push(flat ? g.toNonIndexed() : g);
  if (flat) parts[0].computeVertexNormals();
  if (type === "n") {
    const s = new THREE.Shape(HORSE.map(([x, y]) => new THREE.Vector2(x, y)));
    g = new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .035, bevelThickness: .06, bevelSegments: flat ? 1 : 4 });
    g.translate(0, .24, -.07); g.rotateY(Math.PI * .5); parts.push(g);
  }
  if (type === "r") for (let i = 0; i < 6; i++) { g = new THREE.BoxGeometry(.11, .12, .09); g.translate(0, .84, .235); g.rotateY((i * Math.PI) / 3); parts.push(g); }
  if (type === "q") for (let i = 0; i < 8; i++) { g = new THREE.SphereGeometry(.05, flat ? 4 : 12, flat ? 3 : 8); g.translate(0, 1.21, .25); g.rotateY((i * Math.PI) / 4); parts.push(g); }
  return (cache[key] = parts);
}
function piece(type, seg, mat, white, side = 1) {
  const o = new THREE.Group();
  for (const g of shape(type, seg)) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; o.add(m); }
  if (type === "n") o.rotation.y = (white ? Math.PI : 0) + side * (white ? -1 : 1);
  return o;
}
const std = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: .8, ...more });
function canvasTexture(w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function gradientSky(stops) {
  return canvasTexture(4, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; x.fillRect(0, 0, w, h); });
}
function squares(scene, light, dark, h = .12, jitter = 0) {
  const g = new THREE.BoxGeometry(jitter ? .97 : 1, h, jitter ? .97 : 1);
  for (let i = 0; i < 64; i++) {
    const x = i % 8, z = i >> 3, m = new THREE.Mesh(g, (x + z) % 2 ? dark : light);
    m.position.set(x - 3.5, -h / 2 - rnd() * jitter, z - 3.5); m.receiveShadow = true; scene.add(m);
  }
}
function sun(scene, color, power, x, y, z, soft = 4) {
  const l = new THREE.DirectionalLight(color, power); l.position.set(x, y, z); l.castShadow = true;
  l.shadow.mapSize.set(2048, 2048); l.shadow.radius = soft; l.shadow.normalBias = .03;
  Object.assign(l.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 50 }); scene.add(l); return l;
}
function studio(r, top, side) { // a soft room for glazed surfaces to reflect
  const s = new THREE.Scene(); s.background = new THREE.Color(side);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ color: top, side: THREE.DoubleSide }));
  p.position.y = 5; p.rotation.x = Math.PI / 2; p.material.color.multiplyScalar(3); s.add(p);
  const w = p.clone(); w.position.set(-6, 2, 2); w.rotation.set(0, Math.PI / 2, 0); w.scale.set(.5, .3, 1); s.add(w);
  return new THREE.PMREMGenerator(r).fromScene(s, .05).texture;
}

const LOOKS = {
  mist: {
    seg: 48, cam: [[0, 6, 10.4], [0, .72, -1]], ink: "#12343f", tag: "rgba(255,255,255,.94)",
    build(s, r) {
      s.background = gradientSky([[0, "#e8c9b4"], [.16, "#f6dfc8"], [.4, "#dfe6e2"], [1, "#bcd0d3"]]);
      s.fog = new THREE.Fog("#ecdccb", 14, 62); s.environment = studio(r, "#ffffff", "#a9c3cb"); s.environmentIntensity = .5;
      sun(s, "#fff1dc", 2.2, -6, 9, 3, 8);
      squares(s, std("#ece6d8", { roughness: .35 }), std("#4d8591", { roughness: .3 }));
      const rim = new THREE.Mesh(new THREE.BoxGeometry(8.7, .3, 8.7), std("#1f4b56", { roughness: .3 })); rim.position.y = -.2; rim.receiveShadow = true; s.add(rim);
      const lake = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), std("#5f929d", { roughness: .3, metalness: .1 })); lake.rotation.x = -Math.PI / 2; lake.position.y = -.42; lake.receiveShadow = true; s.add(lake);
      for (const [x, z, h, w] of [[-15, -27, 5.5, 11], [-4, -38, 8, 15], [11, -30, 6, 12], [25, -36, 9, 15], [-32, -36, 9, 16]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(w, h, 40, 1), std("#3f7480", { roughness: 1 })); m.position.set(x, h / 2 - .5, z); s.add(m); }
      const puff = canvasTexture(256, 128, (x) => { x.scale(2, 1); const g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(255,255,255,.85)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
      const puffs = Array.from({ length: 16 }, (_, i) => { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, transparent: true, opacity: .5, depthWrite: false })); const a = Math.PI * (1.05 + .9 * (i / 15)); p.position.set(Math.cos(a) * (8 + rnd() * 5), .1 + rnd() * .5, Math.sin(a) * (7 + rnd() * 5)); p.scale.set(8 + rnd() * 5, 1.6 + rnd(), 1); s.add(p); return p; });
      return { white: std("#fbfaf6", { roughness: .22 }), black: std("#15424e", { roughness: .16 }), tick: (t) => puffs.forEach((p, i) => (p.position.x += Math.sin(t * .15 + i) * .0025)) };
    },
    think(k, from, to, p, type) { // the likeliest replies form as pieces of mist
      const m = new THREE.MeshStandardMaterial({ color: "#0f5a6e", emissive: "#1d7d93", emissiveIntensity: .35, transparent: true, opacity: 0, roughness: .6, depthWrite: true });
      const o = piece(type, 48, m, false, from.x < 0 ? 1 : -1); o.traverse((q) => (q.castShadow = false)); o.position.copy(from); k.scene.add(o);
      return { step: (t) => { o.position.lerpVectors(from, to, t); o.position.y = Math.sin(t * Math.PI) * .5; m.opacity = t * (.3 + p * .65); }, off: (t) => (m.opacity *= 1 - t), end: () => k.scene.remove(o) };
    },
  },
  summit: {
    seg: 7, cam: [[0, 6, 10.4], [0, .72, -1]], ink: "#2b1a3d", tag: "rgba(255,248,236,.95)",
    build(s) {
      s.background = gradientSky([[0, "#3f7fd0"], [.38, "#8ec5ee"], [.56, "#ffe3c2"], [.7, "#ffd0b0"], [1, "#f6b7a5"]]);
      s.fog = new THREE.Fog("#ffdcc0", 24, 62); s.add(new THREE.HemisphereLight("#cfe6ff", "#c98f7a", 1.7)); sun(s, "#ffe2b0", 3, 8, 9, 2, 2);
      const f = { flatShading: true, roughness: 1 };
      squares(s, std("#f4e6cf", f), std("#8a6f9e", f), .34, .05);
      const rockMat = std("#8b7f96", f), snow = std("#ffffff", f), grass = std("#7cb668", f);
      const cone = (r1, r2, h, n, m, x, y, z) => { const g = new THREE.CylinderGeometry(r1, r2, h, n, 2).toNonIndexed(), p = g.attributes.position, seen = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => q.toFixed(2)).join(); const d = (seen[k] ??= [rnd() - .5, rnd() - .5]); if (Math.abs(p.getY(i)) < h / 2 - .01 || r2 > 1 && p.getY(i) < 0) p.setXYZ(i, p.getX(i) + d[0] * r2 * .16, p.getY(i), p.getZ(i) + d[1] * r2 * .16); } g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; s.add(o); return o; };
      cone(6.6, 7.3, .7, 12, grass, 0, -.56, 0); cone(7.2, 13, 9, 11, rockMat, 0, -5.3, 0);
      for (const [x, z, h, w] of [[-17, -26, 12, 9], [-5, -40, 17, 13], [12, -31, 13, 10], [28, -38, 17, 13], [-35, -38, 17, 14]]) { cone(0.01, w, h, 7, std("#7e6f9c", f), x, h / 2 - 7, z); cone(.01, w * .47, h * .37, 7, snow, x, h - 7 - h * .18, z); }
      const cloud = std("#fff6ee", { ...f, emissive: "#ffd9c4", emissiveIntensity: .25 }), clouds = [];
      for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6 + rnd() * 2.4, 1), cloud); const a = rnd() * Math.PI * 2, d = 12 + rnd() * 24; m.position.set(Math.cos(a) * d, -6 - rnd() * 1.6, Math.sin(a) * d - 6); m.scale.y = .5; s.add(m); clouds.push(m); }
      for (const [x, z, h] of [[-5.5, -3.4, 1.5], [-5.8, -1.6, 1], [5.6, -4, 1.7], [5.9, -2, 1.1], [-5.3, 2.8, 1.1], [5.5, 2.6, 1.3], [-2.4, -5.6, 1.2], [3, -5.7, 1.4]]) for (let i = 0; i < 2; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(.42 * h * (1 - i * .25), h * .75, 6), std("#3f8a5c", f)); t.position.set(x, -.1 + h * (.4 + i * .42), z); t.castShadow = true; s.add(t); }
      return { white: std("#fff4dd", f), black: std("#4a3166", f), tick: (t) => clouds.forEach((c, i) => (c.position.x += Math.sin(t * .1 + i * 2) * .003)) };
    },
    think(k, from, to, p, type) { // a beam of light rises from each square it is considering
      const m = new THREE.MeshBasicMaterial({ color: "#ffae1f", toneMapped: false, transparent: true, opacity: .7, depthWrite: false }), h = .35 + p * 4.2;
      const o = new THREE.Mesh(new THREE.BoxGeometry(.8, 1, .8), m); o.position.copy(to); k.scene.add(o);
      const dots = [1, 2, 3].map((i) => { const d = new THREE.Mesh(new THREE.OctahedronGeometry(.12), m); d.position.lerpVectors(from, to, i / 4).setY(.18); k.scene.add(d); return d; });
      return { top: () => o.scale.y, step: (t) => { o.scale.y = Math.max(.01, h * t); o.position.y = o.scale.y / 2; dots.forEach((d, i) => d.scale.setScalar(Math.min(1, Math.max(.01, t * 4 - i)))); }, off: (t) => { o.scale.y *= 1 - t * .5; o.position.y = o.scale.y / 2; m.opacity *= 1 - t; }, end: () => [o, ...dots].forEach((q) => k.scene.remove(q)) };
    },
  },
  study: {
    seg: 48, cam: [[2, 9.2, 8.6], [2, 0, .35]], ink: "#2c1c12", tag: "rgba(246,237,216,.96)", notes: true,
    build(s, r) {
      s.background = new THREE.Color("#5b3a26"); s.environment = studio(r, "#fff2d8", "#6b5040"); s.environmentIntensity = .5;
      sun(s, "#ffe0a8", 3.4, -7, 9, -4, 3);
      const grain = (a, b, n) => canvasTexture(512, 512, (x, w, h) => { x.fillStyle = a; x.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { x.strokeStyle = b; x.globalAlpha = .08 + rnd() * .2; x.lineWidth = 1 + rnd() * 3; const y = rnd() * h, q = rnd() * 16; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(w * .3, y + q, w * .7, y - q, w, y + q * .4); x.stroke(); } });
      const wood = (a, b, rough) => new THREE.MeshStandardMaterial({ map: grain(a, b, 90), roughness: rough });
      const desk = wood("#7a4b2c", "#3c2010", .55); desk.map.wrapS = desk.map.wrapT = THREE.RepeatWrapping; desk.map.repeat.set(3, 5);
      const d = new THREE.Mesh(new THREE.PlaneGeometry(46, 34), desk); d.rotation.x = -Math.PI / 2; d.position.y = -.5; d.receiveShadow = true; s.add(d);
      squares(s, wood("#e2bd86", "#a97a42", .4), wood("#6b3a20", "#35180a", .4), .1);
      const rim = new THREE.Mesh(new THREE.BoxGeometry(9.1, .42, 9.1), wood("#4a2614", "#200d05", .4)); rim.position.y = -.27; rim.castShadow = rim.receiveShadow = true; s.add(rim);
      const bars = std("#3a2012"); // window bars throw a shadow across the desk
      for (const [w, h, x, z] of [[.5, 16, -8, -8], [.5, 16, -4, -8], [16, .5, -6, -5]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .2, h), bars); b.position.set(x - 2, 7.4, z + 2); b.castShadow = true; b.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); s.add(b); }
      const paper = document.createElement("canvas"); paper.width = 640; paper.height = 900;
      const tex = new THREE.CanvasTexture(paper); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 6.33), new THREE.MeshStandardMaterial({ map: tex, roughness: .95 })); sheet.rotation.set(-Math.PI / 2, 0, -.05); sheet.position.set(7.35, -.47, .2); sheet.receiveShadow = true; s.add(sheet);
      const pencil = new THREE.Group(); const c = (r1, r2, h, col, y) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 6), std(col, { roughness: .5 })); m.position.y = y; m.castShadow = true; pencil.add(m); };
      c(.09, .09, 2.6, "#d9a21b", 0); c(.09, .02, .35, "#ecc998", -1.47); c(.095, .095, .3, "#c9635a", 1.42); pencil.rotation.set(Math.PI / 2, 0, -.5); pencil.position.set(8.2, -.36, 4.2); s.add(pencil);
      const write = (rows, shown) => { const x = paper.getContext("2d"); x.fillStyle = "#f6edd8"; x.fillRect(0, 0, 640, 900); x.strokeStyle = "#b9cbd6"; x.lineWidth = 2; for (let y = 150; y < 880; y += 72) { x.beginPath(); x.moveTo(0, y); x.lineTo(640, y); x.stroke(); }
        x.fillStyle = "#38322e"; x.font = "700 74px Caveat, cursive"; x.fillText("What It's Thinking", 40, 118);
        rows.forEach((q, i) => { x.globalAlpha = Math.max(0, Math.min(1, shown * 3 - i)); x.font = "700 82px Caveat, cursive"; x.fillText(q[0], 44, 282 + i * 144); x.fillText(Math.round(q[3] * 100) + "%", 470, 282 + i * 144); x.lineWidth = 15; x.lineCap = "round"; x.strokeStyle = "#4b453f"; x.beginPath(); x.moveTo(200, 262 + i * 144); x.lineTo(200 + 240 * q[3], 260 + i * 144); x.stroke(); x.globalAlpha = 1; });
        if (!rows.length) { x.font = "700 58px Caveat, cursive"; x.fillText("Waiting for your move", 44, 282); } tex.needsUpdate = true; };
      write([], 0); document.fonts?.load("700 40px Caveat").then(() => write([], 0));
      return { white: wood("#e8c791", "#b98b52", .3), black: wood("#4d2715", "#1f0c04", .28), write };
    },
    think(k, from, to, p) { // a chalk arrow for each reply, thicker when it is surer
      const m = new THREE.MeshBasicMaterial({ color: "#fffaf0", toneMapped: false, transparent: true, opacity: .95 }), w = .09 + p * .34;
      const d = to.clone().sub(from), len = d.length(), o = new THREE.Group(); o.position.copy(from).setY(.02 + p * .01); o.rotation.y = Math.atan2(d.x, d.z); k.scene.add(o);
      const a = new THREE.Mesh(new THREE.PlaneGeometry(w, 1), m); a.rotation.x = -Math.PI / 2; const head = new THREE.Mesh(new THREE.CircleGeometry(w * 1.1 + .12, 3), m); head.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); o.add(a, head);
      return { step: (t) => { const l = Math.max(.01, (len - .25) * t); a.scale.y = l; a.position.z = l / 2; head.position.z = l; }, off: (t) => (m.opacity *= 1 - t), end: () => k.scene.remove(o) };
    },
  },
};

const START = "rnbqkbnr";
// One graphics engine draws all three scenes, then each picture is copied to its own canvas.
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false }); r.shadowMap.enabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; r.setPixelRatio(1);
function make(id) {
  const L = LOOKS[id], box = document.getElementById(id), canvas = box.querySelector("canvas"), tags = box.querySelector(".tags"), line = box.querySelector(".line"), button = box.querySelector("button");
  const pen = canvas.getContext("2d");
  const k = { scene: new THREE.Scene() }, cam = new THREE.PerspectiveCamera(L.notes ? 40 : 45, 1, .1, 120), kit = L.build(k.scene, r); let men = {}, turn = 0, busy = false, tweens = [], thoughts = [];
  const target = new THREE.Vector3(...L.cam[1]);
  const glow = new THREE.Mesh(new THREE.RingGeometry(.36, .47, 40), new THREE.MeshBasicMaterial({ color: id === "summit" ? "#ff7a2f" : id === "study" ? "#ffe08a" : "#e08a3c", transparent: true })); glow.rotation.x = -Math.PI / 2; k.scene.add(glow);
  function setUp() {
    Object.values(men).forEach((m) => k.scene.remove(m)); men = {}; turn = 0;
    for (let i = 0; i < 8; i++) for (const [row, type, w] of [[1, START[i], 1], [2, "p", 1], [7, "p", 0], [8, START[i], 0]]) { const s = "abcdefgh"[i] + row, m = piece(type, L.seg, w ? kit.white : kit.black, w, i < 4 ? 1 : -1); m.type2 = type; m.position.copy(at(s)); k.scene.add(m); men[s] = m; }
    kit.write?.([], 0); ask();
  }
  const ask = () => { const g = GAME[turn]; busy = false; if (g) glow.position.copy(at(g.you[0])).setY(.02); glow.visible = !!g; button.textContent = g ? `Play ${g.say}` : "Start Again"; line.textContent = g ? "Your move. Click the ringed piece." : "That's the sketch. Start again to replay it."; };
  const tween = (ms, f) => new Promise((done) => tweens.push({ t0: performance.now(), ms: still ? 1 : ms, f, done }));
  const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  const move = (a, b) => { const m = men[a], p = at(a), q = at(b); delete men[a]; men[b] = m; return tween(620, (t) => { m.position.lerpVectors(p, q, ease(t)); m.position.y = Math.sin(t * Math.PI) * (m.type2 === "n" ? 1.3 : .35); }); };
  async function play() {
    if (busy) return; const g = GAME[turn]; if (!g) return setUp();
    busy = true; glow.visible = false; line.textContent = "It's thinking about what a person would play."; await move(...g.you);
    thoughts = g.it.map((q) => ({ q, to: at(q[2]), v: L.think(k, at(q[1]), at(q[2]), q[3], men[q[1]].type2) }));
    if (!L.notes || box.clientWidth <= 700) tags.replaceChildren(...thoughts.map((h) => { const e = document.createElement("span"); e.style.cssText = `background:${L.tag};color:${L.ink}`; e.innerHTML = `<b>${h.q[0]}</b> ${Math.round(h.q[3] * 100)}%`; h.e = e; return e; }));
    await tween(900, (t) => { thoughts.forEach((h) => h.v.step(ease(t))); kit.write?.(g.it, t); });
    await new Promise((d) => setTimeout(d, 1700)); tags.replaceChildren(); const old = thoughts; thoughts = [];
    line.textContent = `It plays ${g.it[0][0]}.`; await Promise.all([move(g.it[0][1], g.it[0][2]), tween(420, (t) => old.forEach((h) => h.v.off(t * .3)))]); old.forEach((h) => h.v.end()); turn++; ask();
  }
  button.onclick = play;
  const ray = new THREE.Raycaster(), hit = (e) => { const b = canvas.getBoundingClientRect(), g = GAME[turn]; if (busy || !g) return false; ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), cam); return ray.intersectObjects([men[g.you[0]], glow]).length > 0; };
  canvas.onclick = (e) => hit(e) && play(); canvas.onpointermove = (e) => (canvas.style.cursor = hit(e) ? "pointer" : "default");
  function fit() { const w = box.clientWidth, h = canvas.clientHeight; const d = Math.min(devicePixelRatio, 1.75); canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); cam.aspect = w / h; const span = L.notes && w > 700 ? 1 : Math.max(1, 1.16 / cam.aspect); const tx = L.notes && w <= 700 ? 0 : L.cam[1][0]; target.set(tx, L.cam[1][1], L.cam[1][2]); cam.position.set(tx, L.cam[0][1], L.cam[0][2]).sub(target).multiplyScalar(L.notes && w <= 700 ? 1.5 : span).add(target); cam.lookAt(target); cam.updateProjectionMatrix(); }
  new ResizeObserver(fit).observe(box); fit(); setUp();
  const v = new V();
  return { box, frame(now) {
    tweens = tweens.filter((q) => { const t = Math.min(1, (now - q.t0) / q.ms); q.f(Math.max(0, t)); if (t >= 1) q.done(); return t < 1; });
    if (!still) kit.tick?.(now / 1000); if (glow.visible) glow.scale.setScalar(still ? 1 : 1 + Math.sin(now / 260) * .07); if (r.domElement.width !== canvas.width || r.domElement.height !== canvas.height) r.setSize(canvas.width, canvas.height, false); r.toneMappingExposure = id === "summit" ? 1.05 : 1.1; r.render(k.scene, cam); pen.drawImage(r.domElement, 0, 0);
    const put = [];
    for (const h of thoughts) if (h.e) { v.copy(h.to).setY(h.v.top ? h.v.top() + .25 : 1.25).project(cam); const x = ((v.x + 1) / 2) * box.clientWidth; let y = ((1 - v.y) / 2) * canvas.clientHeight; while (put.some(([a, b]) => Math.abs(a - x) < 90 && Math.abs(b - y) < 34)) y -= 36; put.push([x, y]); h.e.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; }
  } };
}
const seen = new Set(), views = {};
const io = new IntersectionObserver((es) => es.forEach((e) => { const id = e.target.id; if (e.isIntersecting) { views[id] ??= make(id); seen.add(views[id]); } else if (views[id]) seen.delete(views[id]); }), { rootMargin: "60px" });
for (const id in LOOKS) io.observe(document.getElementById(id));
(function loop(now) { requestAnimationFrame(loop); seen.forEach((q) => q.frame(now)); })(performance.now());
