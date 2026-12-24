/** Small helpers shared by the pieces */
export const isStill = matchMedia("(prefers-reduced-motion: reduce)")
export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v))
export const mix = (a, b, t) => a + (b - a) * t
/** How far to move towards a target this frame, the same at any frame rate */
export const ease = (rate, seconds) => 1 - Math.exp(-rate * seconds)

/** Calls draw(time, seconds) every frame between start and stop. Time stands still for reduced motion. */
export function loop(draw) {
  let id = 0
  let last = 0
  let time = 4
  const tick = (now) => {
    const seconds = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!isStill.matches) time += seconds
    draw(time, seconds)
    id = requestAnimationFrame(tick)
  }
  return {
    start() {
      if (id) return
      last = performance.now()
      id = requestAnimationFrame(tick)
    },
    stop() {
      cancelAnimationFrame(id)
      id = 0
    },
  }
}

/** Sizes a canvas to its box and returns the pixel ratio used */
export function fit(canvas, most = 2) {
  const ratio = Math.min(devicePixelRatio || 1, most)
  const width = Math.max(1, Math.round(canvas.clientWidth * ratio))
  const height = Math.max(1, Math.round(canvas.clientHeight * ratio))
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
  return ratio
}

/** A canvas filled by one fragment shader. Returns null when the browser has no WebGL. */
export function shader(canvas, fragment, most = 1.5) {
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, "attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }"],
    [gl.FRAGMENT_SHADER, `precision highp float;\nuniform vec2 uSize;\nuniform float uTime;\n${fragment}`],
  ]) {
    const part = gl.createShader(type)
    gl.shaderSource(part, source)
    gl.compileShader(part)
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(part))
    gl.attachShader(program, part)
  }
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.bindAttribLocation(program, 0, "at")
  const at = gl.getAttribLocation(program, "at")
  gl.enableVertexAttribArray(at)
  gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)

  // Ask the program what each value is, so arrays need no hints
  const setters = new Map()
  for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
    const { name, type } = gl.getActiveUniform(program, i)
    const place = gl.getUniformLocation(program, name)
    const kind = { [gl.FLOAT]: "uniform1fv", [gl.FLOAT_VEC2]: "uniform2fv", [gl.FLOAT_VEC3]: "uniform3fv" }[type]
    setters.set(name.replace("[0]", ""), kind ? (value) => gl[kind](place, value) : (value) => gl.uniformMatrix3fv(place, false, value))
  }
  return (values) => {
    fit(canvas, most)
    gl.viewport(0, 0, canvas.width, canvas.height)
    for (const [name, value] of Object.entries({ ...values, uSize: [canvas.width, canvas.height] })) setters.get(name)?.(typeof value === "number" ? [value] : value)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}
