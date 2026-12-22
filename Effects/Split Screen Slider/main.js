const split = document.getElementById("split")
const grip = document.querySelector(".grip")
const still = matchMedia("(prefers-reduced-motion: reduce)")

let target = 50
let at = still.matches ? 50 : 82 // starts to one side and slides to the middle, to show that it moves
let running = false
split.style.setProperty("--at", `${at}%`)

function step() {
  at += (target - at) * (still.matches ? 1 : 0.13)
  if (Math.abs(target - at) < 0.05) at = target
  split.style.setProperty("--at", `${at}%`)
  running = at !== target
  if (running) requestAnimationFrame(step)
}

function moveTo(percent) {
  target = Math.max(0, Math.min(100, percent))
  grip.ariaValueNow = Math.round(target)
  if (!running) {
    running = true
    requestAnimationFrame(step)
  }
}

const follow = (event) => moveTo((event.clientX / split.clientWidth) * 100)
split.addEventListener("pointermove", follow)
split.addEventListener("pointerdown", follow)
grip.addEventListener("keydown", (event) => {
  const next = { ArrowLeft: target - 5, ArrowDown: target - 5, ArrowRight: target + 5, ArrowUp: target + 5, Home: 0, End: 100 }[event.key]
  if (next === undefined) return
  event.preventDefault()
  moveTo(next)
})
moveTo(50)
