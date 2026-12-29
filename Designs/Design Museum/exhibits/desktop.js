import { clamp, ease, isStill, loop, mix } from "./helpers.js"

/** Weight at rest and right under the pointer, as on the original page */
const LINES = { small: [100, 500], big: [400, 900] }
/** How far the swelling reaches: letters in font sizes, icons in icon widths */
const REACH = { letter: 1.1, icon: 1.2 }
const LIFT = 15

/** One curve for letters and icons: 1 at the pointer, almost 0 two reaches away */
const swell = (distance, reach) => Math.exp(-((distance / reach) ** 2))

const letters = (text) => [...text].map((c) => `<span>${c === " " ? "&nbsp;" : c}</span>`).join("")

const ICONS = {
  files: '<path d="M4 13a4 4 0 0 1 4-4h9l5 5h18a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#3b9dd0"/><path d="M4 19h40v17a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z" fill="#71cdf5"/>',
  numbers: '<rect x="2" y="2" width="44" height="44" rx="11" fill="#e5e7eb"/><rect x="5" y="5" width="38" height="38" rx="8" fill="#1e1e1e"/><path d="m12 15 6 6-6 6M22 28h9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  phone: '<rect x="2" y="2" width="44" height="44" rx="11" fill="#fff"/><rect x="15" y="8" width="18" height="32" rx="5" fill="#5239cc"/><path d="M21 12h6" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/><path d="M19 35h10" stroke="#a9b8ff" stroke-width="4" stroke-linecap="round"/>',
  theme: '<rect x="2" y="2" width="44" height="44" rx="11" fill="#ffc030"/><circle cx="24" cy="24" r="12" fill="#fff"/><path d="M24 12a12 12 0 0 1 0 24z" fill="#1c1b4d"/>',
  bin: '<path d="M9 12h30l-3 28a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z" fill="#dfe5f5"/><path d="M18 19l1 18M24 19v18M30 19l-1 18" stroke="#8b97bd" stroke-width="2.500" stroke-linecap="round"/><path d="M19 8V5h10v3" fill="none" stroke="#dfe5f5" stroke-width="3"/><rect x="6" y="8" width="36" height="6" rx="3" fill="#fff"/>',
}

const COLOURS = [
  ["Violet Sky", "#5239cc"],
  ["Deep Blue", "#012a96"],
  ["Pale Ridge", "#3f6abe"],
  ["Headline", "#e5e7eb"],
  ["Folder", "#71cdf5"],
  ["Selected", "#dbeafe"],
  ["Side Panel", "#f9fafb"],
  ["Dark Window", "#1e1e1e"],
]

/** What opens from the dock. The windows hold the facts about the design itself. */
const WINDOWS = {
  files: {
    title: "Files",
    body: `<div class="desk__side" role="group" aria-label="Show">
        <button type="button" data-page="colours" aria-pressed="true">Colours</button>
        <button type="button" data-page="type" aria-pressed="false">Type</button>
      </div>
      <div class="desk__pages" data-own-keys tabindex="0" role="region" aria-label="What is in the folder">
        <ul class="desk__colours" data-shows="colours">${COLOURS.map(([name, hex]) => `<li><i style="background: ${hex}"></i>${name}<code>${hex}</code></li>`).join("")}</ul>
        <ul class="desk__type" data-shows="type" hidden>
          <li><b style="font: italic 400 2.750rem/1 Georama, sans-serif">portfolio</b>Georama italic, 128px, for one word</li>
          <li><b style="font: 100 1.750rem/1.200 Georama, sans-serif">welcome to my</b>Georama thin, 30px, for the line above it</li>
          <li><b style="font-size: 1rem">Everything Else</b>One plain sans at 14px, so it reads as a computer</li>
        </ul>
      </div>`,
  },
  numbers: {
    title: "Numbers",
    body: `<div class="desk__terminal" data-own-keys tabindex="0" role="region" aria-label="Measured on the original page">
        <p><b>visitor %</b> show swelling</p>
        <dl>
          <div><dt>Big word</dt><dd>weight 400 to 900</dd></div>
          <div><dt>Thin line</dt><dd>weight 100 to 500</dd></div>
          <div><dt>Icons</dt><dd>25% larger, ${LIFT}px up</dd></div>
          <div><dt>Reach</dt><dd>about five letters, or two icons</dd></div>
        </dl>
      </div>`,
  },
  phone: {
    title: "On A Phone",
    body: `<div class="desk__phone">
        <svg viewBox="0 0 90 160" aria-hidden="true"><rect width="90" height="160" rx="16" fill="#0b0d1f"/><rect x="4" y="4" width="82" height="152" rx="12.500" fill="#2f2bb0"/><path d="M4 92C34 84 50 50 86 40v104a12.500 12.500 0 0 1-12.500 12H16.500A12.500 12.500 0 0 1 4 144z" fill="#0a3aa8"/><rect x="29" y="8" width="32" height="8" rx="4" fill="#0b0d1f"/><rect x="11" y="24" width="14" height="14" rx="4" fill="#ffc030"/><rect x="31" y="24" width="14" height="14" rx="4" fill="#1e1e1e"/><path d="M24 80h42" stroke="#e5e7eb" stroke-width="8" stroke-linecap="round"/><path d="M31 67h28" stroke="#e5e7eb" stroke-width="1.500" stroke-linecap="round"/><rect x="9" y="130" width="72" height="20" rx="7" fill="#ffffff4d"/><g fill="#fff"><rect x="13" y="133.500" width="13" height="13" rx="4"/><rect x="30" y="133.500" width="13" height="13" rx="4"/><rect x="47" y="133.500" width="13" height="13" rx="4"/><rect x="64" y="133.500" width="13" height="13" rx="4"/></g></svg>
        <p>The desktop becomes a phone's home screen. The dock keeps four large icons, and each window fills the screen with a way back at the top.</p>
      </div>`,
  },
  bin: {
    title: "Bin",
    body: `<div class="desk__bin" data-own-keys tabindex="0" role="region" aria-label="Left out of this copy"><ul>
        <li><b>Folders only a mouse can open.</b> Here every icon is a button.</li>
        <li><b>Windows that slide off the screen.</b> Here they stop at the edge, so you can always close them.</li>
        <li><b>A real computer's icons and wallpaper.</b> These were drawn for this room.</li>
      </ul></div>`,
  },
}

const DOCK = [
  ["files", "Files"],
  ["numbers", "Numbers"],
  ["phone", "On A Phone"],
  ["theme", "Dark Windows"],
  ["bin", "Bin"],
]

/** Where each window opens, as a share of the free space around it */
const PLACES = { files: [0.18, 0.22], numbers: [0.82, 0.3], phone: [0.5, 0.12], bin: [0.3, 0.6] }

export default function mount(stage) {
  stage.innerHTML = `<svg class="desk__wall" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="desk-sky" x2="0" y2="1"><stop stop-color="#2315a4" /><stop offset="0.45" stop-color="#5239cc" /><stop offset="0.8" stop-color="#7a6fd6" /></linearGradient>
        <linearGradient id="desk-far" x2="0.6" y2="1"><stop stop-color="#5f86e0" /><stop offset="0.4" stop-color="#1c49b8" /><stop offset="1" stop-color="#020a53" /></linearGradient>
        <linearGradient id="desk-near" x2="0.9" y2="1"><stop stop-color="#020a53" /><stop offset="0.5" stop-color="#0137b4" /><stop offset="1" stop-color="#3f6abe" /></linearGradient>
      </defs>
      <path d="M0 0h300v200H0z" fill="url(#desk-sky)" />
      <path d="M0 96C70 60 120 118 190 74S270 20 300 22v178H0z" fill="url(#desk-far)" />
      <path d="M0 150C60 168 110 112 170 122s90 26 130-14v92H0z" fill="url(#desk-near)" />
    </svg>
    <header class="desk__bar"><strong>Portfolio</strong><time></time></header>
    <h3 class="desk__title" aria-label="The letters near you get heavier.">
      <span class="desk__small" aria-hidden="true">${letters("The letters near you get")}</span>
      <span class="desk__big" aria-hidden="true">${letters("heavier.")}</span>
    </h3>
    ${Object.entries(WINDOWS)
      .map(
        ([id, { title, body }]) => `<section class="desk__window desk__window--${id}" data-window="${id}" aria-label="${title}" tabindex="-1" hidden>
        <header><button type="button" class="desk__close" aria-label="Close ${title}"><i></i><i></i><i></i><span>Back</span></button><h4>${title}</h4></header>
        <div class="desk__body">${body}</div>
      </section>`,
      )
      .join("")}
    <div class="desk__dock">${DOCK.map(
      ([id, name]) => `<button type="button" data-open="${id}" aria-label="${name}" ${id === "theme" ? 'aria-pressed="false"' : 'aria-expanded="false"'}><svg viewBox="0 0 48 48" aria-hidden="true">${ICONS[id]}</svg><span class="desk__tip" aria-hidden="true">${name}</span></button>`,
    ).join("")}</div>`

  const $ = (selector) => stage.querySelector(selector)
  const clock = $("time")
  const dock = $(".desk__dock")
  const icons = [...dock.children].map((el) => ({ el, at: 0, now: 0 }))
  const lines = [
    { el: $(".desk__small"), range: LINES.small },
    { el: $(".desk__big"), range: LINES.big },
  ].map((line) => ({ ...line, letters: [...line.el.children].map((el) => ({ el, at: 0, now: 0, weight: 0 })), reach: 1, isOver: false }))
  const windows = new Map([...stage.querySelectorAll("[data-window]")].map((el) => [el.dataset.window, el]))
  let iconReach = 60
  let isOverDock = false
  let pointer = 0
  /** Until somebody points at the piece, a slow sweep shows what the word does */
  let isShowing = true

  // ---------- Swelling ----------
  /** Measured at rest and kept: a letter that is measured while it swells chases its own movement */
  function measure() {
    const left = stage.getBoundingClientRect().left
    const middle = (el) => {
      const box = el.getBoundingClientRect()
      return box.left - left + box.width / 2
    }
    for (const line of lines) {
      for (const letter of line.letters) letter.el.style.fontWeight = letter.weight = line.range[0]
      for (const letter of line.letters) letter.at = middle(letter.el)
      line.reach = parseFloat(getComputedStyle(line.el).fontSize) * REACH.letter
    }
    for (const icon of icons) icon.at = middle(icon.el)
    iconReach = icons[0].el.offsetWidth * REACH.icon
  }

  function point(e) {
    if (stage.contains(e.target)) isShowing = false
    pointer = e.clientX - stage.getBoundingClientRect().left
    isOverDock = Boolean(e.target.closest?.(".desk__dock"))
    for (const line of lines) line.isOver = line.el.contains(e.target)
  }
  function leave() {
    isOverDock = false
    for (const line of lines) line.isOver = false
  }
  stage.addEventListener("pointermove", point)
  stage.addEventListener("pointerdown", point)
  stage.addEventListener("pointerleave", leave)
  // A finger that lifts leaves no pointer behind
  stage.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && leave())

  let told = 0
  const ticker = loop((time, seconds) => {
    if (performance.now() > told) {
      told = performance.now() + 5000
      clock.textContent = new Date().toLocaleString("en", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).replaceAll(",", "")
    }
    const step = isStill.matches ? 1 : ease(14, seconds)
    for (const [n, line] of lines.entries()) {
      const isSwept = isShowing && n === 1
      const first = line.letters[0].at
      const last = line.letters.at(-1).at
      const at = isSwept ? mix(first, last, 0.5 - 0.5 * Math.cos(time * 0.9)) : pointer
      for (const letter of line.letters) {
        letter.now = mix(letter.now, isSwept || line.isOver ? swell(at - letter.at, line.reach) : 0, step)
        const weight = Math.round(mix(...line.range, letter.now))
        if (weight !== letter.weight) letter.el.style.fontWeight = letter.weight = weight
      }
    }
    // A keyboard gets the same swell: the icon with focus stands in for the pointer
    const focused = icons.find((icon) => icon.el.matches(":focus-visible"))
    for (const icon of icons) {
      const wanted = isOverDock ? swell(pointer - icon.at, iconReach) : focused ? swell(focused.at - icon.at, iconReach) : 0
      icon.now = mix(icon.now, wanted, step)
      icon.el.style.setProperty("--swell", icon.now.toFixed(3))
    }
  })

  // ---------- Windows ----------
  let top = 1
  const raise = (el) => (el.style.zIndex = ++top)

  /** Keeps the whole window inside the frame, under the bar */
  function place(el, x, y) {
    const bar = $(".desk__bar").offsetHeight
    el.style.left = `${clamp(x, 0, Math.max(0, stage.clientWidth - el.offsetWidth))}px`
    el.style.top = `${clamp(y, bar, Math.max(bar, stage.clientHeight - el.offsetHeight))}px`
  }

  function open(id) {
    const el = windows.get(id)
    if (el.hidden) {
      el.hidden = false
      const [x, y] = PLACES[id]
      const bar = $(".desk__bar").offsetHeight
      place(el, (stage.clientWidth - el.offsetWidth) * x, bar + (dock.offsetTop - bar - el.offsetHeight) * y)
    }
    raise(el)
    $(`[data-open="${id}"]`).setAttribute("aria-expanded", "true")
    el.focus({ preventScroll: true })
  }

  function close(el) {
    const icon = $(`[data-open="${el.dataset.window}"]`)
    el.hidden = true
    icon.setAttribute("aria-expanded", "false")
    icon.focus({ preventScroll: true })
  }

  dock.addEventListener("click", (e) => {
    const icon = e.target.closest("button")
    if (!icon) return
    if (icon.dataset.open !== "theme") return open(icon.dataset.open)
    icon.setAttribute("aria-pressed", String(stage.classList.toggle("is-dark")))
  })

  for (const el of windows.values()) {
    el.addEventListener("pointerdown", () => raise(el))
    el.addEventListener("focusin", () => raise(el))
    el.querySelector(".desk__close").addEventListener("click", () => close(el))
    const bar = el.querySelector("header")
    let grip
    bar.addEventListener("pointerdown", (e) => {
      if (e.button || e.target.closest("button")) return
      grip = { x: e.clientX - el.offsetLeft, y: e.clientY - el.offsetTop }
      bar.setPointerCapture(e.pointerId)
    })
    bar.addEventListener("pointermove", (e) => grip && place(el, e.clientX - grip.x, e.clientY - grip.y))
    bar.addEventListener("lostpointercapture", () => (grip = undefined))
  }

  stage.addEventListener("keydown", (e) => {
    const el = e.target.closest("[data-window]")
    if (e.key !== "Escape" || !el) return
    e.preventDefault()
    close(el)
  })

  const pages = [...stage.querySelectorAll("[data-page]")]
  for (const page of pages)
    page.addEventListener("click", () => {
      for (const other of pages) other.setAttribute("aria-pressed", String(other === page))
      for (const el of stage.querySelectorAll("[data-shows]")) el.hidden = el.dataset.shows !== page.dataset.page
    })

  new ResizeObserver(() => {
    measure()
    for (const el of windows.values()) if (!el.hidden) place(el, el.offsetLeft, el.offsetTop)
  }).observe(stage)
  // The letters change width once their font arrives
  Promise.all(['100 1em Georama', 'italic 400 1em Georama'].map((font) => document.fonts.load(font))).then(measure, () => {})

  return {
    ...ticker,
    /** The wheel scrolls a long window first, then walks on */
    wheel(delta) {
      const pane = stage.querySelector(".desk__body > :hover")
      const before = pane?.scrollTop
      pane?.scrollBy({ top: delta, behavior: "instant" })
      return Boolean(pane) && pane.scrollTop !== before
    },
  }
}
