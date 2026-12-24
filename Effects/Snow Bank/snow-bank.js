// snow-bank.js: a bank of snow along the bottom of a page, with a snowman on it.
// Move the pointer through the snow to push it out of the way. Click the snowman and he throws a snowball.
function createSnowBank(opts) {
  const host = opts.host;              // positioned element (overflow: hidden); the bank lies along its bottom
  const o = Object.assign({
    flakes: 70,         // flakes in the air at once
    depth: 30,          // how deep the bank settles back to, in px
    maxDepth: 64,       // the tallest a pushed-up ridge can get, in px
    plow: 18,           // radius of what the pointer pushes, in px
    inset: 14,          // gap between the bank's rounded ends and the sides
    snowmanAt: 0.92,    // where the snowman stands, 0 to 1 along the bank (null for no snowman)
    scale: 1.15,        // the snowman's size
    snow: '#F3F2ED',
    shade: '#D9D8D1',
    low: '#E6E5DF',     // the foot of the bank
    speck: 'rgba(120, 118, 110, 0.18)',
    scarf: '#E07A55',
    scarfDark: '#C4603E',
    nose: '#F09A4A',
    coal: '#2A2A28',
    stick: '#6B5544',
    shadow: 'rgba(0, 0, 0, 0.35)',
    label: 'Make the snowman throw a snowball'
  }, opts);

  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COL = 3;      // width of one column of snow
  const TAU = Math.PI * 2;
  const G = 1400;     // gravity for snowballs and crumbs, px/s²

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '3'
  });
  // The strip along the bottom that the pointer pushes through
  const zone = document.createElement('div');
  zone.setAttribute('aria-hidden', 'true');
  Object.assign(zone.style, {
    position: 'absolute', left: '0', right: '0', bottom: '0', height: (o.maxDepth + 36) + 'px',
    touchAction: 'none', zIndex: '4', pointerEvents: 'auto'
  });
  // A real button over the snowman, so a keyboard can make him throw too
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'snow-bank__snowman';
  button.setAttribute('aria-label', o.label);
  Object.assign(button.style, {
    position: 'absolute', left: '0', top: '0', padding: '0', border: '0', borderRadius: '40%',
    background: 'transparent', cursor: 'pointer', zIndex: '5', pointerEvents: 'auto'
  });
  host.append(canvas, zone);
  if (o.snowmanAt != null) host.append(button);

  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, x0 = 0, x1 = 0, base = 0, clock = 0, raf = 0, last = 0;
  let depth = [], view = [], flakes = [], crumbs = [], balls = [], specks = [], glints = [];
  let prev = null, thrown = 0;
  const man = { x: 0, y: 0, lean: 0, hop: 0, t: -1, queue: 0, look: 0 };

  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const colAt = (x) => Math.floor((x - x0) / COL);
  const surface = (x) => {
    const i = colAt(x);
    return i >= 0 && i < view.length ? base - view[i] : Infinity;
  };
  const S = () => o.scale * (W < 520 ? 0.8 : 1);

  function measure() {
    const r = host.getBoundingClientRect();
    if (r.width === W && r.height === H) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    x0 = o.inset;
    x1 = Math.max(x0 + 60, W - o.inset);
    base = H - 2;
    const n = Math.max(10, Math.ceil((x1 - x0) / COL));
    if (n !== depth.length) depth = resample(depth, n);
    smooth();
  }

  function resample(a, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      out.push(a.length ? a[Math.floor(t * a.length)]
        : o.depth + 4 * Math.sin(t * 9 + 0.6) + 3 * Math.sin(t * 23 + 2) + 2 * Math.sin(t * 41));
    }
    return out;
  }

  // Columns the snowman stands on: pushing and settling leave them alone
  function underMan(i) {
    if (o.snowmanAt == null) return false;
    const c = colAt(man.x);
    return Math.abs(i - c) * COL < 26 * S();
  }

  // Steep snow slides sideways; snow at the ends spills off.
  function settle(rate) {
    const n = depth.length;
    for (let i = -1; i < n; i++) {
      const a = i < 0 ? 0 : depth[i];
      const b = i + 1 < n ? depth[i + 1] : 0;
      const d = a - b;
      const slope = i < 4 || i > n - 6 ? 9 : 3.2;
      if (Math.abs(d) > slope) {
        const m = (Math.abs(d) - slope) * rate * Math.sign(d);
        if (i >= 0 && !underMan(i)) depth[i] -= m;
        if (i + 1 < n && !underMan(i + 1)) depth[i + 1] += m;
      }
    }
    for (let i = 0; i < n; i++) depth[i] = clamp(depth[i], 0, o.maxDepth);
  }

  // A blurred copy of the bank, so the surface reads as soft snow
  function smooth() {
    const n = depth.length;
    view = new Array(n);
    for (let i = 0; i < n; i++) {
      let sum = 0, wt = 0;
      for (let k = -4; k <= 4; k++) {
        const j = i + k;
        const w = 5 - Math.abs(k);
        sum += (j >= 0 && j < n ? depth[j] : depth[clamp(j, 0, n - 1)] * 0.6) * w;
        wt += w;
      }
      view[i] = sum / wt;
    }
  }

  function deposit(x, amount, spread) {
    const c = colAt(x);
    const s = spread || 6;
    for (let k = -s * 2; k <= s * 2; k++) {
      const i = c + k;
      if (i >= 0 && i < depth.length && !underMan(i)) depth[i] += amount * Math.exp(-k * k / (s * s)) / (s * 1.77);
    }
  }

  // The pointer is a round plough: snow above its bottom edge is pushed ahead of it
  function plough(x, y, dx) {
    const R = o.plow;
    let moved = 0;
    for (let i = colAt(x - R); i <= colAt(x + R); i++) {
      if (i < 0 || i >= depth.length || underMan(i)) continue;
      const cx = x0 + i * COL + COL / 2;
      const off = cx - x;
      if (Math.abs(off) >= R) continue;
      const floor = base - (y + Math.sqrt(R * R - off * off));
      if (depth[i] > floor) {
        const take = depth[i] - Math.max(0, floor);
        depth[i] -= take;
        moved += take;
      }
    }
    if (moved < 0.05) return;
    const dir = Math.abs(dx) > 0.4 ? Math.sign(dx) : 0;
    if (dir) {
      deposit(x + dir * (R + 7), moved * 0.92, 3);
    } else {                                  // straight down: it piles up on both sides
      deposit(x - R - 5, moved * 0.46, 3);
      deposit(x + R + 5, moved * 0.46, 3);
    }
    if (moved > 1.2 && Math.random() < 0.6) {
      const sx = x + (dir || (Math.random() < 0.5 ? -1 : 1)) * R * 0.8;
      for (let k = 0; k < 2; k++) crumb(sx, Math.min(surface(sx), y + R * 0.4), (dir || 0) * 160 + dx * 4, -120 - Math.random() * 120);
    }
  }

  function newFlake(top) {
    const z = Math.random();                 // 0 = far away, 1 = close
    return {
      x: Math.random() * W, y: top ? -10 - Math.random() * 40 : Math.random() * H,
      z: z, r: 0.6 + z * 1.5, v: 14 + z * 30, sway: 5 + z * 10,
      a: Math.random() * TAU, o: 0.2 + z * 0.55
    };
  }

  function crumb(x, y, vx, vy) {
    if (still.matches || crumbs.length > 220) return;
    crumbs.push({
      x: x, y: y, vx: vx + (Math.random() - 0.5) * 70, vy: vy - Math.random() * 60,
      r: 0.8 + Math.random() * 1.7, life: 0.6 + Math.random() * 0.7
    });
  }

  function splat(x, y, r) {
    deposit(x, r * 1.6, 4);
    for (let k = 0; k < 16; k++) crumb(x, y, (Math.random() - 0.5) * 340, -80 - Math.random() * 260);
  }

  // ---------- The snowman ----------
  const hand = () => {                           // where the throwing (left) arm ends
    const s = S();
    const a = armAngle();
    const sx = man.x - 17 * s, sy = man.y - 30 * s;
    return [sx + Math.cos(a) * 24 * s, sy + Math.sin(a) * 24 * s, a];
  };

  // Rest, wind up over the head, swing forward and let go, follow through, rest
  const REST = Math.PI * 0.82, WIND = Math.PI * 1.5, LET_GO = Math.PI * 1.15, THROUGH = Math.PI * 0.9;
  const THROW = 0.62;   // seconds
  function armAngle() {
    const t = man.t;
    if (t < 0) return REST + Math.sin(clock * 1.3) * 0.05;
    const k = (a, b, f) => a + (b - a) * (f < 0.5 ? 2 * f * f : 1 - 2 * (1 - f) * (1 - f));
    if (t < 0.26) return k(REST, WIND, t / 0.26);
    if (t < 0.36) return k(WIND, LET_GO, (t - 0.26) / 0.1);
    if (t < 0.44) return k(LET_GO, THROUGH, (t - 0.36) / 0.08);
    return k(THROUGH, REST, Math.min(1, (t - 0.44) / (THROW - 0.44)));
  }

  function target() {
    const far = x0 + (x1 - x0) * 0.06;
    const near = Math.max(far + 20, man.x - 110 * S());
    return far + Math.random() * (near - far);
  }

  function launch() {
    const [sx, sy] = hand();
    const tx = target();
    const r = (6 + Math.random() * 2.5) * S();
    const ty = surface(tx) - r * 0.5;
    if (still.matches || ty === Infinity) {     // no flight: it lands at once
      if (ty !== Infinity) splat(tx, ty, r);
      return;
    }
    const apex = Math.max(r + 8, Math.min(sy, ty) - clamp(Math.abs(sx - tx) * 0.32, 50, H * 0.7));
    const up = Math.sqrt(2 * (sy - apex) / G);
    const down = Math.sqrt(2 * (ty - apex) / G);
    balls.push({ x: sx, y: sy, vx: (tx - sx) / (up + down), vy: -G * up, r: r, spin: 0 });
    for (let k = 0; k < 5; k++) crumb(sx, sy, -60, -20);   // a puff as it leaves his hand
  }

  function throwSnowball() {
    if (o.snowmanAt == null) return;
    thrown++;
    if (still.matches) return launch();
    if (man.t < 0) man.t = 0;
    else man.queue = Math.min(man.queue + 1, 3);   // quick clicks: he throws again straight after
  }

  function step(dt) {
    clock += dt;
    if (!still.matches) {
      for (const f of flakes) {
        f.y += f.v * dt;
        f.a += dt * (0.6 + f.z * 0.6);
        f.x += Math.sin(f.a) * f.sway * dt;
        if (f.z > 0.3 && f.x > x0 && f.x < x1 && f.y >= surface(f.x)) {
          const i = colAt(f.x);
          // Snow fills dips back in, but doesn't keep growing the bank
          if (depth[i] < o.depth + 6) deposit(f.x, 2.2 * (0.5 + f.z), 4);
          Object.assign(f, newFlake(true));
          continue;
        }
        if (f.y > H + 10) Object.assign(f, newFlake(true));
      }
      for (const c of crumbs) {
        c.vy += G * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.life -= dt;
        if (c.vy > 0 && c.x > x0 && c.x < x1 && c.y >= surface(c.x)) {
          deposit(c.x, 0.35, 2);
          c.life = 0;
        }
      }
      crumbs = crumbs.filter((c) => c.life > 0 && c.y < H + 10);
      for (const b of balls) {
        b.vy += G * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.spin += (b.vx * dt) / b.r;
        if (b.vy > 0 && b.y >= surface(b.x) - b.r * 0.5) {
          splat(b.x, b.y, b.r);
          b.done = true;
        }
      }
      balls = balls.filter((b) => !b.done && b.y < H + 40 && b.x > -40);

      if (man.t >= 0) {
        const before = man.t;
        man.t += dt;
        if (before < 0.36 && man.t >= 0.36) launch();
        if (man.t >= THROW) man.t = man.queue-- > 0 ? 0.12 : -1;
        if (man.queue < 0) man.queue = 0;
      }
      const leaning = man.t >= 0 && man.t < 0.44 ? (man.t < 0.26 ? 0.07 : -0.1) : 0;
      man.lean += (leaning - man.lean) * ease(12, dt);
      settle(0.14);
    }
    smooth();
    if (o.snowmanAt != null) {
      man.x = clamp(x0 + (x1 - x0) * o.snowmanAt, x0 + 34 * S(), x1 - 34 * S());
      man.y = base - o.depth * 0.7;              // he stands a little way into the snow
    }
  }

  function placeButton() {
    if (o.snowmanAt == null) return;
    const s = S();
    Object.assign(button.style, {
      left: (man.x - 28 * s) + 'px', top: (man.y - 70 * s) + 'px', width: (56 * s) + 'px', height: (74 * s) + 'px'
    });
  }

  // ---------- Pointer ----------
  function pos(e) {
    const r = host.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  function onMove(e) {
    // A mouse pushes as it passes; a finger or pen pushes while it is down
    if (e.pointerType !== 'mouse' && !e.buttons) return;
    const [x, y] = pos(e);
    if (!prev) prev = [x, y];
    const dx = x - prev[0], dy = y - prev[1];
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 3));
    for (let s = 1; s <= steps; s++) plough(prev[0] + (dx * s) / steps, prev[1] + (dy * s) / steps, dx);
    prev = [x, y];
  }

  function onDown(e) {
    prev = pos(e);
    if (e.pointerType !== 'mouse') zone.setPointerCapture(e.pointerId);
    onMove(e);
  }

  const onLeave = () => (prev = null);
  const onClick = () => throwSnowball();

  // ---------- Drawing ----------
  function bankPath() {
    const n = view.length;
    ctx.beginPath();
    ctx.moveTo(x0, base);
    let px = x0 + COL * 2, py = base - view[2];
    ctx.quadraticCurveTo(x0, py, px, py);          // rounded left end
    for (let i = 3; i < n - 2; i++) {
      const x = x0 + i * COL + COL / 2, y = base - view[i];
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      px = x;
      py = y;
    }
    ctx.quadraticCurveTo(x1, py, x1, base);        // rounded right end
    ctx.closePath();
  }

  function snowFill() {
    const g = ctx.createLinearGradient(0, base - o.maxDepth, 0, base);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.5, o.snow);
    g.addColorStop(1, o.low);
    return g;
  }

  function drawBank() {
    const g = snowFill();
    ctx.save();
    ctx.shadowColor = o.shadow;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = -2;
    bankPath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    ctx.save();
    bankPath();
    ctx.clip();
    ctx.fillStyle = o.speck;                       // grain, so it reads as packed snow
    for (const p of specks) {
      const i = Math.floor(p.t * view.length);
      const y = base - view[i] * p.h;
      ctx.fillRect(x0 + i * COL, y, p.r, p.r);
    }
    const s = ctx.createLinearGradient(0, base - 9, 0, base);
    s.addColorStop(0, o.shade + '00');
    s.addColorStop(1, o.shade);
    ctx.fillStyle = s;
    ctx.fillRect(x0, base - 9, x1 - x0, 9);
    if (!still.matches) {
      ctx.fillStyle = '#FFFFFF';
      for (const gl of glints) {
        const i = Math.floor(gl.t * view.length);
        const a = Math.pow(Math.max(0, Math.sin(clock * gl.s + gl.p)), 12);
        if (a < 0.02 || view[i] < 5) continue;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(x0 + i * COL, base - view[i] + 2.5, 1.1, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function ball(x, y, r, light) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.5, o.snow);
    g.addColorStop(1, light ? o.low : o.shade);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }

  function drawSnowman() {
    const s = S();
    const bob = man.t >= 0 ? 0 : Math.sin(clock * 1.6) * 0.6;
    ctx.save();
    ctx.translate(man.x, man.y);
    ctx.rotate(man.lean);
    ctx.translate(-man.x, -man.y);

    const cx = man.x, by = man.y;
    const body = 22 * s, head = 14 * s;
    const bodyY = by - body * 0.85, headY = bodyY - body - head * 0.7 + bob;

    // Stick arms: the right one rests, the left one throws
    ctx.strokeStyle = o.stick;
    ctx.lineCap = 'round';
    ctx.lineWidth = 2.2 * s;
    const rs = [cx + 17 * s, by - 30 * s];
    const ra = -Math.PI * 0.22 + Math.sin(clock * 1.1) * 0.06;
    const re = [rs[0] + Math.cos(ra) * 22 * s, rs[1] + Math.sin(ra) * 22 * s];
    ctx.beginPath();
    ctx.moveTo(rs[0], rs[1]);
    ctx.lineTo(re[0], re[1]);
    ctx.moveTo(re[0] - Math.cos(ra) * 6 * s, re[1] - Math.sin(ra) * 6 * s);
    ctx.lineTo(re[0] - Math.cos(ra) * 6 * s + 4 * s, re[1] - Math.sin(ra) * 6 * s - 5 * s);
    ctx.stroke();

    const [hx, hy, la] = hand();
    ctx.beginPath();
    ctx.moveTo(cx - 17 * s, by - 30 * s);
    ctx.lineTo(hx, hy);
    const tw = [hx - Math.cos(la) * 6 * s, hy - Math.sin(la) * 6 * s];
    ctx.moveTo(tw[0], tw[1]);
    ctx.lineTo(tw[0] + Math.cos(la - 0.9) * 5 * s, tw[1] + Math.sin(la - 0.9) * 5 * s);
    ctx.stroke();

    ball(cx, bodyY, body, true);
    ball(cx, headY, head, false);

    // Coal buttons, eyes and a carrot nose that points the way he looks
    ctx.fillStyle = o.coal;
    for (const k of [0.15, 0.5]) {
      ctx.beginPath();
      ctx.arc(cx - 1 * s, bodyY - body * 0.45 + k * body, 1.6 * s, 0, TAU);
      ctx.fill();
    }
    const look = man.t >= 0 && man.t < 0.5 ? -1.6 * s : 0;
    ctx.beginPath();
    ctx.arc(cx - 4.5 * s + look, headY - 3 * s, 1.7 * s, 0, TAU);
    ctx.arc(cx + 4 * s + look, headY - 3 * s, 1.7 * s, 0, TAU);
    ctx.fill();
    ctx.fillStyle = o.nose;
    ctx.beginPath();
    ctx.moveTo(cx + look, headY + 0.5 * s);
    ctx.lineTo(cx - 10 * s + look * 1.5, headY + 3 * s);
    ctx.lineTo(cx + look, headY + 4 * s);
    ctx.closePath();
    ctx.fill();

    // Scarf: a band round the neck and a tail that sways
    const ny = headY + head * 0.82;
    ctx.fillStyle = o.scarf;
    ctx.beginPath();
    ctx.ellipse(cx, ny, head * 1.02, 4 * s, 0, 0, TAU);
    ctx.fill();
    const sway = still.matches ? 0 : Math.sin(clock * 2.3) * 1.5 * s + man.lean * 30 * s;
    ctx.fillStyle = o.scarfDark;
    ctx.beginPath();
    ctx.moveTo(cx + 3 * s, ny);
    ctx.lineTo(cx + 10 * s, ny);
    ctx.quadraticCurveTo(cx + 11 * s + sway * 0.5, ny + 10 * s, cx + 10 * s + sway, ny + 20 * s);
    ctx.lineTo(cx + 4 * s + sway, ny + 19 * s);
    ctx.quadraticCurveTo(cx + 5 * s + sway * 0.5, ny + 9 * s, cx + 3 * s, ny);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';    // two stripes on the tail
    ctx.fillRect(cx + 4.5 * s + sway * 0.8, ny + 13 * s, 5.5 * s, 1.6 * s);
    ctx.fillRect(cx + 4.2 * s + sway * 0.9, ny + 16.5 * s, 5.5 * s, 1.6 * s);

    // The snowball in his hand while he winds up
    if (man.t >= 0 && man.t < 0.36) ball(hx, hy - 3 * s, 6.5 * s, false);
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = o.snow;
    for (const f of flakes) {
      ctx.globalAlpha = f.o;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (o.snowmanAt != null) drawSnowman();   // first, so the bank covers his base and he stands in it
    drawBank();

    for (const b of balls) {
      ball(b.x, b.y, b.r, false);
      ctx.fillStyle = 'rgba(150, 148, 140, 0.25)';    // a fleck that turns as it spins
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(b.spin) * b.r * 0.5, b.y + Math.sin(b.spin) * b.r * 0.5, b.r * 0.18, 0, TAU);
      ctx.fill();
    }

    ctx.fillStyle = o.snow;
    for (const c of crumbs) {
      ctx.globalAlpha = clamp(c.life * 2, 0, 1);
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    measure();
    step(dt);
    placeButton();
    draw();
    raf = requestAnimationFrame(frame);
  }

  measure();
  for (let i = 0; i < o.flakes; i++) flakes.push(newFlake(false));
  for (let i = 0; i < 260; i++) specks.push({ t: Math.random(), h: Math.random(), r: Math.random() < 0.8 ? 1 : 1.5 });
  for (let i = 0; i < 9; i++) glints.push({ t: Math.random(), s: 0.7 + Math.random() * 0.8, p: Math.random() * TAU });
  step(0);
  placeButton();
  zone.addEventListener('pointerdown', onDown);
  zone.addEventListener('pointermove', onMove);
  zone.addEventListener('pointerleave', onLeave);
  zone.addEventListener('pointerup', onLeave);
  zone.addEventListener('pointercancel', onLeave);
  button.addEventListener('click', onClick);
  raf = requestAnimationFrame(frame);

  return {
    throwSnowball: throwSnowball,
    addSnow(px) {
      for (let i = 0; i < depth.length; i++) if (!underMan(i)) depth[i] = Math.min(o.maxDepth, depth[i] + px * (0.6 + Math.random() * 0.8));
    },
    get thrown() { return thrown; },
    pause() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    resume() {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    },
    destroy() {
      cancelAnimationFrame(raf);
      raf = 0;
      canvas.remove();
      zone.remove();
      button.remove();
    }
  };
}
