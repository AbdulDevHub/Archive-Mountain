/** Flat drawings for the Inside The Mountain page: the tunnel you walk in through and the things standing on each ledge */

const gem = (x: number, y: number, w: number, h: number, tilt: number, light: string, dark: string) =>
  `<g transform="translate(${x} ${y}) rotate(${tilt})"><path d="M${-w / 2} 0V${-h * 0.72}L0 ${-h}V0Z" fill="${light}"/><path d="M${w / 2} 0V${-h * 0.72}L0 ${-h}V0Z" fill="${dark}"/><path d="M${-w / 2} ${-h * 0.72}L0 ${-h}L${-w * 0.12} ${-h * 0.62}Z" fill="#fff" opacity=".55"/></g>`

const crystals = (light: string, dark: string) => gem(38, 120, 26, 66, -24, light, dark) + gem(104, 120, 24, 58, 26, light, dark) + gem(70, 122, 36, 108, 2, light, dark) + gem(130, 122, 18, 34, 34, dark, light)

const lanternAt = (x: number, y: number) =>
  `<circle cx="${x}" cy="${y}" r="46" fill="#ffb04a" opacity=".16"/><circle cx="${x}" cy="${y}" r="27" fill="#ffb04a" opacity=".24"/><path d="M${x - 10} ${y - 12}h20l4 24h-28z" fill="#ffd98a"/><path d="M${x} ${y - 12}h10l4 24h-14z" fill="#ffb950"/><path d="M${x - 12} ${y - 17}h24v5h-24zM${x - 16} ${y + 12}h32v5h-32zM${x - 1.500} ${y - 26}h3v10h-3z" fill="#2a1d17"/>`

const lanternPost = `<path d="M62 124V14h9V124z" fill="#8a5f3c"/><path d="M67 124V14h4V124z" fill="#6d4728"/><path d="M62 18h46v8H62z" fill="#8a5f3c"/><path d="M71 42 90 26h9L71 52z" fill="#6d4728"/>${lanternAt(98, 54)}`

const cart = `<path d="M0 118h190v5H0z" fill="#b9c0c6"/><path d="M14 123h14v8H14zM54 123h14v8H54zM94 123h14v8H94zM134 123h14v8h-14zM170 123h14v8h-14z" fill="#6d4728"/>
  ${gem(70, 60, 22, 40, -14, "#ffd76b", "#f0a92e")}${gem(98, 60, 26, 50, 6, "#9be8ff", "#45b5dd")}${gem(124, 60, 20, 36, 18, "#ffd76b", "#f0a92e")}
  <path d="M38 54h114l-14 48H52z" fill="#7d8890"/><path d="M95 54h57l-14 48H95z" fill="#66717a"/><path d="M34 48h122v9H34z" fill="#aab4bb"/><g fill="#2a1d17"><circle cx="66" cy="107" r="12"/><circle cx="124" cy="107" r="12"/></g><g fill="#b9c0c6"><circle cx="66" cy="107" r="5"/><circle cx="124" cy="107" r="5"/></g>`

const mushroom = (x: number, size: number) =>
  `<g transform="translate(${x} 124) scale(${size})"><circle cy="-48" r="50" fill="#7dffd8" opacity=".13"/><path d="M-7 0-4-44H6L9 0z" fill="#e9f7ee"/><path d="M-34-40Q-28-78 0-80 28-78 34-40z" fill="#5fe3c0"/><path d="M0-80Q28-78 34-40H8z" fill="#34b99a"/><circle cx="-13" cy="-58" r="5" fill="#eafff8"/><circle cx="6" cy="-66" r="4" fill="#eafff8"/></g>`

const crate = (x: number, y: number, s: number) =>
  `<path d="M${x} ${y}h${s}v${-s}h${-s}z" fill="#b98556"/><path d="M${x + s / 2} ${y}h${s / 2}v${-s}h${-s / 2}z" fill="#a8743f"/><path d="M${x} ${y}v${-s}h${s}v${s}zM${x + 5} ${y - 5}h${s - 10}v${10 - s}h${10 - s}zM${x + 5} ${y - 12}l${s - 17} ${17 - s}h7v7l${17 - s} ${s - 17}h-7z" fill="#7a5233" fill-rule="evenodd"/>`

const props: Record<string, string> = {
  lantern: lanternPost,
  cart,
  amethyst: crystals("#c9a7ff", "#8a5be0"),
  aqua: crystals("#9be8ff", "#45b5dd"),
  gold: crystals("#ffd76b", "#f0a92e"),
  mushrooms: mushroom(40, 0.7) + mushroom(96, 1.15) + mushroom(148, 0.55),
  crates: crate(10, 124, 62) + crate(78, 124, 50) + crate(34, 62, 44),
  support: `<path d="M16 124V22h14V124zM150 124V22h14V124z" fill="#8a5f3c"/><path d="M24 124V22h6V124zM158 124V22h6V124z" fill="#6d4728"/><path d="M4 8h172v18H4z" fill="#9c6d45"/><path d="M4 18h172v8H4z" fill="#7a5233"/><path d="M30 56 60 26h12L30 68zM150 56 120 26h-12l42 42z" fill="#7a5233"/>${lanternAt(90, 54)}`,
}

/** The track along the bottom of the page, with one gem per layer. mineCart.ts lays the rail and moves the cart; the page scrolls without it. */
export function renderTrack(gems: readonly [light: string, dark: string][]): string {
  const load = gems.map(([light, dark], i) => `<g class="cart__gem">${gem(-18 + i * (36 / Math.max(1, gems.length - 1)), -29 - (i % 2) * 3, 11, 16 + (i % 3) * 3, -18 + i * 6, light, dark)}</g>`).join("")
  const wheel = (x: number) => `<g transform="translate(${x} -8)"><g class="cart__wheel"><circle r="8" fill="#2a1d17"/><path d="M-6.500 0h13M0-6.500v13" stroke="#b9c0c6" stroke-width="2.500"/><circle r="2.800" fill="#e4e9ec"/></g></g>`
  return `<div class="track" id="track" aria-hidden="true" hidden>
    <svg preserveAspectRatio="none"><path class="track__bank"/><path class="track__ties"/><path class="track__rail"/>${gems.map(([light, dark]) => `<g class="track__gem">${gem(-5, 0, 8, 14, -16, light, dark)}${gem(4, 0, 10, 20, 8, light, dark)}</g>`).join("")}</svg>
    <div class="cart" id="cart"><svg viewBox="-40 -66 80 68">${load}
      <path d="M-29-32h58l-7 22h-44z" fill="#8a969e"/><path d="M0-32h29l-7 22H0z" fill="#6f7b84"/><path d="M-32-36h64v6h-64z" fill="#c3cdd3"/>
      <circle cx="35" cy="-24" r="13" fill="#ffb04a" opacity=".3"/><path d="M31-31h8l2 12H29z" fill="#ffd98a"/><path d="M30-34h10v3H30zM28-19h14v3H28z" fill="#2a1d17"/>
      ${wheel(-15)}${wheel(15)}</svg></div>
  </div>`
}

/** What stands on the left and right of the ledge above each layer */
const LEDGES: Record<string, [left: string, right: string]> = {
  "course-projects": ["", ""],
  papers: ["lantern", "cart"],
  essays: ["gold", "support"],
  labs: ["amethyst", "lantern"],
  ai: ["mushrooms", "amethyst"],
  backend: ["lantern", "aqua"],
  installable: ["aqua", "crates"],
  lake: ["mushrooms", "aqua"],
}

export function ledgeHtml(id: string): string {
  return (LEDGES[id] ?? ["", ""])
    .map((name, i) => (name ? `<svg class="prop prop--${i ? "right" : "left"}" viewBox="0 0 190 132" aria-hidden="true" focusable="false">${props[name]}</svg>` : ""))
    .join("")
}

const arch = (half: number, top: number, fill: string) => `<path d="M${310 - half} 400V${top + half}a${half} ${half} 0 0 1 ${half * 2} 0V400z" fill="${fill}"/>`
const rock = (points: string, fill: string) => `<path d="M${points}z" fill="${fill}"/>`

/** The same timber door as on the island, seen from just outside it */
export const renderEntrance = () => `<svg class="entrance" viewBox="0 0 620 440" aria-hidden="true" focusable="false">
  ${rock("30 400L10 250 90 130 190 60 310 20 440 50 540 140 610 260 590 400", "#8d7a6b")}
  ${rock("310 20L440 50 540 140 610 260 590 400H440L470 200", "#7a685b")}${rock("90 130L190 60 310 20 250 100 160 170", "#a59180")}${rock("10 250L90 130 160 170 110 290", "#97836f")}${rock("540 140L610 260 520 280 470 200", "#6b5a4f")}${rock("310 20L440 50 400 110 250 100", "#8f7c6d")}
  ${arch(140, 116, "#1d1412")}${arch(104, 168, "#38200f")}${arch(74, 212, "#7a3f16")}${arch(46, 252, "#e08a2c")}${arch(26, 284, "#ffd27a")}
  <path d="M302 330 232 440h18l60-110zM318 330l70 110h-18l-60-110z" fill="#c3cad0"/><path d="M288 352h44l4 6h-52zM274 374h72l5 8h-82zM256 402h108l7 11H249z" fill="#8a5f3c"/>
  <path d="M146 404V120h34V404zM440 404V120h34V404z" fill="#9c6d45"/><path d="M165 404V120h15V404zM459 404V120h15V404z" fill="#7a5233"/>
  <path d="M112 84h396v44H112z" fill="#b07f52"/><path d="M112 110h396v18H112z" fill="#8a5f3c"/><path d="M180 176 228 128h22L180 200zM440 176 392 128h-22l70 72z" fill="#7a5233"/>
  <g transform="translate(163 186) scale(1.35)">${lanternAt(0, 0)}</g><g transform="translate(457 186) scale(1.35)">${lanternAt(0, 0)}</g>
  <g transform="translate(20 300)">${props.gold}</g><g transform="translate(468 304)">${props.amethyst}</g>
</svg>`
