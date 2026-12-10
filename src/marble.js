// Procedural paper marbling, after Jaffer's "Mathematical Marbling" (2012), drawn on the GPU.
//
// A recipe is the list of things a marbler does to the bath, in order: ink drops, rake strokes
// (one tine or a comb, optionally back and forth), waves and swirls. Each of these moves the
// surface in a way that can be undone exactly, so the shader works backwards for every pixel:
// it undoes the operations from last to first until the point falls inside an ink drop (that
// drop's colour) or reaches the starting surface (the base colour or stripes).
//
// Recipes are built from a seed, so the same story always gets the same paper.

import { rng } from "./covers.js"

export const MARBLE_VERSION = 1
export const WORLD = { w: 400, h: 600 } // recipe coordinates (a 2:3 cover)

const OP = { drop: 1, rake: 2, wave: 3, swirl: 4 }

// Palettes: [dark base, ink 1, ink 2, light, accent]. Classic marbled-paper colourings.
export const PALETTES = [
  { name: "Peacock", c: ["#0e2433", "#2f8a8c", "#1c4e63", "#e7cf8a", "#c99a3b"] },
  { name: "Oxblood", c: ["#2a0f14", "#6e1423", "#a33b2b", "#efe3c8", "#c28b3c"] },
  { name: "Indigo", c: ["#121a36", "#2c4a8a", "#6f8fc8", "#f0e8d6", "#c45a3b"] },
  { name: "Forest", c: ["#0f2a22", "#2e6b4f", "#7fa77f", "#e8dcc0", "#c8a24f"] },
  { name: "Rose", c: ["#3b1f33", "#b5546b", "#7a8f6a", "#f3e6dc", "#e8b9a4"] },
  { name: "Midnight", c: ["#0b1430", "#2b3f7a", "#9fb7d9", "#ece6d6", "#c9a45c"] },
  { name: "Ember", c: ["#2a120c", "#b8461f", "#e8b04a", "#f2e3c4", "#6b2416"] },
  { name: "Lagoon", c: ["#1b2f3a", "#1f6f78", "#e07a5f", "#f1ead8", "#f2cc8f"] },
  { name: "Violet", c: ["#1b1030", "#5b3a8e", "#8e5bc8", "#eadff2", "#d6b25e"] },
  { name: "Copper", c: ["#1d1d1f", "#5c6b73", "#b8693d", "#ece1cf", "#d9a066"] },
  { name: "Sea Glass", c: ["#183a4a", "#3f8f8a", "#9cc9c2", "#f4f0e6", "#c9b27a"] },
  { name: "Saffron", c: ["#1d3557", "#c0392b", "#e1a32a", "#f6e7b8", "#2a9d8f"] },
]

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------

/**
 * Builds the marbling recipe for a cover.
 * pattern: "rings" (suminagashi), "stone", "nonpareil" or "bouquet"; the seed picks the palette,
 * a variant and every position, so the result is stable.
 */
export function marbleRecipe(seed, pattern) {
  seed >>>= 0
  const r = rng(seed ^ 0x5bd1e995)
  const palette = PALETTES[seed % PALETTES.length]
  const ops = []
  const pick = (a, b) => a + r() * (b - a)
  const drop = (x, y, radius, colour) => ops.push([OP.drop, x, y, radius, colour, 0, 0, 0])
  // Rake: tines run along `angle`; the surface moves along it. spacing 0 = a single tine at `offset`.
  const rake = (angle, shift, spacing, offset, sharp, alternate = false) => {
    const mx = Math.cos(angle)
    const my = Math.sin(angle)
    ops.push([OP.rake, mx, my, shift, spacing, offset, sharp, alternate ? 1 : 0])
  }
  const wave = (angle, amp, length, phase) => ops.push([OP.wave, Math.cos(angle), Math.sin(angle), amp, length, phase, 0, 0])
  // Swirl: turns the surface around (x, y) by `turn` radians at the centre, easing to 0 at `reach`.
  const swirl = (x, y, turn, reach) => ops.push([OP.swirl, x, y, turn, reach, 0, 0, 0])
  const { w, h } = WORLD
  const H = Math.PI / 2
  let base = { kind: "solid", colour: 0 }
  let variant = ""

  // Stone: a bath scattered with drops, larger first, small accent veins last.
  const stone = (counts, sizes, colours) => {
    counts.forEach((n, layer) => {
      for (let i = 0; i < n; i++) drop(pick(-40, w + 40), pick(-40, h + 40), pick(...sizes[layer]), colours[layer][i % colours[layer].length])
    })
  }

  if (pattern === "rings") {
    // Suminagashi: concentric rings floated from a few centres on pale paper, then breathed on.
    base = { kind: "solid", colour: 3 }
    const centres = 3 + Math.floor(r() * 3)
    const inks = r() < 0.5 ? [0, 3, 1, 3] : [1, 3, 0, 3, 4, 3]
    for (let c = 0; c < centres; c++) {
      const x = pick(10, w - 10)
      const y = pick(10, h - 10)
      const rings = 24 + Math.floor(r() * 18)
      const ink = pick(9, 15)
      const water = pick(18, 28)
      for (let i = 0; i < rings; i++) drop(x, y, (i % 2 ? water : ink) * pick(0.8, 1.2), inks[i % inks.length])
    }
    variant = r() < 0.5 ? "drift" : "breath"
    if (variant === "drift") rake(pick(-0.5, 0.5) + H, pick(90, 160), 0, pick(-w * 0.7, -w * 0.3), pick(70, 140))
    for (let i = 0; i < 3; i++) swirl(pick(0, w), pick(0, h), pick(-1.4, 1.4), pick(160, 320))
    wave(0, pick(10, 22), pick(300, 520), pick(0, 6.28))
    wave(H, pick(8, 16), pick(320, 560), pick(0, 6.28))
  } else if (pattern === "stone") {
    base = { kind: "solid", colour: 0 }
    stone([22, 34, 30, 22], [[38, 64], [22, 40], [10, 22], [4, 9]], [[1], [2, 1], [3, 2], [4, 3]])
    variant = r() < 0.5 ? "stone" : "gelgit"
    if (variant === "gelgit") rake(0, pick(26, 44), pick(70, 110), pick(0, 60), pick(16, 26), true)
    wave(H, pick(4, 9), pick(220, 360), pick(0, 6.28))
  } else {
    // Nonpareil family: a dense stone bath, raked back and forth into fine horizontal bands
    // ("get-gel"), then combed downwards with fine tines into rows of small arches.
    base = { kind: "solid", colour: 0 }
    stone([40, 46, 34], [[18, 32], [12, 22], [7, 14]], [[1, 2, 3], [3, 4, 1], [4, 2, 3]])
    rake(0, pick(160, 260), pick(18, 28), pick(0, 20), pick(10, 16), true)
    if (pattern === "nonpareil") {
      variant = r() < 0.55 ? "nonpareil" : "chevron"
      if (variant === "nonpareil") rake(H, pick(16, 26), pick(7, 10), pick(0, 8), pick(2.5, 4))
      else {
        rake(H, pick(34, 52), pick(24, 34), pick(0, 24), pick(5, 8), true)
        rake(H, pick(14, 20), pick(7, 10), pick(0, 8), pick(2.5, 4))
      }
      wave(0, pick(3, 7), pick(360, 560), pick(0, 6.28))
    } else {
      // Novels: the nonpareil pulled again with a wide comb into fans (bouquet), or curled.
      rake(H, pick(18, 26), pick(7, 10), pick(0, 8), pick(2.5, 4))
      variant = r() < 0.55 ? "bouquet" : "curl"
      if (variant === "bouquet") {
        const spacing = pick(44, 64)
        rake(-H, pick(90, 140), spacing, pick(0, spacing), pick(5, 9))
        wave(0, pick(6, 14), pick(420, 640), pick(0, 6.28))
      } else {
        const cols = 3 + Math.floor(r() * 2)
        const cell = w / cols
        const turn = pick(2.4, 3.6) * (r() < 0.5 ? -1 : 1)
        for (let y = cell / 2; y < h + cell / 2; y += cell)
          for (let x = cell / 2; x < w + cell / 2; x += cell) swirl(x + pick(-6, 6), y + pick(-6, 6), turn, cell * 0.62)
      }
    }
  }
  return { ops, base, palette: palette.c, paletteName: palette.name, pattern, variant, seed }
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

vec3 surface(vec2 p) {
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
        vec3 col = uPal[int(b.x + 0.5)];
        // Ink is a touch denser at the rim of a drop.
        return col * (1.03 - 0.03 * q * q - 0.09 * smoothstep(0.82, 1.0, q));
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
  return uPal[uBase];
}

float grain(vec2 q) {
  return fract(sin(dot(q, vec2(12.9898, 78.233)) + uSeed) * 43758.5453);
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y);
  vec2 scale = uWorld / uSize;
  vec3 acc = vec3(0.0);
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
  vec3 col = acc * vig * (0.975 + 0.05 * grain(floor(px)));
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
