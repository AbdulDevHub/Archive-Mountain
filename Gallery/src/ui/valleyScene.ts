/**
 * The little landscape at the top of a valley's panel: the same peaks, pines and landmarks as the island, drawn flat.
 * Everything for every season is in the drawing; panel.css shows and colours it from data-time and data-season on <html>.
 */
import type { LandmarkKind, Section } from "../data/sections.ts"

const WIDTH = 980
const HEIGHT = 190

const shape = (points: string, fill: string) => `<path d="M${points}z" fill="${fill}"/>`
/** The same, but coloured by panel.css */
const tinted = (points: string, name: string) => `<path d="M${points}z" class="scene__${name}"/>`

/** A snow-capped peak with a light side and a dark side */
function peak(x: number, top: number, half: number): string {
  const base = HEIGHT
  const cap = (base - top) * 0.3
  const w = (half * cap) / (base - top)
  return (
    shape(`${x} ${top}L${x - half} ${base}H${x + half}`, "#a9b4bd") +
    shape(`${x} ${top}L${x + half} ${base}H${x + half * 0.15}`, "#8795a3") +
    shape(`${x} ${top}L${x - w} ${top + cap}l${w * 0.6} ${-cap * 0.2}l${w * 0.45} ${cap * 0.35}l${w * 0.5} ${-cap * 0.4}L${x + w} ${top + cap}`, "#fff") +
    shape(`${x} ${top}L${x + w} ${top + cap}l${-w * 0.45} ${-cap * 0.25}`, "#dbe8f2")
  )
}

/** Three stacked triangles, lit from the left like the trees on the island */
function pine(x: number, y: number, size: number, dark = false): string {
  const [light, shade] = dark ? ["far-pine", "far-pine-shade"] : ["pine", "pine-shade"]
  const tier = (top: number, half: number, height: number) =>
    tinted(`${x} ${y - top * size}l${-half * size} ${height * size}h${half * 2 * size}`, light) +
    tinted(`${x} ${y - top * size}v${height * size}h${half * size}`, shade) +
    // Snow on the tip of each tier
    tinted(`${x} ${y - top * size}l${-half * size * 0.5} ${height * size * 0.5}l${half * size * 0.3} ${-height * size * 0.08}l${half * size * 0.25} ${height * size * 0.14}l${half * size * 0.2} ${-height * size * 0.12}l${half * size * 0.25} ${height * size * 0.06}`, "snow")
  return `<path d="M${x - size * 0.07} ${y}h${size * 0.14}v${-size * 0.2}h${-size * 0.14}z" fill="#7a5233"/>` + tier(0.72, 0.36, 0.56) + tier(1.02, 0.29, 0.48) + tier(1.28, 0.2, 0.4)
}

/** A round low-poly tree: blossom in spring, green in summer, fiery in autumn, frosted in winter */
function roundTree(x: number, y: number, size: number, kind: 1 | 2): string {
  const at = (points: readonly (readonly [number, number])[]) => points.map(([px, py]) => `${(x + px * size).toFixed(1)} ${(y + py * size).toFixed(1)}`).join("L")
  const crown = [[-0.46, -0.62], [-0.3, -1], [0.04, -1.16], [0.36, -0.98], [0.47, -0.6], [0.24, -0.34], [-0.24, -0.34]] as const
  return (
    shape(at([[-0.06, 0], [-0.05, -0.5], [0.05, -0.5], [0.06, 0]]), "#7a5233") +
    tinted(at(crown), `leaf-${kind}`) +
    `<path d="M${at([[0.04, -1.16], [0.36, -0.98], [0.47, -0.6], [0.24, -0.34], [0.02, -0.34], [0.12, -0.72]])}z" fill="#1b2a3a" opacity=".13"/>` +
    tinted(at([[-0.42, -0.72], [-0.3, -1], [0.04, -1.16], [0.36, -0.98], [0.43, -0.74], [0.2, -0.86], [0, -0.78], [-0.2, -0.88]]), "snow")
  )
}

/** Steady made-up numbers, so the scene is the same every time */
const scatter = (i: number, step: number, range: number) => (i * step) % range

/** What drifts through the air in each season: petals, fireflies, leaves or snow */
function weather(): string {
  const bits = (name: string, count: number, bit: (i: number) => string) =>
    `<g class="scene__air scene__air--${name}">${Array.from({ length: count }, (_, i) => `<g transform="translate(${scatter(i, 397, WIDTH)} ${12 + scatter(i, 71, 150)})"><g style="animation-delay:${-(i % 7) * 1.3}s">${bit(i)}</g></g>`).join("")}</g>`
  return (
    bits("spring", 22, (i) => `<path d="M0 0q5-6 10 0-5 6-10 0z" fill="${i % 2 ? "#fff" : "#ff9cc2"}" transform="rotate(${i * 47})"/>`) +
    bits("summer", 16, () => `<circle r="7" fill="#fff3a0" opacity=".35"/><circle r="2.800" fill="#fff8c4"/>`) +
    bits("autumn", 20, (i) => `<path d="M0-7 6 0 0 7-5 0z" fill="${["#e8862e", "#c23b2e", "#f2b53a"][i % 3]}" transform="rotate(${i * 53})"/>`) +
    bits("winter", 34, (i) => `<circle r="${2 + (i % 3)}" fill="#fff"/>`)
  )
}

const STARS = Array.from({ length: 26 }, (_, i) => `<circle cx="${scatter(i, 229, WIDTH)}" cy="${6 + scatter(i, 37, 84)}" r="${1.3 + (i % 3) * 0.6}"/>`).join("")

const LANDMARKS: Record<LandmarkKind, string> = {
  village:
    shape("0 0V-34L22-54L44-34V0", "#f7e6cc") + shape("44 0V-34L70-40V0", "#e2c9a3") + shape("-6-32L22-58L50-32", "#e07a5f") + shape("22-58L50-32L78-38L50-62", "#c4614a") +
    `<path class="scene__window" d="M12-24h12v12H12z"/>` + shape("92 0V-24L108-40L124-24V0", "#fff3dd") + shape("87-22L108-44L129-22", "#d96a50") + `<path class="scene__window" d="M103-18h10v10h-10z"/>`,
  windmill:
    shape("30 0L38-74H62L70 0", "#fff3dd") + shape("50 0V-74H62L70 0", "#e6d3b3") + shape("34-72L50-92L66-72", "#8b5cf6") + `<path class="scene__window" d="M45-40h10v14H45z"/>` +
    [28, 118, 208, 298].map((turn) => `<path d="M-3 0V-12H-12V-52H3V0z" transform="translate(50 -72) rotate(${turn})" fill="#fff" stroke="#b98556" stroke-width="2"/>`).join("") + `<circle cx="50" cy="-72" r="5" fill="#7a5233"/>`,
  castle:
    shape("22 0V-46H98V0", "#d5dbe4") + shape("60 0V-46H98V0", "#bcc5d2") + shape("0 0V-66H28V0", "#e6eaf0") + shape("14 0V-66H28V0", "#c9d1dc") + shape("92 0V-66H120V0", "#d5dbe4") + shape("106 0V-66H120V0", "#b3bdcb") +
    shape("-5-66L14-96L33-66", "#2f6fe0") + shape("87-66L106-96L125-66", "#2560c8") + `<path d="M48 0V-20a12 12 0 0 1 24 0V0z" fill="#7a5233"/><path class="scene__window" d="M9-50h10v14H9zM101-50h10v14h-10z"/>`,
  lighthouse:
    shape("34 0L42-80H66L74 0", "#fff") + shape("54 0V-80H66L74 0", "#dfe6ee") + shape("37-28L39.500-54H68.500L71-28", "#ef476f") + shape("54-28V-54H68.500L71-28", "#d13559") +
    `<path class="scene__window" d="M44-80h20v-16H44z"/>` + shape("40-95L54-110L68-95", "#1b2a3a") + shape("36-78H72V-84H36", "#1b2a3a"),
}

export function valleySceneHtml({ grass, landmark }: Section): string {
  const back = [430, 470, 505, 548, 590, 640, 905, 940, 972].map((x, i) => pine(x, 160 + (i % 3) * 3, 44 + (i % 2) * 10, true)).join("")
  const front = [452, 612, 928].map((x, i) => pine(x, 186, 62 + (i % 3) * 9)).join("") + [530, 872, 968].map((x, i) => roundTree(x, 187, 60 + (i % 2) * 10, i % 2 ? 2 : 1)).join("")
  return `<svg class="scene" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <defs><linearGradient id="scene-sky" x2="0" y2="1"><stop class="scene__sky-top"/><stop class="scene__sky-low" offset=".85"/></linearGradient></defs>
    <rect fill="url(#scene-sky)" width="${WIDTH}" height="${HEIGHT}"/>
    <g class="scene__stars" fill="#fff">${STARS}</g>
    <g class="scene__disc"><circle r="44" opacity=".22"/><circle r="24"/><path class="scene__crater" d="M-9-8a5 5 0 1 0 .1 0zM6 2a7 7 0 1 0 .1 0z"/></g>
    <g class="scene__land">
      <g class="scene__cloud"><path d="M150 52l18-14 24 4 14-12 26 8 12 14zM600 34l14-10 20 3 12-9 22 6 10 10z"/></g>
      ${peak(300, 52, 190)}${peak(860, 40, 180)}${peak(560, 22, 230)}${peak(60, 74, 170)}
      ${shape(`0 160L180 138L420 156L640 140L980 158V${HEIGHT}H0`, "#7fae74")}
      ${tinted(`0 160L180 138L420 156L640 140L980 158V${HEIGHT}H0`, "frost")}
      ${back}
      <path d="M0 176L240 158L520 172L760 156L980 168V${HEIGHT}H0z" fill="${grass}"/>
      ${tinted(`0 176L240 158L520 172L760 156L980 168V${HEIGHT}H0`, "meadow")}
      <path d="M520 172L760 156L980 168V${HEIGHT}H620z" fill="#1b2a3a" opacity=".07"/>
      <g transform="translate(706 166)">${LANDMARKS[landmark]}</g>
      ${front}
    </g>
    ${weather()}
  </svg>`
}

/** What the season leaves on the beam between the scene and the photos: blossom, ivy, fallen leaves, or snow with icicles */
export function boardTrimHtml(): string {
  const W = 320
  const season = (name: string, body: string) =>
    `<svg class="trim trim--${name}" width="100%" height="46" aria-hidden="true"><defs><pattern id="trim-${name}" width="${W}" height="46" patternUnits="userSpaceOnUse">${body}</pattern></defs><rect width="100%" height="46" fill="url(#trim-${name})"/></svg>`
  const vine = (colour: string) => `<path d="M0 16Q40 6 80 16T160 16 240 16 320 16" fill="none" stroke="${colour}" stroke-width="4"/>`
  const leaf = (x: number, y: number, turn: number, size: number, colour: string) => `<path d="M0 0Q-9-12 0-24 9-12 0 0z" transform="translate(${x} ${y}) rotate(${turn}) scale(${size})" fill="${colour}"/>`
  const flower = (x: number, y: number, size: number, colour: string) =>
    `<g transform="translate(${x} ${y}) scale(${size})">${[0, 72, 144, 216, 288].map((turn) => `<ellipse cy="-6" rx="4.500" ry="6" transform="rotate(${turn})" fill="${colour}"/>`).join("")}<circle r="3.200" fill="#ffd23f"/></g>`
  return (
    season("spring", vine("#6f9a4c") + [[34, 11], [118, 20], [206, 10], [288, 19]].map(([x, y], i) => leaf(x + 14, y, i % 2 ? 130 : 60, 0.8, "#8fcb63") + flower(x, y, 1.15, i % 2 ? "#fff" : "#ff9cc2")).join("") + flower(76, 17, 0.8, "#fbc3d9") + flower(250, 17, 0.8, "#fbc3d9")) +
    season("summer", vine("#4d8544") + Array.from({ length: 13 }, (_, i) => leaf(12 + i * 24.6, 15 + (i % 2) * 2, i % 2 ? 165 + (i % 3) * 14 : 20 + (i % 3) * 12, 0.72 + (i % 3) * 0.13, ["#6fb35a", "#5fa552", "#86c25e"][i % 3])).join("")) +
    season("autumn", [[22, 18, 70, "#e8862e"], [50, 21, 110, "#c23b2e"], [96, 17, 40, "#f2b53a"], [150, 22, 95, "#d9542b"], [178, 17, 60, "#f2b53a"], [222, 21, 120, "#e8862e"], [262, 17, 80, "#c23b2e"], [300, 22, 100, "#e8862e"]].map(([x, y, turn, colour]) => leaf(x as number, y as number, turn as number, 1.1, colour as string)).join("")) +
    season("winter", '<path d="M0 6Q30-1 64 5T140 4 214 6 280 3 320 6V17Q306 22 296 18L291 32 286 18Q262 23 240 18L234 42 227 18Q196 24 170 18L165 30 160 18Q128 23 104 18L98 40 91 18Q70 23 50 18L45 29 40 18Q18 22 0 17z" fill="#f4faff"/><path d="M0 13Q18 18 40 14T104 14 170 14 240 14 296 14 320 13V17Q306 22 296 18 262 23 240 18 196 24 170 18 128 23 104 18 70 23 50 18 18 22 0 17z" fill="#cfe3f3"/>')
  )
}
