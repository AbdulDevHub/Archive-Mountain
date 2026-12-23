// The 3D board on the hill. It only shows things: app.js decides every move and tells this file what happened.
import * as THREE from "three";
import * as sound from "./sound.js";
import { ATTACKS, checkmate } from "./battles.js";
import { DAY, DUSK, buildHill } from "./hill.js";
import { createPaper } from "./paper.js";
import { HEIGHT, merge, shapeOf, shardsOf } from "./pieces.js";
import { END, TAU, V, add, clamp, ease, easeOut, mix, part, rnd, std, still } from "./tools.js";

const PW = 3.05, PH = 3.98; // the size of the score sheet

/** `room` says how many pixels at the bottom the controls cover */
export function createScene({ canvas, tags, sheet, room, speed = 1, tap, press, drop, onBattle = () => {} }) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  let sharp = Math.min(devicePixelRatio, 1.75);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 260);
  scene.fog = new THREE.Fog(DAY.fog, 24, 105);
  const time = { value: 0 }, tint = {}, day = {}, dusk = {};
  for (const k in DAY) if (typeof DAY[k] === "string") { day[k] = new THREE.Color(DAY[k]); dusk[k] = new THREE.Color(DUSK[k]); tint[k] = { value: day[k].clone() }; }
  const hill = buildHill(scene, { small, tint });

  // ---------- Light ----------
  const sun = new THREE.DirectionalLight("#fff", 3), fill = new THREE.HemisphereLight("#d5e8ff", "#c79a8c", 1.5);
  sun.position.set(6.5, 10, 6); sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048); sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, near: 1, far: 32 });
  scene.add(sun, fill);

  // ---------- Board ----------
  const board = new THREE.Group(); scene.add(board); // turns around when you play Black
  const flash = new THREE.PointLight("#ffd9a0", 0, 9, 1.6); board.add(flash);
  add(scene, new THREE.BoxGeometry(9.4, 0.5, 9.4), std("#6b5a86"), 0, -0.34, 0);
  add(board, new THREE.BoxGeometry(8.3, 0.04, 8.3), std("#e39a3c"), 0, -0.09, 0);
  const pale = [std("#f8ead0"), std("#f3e1c3")], deep = [std("#8d74a8"), std("#84699f")];
  const where = (s) => V("abcdefgh".indexOf(s[0]) - 3.5, 0, 4.5 - +s[1]);
  const squares = [];
  for (let i = 0; i < 64; i++) {
    const name = "abcdefgh"[i % 8] + (8 - (i >> 3)), at = where(name); squares.push(name);
    add(board, new THREE.BoxGeometry(0.97, 0.2, 0.97), (((i % 8) + (i >> 3)) % 2 ? deep : pale)[rnd() > 0.5 ? 1 : 0], at.x, -0.1, at.z, false);
  }
  let human = "w";
  const rim = document.createElement("canvas"); rim.width = rim.height = 1024;
  const rimMap = new THREE.CanvasTexture(rim); rimMap.colorSpace = THREE.SRGBColorSpace; rimMap.anisotropy = 8;
  add(scene, new THREE.PlaneGeometry(9.4, 9.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: rimMap, transparent: true, depthWrite: false }), 0, -0.085, 0, false);
  function writeLetters() {
    const x = rim.getContext("2d"); x.clearRect(0, 0, 1024, 1024); x.fillStyle = "#f8ead0"; x.font = "600 32px system-ui, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
    for (let i = 0; i < 8; i++) { const at = 512 + (i - 3.5) * (1024 / 9.4); x.fillText("abcdefgh"[human === "w" ? i : 7 - i], at, 994); x.fillText(human === "w" ? 8 - i : i + 1, 30, at); }
    rimMap.needsUpdate = true;
  }
  writeLetters();

  // Marks on the squares
  const flat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const paints = { last: flat("#ffc145", 0.5), selected: flat("#ffb21f", 0.85), check: flat("#ff4b3a", 0.8) }, dotPaint = flat("#ff7a2f", 0.95);
  const whole = new THREE.PlaneGeometry(0.97, 0.97).rotateX(-Math.PI / 2), dot = new THREE.CircleGeometry(0.17, 8).rotateX(-Math.PI / 2), hoop = new THREE.RingGeometry(0.39, 0.48, 8).rotateX(-Math.PI / 2);
  const marks = Object.fromEntries(squares.map((s) => {
    const at = where(s), base = add(board, whole, paints.last, at.x, 0.006, at.z, false), spot = add(board, dot, dotPaint, at.x, 0.014, at.z, false);
    base.visible = spot.visible = false; base.renderOrder = 1; spot.renderOrder = 2;
    return [s, { base, spot }];
  }));
  function mark({ last, selected, targets = [], occupied, check }) {
    for (const s of squares) {
      const { base, spot } = marks[s], kind = s === selected ? "selected" : s === check ? "check" : s === last?.from || s === last?.to ? "last" : null;
      base.visible = !!kind; if (kind) base.material = paints[kind];
      spot.visible = targets.includes(s); if (spot.visible) spot.geometry = occupied(s) ? hoop : dot;
    }
  }
  const frameShape = new THREE.Shape([[-0.49, -0.49], [0.49, -0.49], [0.49, 0.49], [-0.49, 0.49]].map(([x, y]) => new THREE.Vector2(x, y)));
  frameShape.holes.push(new THREE.Path([[-0.4, -0.4], [-0.4, 0.4], [0.4, 0.4], [0.4, -0.4]].map(([x, y]) => new THREE.Vector2(x, y))));
  const focus = add(board, new THREE.ShapeGeometry(frameShape).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#1a0f2e", depthWrite: false, transparent: true }), 0, 0.02, 0, false);
  focus.visible = false; focus.renderOrder = 3;

  // ---------- The score sheet, pinned to a boulder ----------
  const easel = new THREE.Group(), lean = new THREE.Group(); scene.add(easel); easel.add(lean);
  easel.position.set(-6.75, -0.35, 1.7); easel.rotation.y = 0.3; lean.rotation.x = -0.62; lean.position.set(0, 0.05, 0.5);
  const slab = hill.crag(1.75, 2.3, 4.6, 7, () => (rnd() > 0.5 ? hill.stone : hill.shade), 3); slab.scale(1.02, 1, 0.42);
  add(lean, slab, hill.painted, 0, 1.75, -1.02); add(easel, new THREE.IcosahedronGeometry(1.5, 0), std("#7d7198"), 0.2, 0.3, -2.1).scale.set(1.2, 0.9, 0.8);
  const paper = createPaper(sheet), page = new THREE.CanvasTexture(sheet); page.colorSpace = THREE.SRGBColorSpace; page.anisotropy = 8;
  paper.changed(() => (page.needsUpdate = true));
  const leaf = new THREE.PlaneGeometry(PW, PH, 8, 10), rest = leaf.attributes.position.array.slice();
  const leafMesh = add(lean, leaf, new THREE.MeshStandardMaterial({ map: page, roughness: 1, side: THREE.DoubleSide }), 0, 2.05, 0.18);
  for (const x of [-1, 1]) add(lean, new THREE.OctahedronGeometry(0.13), std("#d4553f"), x * (PW / 2 - 0.2), 2.05 + PH / 2 - 0.2, 0.26);
  function flutter(t) { // the lower corners lift in the wind
    const p = leaf.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], loose = part(-y, -0.6, PH / 2) ** 2 * (0.25 + Math.abs(x / PW) * 1.5); p.setZ(i, loose * (0.2 + 0.13 * Math.sin(t * 3.1 + x * 1.6) + 0.07 * Math.sin(t * 7.3 + y * 2))); }
    p.needsUpdate = true; leaf.computeVertexNormals();
  }
  flutter(0);
  /** Where a drawing on the sheet is in the world. On a phone the sheet lies below the picture, so ideas rise from there. */
  const onSheet = ([u, v]) => (easel.visible ? leafMesh.localToWorld(V((u - 0.5) * PW, (0.5 - v) * PH, 0.25)) : V(0, 0.4, 6.2));

  // ---------- Pieces on the board ----------
  const coat = { w: std("#fff0d2", { roughness: 0.75 }), b: std("#62479a", { roughness: 0.55 }) }, trim = std("#e8963a", { roughness: 0.6 });
  let men = {};
  function makeMan(color, type) {
    const o = new THREE.Group(), [a, b] = shapeOf(type); o.rotation.order = "YXZ";
    add(o, a, coat[color]); add(o, b, trim); o.userData = { color, type };
    return o;
  }
  const facing = (man, x = man.position.x) => (man.userData.color === "w" ? 0 : Math.PI) + (man.userData.type === "n" ? (x < 0 ? -0.75 : 0.75) * (man.userData.color === "w" ? 1 : -1) : 0);
  function stand(man, square) { man.position.copy(where(square)); man.rotation.set(0, facing(man), 0); man.scale.setScalar(1); }
  function put(square, color, type) { const man = makeMan(color, type); stand(man, square); board.add(man); men[square] = man; return man; }

  // ---------- Animation ----------
  let tweens = [];
  const clock = () => performance.now();
  /** Runs f(0…1) and resolves at the end, even in a background tab where nothing is painted. `.end()` jumps to the end. */
  function tween(ms, f, delay = 0) {
    const length = still ? 1 : ms / speed, wait = still ? 0 : delay / speed;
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
  const cloud = new THREE.BufferGeometry(), scaleOf = { value: 1 };
  cloud.setAttribute("position", new THREE.BufferAttribute(specks.pos, 3)); cloud.setAttribute("look", new THREE.BufferAttribute(specks.look, 2)); cloud.setAttribute("tint", new THREE.BufferAttribute(specks.tint, 3)); // look: size, opacity
  const haze = new THREE.Points(cloud, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { scaleOf },
    vertexShader: "attribute vec2 look; attribute vec3 tint; varying float o; varying vec3 c; uniform float scaleOf; void main() { o = look.y; c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = look.x * scaleOf / -p.z; }",
    fragmentShader: `varying float o; varying vec3 c; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .55, d) * o; if (a < .01) discard; gl_FragColor = vec4(c, a); ${END} }`,
  }));
  haze.frustumCulled = false; haze.renderOrder = 5; board.add(haze);
  const tone = { dust: new THREE.Color("#f3dfc6"), spark: new THREE.Color("#ffd27a"), idea: new THREE.Color("#8ff0ff"), dark: new THREE.Color("#d2a6ff") };
  function puff(p, n, color, { spread = 0.2, up = 0, out = 0, high = 0.1, size = 0.3, life = 1, pull = 0, toward } = {}) {
    if (still) return;
    for (let i = 0; i < n; i++) {
      const k = (specks.next = (specks.next + 1) % MAX), s = specks.all[k], a = Math.random() * TAU, r = Math.sqrt(Math.random()) * spread;
      specks.pos.set([p.x + Math.cos(a) * r, p.y + Math.random() * high, p.z + Math.sin(a) * r], k * 3); specks.tint.set([color.r, color.g, color.b], k * 3);
      if (toward) s.v.copy(toward).sub(p).multiplyScalar(3.4); else s.v.set(Math.cos(a) * out * (0.4 + Math.random()), up * (0.3 + Math.random()), Math.sin(a) * out * (0.4 + Math.random()));
      s.age = 0; s.life = life * (0.6 + Math.random() * 0.8); s.size = size * (0.5 + Math.random()); s.pull = pull;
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

  // Broken stone: it bounces on the board, then the wind pushes what is left off the hill
  let rubble = [];
  function shatter(man, dir, { power = 1, burst = 1 } = {}) {
    board.remove(man); if (still) return;
    const { type, color } = man.userData, spin = new THREE.Quaternion().setFromEuler(man.rotation);
    for (const { geo, mid } of shardsOf(type)) {
      const off = mid.clone().applyQuaternion(spin), m = add(board, geo, coat[color]); m.quaternion.copy(spin); m.position.copy(man.position).add(off);
      const v = V(off.x, 0, off.z).normalize().multiplyScalar((1.2 + Math.random() * 2.4) * burst).addScaledVector(dir, (1 + Math.random() * 3.4) * power); v.y = (1.4 + Math.random() * 3.6) * power;
      rubble.push({ m, v, spin: V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), turn: 5 + Math.random() * 12, age: 0, dir, taps: 0 });
    }
  }
  const twist = new THREE.Quaternion();
  function tumble(dt) {
    rubble = rubble.filter((r) => {
      const p = r.m.position, over = Math.abs(p.x) < 4.7 && Math.abs(p.z) < 4.7, floor = over ? 0.07 : -0.3; r.age += dt; r.v.y -= 13 * dt;
      if (r.age > 1.3 && over) r.v.addScaledVector(r.dir, 10 * dt); // the wind
      p.addScaledVector(r.v, dt); r.m.quaternion.premultiply(twist.setFromAxisAngle(r.spin, r.turn * dt));
      if (p.y < floor && r.v.y < 0) { if (r.v.y < -1.4 && r.taps++ < 2) sound.rattle(0, 0.7); p.y = floor; r.v.y *= -0.36; r.v.x *= 0.72; r.v.z *= 0.72; r.turn *= 0.6; }
      r.m.scale.setScalar(clamp((3.2 - r.age) * 1.6)); if (r.age < 3.2) return true;
      board.remove(r.m); return false;
    });
  }

  const ringMat = flat("#fff2cf", 0), ring = add(board, new THREE.RingGeometry(0.82, 1, 10).rotateX(-Math.PI / 2), ringMat, 0, 0.04, 0, false); ring.renderOrder = 4;
  let ringAge = 9, light = 0, shake = 0;
  const shine = (p, power, color) => { light = power; flash.position.set(p.x, 0.85, p.z); flash.color.set(color); };
  function hit(p, power, color = tone.spark) {
    if (still) return;
    shine(p, power, color); shake = Math.max(shake, 0.16 * power); ring.position.set(p.x, 0.04, p.z); ringAge = 0; ring.userData.size = power;
    puff(p, 46 * power, tone.dust, { spread: 0.35, out: 2.6, up: 0.8, size: 0.5, life: 0.95 }); puff(p, 34 * power, color, { spread: 0.2, out: 3.4, up: 4.4, high: 0.7, size: 0.09, life: 0.8, pull: 8 });
  }
  const fx = { puff, tone, hit, shatter, shine, shake: (power) => (shake = Math.max(shake, power)) };
  function slide(man, to, { ms, high } = {}) {
    const from = man.position.clone(), end = where(to), length = ms ?? Math.min(800, 340 + from.distanceTo(end) * 70), lift = high ?? (man.userData.type === "n" ? 1.2 : 0.25);
    return tween(length, (t) => { man.position.lerpVectors(from, end, ease(t)); man.position.y = from.y * (1 - t) + Math.sin(t * Math.PI) * lift; }).then(() => { stand(man, to); sound.tap(); puff(man.position, 8, tone.dust, { spread: 0.3, out: 0.7, up: 0.2, size: 0.25, life: 0.6 }); });
  }
  const grow = (man, ms = 450) => tween(ms, (t) => man.scale.setScalar(Math.max(0.01, t < 1 ? easeOut(t) * (1 + Math.sin(t * Math.PI) * 0.12) : 1)));

  // ---------- Battles ----------
  let mode = "auto", bout = null, mood = 0, rate = 1;
  const world = (p) => board.localToWorld(p.clone()), UP = V(0, 1, 0);
  const shot = { weight: 0, want: 0, pos: V(0, 5, 5), aim: V(0, 0, 0), at: V(0, 0, 0), spin: 0 };
  /** Picks the camera spot with the clearest view from the side, and returns the few pieces still in the way */
  function frame(from, to, cast) {
    const a = world(from), b = world(to), mid = a.clone().add(b).multiplyScalar(0.5).setY(0.6), along = b.clone().sub(a).setY(0).normalize(), away = (tall ? 5 : 4) + a.distanceTo(b) * 0.75;
    const others = Object.values(men).filter((m) => !cast.includes(m)).map((m) => [m, world(m.position).setY(0.5)]), goalB = b.clone().setY(0.5), goalA = a.clone().setY(0.6), line = V(0, 0, 0), near = V(0, 0, 0);
    let best = null;
    for (let i = 0; i < 32; i++) for (const high of [0.2, 0.36, 0.55]) {
      const turn = (i / 32) * TAU, dir = V(Math.sin(turn) * Math.cos(high), Math.sin(high), Math.cos(turn) * Math.cos(high)), spot = mid.clone().addScaledVector(dir, away), blocked = [];
      let cost = Math.abs(dir.dot(along)) * 2.2 + high * 1.6 - dir.z * 0.9 + (easel.visible && spot.x < -4.6 && spot.z > -1 ? 3 : 0); // stay clear of the boulder
      const hides = (goal, p) => { line.copy(goal).sub(spot); const k = near.copy(p).sub(spot).dot(line) / line.lengthSq(); return k > -0.1 && k < 0.97 && near.copy(spot).addScaledVector(line, k).distanceTo(p) < 0.8; };
      for (const [m, p] of others) { const target = hides(goalB, p); if (target || hides(goalA, p)) { cost += target ? 0.9 : 0.4; blocked.push(m); } }
      if (!best || cost < best.cost) best = { cost, spot, blocked };
    }
    shot.pos.copy(best.spot); shot.at.copy(mid); if (!shot.weight) shot.aim.copy(mid);
    shot.spin = Math.sign(V(0, 1, 0).cross(along).dot(best.spot.clone().sub(mid))) || 1;
    return best.blocked;
  }
  /** Plays a story from battles.js. `hidden` are the pieces to fade while it runs. */
  async function act(story, full, hidden = [], skipped = false) {
    const veils = hidden.flatMap((m) => m.children.map((c) => { const real = c.material, veil = real.clone(); veil.transparent = true; c.material = veil; c.castShadow = false; return { c, real, veil }; }));
    const pace = full ? story.pace : [[story.last / 2.6, 2.6]], total = pace.reduce((n, [d]) => n + d, 0);
    const run = tween(total * 1000, (t) => {
      let left = t * total, s = 0;
      for (const [d, fast] of pace) { const used = Math.min(left, d); s += used * fast; left -= used; rate = fast; if (left <= 0) break; }
      story.step(t === 1 ? Math.max(s, story.last) : s);
      if (full) { shot.at.copy(board.localToWorld(story.look(s))); veils.forEach(({ veil }) => (veil.opacity = 1 - 0.93 * part(t * total, 0, 0.4))); }
    });
    bout = { skip: run.end };
    if (skipped) run.end();
    await run;
    bout = null; rate = 1; story.end?.();
    veils.forEach(({ c, real, veil }) => { c.material = real; c.castShadow = true; veil.dispose(); });
  }
  const cinema = (on) => { if (dead) return; shot.want = on ? 1 : 0; onBattle(on); sound.hush(on); };
  const teller = () => { const told = {}; return (name, f) => { if (!told[name]) { told[name] = true; f(); } }; };
  async function battle(man, lost, to, full, carriedFrom, current) {
    const B = lost.position.clone(), goal = where(to), type = man.userData.type, reach = { r: 3.2, b: 2.2, q: 2.4 }[type] ?? 9;
    if (carriedFrom) await tween(160, ((from, back) => (t) => man.position.lerpVectors(from, back, ease(t)))(man.position.clone(), where(carriedFrom)));
    let A = man.position.clone(); const dir = B.clone().sub(A).setY(0).normalize(), far = A.distanceTo(B) > reach + 0.3, start = far ? B.clone().addScaledVector(dir, -reach) : A;
    const hidden = full ? frame(start, B, [man, lost]) : [];
    let skipped = false;
    if (!current()) return;
    if (full) cinema(true);
    try {
      if (far) { // from far away it first comes closer
        sound.scrape();
        const near = tween(full ? 480 : 220, ((from) => (t) => man.position.lerpVectors(from, start, ease(t)))(A));
        bout = { skip: () => { skipped = true; near.end(); } };
        await near; bout = null; A = start;
        if (!current()) return; // a new game started meanwhile
      }
      await act(ATTACKS[type]({ board, man, lost, A, B, goal, dir, full, facing: facing(man), say: teller(), fx }), full, hidden, skipped || !current());
    } finally {
      board.remove(lost); if (full) cinema(false);
    }
    if (!current()) return;
    stand(man, to);
    if (full) await tween(600, () => {});
  }

  // ---------- Ideas ----------
  let ghosts = [];
  const LOOK = { its: ["#59d8f2", "#1e9fc4", tone.idea], yours: ["#ffc65e", "#c97a16", tone.spark] };
  /** Sketches moves on the sheet, then lifts them off it as ghosts that show each move. `mine` means they are hints for you. */
  async function imagine(ranked, { mine = false } = {}) {
    clearGhosts(true);
    const [color, emissive, glitter] = LOOK[mine ? "yours" : "its"], ideas = ranked.filter((r, i) => i === 0 || r.probability >= 0.01), rooms = {};
    const list = ideas.map(({ move, probability }) => {
      const type = move.promotion ?? move.piece, m = new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: 0.9, transparent: true, opacity: 0, roughness: 0.5, flatShading: true });
      const o = new THREE.Group(); add(o, merge(shapeOf(type)), m, 0, 0, 0, false); o.userData = { color: move.color, type }; o.position.copy(where(move.from)); o.rotation.y = facing(o); o.visible = false; board.add(o);
      const tag = document.createElement("span"); tag.innerHTML = `<b>${move.san}</b> ${Math.max(1, Math.round(probability * 100))}%`; tag.style.opacity = 0; tags.append(tag);
      const g = { o, m, tag, move, solid: 0.34 + probability * 0.5, high: HEIGHT[type], over: men[move.to] ? HEIGHT[men[move.to].userData.type] + 0.12 : 0 }; // an idea that takes something hovers over it
      (rooms[move.to] ??= []).push(g); return g;
    });
    for (const pair of Object.values(rooms)) pair.forEach((g, i) => (g.aside = (i - (pair.length - 1) / 2) * (pair.length > 2 ? 0.6 : 0.8))); // ideas can share a square
    ghosts = list;
    if (!still) ideas.forEach((_, i) => sound.scratch((i * 0.26 + 0.04) / speed));
    await Promise.all([paper.think(ideas, mine, tween), ...list.map((g, i) => {
      const off = board.worldToLocal(onSheet(paper.spot(i))), from = where(g.move.from), to = where(g.move.to), top = V(mix(off.x, from.x, 0.45), 3.4, mix(off.z, from.z, 0.45)); to.x += g.aside * (human === "w" ? 1 : -1); let last = 0;
      return tween(1300, (t) => {
        if (ghosts !== list) return;
        const lift = ease(part(t, 0, 0.48)), go = ease(part(t, 0.52, 1)), u = 1 - lift;
        if (!last) { last = 0.001; g.o.visible = true; if (!i) sound.rise(); }
        if (t < 0.52) for (const k of ["x", "y", "z"]) g.o.position[k] = u * u * off[k] + 2 * u * lift * top[k] + lift * lift * from[k];
        else { g.o.position.lerpVectors(from, to, go); g.o.position.y = Math.sin(go * Math.PI) * (g.move.piece === "n" ? 1.2 : 0.35) + g.over * go; }
        g.o.scale.setScalar(mix(0.3, 1, lift)); g.m.opacity = g.solid * Math.min(1, t * 5); g.tag.style.opacity = part(t, 0.75, 0.95);
        if (t - last > 0.03) { last = t; puff(g.o.position, 2, glitter, { spread: 0.12, out: 0.15, up: 0.15, high: 0.5, size: 0.11, life: 0.8 }); }
      }, 520 + i * 170);
    })]);
  }
  /** Blows the ideas away, except the one that is about to be played */
  function clearGhosts(now, chosen) {
    const old = ghosts; ghosts = [];
    old.forEach((g) => {
      g.tag.remove(); const start = g.m.opacity, done = () => { board.remove(g.o); g.o.children[0].geometry.dispose(); g.m.dispose(); };
      if (now || !g.o.visible) return done();
      if (g.move.lan !== chosen) puff(g.o.position, 14, tone.idea, { spread: 0.25, out: 0.5, up: 0.7, high: g.high, size: 0.13 });
      tween(380, (t) => { g.m.opacity = start * (1 - t); g.o.scale.setScalar(1 + t * 0.15); }).then(done);
    });
  }

  // ---------- What app.js calls ----------
  let era = 0, working = Promise.resolve(), notes = [], lastMan = null;
  /** Runs jobs one after another. A new game drops the jobs of the old one. */
  function chain(job) { const mine = era, run = () => (mine === era ? job(() => mine === era) : undefined); return (working = working.then(run, run)); }

  function reset(chess, side) {
    era++; bout?.skip(); clearGhosts(true); notes = []; tags.replaceChildren(); rubble.forEach((r) => board.remove(r.m)); rubble = [];
    board.children.filter((o) => o.userData.type).forEach((o) => board.remove(o)); men = {}; held = null; lastMan = null;
    for (const p of chess.board().flat()) if (p) put(p.square, p.color, p.type);
    if (side !== human) { human = side; writeLetters(); const from = board.rotation.y, to = side === "w" ? 0 : Math.PI; tween(1100, (t) => (board.rotation.y = from + (to - from) * ease(t))); }
    const all = Object.values(men);
    if (!still) { all.forEach((m) => (m.position.y = 0.9)); chain(() => Promise.all(all.map((m) => tween(420, (t) => (m.position.y = (1 - easeOut(t)) * 0.9), (m.position.x + 3.5) * 32)))); }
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

  /** Acts out one move. `carried` means you already dragged the piece there; `mate` means it ends the game. */
  function play(move, { carried = false, mate = false } = {}) {
    bout?.skip(); clearGhosts(false, move.lan); paper.choose(move);
    const man = men[move.from], lost = move.captured && men[takenOn(move)];
    if (!man) return Promise.resolve();
    if (lost) delete men[takenOn(move)];
    delete men[move.from]; men[move.to] = man; lastMan = man;
    const rook = rookPath(move), castle = rook && men[rook[0]];
    if (castle) { delete men[rook[0]]; men[rook[1]] = castle; }
    return chain(async (current) => {
      if (lost && mode !== "off" && !still) await battle(man, lost, move.to, mode === "full" || (mode === "auto" && (mate || move.captured !== "p")), carried && move.from, current);
      else {
        const go = slide(man, move.to, carried ? { ms: 140, high: 0 } : {});
        if (lost) { await tween(carried ? 1 : 260, () => {}); await tween(240, (t) => lost.scale.setScalar(Math.max(0.01, 1 - t))); board.remove(lost); }
        await go;
      }
      if (castle && current()) await slide(castle, rook[1], { high: 1 });
      if (move.promotion && men[move.to] === man) { // unless the move was taken back meanwhile
        const next = makeMan(move.color, move.promotion); stand(next, move.to); men[move.to] = lastMan = next; board.remove(man); board.add(next);
        sound.rise(); puff(next.position, 50, tone.spark, { spread: 0.4, high: 1.2, up: 1.4, out: 0.6, size: 0.14 }); await grow(next, 700);
      }
    });
  }
  /** Takes one move back */
  function unplay(move) {
    bout?.skip();
    const man = men[move.to]; if (!man) return Promise.resolve();
    delete men[move.to];
    let mover = man;
    if (move.promotion) { board.remove(man); mover = makeMan(move.color, "p"); stand(mover, move.to); board.add(mover); }
    men[move.from] = mover;
    const back = move.captured && put(takenOn(move), move.color === "w" ? "b" : "w", move.captured); if (back) back.scale.setScalar(0.01);
    const rook = rookPath(move), castle = rook && men[rook[1]];
    if (castle) { delete men[rook[1]]; men[rook[0]] = castle; }
    return chain(() => { mover.rotation.set(0, facing(mover), 0); return Promise.all([slide(mover, move.from), back && grow(back), castle && slide(castle, rook[0], { high: 1 })]); });
  }
  /** A short note over a square, such as "It guessed that". It waits for the piece to land. */
  function say(square, text, good) {
    chain(() => { // not returned, so nothing waits for the note
      const tag = document.createElement("span"); tag.className = "note-tag"; tag.textContent = text; tags.append(tag);
      if (good) puff(where(square), 26, tone.spark, { spread: 0.45, high: 0.2, up: 1, out: 0.5, size: 0.12 });
      sound.guess(good); const note = { tag, p: where(square), high: 1.4 }; notes.push(note);
      setTimeout(() => { tag.remove(); notes = notes.filter((n) => n !== note); }, 1900 / speed);
    });
  }
  /** The losing king falls */
  function finish(loser) {
    return chain(async () => {
      const king = Object.values(men).find((m) => m.userData.type === "k" && m.userData.color === loser); if (!king) return;
      const at = king.position.clone(), away = lastMan ? at.clone().sub(lastMan.position).setY(0).normalize() : V(1, 0, 0), full = !still && (mode === "auto" || mode === "full");
      if (still) { king.rotation.set(1.42, Math.atan2(away.x, away.z), 0); king.position.y = 0.3; return; }
      const hidden = full ? frame(at.clone().addScaledVector(away, -1.4), at.clone().addScaledVector(away, 0.4), [king, lastMan]) : [];
      if (full) cinema(true);
      try { await act(checkmate({ king, away, say: teller(), fx }), full, hidden); } finally { if (full) cinema(false); }
    });
  }

  // ---------- Mouse and touch ----------
  const ray = new THREE.Raycaster(), ground = new THREE.Plane(UP, 0), spot = V(0, 0, 0);
  let held = null, isTarget = () => false;
  function aimAt(e) {
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
    const p = ray.ray.intersectPlane(ground, spot) && board.worldToLocal(spot.clone()), col = p && Math.floor(p.x + 4), row = p && Math.floor(p.z + 4);
    return { p, square: p && col >= 0 && col < 8 && row >= 0 && row < 8 ? "abcdefgh"[col] + (8 - row) : null };
  }
  function pick(e) { // a tall piece can hide what stands behind it, so prefer whatever has a move to make
    const { square } = aimAt(e);
    if (square && isTarget(square)) return square;
    const first = ray.intersectObjects(Object.values(men), true)[0], front = first && Object.keys(men).find((s) => men[s] === first.object.parent);
    return front && (press(front) || isTarget(front) || !square || !press(square)) ? front : square;
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (e.button || held || !e.isPrimary) return;
    if (bout) return bout.skip();
    const square = pick(e);
    held = { square, x: e.clientX, y: e.clientY, man: square && press(square) ? men[square] : null, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!e.isPrimary) return;
    const b = canvas.getBoundingClientRect(); if (e.pointerType === "mouse") look.set(((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1);
    if (!held) { const s = !bout && pick(e); canvas.style.cursor = s && (press(s) || isTarget(s)) ? "pointer" : "default"; return; }
    if (!held.man) return;
    if (!held.moved) { if (Math.hypot(e.clientX - held.x, e.clientY - held.y) < 6) return; held.moved = true; tap(held.square, true); canvas.style.cursor = "grabbing"; }
    const { p } = aimAt(e); if (p) held.man.position.set(clamp(p.x, -4.4, 4.4), 0.35, clamp(p.z, -4.4, 4.4));
  });
  const letGo = (e, cancelled) => {
    const h = held; held = null; if (!h) return;
    if (!h.moved) { if (!cancelled) tap(h.square); return; }
    const to = cancelled ? null : aimAt(e).square;
    if (!to || !drop(h.square, to)) slide(h.man, h.square, { ms: 260, high: 0 });
  };
  canvas.addEventListener("pointerup", (e) => e.isPrimary && letGo(e));
  canvas.addEventListener("pointercancel", (e) => e.isPrimary && letGo(e, true));

  // ---------- Camera ----------
  const look = new THREE.Vector2(), sway = new THREE.Vector2(), v = V(0, 0, 0), home = V(0, 0, 0), homeAim = V(0, 0, 0);
  let far = 14, tilt = 0.6, W = 1, H = 1, tall = false, shift = 0, fov = 42, intro = still ? 0 : 1;
  const stay = (extra = 0, turn = 0, away = 1) => { const a = tilt + extra; home.set(Math.sin(turn) * Math.cos(a), Math.sin(a), Math.cos(turn) * Math.cos(a)).multiplyScalar(far * away).add(homeAim); };
  const aimCamera = () => { stay(); camera.position.copy(home); camera.lookAt(homeAim); camera.updateMatrixWorld(); };
  /** Fits the board, and the score sheet when it stands beside it, above the controls */
  function resize() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (!W || !H) return;
    const { bottom } = room(), free = 1 - bottom / H; easel.visible = !sheet.offsetWidth; // the page shows the sheet itself on a phone
    renderer.setPixelRatio(sharp); renderer.setSize(W, H, false); tall = W / H < 1.15;
    tilt = tall ? 0.88 : H < 500 ? 0.86 : 0.72; fov = tall ? 36 : 40; homeAim.set(easel.visible ? -1.75 : 0, 0, 0); camera.aspect = W / H; camera.fov = fov; camera.clearViewOffset(); camera.updateProjectionMatrix();
    const corners = [[4.7, 0, 4.7], [-4.7, -0.5, 4.7], [4.7, -0.5, 4.7], [-4.2, 1.4, -4], [4.2, 1.4, -4], ...(easel.visible ? [[-8.7, 0, 2.8], [-8.4, 3.2, 0.2]] : [])];
    let lo = 6, hi = 60, low = 0;
    for (let i = 0; i < 22; i++) {
      far = (lo + hi) / 2; aimCamera(); let wide = 0, top = -9; low = 9;
      for (const c of corners) { v.set(...c).project(camera); wide = Math.max(wide, Math.abs(v.x)); top = Math.max(top, v.y); low = Math.min(low, v.y); }
      if (wide > 0.96 || top - low > free * (tall || H < 500 ? 1.62 : 1.54)) lo = far; else hi = far;
    }
    shift = ((low + 1) / 2) * H - bottom; scaleOf.value = (H * sharp) / (2 * Math.tan((fov * Math.PI) / 360)); // how far to slide the picture down
  }
  new ResizeObserver(resize).observe(canvas);
  function lay(items) { // tags that would overlap are stacked
    const used = [], wide = small ? 72 : 96, high = small ? 24 : 32;
    for (const g of items) {
      v.copy(g.p); v.y += g.high + 0.32; board.localToWorld(v).project(camera);
      const x = clamp(((v.x + 1) / 2) * W, 50, W - 50), own = ((1 - v.y) / 2) * H; let y = Math.max(20, own);
      while (used.some(([a, b]) => Math.abs(a - x) < wide && Math.abs(b - y) < high)) y -= high + 1;
      used.push([x, y]); g.tag.style.setProperty("--stem", `${Math.max(0, own - y)}px`); g.tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
    }
  }

  let before = clock(), slow = 0, dead = false;
  function draw(now) {
    if (dead) return;
    requestAnimationFrame(draw); if (document.hidden) { before = now; return; }
    const gap = Math.min(100, now - before), dt = (gap / 1000) * speed; before = now; if (!still) time.value += dt;
    slow = slow * 0.96 + gap * 0.04; if (slow > 30 && sharp > 0.8 && now > 6000) { sharp *= 0.8; slow = 16; resize(); } // on a slow computer, draw fewer pixels
    const running = tweens; tweens = [];
    for (const t of running) { if (t.over) continue; const k = clamp((now - t.start) / t.length); if (k >= 1) { t.end(); continue; } if (now >= t.start) t.f(k); if (!t.over) tweens.push(t); }
    const slowed = dt * rate; tumble(slowed); driftSpecks(slowed);

    // The sky darkens while pieces fight
    shot.weight = clamp(shot.weight + Math.sign(shot.want - shot.weight) * Math.min(Math.abs(shot.want - shot.weight), dt / (shot.want ? 0.75 : 0.7))); mood += (shot.want - mood) * Math.min(1, dt * 3.5);
    for (const c in tint) tint[c].value.lerpColors(day[c], dusk[c], mood);
    scene.fog.color.copy(tint.fog.value); hill.colour(); sun.color.copy(tint.light.value); sun.intensity = mix(DAY.power, DUSK.power, mood); fill.intensity = mix(DAY.fill, DUSK.fill, mood);
    light *= Math.exp(-dt * 5); flash.intensity = light * 46; ringAge += slowed;
    ring.visible = ringAge < 0.7; if (ring.visible) { ring.scale.setScalar(0.3 + easeOut(clamp(ringAge / 0.7)) * 2.4 * ring.userData.size); ringMat.opacity = 0.85 * (1 - clamp(ringAge / 0.7)); }
    hill.move(time.value); if (!still && easel.visible) flutter(time.value);

    if (intro > 0) intro = Math.max(0, intro - dt / 2.8);
    const e = ease(intro), w = ease(shot.weight); sway.lerp(look, Math.min(1, dt * 2.5)); if (still) sway.set(0, 0);
    stay(-e * 0.42 - sway.y * 0.02, e * 0.7 - sway.x * 0.05 + (still ? 0 : Math.sin(time.value * 0.2) * 0.008), 1 + e * 0.55);
    if (shot.want) { shot.aim.lerp(shot.at, Math.min(1, dt * 7)); v.copy(shot.pos).sub(shot.aim).setY(0); shot.pos.addScaledVector(v.cross(UP).normalize(), dt * 0.32 * shot.spin); }
    camera.position.lerpVectors(home, shot.pos, w); camera.fov = mix(fov, 44, w); shake *= Math.exp(-dt * 5.5);
    camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; v.lerpVectors(homeAim, shot.aim, w); camera.lookAt(v);
    camera.setViewOffset(W, H, 0, -shift * (1 - w), W, H); camera.updateMatrixWorld();
    ghosts.forEach((g, n) => { if (!still) g.o.children[0].position.y = Math.sin(time.value * 2 + n * 2) * 0.03 + 0.03; });
    lay([...ghosts.map((g) => ({ tag: g.tag, p: g.o.position, high: g.high })), ...notes]);
    renderer.render(scene, camera);
  }
  canvas.addEventListener("webglcontextlost", () => { dead = true; bout?.skip(); sound.hush(false); canvas.dispatchEvent(new Event("gone")); });
  resize(); aimCamera(); requestAnimationFrame(draw);

  return {
    reset, repair, play, unplay, mark, imagine, clearGhosts, say, finish, resize, paper,
    battles: (m) => (mode = m), skip: () => bout?.skip(), fighting: () => !!bout,
    wait: (ms) => new Promise((done) => setTimeout(done, ms / speed)), // real time, so ideas can be read with reduced motion too
    focus: (square) => { focus.visible = !!square; if (square) focus.position.copy(where(square)).setY(0.02); },
    targets: (f) => (isTarget = f),
    // For the checks in tests/
    count: () => board.children.filter((o) => o.userData.type).length,
    fallen: () => Object.values(men).filter((m) => m.rotation.x || m.rotation.z).length,
    layout: () => Object.entries(men).map(([s, m]) => s + m.userData.color + m.userData.type).sort().join(),
    spotOf: (square) => { v.copy(where(square)); board.localToWorld(v).project(camera); const b = canvas.getBoundingClientRect(); return [b.left + ((v.x + 1) / 2) * W, b.top + ((1 - v.y) / 2) * H]; },
  };
}
