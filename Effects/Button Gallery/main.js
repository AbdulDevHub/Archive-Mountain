const $ = (selector) => document.querySelector(selector)
const still = matchMedia("(prefers-reduced-motion: reduce)")
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Keycap: the real Enter key presses it too
const key = $(".key")
addEventListener("keydown", (event) => event.key === "Enter" && key.classList.add("down"))
addEventListener("keyup", () => key.classList.remove("down"))

// Magnetic: pulled while the pointer is anywhere in its tile
const magnet = $(".magnet")
magnet.parentElement.addEventListener("pointermove", (event) => {
  if (still.matches || event.pointerType === "touch") return
  const tile = magnet.parentElement.getBoundingClientRect()
  magnet.classList.add("near")
  magnet.style.setProperty("--mx", `${(event.clientX - tile.left - tile.width / 2) * 0.32}px`)
  magnet.style.setProperty("--my", `${(event.clientY - tile.top - tile.height / 2) * 0.32}px`)
})
magnet.parentElement.addEventListener("pointerleave", () => {
  magnet.classList.remove("near")
  magnet.style.setProperty("--mx", "0px")
  magnet.style.setProperty("--my", "0px")
})

// Ink: grows from where the pointer enters, and drains to where it leaves
const ink = $(".ink")
for (const [type, wet] of [["pointerenter", true], ["pointerleave", false]]) {
  ink.addEventListener(type, (event) => {
    const box = ink.getBoundingClientRect()
    ink.style.setProperty("--ix", `${event.clientX - box.left}px`)
    ink.style.setProperty("--iy", `${event.clientY - box.top}px`)
    ink.classList.toggle("wet", wet)
  })
}

// Hold: works with the pointer, Space and Enter
const hold = $(".hold")
const holdLabel = hold.querySelector("span")
const say = (text) => (hold.dataset.label = holdLabel.textContent = text)
let holdTimer
say("Hold To Delete")
function press() {
  if (hold.matches(".pressed, .done")) return
  hold.classList.add("pressed")
  holdTimer = setTimeout(async () => {
    hold.classList.replace("pressed", "done")
    say("Deleted")
    await wait(1500)
    hold.classList.remove("done")
    say("Hold To Delete")
  }, 1100)
}
function release() {
  clearTimeout(holdTimer)
  hold.classList.remove("pressed")
}
hold.addEventListener("pointerdown", press)
hold.addEventListener("keydown", (event) => !event.repeat && (event.key === " " || event.key === "Enter") && press())
hold.addEventListener("contextmenu", (event) => event.preventDefault())
for (const type of ["pointerup", "pointerleave", "pointercancel", "keyup", "blur"]) hold.addEventListener(type, release)

// Paper plane
const send = $(".send")
send.addEventListener("click", async () => {
  if (send.classList.contains("away")) return
  send.classList.add("away")
  await wait(550)
  send.firstElementChild.textContent = "Sent"
  await wait(1500)
  send.classList.remove("away")
  send.firstElementChild.textContent = "Send"
})

// Progress ring
const load = $(".load")
load.addEventListener("click", async () => {
  if (load.matches(".busy, .done")) return
  load.classList.add("busy")
  await wait(2100)
  load.classList.replace("busy", "done")
  await wait(1500)
  load.classList.remove("done")
})

// Letter roll: two copies of each letter, stacked
const roll = $(".roll")
roll.innerHTML = [...roll.textContent].map((letter, n) => `<i style="--n:${n}" aria-hidden="true"><b>${letter}</b><b>${letter}</b></i>`).join("")
roll.addEventListener("click", () => roll.classList.toggle("on"))

// Confetti
const party = $(".party")
const COLOURS = ["oklch(0.6 0.2 25)", "oklch(0.88 0.17 95)", "oklch(0.55 0.18 260)", "oklch(0.65 0.17 155)", "#fff"]
party.addEventListener("click", () => {
  if (still.matches) return
  for (let i = 0; i < 44; i++) {
    const bit = document.createElement("i")
    bit.className = "bit"
    bit.style.background = COLOURS[i % COLOURS.length]
    if (i % 3 === 0) bit.style.borderRadius = "50%"
    party.after(bit)
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.6
    const power = 70 + Math.random() * 130
    const x = Math.cos(angle) * power
    const y = Math.sin(angle) * power
    const spin = (Math.random() - 0.5) * 1100
    bit
      .animate(
        [
          { transform: "translate(-50%, -50%) scale(0.4)", easing: "cubic-bezier(0.1, 0.8, 0.4, 1)" },
          { transform: `translate(${x}px, ${y}px) rotate(${spin / 2}deg)`, offset: 0.35, easing: "cubic-bezier(0.4, 0, 0.9, 0.6)" },
          { transform: `translate(${x * 1.35}px, ${y + 260}px) rotate(${spin}deg)` },
        ],
        { duration: 1300 + Math.random() * 700 },
      )
      .finished.then(() => bit.remove())
  }
})
