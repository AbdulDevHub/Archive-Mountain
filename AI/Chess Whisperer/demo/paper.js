import { HORSE, LINES } from "./pieces.js";

// The score sheet: the model sketches its ideas on it in pencil, and the moves are written below.
// It is a plain canvas, so the hill can wear it as a texture and a phone can show it under the board.
const W = 720, H = 940, INK = "#3d3a44", RED = "#c8432f", TOP = 118, ROW = 150;

export function createPaper(canvas) {
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext("2d"), grain = document.createElement("canvas"); grain.width = W; grain.height = H;
  let ideas = [], moves = [], title = "What It Might Play", picked = null, circle = 0, tell = () => {};
  { // old paper: fibres, stains and two folds
    const g = grain.getContext("2d"); g.fillStyle = "#f7ecd3"; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(140,105,60,${Math.random() * 0.1})`; g.beginPath(); const a = Math.random() * W, b = Math.random() * H; g.moveTo(a, b); g.lineTo(a + Math.random() * 26 - 13, b + Math.random() * 8 - 4); g.stroke(); }
    for (const [a, b, r] of [[0, 0, 300], [W, H, 380], [W, 60, 180], [40, H, 240]]) { const s = g.createRadialGradient(a, b, 0, a, b, r); s.addColorStop(0, "rgba(176,122,62,.3)"); s.addColorStop(1, "rgba(176,122,62,0)"); g.fillStyle = s; g.fillRect(0, 0, W, H); }
    g.fillStyle = "rgba(120,85,45,.13)"; g.fillRect(0, H / 2, W, 3); g.fillRect(W / 2, 0, 3, H); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(0, H / 2 + 3, W, 2); g.fillRect(W / 2 + 3, 0, 2, H);
  }
  /** Draws a line of points as far as `t`, twice and slightly off, the way a pencil goes over itself */
  function pencil(points, t, { width = 4.5, color = INK } = {}) {
    let long = 0; for (let i = 1; i < points.length; i++) long += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    x.strokeStyle = color; x.lineWidth = width; x.lineJoin = x.lineCap = "round"; x.setLineDash([Math.max(0.01, long * t), long * 2]);
    for (const [a, o] of [[0, 0.85], [2.2, 0.4]]) { x.globalAlpha = o; x.beginPath(); points.forEach(([p, q], i) => x.lineTo(p + Math.sin(i * 2.3) * a, q + Math.cos(i * 1.7) * a)); x.stroke(); }
    x.setLineDash([]); x.globalAlpha = 1;
  }
  function figure(type, cx, foot, size, t) {
    const k = size / 1.16, at = ([a, b]) => [cx + a * k, foot - b * k], side = LINES[type].slice(1), horse = type === "n";
    const shape = horse ? [...HORSE, HORSE[0]].map(([a, b]) => at([a, b + 0.24])) : [...side.map(at), ...side.map(([a, b]) => at([-a, b])).reverse(), at(side[0])];
    pencil(shape, Math.min(1, t * 1.5)); if (horse) pencil([...side.map(at), ...side.map(([a, b]) => at([-a, b])).reverse(), at(side[0])], Math.min(1, t * 1.5));
    const shade = Math.max(0, t * 3 - 2); if (!shade) return;
    x.save(); x.beginPath(); shape.forEach((p) => x.lineTo(...p)); x.clip(); for (let i = 0; i < 9 * shade; i++) { const a = cx + size * (0.02 + i * 0.05); pencil([[a + 30, foot - size], [a - 24, foot]], 1, { width: 2.5 }); } x.restore();
  }
  const text = (words, a, b, size, color = INK) => { x.fillStyle = color; x.font = `700 ${size}px Caveat, cursive`; x.fillText(words, a, b); };
  function draw() {
    x.drawImage(grain, 0, 0); text(title, 46, 84, title.length > 20 ? 56 : 66);
    if (!ideas.length) text("Its ideas show up here.", 48, 190, 48, "#6d6672");
    ideas.forEach(({ move, probability, t }, i) => {
      const y = TOP + i * ROW, late = Math.max(0, t * 2 - 1); if (!t) return;
      figure(move.promotion ?? move.piece, 104, y + 132, 122, t); x.globalAlpha = Math.min(1, late * 3); text(move.san, 196, y + 88, 74); text(`${Math.max(1, Math.round(probability * 100))}%`, 566, y + 88, 66); x.globalAlpha = 1;
      const zig = Array.from({ length: 34 }, (_, n) => [200 + (n / 33) * 440 * probability, y + 118 + (n % 2 ? 9 : -9)]); pencil(zig, late, { width: 5 });
      if (picked && picked !== move.lan) pencil([[190, y + 74], [630, y + 58]], circle, { width: 5 });
      if (picked === move.lan) pencil(Array.from({ length: 40 }, (_, n) => { const a = (n / 37) * Math.PI * 2 - 2.4; return [270 + Math.cos(a) * (104 + n * 0.3), y + 66 + Math.sin(a) * (46 + n * 0.2)]; }), circle, { width: 6, color: RED });
    });
    const y = 624; pencil([[44, y - 42], [360, y - 38], [676, y - 43]], 1, { width: 3 }); text("Moves", 46, y + 20, 54);
    const rows = []; for (let i = 0; i < moves.length; i += 2) rows.push([i / 2 + 1, moves[i], moves[i + 1] ?? ""]);
    if (!rows.length) text("No moves yet.", 60, y + 86, 46, "#6d6672");
    const first = Math.max(0, Math.ceil(rows.length / 4) - 2) * 4; // two columns of four; older rows scroll away a column at a time
    rows.slice(first).forEach(([n, a, b], i) => { const left = i < 4 ? 44 : 386, down = y + 82 + (i % 4) * 58; text(`${n}.`, left, down, 40, "#6d6672"); text(a, left + 58, down, 44); text(b, left + 188, down, 44); });
    tell();
  }
  document.fonts?.load("700 40px Caveat").then(draw, () => {});
  return {
    changed: (f) => { tell = f; draw(); },
    clear: () => { ideas = []; picked = null; title = "What It Might Play"; draw(); },
    write: (list) => { if (list.join() !== moves.join()) { moves = list; draw(); } },
    /** Sketches the ideas one after another. `mine` means they are hints for you. */
    think(list, mine, tween) {
      const now = (ideas = list.map((r) => ({ ...r, t: 0 })));
      title = mine ? "What It Would Play As You" : "What It Might Play"; picked = null; circle = 0; draw();
      return Promise.all(now.map((r, i) => tween(620, (t) => { r.t = t; if (ideas === now) draw(); }, i * 260)));
    },
    choose(move) { if (!ideas.some((r) => r.move.lan === move.lan)) return; picked = move.lan; const now = ideas; const t0 = performance.now(); (function go() { circle = Math.min(1, (performance.now() - t0) / 420); draw(); if (circle < 1 && ideas === now) setTimeout(go, 24); })(); },
    spot: (i) => [104 / W, (TOP + i * ROW + 70) / H],
  };
}
