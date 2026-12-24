// snow-pile.js: snow falls and piles up on a card.
// Drag across the drift to roll a snowball; drop it over either end and it tumbles off.
function createSnowPile(opts) {
  const host = opts.host;            // positioned element the scene covers (overflow: hidden)
  const card = opts.card;            // element the snow settles on
  const zone = opts.zone || host;    // element that takes the drag (touch-action: none)
  const o = Object.assign({
    flakes: 110,      // flakes in the air at once
    fallRate: 6,      // snow added by each flake that lands
    maxDepth: 44,     // deepest the drift can get, in px
    maxBall: 32,      // largest snowball radius, in px
    snow: '#F3F2ED',
    shade: '#D9D8D1',
    low: '#E6E5DF',                  // the foot of the drift
    ballLow: '#DEDDD6',              // the snowball's dark side, and its edge
    ballEdge: '#C9C8C1',
    shadow: 'rgba(0, 0, 0, 0.35)'    // behind the drift
  }, opts);

  let canvas = opts.canvas;
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute', inset: '0', width: '100%', height: '100%',
      pointerEvents: 'none', zIndex: '3'
    });
    host.appendChild(canvas);
  }
  const ctx = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const COL = 4;      // width of one column of snow
  const OVER = 8;     // how far the drift hangs past the card
  const TAU = Math.PI * 2;
  let W = 0, H = 0, x0 = 0, x1 = 0, base = 0, clock = 0;
  let depth = [], view = [], flakes = [], balls = [], crumbs = [], glints = [];
  let held = null, raf = 0, last = 0;

  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function measure() {
    const r = host.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (r.width !== W || r.height !== H) {
      W = r.width;
      H = r.height;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    x0 = c.left - r.left - OVER;
    x1 = c.right - r.left + OVER;
    base = c.top - r.top + 6;
    const n = Math.max(6, Math.ceil((x1 - x0) / COL));
    if (n !== depth.length) depth = resample(depth, n);
  }

  function resample(a, n) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      out.push(a.length ? a[Math.floor(t * a.length)]
        : (still.matches ? 24 : 14) + 5 * Math.sin(t * 7) + 3 * Math.sin(t * 17 + 1));
    }
    return out;
  }

  const colAt = (x) => Math.floor((x - x0) / COL);
  const surface = (x) => {
    const i = colAt(x);
    return i >= 0 && i < depth.length ? base - (view[i] !== undefined ? view[i] : depth[i]) : Infinity;
  };
  const near = (q, x, y) => !q.falling && Math.hypot(x - q.x, y - q.y) < q.r + 10;
  const grow = (b, area) => {
    b.r = Math.min(o.maxBall, Math.sqrt(b.r * b.r + area / Math.PI));
  };

  // Steep snow slides sideways; snow at the ends spills off.
  function settle() {
    const n = depth.length;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = -1; i < n; i++) {
        const a = i < 0 ? 0 : depth[i];
        const b = i + 1 < n ? depth[i + 1] : 0;
        const d = a - b;
        const slope = i < 3 || i > n - 5 ? 7 : 2.2;   // steep, rounded ends
        if (Math.abs(d) > slope) {
          const m = (Math.abs(d) - slope) * 0.25 * Math.sign(d);
          if (i >= 0) depth[i] -= m;
          if (i + 1 < n) depth[i + 1] += m;
        }
      }
    }
    for (let i = 0; i < n; i++) depth[i] = clamp(depth[i], 0, o.maxDepth);
  }

  // A blurred copy of the drift, so the surface reads as soft snow.
  function smooth() {
    const n = depth.length;
    view = new Array(n);
    for (let i = 0; i < n; i++) {
      let sum = 0, wt = 0;
      for (let k = -5; k <= 5; k++) {
        const j = i + k;
        const w = 6 - Math.abs(k);
        sum += (j >= 0 && j < n ? depth[j] : 0) * w;
        wt += w;
      }
      view[i] = sum / wt;
    }
  }

  function deposit(x, amount) {
    const c = colAt(x);
    for (let k = -6; k <= 6; k++) {
      const i = c + k;
      if (i >= 0 && i < depth.length) depth[i] += amount * Math.exp(-k * k / 10) / 5.6;
    }
  }

  function newFlake(top) {
    const z = Math.random();                 // 0 = far away, 1 = close
    return {
      x: Math.random() * W, y: top ? -10 - Math.random() * 40 : Math.random() * H,
      z: z, r: 0.6 + z * 1.6, v: 16 + z * 34, sway: 6 + z * 12,
      a: Math.random() * TAU, o: 0.22 + z * 0.6
    };
  }

  function crumb(x, y, vx, vy) {
    if (still.matches || crumbs.length > 160) return;
    crumbs.push({
      x: x, y: y, vx: vx + (Math.random() - 0.5) * 60, vy: vy - Math.random() * 80,
      r: 0.8 + Math.random() * 1.6, life: 0.6 + Math.random() * 0.8
    });
  }

  function step(dt) {
    clock += dt;
    if (!still.matches) {
      for (const f of flakes) {
        f.y += f.v * dt;
        f.a += dt * (0.6 + f.z * 0.6);
        f.x += Math.sin(f.a) * f.sway * dt;
        if (f.z > 0.35) {                     // far flakes pass behind the card
          const hit = balls.find((b) => b !== held && !b.falling && Math.hypot(f.x - b.x, f.y - b.y) < b.r);
          if (hit) {
            grow(hit, 2);
            Object.assign(f, newFlake(true));
            continue;
          }
          if (f.x > x0 && f.x < x1 && f.y >= surface(f.x)) {
            deposit(f.x, o.fallRate * (0.6 + f.z * 0.6));
            Object.assign(f, newFlake(true));
            continue;
          }
        }
        if (f.y > H + 10) Object.assign(f, newFlake(true));
      }
      for (const c of crumbs) {
        c.vy += 900 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.life -= dt;
        if (c.vy > 0 && c.x > x0 && c.x < x1 && c.y >= surface(c.x)) {
          deposit(c.x, 0.4);
          c.life = 0;
        }
      }
      crumbs = crumbs.filter((c) => c.life > 0 && c.y < H + 10);
      settle();
    }
    smooth();

    for (const b of balls) {
      b.dr += (b.r - b.dr) * ease(10, dt);   // shown size eases toward the real size
      if (b === held) {
        rollTo(b, dt);
        continue;
      }
      if (b.goal !== undefined) {            // rolling along by itself
        const left = b.goal - b.tx;
        b.tx += Math.sign(left) * Math.min(Math.abs(left), 130 * dt);
        rollTo(b, dt);
        if (Math.abs(b.goal - b.x) < 1) b.goal = undefined;
        continue;
      }
      if (!b.falling) {
        const s = surface(b.x);
        if (s === Infinity) {
          b.falling = true;
        } else {
          b.y += (s - b.r * 0.82 - b.y) * ease(16, dt);
          b.vx = 0;
        }
      }
      if (b.falling) {
        b.vy += 1800 * dt;
        b.vx *= Math.exp(-0.6 * dt);
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.spin += (b.vx * dt) / b.r;
      }
    }
    balls = balls.filter((b) => !(b.falling && (still.matches || b.y - b.r > H + 20)));
  }

  // The held ball eases toward the pointer and picks up the snow it rolls over.
  function rollTo(b, dt) {
    const nx = b.x + (b.tx - b.x) * ease(18, dt);
    const dx = nx - b.x;
    const steps = Math.max(1, Math.ceil(Math.abs(dx) / 2));
    let taken = 0;
    for (let s = 1; s <= steps && b.r < o.maxBall; s++) {
      const c = colAt(b.x + (dx * s) / steps);
      const reach = Math.max(1, Math.round((b.r * 0.6) / COL));
      for (let k = -reach; k <= reach; k++) {
        const i = c + k;
        if (i < 0 || i >= depth.length) continue;
        const take = Math.max(0, depth[i] - 2) * 0.05;
        depth[i] -= take;
        taken += take;
        grow(b, take * COL * 1.2);
      }
    }
    if (taken > 0.6 && Math.random() < 0.5) crumb(b.x - Math.sign(dx) * b.r * 0.7, b.y + b.r * 0.6, -dx * 6, -40);
    b.spin += dx / b.r;
    b.vx = b.vx * 0.7 + (dt > 0 ? dx / dt : 0) * 0.3;
    b.x = nx;
    const s = surface(nx);
    const ty = s === Infinity ? Math.min(b.ty, H - b.r) : s - b.r * 0.82;
    b.y += (ty - b.y) * ease(22, dt);
  }

  function pos(e) {
    const r = host.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  function onDown(e) {
    const [x, y] = pos(e);
    let b = balls.find((q) => near(q, x, y));
    if (!b) {
      const s = surface(x);
      if (s === Infinity || y < s - 30 || y > base + 8 || depth[colAt(x)] < 6) return;
      b = { x: x, y: s - 4, r: 6, dr: 2, vx: 0, vy: 0, spin: 0, falling: false };
      balls.push(b);
      for (let i = 0; i < 5; i++) crumb(x, s, 0, -30);
    }
    held = b;
    b.goal = undefined;
    b.tx = x;
    b.ty = y;
    zone.setPointerCapture(e.pointerId);
    zone.style.cursor = 'grabbing';
    e.preventDefault();
  }

  function onMove(e) {
    const [x, y] = pos(e);
    if (held) {
      held.tx = x;
      held.ty = y;
      if (still.matches) rollTo(held, 1);   // no easing when motion is reduced
      return;
    }
    const s = surface(x);
    const over = balls.some((q) => near(q, x, y)) || (s !== Infinity && y > s - 30 && y < base + 8);
    zone.style.cursor = over ? 'grab' : '';
  }

  function onUp() {
    if (!held) return;
    const b = held;
    held = null;
    zone.style.cursor = 'grab';
    if (surface(b.x) === Infinity) {      // over the side: let it go
      b.falling = true;
      b.vy = -80;
      b.vx = clamp(b.vx, -420, 420);
      for (let i = 0; i < 8; i++) crumb(b.x, b.y + b.r * 0.8, b.vx * 0.3, 0);
    }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    for (const f of flakes) {
      ctx.globalAlpha = f.o;
      ctx.fillStyle = o.snow;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    drawDrift();
    for (const b of balls) if (!b.falling) drawBall(b, true);
    for (const b of balls) if (b.falling) drawBall(b, false);

    ctx.fillStyle = o.snow;
    for (const c of crumbs) {
      ctx.globalAlpha = clamp(c.life * 2, 0, 1);
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function driftPath() {
    const n = view.length;
    ctx.beginPath();
    ctx.moveTo(x0, base);
    let px = x0 + COL * 1.5, py = base - view[1];
    ctx.quadraticCurveTo(x0, py, px, py);          // rounded left end
    for (let i = 2; i < n - 1; i++) {
      const x = x0 + i * COL + COL / 2, y = base - view[i];
      ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      px = x;
      py = y;
    }
    ctx.quadraticCurveTo(x1, py, x1, base);        // rounded right end
    ctx.closePath();
  }

  function drawDrift() {
    const top = base - o.maxDepth - 6;
    const g = ctx.createLinearGradient(0, top, 0, base);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.55, o.snow);
    g.addColorStop(1, o.low);

    ctx.save();
    ctx.shadowColor = o.shadow;
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 4;
    driftPath();
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();

    ctx.save();
    driftPath();
    ctx.clip();
    const s = ctx.createLinearGradient(0, base - 7, 0, base);
    s.addColorStop(0, o.shade + '00');   // the same colour, see-through
    s.addColorStop(1, o.shade);
    ctx.fillStyle = s;
    ctx.fillRect(x0, base - 7, x1 - x0, 7);
    if (!still.matches) {                  // a few glints that twinkle on the surface
      ctx.fillStyle = '#FFFFFF';
      for (const gl of glints) {
        const i = Math.floor(gl.t * view.length);
        const a = Math.pow(Math.max(0, Math.sin(clock * gl.s + gl.p)), 12);
        if (a < 0.02 || view[i] < 4) continue;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(x0 + i * COL, base - view[i] + 2.5, 1.1, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawBall(b, onSnow) {
    const r = Math.max(1, b.dr);
    if (onSnow) {                          // soft contact shadow on the drift
      const s = surface(b.x);
      if (s !== Infinity) {
        ctx.save();
        ctx.translate(b.x, s + 1);
        ctx.scale(1, 0.28);
        const cs = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.1);
        cs.addColorStop(0, 'rgba(60, 58, 52, 0.35)');
        cs.addColorStop(1, 'rgba(60, 58, 52, 0)');
        ctx.fillStyle = cs;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.1, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
    } else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath();
      ctx.arc(b.x, b.y + 3, r, 0, TAU);
      ctx.fill();
    }

    const g = ctx.createRadialGradient(b.x - r * 0.38, b.y - r * 0.42, r * 0.05, b.x, b.y, r);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.45, o.snow);
    g.addColorStop(0.85, o.ballLow);
    g.addColorStop(1, o.ballEdge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, TAU);
    ctx.fill();

    ctx.save();                            // packed-snow flecks that turn as it rolls
    ctx.beginPath();
    ctx.arc(b.x, b.y, r, 0, TAU);
    ctx.clip();
    ctx.fillStyle = 'rgba(150, 148, 140, 0.16)';
    for (let k = 0; k < 6; k++) {
      const a = b.spin + k * 1.7, d = r * (0.25 + 0.12 * k);
      ctx.beginPath();
      ctx.arc(b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, Math.max(0.6, r * (0.035 + 0.012 * (k % 3))), 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';   // thin rim of light on the top left
    ctx.lineWidth = Math.max(0.8, r * 0.06);
    ctx.beginPath();
    ctx.arc(b.x, b.y, r * 0.94, Math.PI * 1.05, Math.PI * 1.45);
    ctx.stroke();
  }

  function frame(t) {
    const dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    measure();
    step(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }

  measure();
  smooth();
  for (let i = 0; i < o.flakes; i++) flakes.push(newFlake(false));
  for (let i = 0; i < 7; i++) glints.push({ t: Math.random(), s: 0.7 + Math.random() * 0.8, p: Math.random() * TAU });
  zone.addEventListener('pointerdown', onDown);
  zone.addEventListener('pointermove', onMove);
  zone.addEventListener('pointerup', onUp);
  zone.addEventListener('pointercancel', onUp);
  raf = requestAnimationFrame(frame);

  return {
    addSnow(px) {
      for (let i = 0; i < depth.length; i++) depth[i] += px * (0.6 + Math.random() * 0.8);
      settle();
    },
    // A snowball that rolls by itself from one place to another (0 to 1 along the card) and rests there
    roll(from, to) {
      const at = (t) => x0 + (x1 - x0) * t;
      const x = at(still.matches ? to : from);
      const r = still.matches ? o.maxBall * 0.8 : 6;
      balls.push({ x: x, y: surface(x) - r * 0.82, r: r, dr: r, vx: 0, vy: 0, spin: 0, falling: false,
        tx: x, ty: 0, goal: still.matches ? undefined : at(to) });
    },
    clear() {
      depth = depth.map(() => 3);
      balls = [];
      crumbs = [];
      held = null;
    },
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
      zone.removeEventListener('pointerdown', onDown);
      zone.removeEventListener('pointermove', onMove);
      zone.removeEventListener('pointerup', onUp);
      zone.removeEventListener('pointercancel', onUp);
      if (!opts.canvas) canvas.remove();
    }
  };
}
