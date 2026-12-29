/**
 * The shoe in the studio room: one low court sneaker, drawn by a fragment shader. The toe points along x.
 * With uPick on, a pixel holds the number of the part under it instead of a colour (see PARTS in studio.js).
 */
export const SHOE = `
uniform vec3 uStand;
uniform vec3 uLook;
uniform vec3 uUpper;
uniform vec3 uSole;
uniform vec3 uLaces;
uniform vec3 uGlow;
uniform vec2 uShift;
uniform float uPick;
uniform float uLit;
uniform float uGlowing;
float smax(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * 0.25; }
float smin(float a, float b, float k) { return -smax(-a, -b, k); }
float bump(float x, float at, float wide) { float d = (x - at) / wide; return exp(-d * d); }
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
vec2 nearer(vec2 a, vec2 b) { return a.x < b.x ? a : b; }
/** The outline of a foot seen from above: a small circle at the heel, a larger one at the toes */
float foot(vec2 p) {
  vec2 q = vec2(abs(p.y - 0.07 * cos(p.x * 1.5) + 0.03), p.x + 1.08);
  const float h = 1.97, b = -0.066, a = 0.99782;
  float k = dot(q, vec2(-b, a)), d;
  if (k < 0.0) d = length(q) - 0.4;
  else if (k > a * h) d = length(q - vec2(0.0, h)) - 0.53;
  else d = dot(q, vec2(a, b)) - 0.4;
  return d + 0.05 * bump(p.x, -0.2, 0.42);
}
/** How high the upper stands at each point along the shoe: heel, ankle, throat, toes */
float height(float x) {
  return mix(1.12, 0.64, smoothstep(-0.45, 0.95, x)) + 0.2 * bump(x, -1.55, 0.34) - 0.1 * bump(x, -0.78, 0.3) - 0.1 * smoothstep(0.9, 1.5, x);
}
float middle(float x) { return 0.07 * cos(x * 1.5) - 0.03; }
vec2 map(vec3 p) {
  float spring = max(p.x - 0.55, 0.0);
  p.y -= 0.13 * spring * spring + 0.03 * smoothstep(-1.0, -1.5, p.x);
  float z = p.z - middle(p.x);
  float plan = foot(p.xz);
  // The sole, with a groove along its side
  float side = plan - 0.005 + 0.012 * bump(p.y, 0.225, 0.012);
  vec2 hit = vec2(smax(side, abs(p.y - 0.21) - 0.13, 0.07), 2.0);
  float tread = 0.012 * smoothstep(0.1, 0.7, sin(p.x * 42.0)) * smoothstep(-0.06, 0.0, plan);
  hit = nearer(hit, vec2(smax(plan + 0.004 + tread, abs(p.y - 0.05) - 0.05, 0.03), 3.0));
  // The upper leans in as it rises
  float top = height(p.x);
  float lean = 0.035 + 0.3 * max(p.y - 0.3, 0.0) * mix(0.32, 0.85, smoothstep(-0.9, 0.4, p.x));
  float dome = p.y - top + z * z * mix(0.15, 1.25, smoothstep(-0.5, 0.1, p.x));
  float skin = smax(plan + lean, dome * 0.86, mix(0.12, 0.4, smoothstep(-0.35, 0.7, p.x)));
  skin = max(skin, 0.2 - p.y);
  // Where the foot goes in
  vec2 way = vec2(p.x + 0.75, z);
  float hole = (length(way / vec2(0.5, 0.235)) - 1.0) * 0.235;
  float shoe = smax(skin, -max(hole, 0.42 - p.y), 0.09);
  // Panels sit a little proud of the leather under them
  float toe = p.x - 0.78 - 0.9 * z * z + 0.18 * (p.y - 0.5);
  float heel = -p.x - 0.98 + 0.42 * (p.y - 0.75);
  float eye = max(0.085 - abs(z), max(abs(z) - 0.235 - 0.16 * max(0.1 - p.x, 0.0), p.x - 0.6));
  float saddle = max(p.x - 0.16 - 0.25 * (p.y - 0.6), 0.2 - abs(z));
  float quarter = max(smin(eye, saddle, 0.16), 0.25 * (p.y - 0.6) - 0.36 - p.x);
  float panel = min(min(-toe, -heel), quarter);
  float proud = 0.02 * smoothstep(0.012, -0.012, panel) * smoothstep(0.02, 0.07, hole);
  float isIn = step(hole, 0.012) * step(0.4, p.y);
  float slot = 0.03 * smoothstep(0.09, 0.075, abs(z)) * smoothstep(-0.4, -0.36, p.x) * smoothstep(0.6, 0.56, p.x);
  hit = nearer(hit, vec2(shoe - proud + slot, isIn > 0.5 ? 5.0 : slot > 0.002 ? 6.0 : panel < 0.0 ? 1.0 : 0.0));
  // The tongue leans back over the opening
  vec3 t = p - vec3(-0.4, 1.14, middle(-0.4));
  t.xy = mat2(0.88, 0.47, -0.47, 0.88) * t.xy;
  t.x += 0.9 * t.z * t.z;
  hit = nearer(hit, vec2(box(t, vec3(0.055, 0.26, 0.2), 0.055), 6.0));
  // Five rows of laces, then a bow
  float row = clamp(floor((p.x + 0.27) / 0.17 + 0.5), 0.0, 4.0);
  float x = row * 0.17 - 0.27;
  float over = p.y - height(p.x) + z * z * 1.25 - 0.045;
  float cross = p.x - x - 0.16 * z * (mod(row, 2.0) * 2.0 - 1.0);
  vec2 flat2 = abs(vec2(cross, over)) - vec2(0.03, 0.006);
  float lace = max(length(max(flat2, 0.0)) - 0.017, abs(z) - 0.185);
  vec3 q = p - vec3(-0.31, 1.18, middle(-0.31));
  q.z = abs(q.z);
  vec3 l = q - vec3(0.05, -0.005 - 0.55 * q.z * q.z, 0.17);
  l.xz = mat2(0.93, -0.37, 0.37, 0.93) * l.xz;
  float loop = length(vec2(length(l.xz * vec2(1.0, 0.52)) - 0.075, l.y)) - 0.021;
  lace = min(lace, loop * 0.8);
  lace = smin(lace, length(q * vec3(1.0, 1.0, 0.8)) - 0.045, 0.03);
  hit = nearer(hit, vec2(lace, 4.0));
  hit.x *= 0.8;
  return hit;
}
float group(float m) { return m > 3.5 && m < 4.5 ? 3.0 : m > 1.5 && m < 3.5 ? 2.0 : 1.0; }
void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uSize) / uSize.y - uShift;
  vec3 ahead = normalize(uLook - uStand);
  vec3 right = normalize(cross(ahead, vec3(0, 1, 0)));
  vec3 up = cross(right, ahead);
  vec3 go = normalize(ahead * 3.2 + right * p.x + up * p.y);
  // The floor: a soft shadow under the shoe and a little of its colour
  float floorAt = go.y < -0.001 ? -uStand.y / go.y : -1.0;
  vec4 under = vec4(0.0);
  if (floorAt > 0.0) {
    vec3 at = uStand + go * floorAt;
    float d = max(foot(at.xz * vec2(1.0, 0.92)), 0.0);
    float shade = 0.5 * exp(-d * 9.0) + 0.07 * exp(-d * 2.6);
    float glow = 0.2 * exp(-d * 1.3) * uGlowing;
    float all = shade + glow * (1.0 - shade);
    under = vec4(uGlow * glow * (1.0 - shade) + vec3(0.03) * shade, all);
  }
  // Only look inside the ball around the shoe
  vec3 from = uStand - vec3(0.0, 0.55, 0.0);
  float b = dot(from, go);
  float room = b * b - dot(from, from) + 2.9;
  if (room < 0.0) { gl_FragColor = uPick > 0.5 ? vec4(0) : under; return; }
  float far = max(0.0, -b - sqrt(room)), last = -b + sqrt(room);
  float closest = 1.0, near = far;
  vec2 hit = vec2(1.0, 0.0);
  for (int i = 0; i < 100; i++) {
    hit = map(uStand + go * far);
    if (hit.x / far * 3.2 < closest) { closest = hit.x / far * 3.2; near = far; }
    if (hit.x < 0.0009 || far > last) break;
    far += hit.x;
  }
  bool isHit = hit.x < 0.004 && far < last;
  if (uPick > 0.5) { gl_FragColor = vec4(isHit ? group(hit.y) / 255.0 : 0.0, 0.0, 0.0, 1.0); return; }
  float cover = isHit ? 1.0 : 1.0 - smoothstep(0.0, 2.4 / uSize.y, closest);
  if (cover < 0.01) { gl_FragColor = under; return; }
  // A ray that only brushes the edge takes the colour of the place it brushed
  if (!isHit) { far = near; hit = map(uStand + go * far); }
  vec3 at = uStand + go * far;
  vec2 e = vec2(0.0015, -0.0015);
  vec3 n = normalize(e.xyy * map(at + e.xyy).x + e.yyx * map(at + e.yyx).x + e.yxy * map(at + e.yxy).x + e.xxx * map(at + e.xxx).x);
  float m = hit.y, sheen = 0.1;
  vec3 paper = vec3(0.93, 0.92, 0.89);
  vec3 color = uUpper;
  if (m < 0.5) color = mix(uUpper, paper, 0.82);
  else if (m < 1.5) {
    sheen = 0.16;
    // Air holes over the toes
    vec2 toes = vec2(at.x, at.z - 0.03);
    vec2 hole = (floor(toes / 0.085) + 0.5) * 0.085;
    if (length(hole - vec2(0.98, 0.0)) < 0.24) color *= mix(0.45, 1.0, smoothstep(0.011, 0.017, length(toes - hole)));
  }
  else if (m < 2.5) color = uSole;
  else if (m < 3.5) { color = uSole * 0.62; sheen = 0.04; }
  else if (m < 4.5) { color = uLaces; sheen = 0.03; }
  else if (m < 5.5) { color = mix(uUpper, paper, 0.55) * 0.75; sheen = 0.0; }
  else { color = mix(uUpper, paper, 0.7); sheen = 0.02; }
  float isLit = step(abs(group(m) - uLit), 0.1);
  // A soft box above your left shoulder, so the shoe turns under the lamp as on a turntable
  float shade = 0.0;
  for (int i = 1; i <= 4; i++) { float s = 0.05 * float(i) * float(i) * 0.6; shade += clamp(map(at + n * s).x / s, 0.0, 1.0) * 0.25; }
  shade = mix(0.35, 1.0, shade);
  vec3 lamp = normalize(vec3(-ahead.x, 0.0, -ahead.z) * 0.75 - right * 0.4 + vec3(0.0, 0.95, 0.0));
  float day = clamp(dot(n, lamp) * 0.75 + 0.25, 0.0, 1.0);
  float dark = 1.0, s = 0.04;
  for (int i = 0; i < 14; i++) { float d = map(at + lamp * s).x; dark = min(dark, 5.0 * d / s); s += clamp(d, 0.03, 0.16); }
  day *= mix(0.3, 1.0, smoothstep(0.0, 1.0, dark));
  float rim = pow(1.0 - max(dot(n, -go), 0.0), 3.0);
  color *= day * vec3(0.86, 0.85, 0.83) + shade * (vec3(0.3, 0.31, 0.33) + 0.12 * n.y);
  vec3 bounce = reflect(go, n);
  color += (smoothstep(0.35, 0.95, dot(bounce, lamp)) * sheen + rim * 0.12) * shade;
  color += isLit * (0.06 + rim * 0.5);
  color = pow(clamp(color, 0.0, 1.0), vec3(0.4545));
  gl_FragColor = vec4(color * cover, cover) + under * (1.0 - cover);
}`
