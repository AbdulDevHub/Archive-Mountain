/** The little landscape at the top of a valley's panel: the same peaks, pines and landmarks as the island, drawn flat */
import type { LandmarkKind, Section } from "../data/sections.ts"

const WIDTH = 980
const HEIGHT = 190

const shape = (points: string, fill: string) => `<path d="M${points}z" fill="${fill}"/>`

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
  const [light, shade] = dark ? ["#3f7d54", "#2f6545"] : ["#4f9a5f", "#3b7f50"]
  const tier = (top: number, half: number, height: number) =>
    shape(`${x} ${y - top * size}l${-half * size} ${height * size}h${half * 2 * size}`, light) + shape(`${x} ${y - top * size}v${height * size}h${half * size}`, shade)
  return `<path d="M${x - size * 0.07} ${y}h${size * 0.14}v${-size * 0.2}h${-size * 0.14}z" fill="#7a5233"/>` + tier(0.72, 0.36, 0.56) + tier(1.02, 0.29, 0.48) + tier(1.28, 0.2, 0.4)
}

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
  const front = [452, 528, 612, 878, 928, 965].map((x, i) => pine(x, 186, 62 + (i % 3) * 9)).join("")
  return `<svg class="scene" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <rect class="scene__sky" width="${WIDTH}" height="${HEIGHT}"/>
    <g class="scene__land">
      <g fill="#fff" class="scene__cloud"><path d="M150 52l18-14 24 4 14-12 26 8 12 14zM600 34l14-10 20 3 12-9 22 6 10 10z"/></g>
      ${peak(300, 52, 190)}${peak(860, 40, 180)}${peak(560, 22, 230)}${peak(60, 74, 170)}
      ${shape(`0 160L180 138L420 156L640 140L980 158V${HEIGHT}H0`, "#7fae74")}
      ${back}
      <path d="M0 176L240 158L520 172L760 156L980 168V${HEIGHT}H0z" fill="${grass}"/>
      <path d="M520 172L760 156L980 168V${HEIGHT}H620z" fill="#1b2a3a" opacity=".07"/>
      <g transform="translate(706 166)">${LANDMARKS[landmark]}</g>
      ${front}
    </g>
  </svg>`
}
