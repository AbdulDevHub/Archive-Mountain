// The edge filter and a big sum on the graphics card, with WebGPU.

const TEAM = 64; // threads in a workgroup
const EACH = 8; // pixels per thread, when a thread does several
const BLOCK = 16; // side of the tile a workgroup shares

export const GPU_WAYS = {
  down: { name: "Down The Columns", note: "One thread per pixel. Neighbouring threads read pixels that are far apart." },
  along: { name: "Along The Rows", note: "One thread per pixel. Neighbouring threads read neighbouring pixels." },
  run: { name: "A Run Each", note: `Each thread does ${EACH} pixels in a row, so neighbouring threads start ${EACH} apart.` },
  turns: { name: "Taking Turns", note: `Each thread does ${EACH} pixels, jumping ahead past all the other threads.` },
  tile: { name: "A Shared Tile", note: "A team copies a tile into its own fast memory once, waits, then everyone reads from there." },
};

const head = ({ width, height, reach }) => `
const W = ${width}; const H = ${height}; const R = ${reach}; const SIZE = ${reach * 2 + 1};
@group(0) @binding(0) var<storage, read> grey: array<f32>;
@group(0) @binding(1) var<storage, read_write> found: array<f32>;
@group(0) @binding(2) var<uniform> weights: array<vec4f, ${Math.ceil((reach * 2 + 1) ** 2 / 4)}>;
fn weight(k: i32) -> f32 { return weights[k / 4][k % 4]; }
fn at(x: i32, y: i32) -> f32 { return grey[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)]; }
fn pixel(x: i32, y: i32) {
  if (x >= W || y >= H) { return; }
  var sum = 0.0;
  for (var j = 0; j < SIZE; j++) {
    for (var i = 0; i < SIZE; i++) { sum += at(x + i - R, y + j - R) * weight(j * SIZE + i); }
  }
  found[y * W + x] = sum;
}`;

const main = (body) => `
@compute @workgroup_size(${TEAM})
fn main(@builtin(workgroup_id) team: vec3u, @builtin(local_invocation_index) seat: u32) {
  let me = i32(team.x * ${TEAM} + seat);
  ${body}
}`;

function shader(way, size) {
  const threads = Math.ceil((size.width * size.height) / EACH / TEAM) * TEAM;
  if (way === "down") return head(size) + main("pixel(me / H, me % H);");
  if (way === "along") return head(size) + main("pixel(me % W, me / W);");
  if (way === "run") return head(size) + main(`for (var i = me * ${EACH}; i < (me + 1) * ${EACH}; i++) { pixel(i % W, i / W); }`);
  if (way === "turns") return head(size) + main(`for (var i = me; i < W * H; i += ${threads}) { pixel(i % W, i / W); }`);
  const side = BLOCK + size.reach * 2;
  return `${head(size)}
const SIDE = ${side};
var<workgroup> tile: array<f32, ${side * side}>;
@compute @workgroup_size(8, 8)
fn main(@builtin(workgroup_id) team: vec3u, @builtin(local_invocation_id) seat: vec3u) {
  let left = i32(team.x) * ${BLOCK};
  let top = i32(team.y) * ${BLOCK};
  for (var y = i32(seat.y); y < SIDE; y += 8) {
    for (var x = i32(seat.x); x < SIDE; x += 8) { tile[y * SIDE + x] = at(left + x - R, top + y - R); }
  }
  workgroupBarrier(); // nobody reads the tile before all of it is there
  for (var y = i32(seat.y); y < ${BLOCK}; y += 8) {
    for (var x = i32(seat.x); x < ${BLOCK}; x += 8) {
      if (left + x >= W || top + y >= H) { continue; }
      var sum = 0.0;
      for (var j = 0; j < SIZE; j++) {
        for (var i = 0; i < SIZE; i++) { sum += tile[(y + j) * SIDE + x + i] * weight(j * SIZE + i); }
      }
      found[(top + y) * W + left + x] = sum;
    }
  }
}`;
}

function teams(way, { width, height }) {
  if (way === "tile") return [Math.ceil(width / BLOCK), Math.ceil(height / BLOCK)];
  return [Math.ceil((width * height) / (way === "down" || way === "along" ? 1 : EACH) / TEAM)];
}

const FOLD = `
struct Job { count: u32 }
@group(0) @binding(0) var<storage, read> input: array<u32>;
@group(0) @binding(1) var<storage, read_write> output: array<u32>;
@group(0) @binding(2) var<uniform> job: Job;
var<workgroup> board: array<u32, 256>;
@compute @workgroup_size(256)
fn main(@builtin(workgroup_id) team: vec3u, @builtin(local_invocation_index) me: u32) {
  let i = team.x * 256 + me;
  board[me] = select(0u, input[min(i, job.count - 1)], i < job.count);
  for (var half = 128u; half > 0; half /= 2) {
    workgroupBarrier();
    if (me < half) { board[me] += board[me + half]; }
  }
  if (me == 0) { output[team.x] = board[0]; }
}`;

let opened;

/** The graphics card, or null when this browser can't reach one. */
export function openGpu() {
  opened ??= (async () => {
    const adapter = await navigator.gpu?.requestAdapter();
    if (!adapter) return null;
    const device = await adapter.requestDevice();
    device.lost.then(() => (opened = undefined)); // the next try asks again
    return { device, info: adapter.info, limits: device.limits };
  })().catch(() => null);
  return opened;
}

const { STORAGE, COPY_DST, COPY_SRC, UNIFORM, MAP_READ } = globalThis.GPUBufferUsage ?? {};

async function pipeline(device, code) {
  return device.createComputePipelineAsync({ layout: "auto", compute: { module: device.createShaderModule({ code }), entryPoint: "main" } });
}

function run(device, steps, times = 1) {
  const encoder = device.createCommandEncoder();
  const pass = encoder.beginComputePass();
  for (let i = 0; i < times; i++) {
    for (const { pipe, group, size } of steps) {
      pass.setPipeline(pipe);
      pass.setBindGroup(0, group);
      pass.dispatchWorkgroups(...size);
    }
  }
  pass.end();
  device.queue.submit([encoder.finish()]);
  return device.queue.onSubmittedWorkDone();
}

async function read(device, buffer, Kind, bytes) {
  const out = device.createBuffer({ size: bytes, usage: MAP_READ | COPY_DST });
  const encoder = device.createCommandEncoder();
  encoder.copyBufferToBuffer(buffer, 0, out, 0, bytes);
  device.queue.submit([encoder.finish()]);
  await out.mapAsync(GPUMapMode.READ);
  const copy = new Kind(out.getMappedRange().slice(0));
  out.destroy();
  return copy;
}

const bind = (device, pipe, ...buffers) =>
  device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: buffers.map((buffer, binding) => ({ binding, resource: { buffer } })) });

/** Runs the filter in every way. `ms` is one pass, averaged over many. */
export async function filterOnGpu({ device }, { grey, width, height, weights, reach }, times = 40) {
  const size = { width, height, reach };
  const bytes = grey.byteLength;
  const input = device.createBuffer({ size: bytes, usage: STORAGE | COPY_DST });
  const output = device.createBuffer({ size: bytes, usage: STORAGE | COPY_SRC });
  const packed = new Float32Array(Math.ceil(weights.length / 4) * 4);
  packed.set(weights);
  const rule = device.createBuffer({ size: packed.byteLength, usage: UNIFORM | COPY_DST });
  device.queue.writeBuffer(rule, 0, packed);
  device.queue.writeBuffer(input, 0, grey);

  const ways = {};
  for (const way of Object.keys(GPU_WAYS)) {
    const pipe = await pipeline(device, shader(way, size));
    const step = [{ pipe, group: bind(device, pipe, input, output, rule), size: teams(way, size) }];
    await run(device, step, 2); // warm up
    let ms = Infinity;
    for (let round = 0; round < 2; round++) {
      const start = performance.now();
      await run(device, step, times);
      ms = Math.min(ms, (performance.now() - start) / times);
    }
    ways[way] = { ms, step, picture: await read(device, output, Float32Array, bytes) };
  }

  // The whole trip with the quickest way: there, one pass, and back.
  const best = Object.values(ways).reduce((a, b) => (b.ms < a.ms ? b : a));
  const start = performance.now();
  device.queue.writeBuffer(input, 0, grey);
  await run(device, best.step);
  await read(device, output, Float32Array, bytes);
  const trip = performance.now() - start;
  for (const buffer of [input, output, rule]) buffer.destroy();
  return { ways, trip };
}

/** Adds up whole numbers in teams of 256, launch after launch, until one is left. */
export async function sumOnGpu({ device }, numbers) {
  const pipe = await pipeline(device, FOLD);
  const counts = [numbers.length];
  let from = device.createBuffer({ size: numbers.byteLength, usage: STORAGE | COPY_DST });
  device.queue.writeBuffer(from, 0, numbers);
  while (counts.at(-1) > 1) {
    const count = counts.at(-1);
    const teamsNeeded = Math.ceil(count / 256);
    const to = device.createBuffer({ size: teamsNeeded * 4, usage: STORAGE | COPY_SRC });
    const job = device.createBuffer({ size: 16, usage: UNIFORM | COPY_DST });
    device.queue.writeBuffer(job, 0, new Uint32Array([count]));
    await run(device, [{ pipe, group: bind(device, pipe, from, to, job), size: [teamsNeeded] }]);
    from.destroy();
    job.destroy();
    from = to;
    counts.push(teamsNeeded);
  }
  const [sum] = await read(device, from, Uint32Array, 4);
  from.destroy();
  return { sum, counts };
}
