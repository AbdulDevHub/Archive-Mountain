// Procedural paper marbling, after Jaffer's "Mathematical Marbling" (2012), drawn on the GPU.
//
// A recipe is the list of things a marbler does to the bath, in order: ink drops, rake strokes
// (one tine or a comb, optionally back and forth), waves and swirls. Each of these moves the
// surface in a way that can be undone exactly, so the shader works backwards for every pixel:
// it undoes the operations from last to first until the point falls inside an ink drop (that
// drop's colour) or reaches the starting surface (the base colour).
//
// Gold veins: every coloured drop is laid on top of a smaller gold drop at the same spot, which
// squeezes the gold into a thin ring round it; the waves and swirls then pull those rings into
// veins. Gold (palette slot 4) is shaded like metal leaf in the shader.
//
// Recipes are built from a seed, so the same story always gets the same paper.

import { rng } from "./covers.js"

export const MARBLE_VERSION = 7
export const WORLD = { w: 400, h: 600 } // recipe coordinates (a 2:3 cover)

const OP = { drop: 1, rake: 2, wave: 3, swirl: 4 }

export const GOLD = "#d9b45a"

// Palettes: [deep base, ink 1, ink 2, ink 3 (lightest), gold]. Each series (word count) has its own
// colour family, like the chosen design (green stone, blue flow, red tide); the seed picks one of
// three close variants in it. Inks sit close in value, so the paper reads as one rich colour with
// depth, never pastel blobs.
export const FAMILIES = {
  agate: [
    { name: "Emerald", c: ["#0f2a1c", "#1f5236", "#2f6e45", "#4d8a55", GOLD] },
    { name: "Jade", c: ["#0f2620", "#22503f", "#356f58", "#568d6b", GOLD] },
    { name: "Moss", c: ["#182815", "#30502a", "#466c36", "#678a48", GOLD] },
  ],
  flow: [
    { name: "Sapphire", c: ["#0c1238", "#1f2c78", "#35318c", "#3f60a8", GOLD] },
    { name: "Midnight", c: ["#090f2a", "#18275e", "#2b3f86", "#4a4f9e", GOLD] },
    { name: "Indigo", c: ["#130f36", "#2a2470", "#463a92", "#3a5c9c", GOLD] },
  ],
  tide: [
    { name: "Crimson", c: ["#3a0710", "#7a1420", "#9e2228", "#b8443c", GOLD] },
    { name: "Wine", c: ["#2a0812", "#5e1426", "#82223a", "#a03c4a", GOLD] },
    { name: "Garnet", c: ["#33091a", "#701836", "#952844", "#b04a52", GOLD] },
  ],
  whorl: [
    { name: "Amethyst", c: ["#1c0c2e", "#3e1d62", "#5a2f86", "#7a4c9e", GOLD] },
    { name: "Plum", c: ["#240c22", "#4e1b48", "#6e2b62", "#8c4a7a", GOLD] },
    { name: "Violet", c: ["#120c2a", "#2c1f5c", "#47357e", "#62509a", GOLD] },
  ],
}
export const PALETTES = Object.values(FAMILIES).flat()

/** The palette for a story: its series' colour family, variant picked by the seed. */
export function paletteFor(seed, pattern) {
  const family = FAMILIES[pattern] || FAMILIES.flow
  return family[(seed >>> 0) % family.length]
}

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------

/**
 * Builds the marbling recipe for a cover.
 * pattern: "agate" (veined stones), "flow" (long waves), "tide" (diagonal pulls) or "whorl"
 * (big swirls); the seed picks the palette and every position, so the result is stable.
 */
export function marbleRecipe(seed, pattern, { pool = 1 } = {}) {
  seed >>>= 0
  const r = rng(seed ^ 0x5bd1e995)
  const palette = paletteFor(seed, pattern)
  const ops = []
  const pick = (a, b) => a + r() * (b - a)
  // plain: no denser rim, so overlapping drops of one colour merge into one pool.
  const drop = (x, y, radius, colour, plain = 0) => ops.push([OP.drop, x, y, radius, colour, plain, 0, 0])
  // Rake: tines run along `angle`; the surface moves along it. spacing 0 = a single tine at `offset`.
  const rake = (angle, shift, spacing, offset, sharp, alternate = false) => {
    ops.push([OP.rake, Math.cos(angle), Math.sin(angle), shift, spacing, offset, sharp, alternate ? 1 : 0])
  }
  const wave = (angle, amp, length, phase) => ops.push([OP.wave, Math.cos(angle), Math.sin(angle), amp, length, phase, 0, 0])
  // Swirl: turns the surface around (x, y) by `turn` radians at the centre, easing to 0 at `reach`.
  const swirl = (x, y, turn, reach) => ops.push([OP.swirl, x, y, turn, reach, 0, 0, 0])
  const { w, h } = WORLD
  const H = Math.PI / 2

  // A drop with a gold rim: gold first, then the colour on top squeezes it into a ring
  // `vein` units thick (ring thickness ≈ g² / 2R).
  const veined = (x, y, R, colour, vein) => {
    if (vein > 0) drop(x, y, Math.sqrt(2 * R * vein), 4)
    drop(x, y, R, colour)
  }
  // Layers of drops, big to small. Most get a gold rim; a few big ones stay plain for calm areas.
  const bath = (layers) => {
    for (const [n, size, colours, veinChance, vein] of layers)
      for (let i = 0; i < n; i++)
        veined(pick(-50, w + 50), pick(-50, h + 50), pick(...size), colours[i % colours.length], r() < veinChance ? pick(...vein) : 0)
  }
  // A few solid gold pools, as when leaf is floated on the bath.
  const pools = (n) => {
    for (let i = 0; i < n; i++) drop(pick(0, w), pick(0, h), pick(7, 13), 4)
  }

  // The bath is covered edge to edge: big drops first (they get pushed out and squeezed by the
  // later ones), so no bare base shows, like the dense agate papers in the reference.
  let variant = ""
  const sign = () => (r() < 0.5 ? -1 : 1)
  if (pattern === "agate") {
    // Veined stones, gently moved: like the green cover in the reference.
    bath([
      [26, [60, 95], [1, 2, 0, 3], 0.5, [4, 8]],
      [20, [26, 46], [2, 3, 1], 0.4, [2.2, 4]],
      [8, [10, 18], [3, 1], 0.3, [1.5, 2.5]],
    ])
    pools(3)
    variant = r() < 0.5 ? "drift" : "curl"
    if (variant === "curl") for (let i = 0; i < 2; i++) swirl(pick(60, w - 60), pick(100, h - 100), pick(1.4, 2.4) * sign(), pick(160, 240))
    wave(0, pick(16, 26), pick(260, 380), pick(0, 6.28))
    wave(H, pick(12, 20), pick(300, 420), pick(0, 6.28))
  } else if (pattern === "flow") {
    // Long rolling bands: the bath is pulled one way, then rolled with big waves (blue cover).
    bath([
      [30, [55, 90], [1, 2, 3, 0], 0.5, [4, 8]],
      [20, [24, 42], [3, 2, 1], 0.4, [2, 3.5]],
    ])
    pools(2)
    const a = pick(-0.35, 0.35)
    rake(a, pick(140, 220), 0, pick(-80, 80), pick(100, 160))
    wave(a + H, pick(40, 62), pick(300, 420), pick(0, 6.28))
    wave(a, pick(20, 32), pick(220, 320), pick(0, 6.28))
    swirl(pick(80, w - 80), pick(120, h - 120), pick(1.2, 2) * sign(), pick(160, 240))
    variant = "flow"
  } else if (pattern === "tide") {
    // Diagonal pulls back and forth, then waved: flame-like streams (red cover).
    bath([
      [28, [55, 90], [1, 2, 0, 3], 0.5, [4, 8]],
      [20, [24, 40], [2, 3, 1], 0.4, [2, 3.5]],
    ])
    pools(2)
    const a = pick(0.6, 1.0) * sign()
    rake(a, pick(100, 160), pick(120, 170), pick(0, 80), pick(30, 46), true)
    wave(a + H, pick(30, 46), pick(300, 460), pick(0, 6.28))
    swirl(pick(80, w - 80), pick(120, h - 120), pick(1.4, 2.2) * sign(), pick(180, 260))
    swirl(pick(80, w - 80), pick(120, h - 120), pick(1.0, 1.8) * sign(), pick(140, 220))
    variant = "tide"
  } else {
    // Whorls: a few big swirls over the veined bath (the longest books).
    bath([
      [28, [55, 90], [1, 2, 3, 0], 0.5, [4, 8]],
      [20, [22, 40], [3, 1, 2], 0.4, [2, 3.5]],
    ])
    pools(3)
    const n = 2 + Math.floor(r() * 2)
    for (let i = 0; i < n; i++) swirl(pick(40, w - 40), pick(60, h - 60), pick(2.4, 3.8) * (i % 2 ? -1 : 1), pick(160, 260))
    wave(H, pick(18, 30), pick(300, 460), pick(0, 6.28))
    wave(0, pick(10, 18), pick(260, 380), pick(0, 6.28))
    variant = "whorl"
  }

  // Title pool: once the pattern is made, a drop of plain ink is laid where the title sits (a
  // little above the middle), pushing the veins aside so the gold title reads on calm colour, like
  // the chosen design. Two overlapping drops make it wide; a last gentle wave keeps its edge from
  // being a perfect circle.
  const ty = h * 0.44 + pick(-8, 8)
  const off = pick(36, 42) * pool // the second centre must land inside the first drop, or a sliver shows round it
  r() // (kept so every later pick stays where it was)
  const ink = 0 // the deepest ink, so the gold title always has contrast
  drop(w / 2 - off, ty + pick(-10, 10), pick(100, 110) * pool, ink, 1)
  drop(w / 2 + off, ty + pick(-10, 10), pick(100, 110) * pool, ink, 1)
  wave(pick(-0.3, 0.3), pick(6, 10), pick(170, 240), pick(0, 6.28))
  wave(H + pick(-0.3, 0.3), pick(5, 8), pick(150, 220), pick(0, 6.28))
  return { ops, base: { kind: "solid", colour: 0 }, palette: palette.c, paletteName: palette.name, pattern, variant, seed }
}

// ---------------------------------------------------------------------------
// GPU renderer
// ---------------------------------------------------------------------------

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
uniform highp sampler2D uOps;
uniform int uCount;
uniform vec2 uSize;
uniform vec2 uWorld;
uniform vec3 uPal[5];
uniform int uBase;
uniform float uSeed;
uniform int uSamples;
out vec4 outColor;

float h21(vec2 q) {
  return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453);
}
float vnoise(vec2 q) {
  vec2 i = floor(q);
  vec2 f = fract(q);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Ink is never flat: brightness varies with noise taken where the ink first landed, so the
// marbling stretches it into streaks along the flow, plus faint rings inside each drop.
float streak(vec2 src, float q) {
  float n = vnoise(src * 0.045) * 0.6 + vnoise(src * 0.13) * 0.3 + vnoise(src * 0.4) * 0.1;
  return 1.0 + 0.4 * (n - 0.5) + 0.05 * sin(q * 46.0 + n * 6.0);
}

// rgb = colour, a = 1 where the point is gold leaf.
vec4 surface(vec2 p) {
  for (int i = uCount - 1; i >= 0; i--) {
    vec4 a = texelFetch(uOps, ivec2(i, 0), 0);
    vec4 b = texelFetch(uOps, ivec2(i, 1), 0);
    int t = int(a.x + 0.5);
    if (t == 1) {
      vec2 d = p - a.yz;
      float r2 = a.w * a.w;
      float d2 = max(dot(d, d), 1e-6);
      if (d2 < r2) {
        float q = sqrt(d2) / a.w;
        int ci = int(b.x + 0.5);
        vec3 col = uPal[ci];
        if (ci == 4) return vec4(col, 1.0);
        // Ink is a touch denser at the rim of a drop (not for the plain title pool).
        if (b.y > 0.5) return vec4(col * streak(p, 0.0), 0.0);
        return vec4(col * streak(p, q) * (1.03 - 0.03 * q * q - 0.07 * smoothstep(0.85, 1.0, q)), 0.0);
      }
      p = a.yz + d * sqrt(1.0 - r2 / d2);
    } else if (t == 2) {
      vec2 m = a.yz;
      vec2 n = vec2(-m.y, m.x);
      float s = dot(p, n) - b.y;
      float shift;
      if (b.x > 0.0) {
        // A comb: the two tines either side both pull. Summing them keeps the surface whole
        // between tines that move in opposite directions (back-and-forth rakes).
        float k0 = floor(s / b.x);
        float d0 = s - k0 * b.x;
        float d1 = b.x - d0;
        float s0 = 1.0;
        float s1 = 1.0;
        if (b.w > 0.5) {
          s0 = mod(k0, 2.0) > 0.5 ? -1.0 : 1.0;
          s1 = -s0;
        }
        shift = s0 * b.z / (d0 + b.z) + s1 * b.z / (d1 + b.z);
      } else shift = b.z / (abs(s) + b.z);
      p -= m * (a.w * shift);
    } else if (t == 3) {
      vec2 m = a.yz;
      vec2 n = vec2(-m.y, m.x);
      p -= m * a.w * sin(6.2831853 * dot(p, n) / b.x + b.y);
    } else if (t == 4) {
      vec2 d = p - a.yz;
      float f = max(0.0, 1.0 - length(d) / b.x);
      float th = -a.w * f * f;
      float c = cos(th);
      float s = sin(th);
      p = a.yz + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
    }
  }
  return vec4(uPal[uBase] * streak(p, 0.0), 0.0);
}

float grain(vec2 q) {
  return fract(sin(dot(q, vec2(12.9898, 78.233)) + uSeed) * 43758.5453);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 scale = uWorld / uSize;
  vec4 acc = vec4(0.0);
  if (uSamples == 1) acc = surface(px * scale);
  else {
    // Two samples on a diagonal: smooth enough edges at half the cost of four.
    acc += surface((px + vec2(-0.25, -0.25)) * scale);
    acc += surface((px + vec2(0.25, 0.25)) * scale);
    acc *= 0.5;
  }
  // Paper: faint grain and a soft fall-off towards the edges.
  vec2 uv = px / uSize;
  float vig = 1.0 - 0.10 * pow(length((uv - 0.5) * vec2(1.1, 0.9)), 2.0);
  float g = grain(floor(px));
  vec3 col = acc.rgb;
  // Gold flecks: a scatter of small specks, as when leaf crumbs fall on the bath.
  vec2 wp = px * scale;
  vec2 cell = floor(wp / 7.0);
  float ch = h21(cell + uSeed);
  if (ch > 0.93) {
    vec2 c = (cell + vec2(h21(cell + 3.1), h21(cell + 7.7))) * 7.0;
    float rad = 0.5 + 1.3 * fract(ch * 97.0);
    float fleck = 1.0 - smoothstep(rad - 0.4, rad + 0.4, length(wp - c));
    acc.a = max(acc.a, fleck);
    col = mix(col, uPal[4], fleck);
  }
  if (acc.a > 0.0) {
    // Gold leaf: broad light and dark sweeps, a bright glint band and fine sparkle.
    float sweep = 0.5 + 0.5 * sin(dot(uv, vec2(4.2, 6.1)) + uSeed * 0.37);
    float glint = pow(0.5 + 0.5 * sin(dot(uv, vec2(-9.0, 13.0)) + uSeed), 6.0);
    vec3 leaf = col * (0.72 + 0.42 * sweep) + vec3(1.0, 0.9, 0.62) * 0.32 * glint + (g - 0.5) * 0.12;
    col = mix(col, leaf, acc.a);
  }
  col = col * vig * (0.975 + 0.05 * g);
  outColor = vec4(col, 1.0);
}`

let gpu = null

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function setupGpu() {
  if (gpu !== null) return gpu
  gpu = false
  try {
    const canvas = new OffscreenCanvas(8, 8)
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false })
    if (!gl) return gpu
    // A lost context (GPU reset) draws nothing: forget it, and the next render builds a new one.
    canvas.addEventListener("webglcontextlost", () => {
      if (gpu && gpu.gl === gl) gpu = null
    })
    const shader = (type, src) => {
      const s = gl.createShader(type)
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s))
      return s
    }
    const prog = gl.createProgram()
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog))
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "p")
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    const u = (name) => gl.getUniformLocation(prog, name)
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ""
    // Software rendering (no GPU, e.g. headless test browsers): smaller and single-sampled.
    const software = /swiftshader|llvmpipe|software/i.test(renderer)
    gpu = {
      canvas,
      gl,
      software,
      uniforms: {
        ops: u("uOps"),
        count: u("uCount"),
        size: u("uSize"),
        world: u("uWorld"),
        pal: u("uPal"),
        base: u("uBase"),
        seed: u("uSeed"),
        samples: u("uSamples"),
      },
    }
  } catch (error) {
    console.warn("Marbling unavailable:", error)
    gpu = false
  }
  return gpu
}

/** "gpu", "software" (WebGL2 without a GPU: covers render smaller) or "none". */
export function marbleQuality() {
  const g = setupGpu()
  return g ? (g.software ? "software" : "gpu") : "none"
}

/** Renders a recipe to an image Blob (JPEG: fast to encode, and paper has no transparency). */
export async function renderMarble(recipe, width = 480, height = 720) {
  const g = setupGpu()
  if (!g) return null
  const { gl, canvas, uniforms: U } = g
  if (gl.isContextLost()) {
    gpu = null
    return null
  }
  if (g.software) {
    width = Math.round(width / 2)
    height = Math.round(height / 2)
  }
  canvas.width = width
  canvas.height = height
  gl.viewport(0, 0, width, height)
  const n = recipe.ops.length
  const data = new Float32Array(n * 2 * 4)
  recipe.ops.forEach((op, i) => {
    data.set(op.slice(0, 4), i * 4)
    data.set(op.slice(4, 8), (n + i) * 4)
  })
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 2, 0, gl.RGBA, gl.FLOAT, data)
  gl.uniform1i(U.ops, 0)
  gl.uniform1i(U.count, n)
  gl.uniform2f(U.size, width, height)
  gl.uniform2f(U.world, WORLD.w, WORLD.h)
  gl.uniform3fv(U.pal, recipe.palette.flatMap(hexRgb))
  gl.uniform1i(U.base, recipe.base.colour)
  gl.uniform1f(U.seed, (recipe.seed % 1000) / 10)
  gl.uniform1i(U.samples, g.software ? 1 : 2)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.9 })
  // Never hand back (and cache) a blank paper from a context lost mid-render.
  if (gl.isContextLost()) {
    gpu = null
    return null
  }
  return blob
}
