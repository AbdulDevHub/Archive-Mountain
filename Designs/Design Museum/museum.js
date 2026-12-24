/** Builds the rooms and does the walking. What happens inside a frame lives in exhibits/. */
import { ROOMS } from "./rooms.js"

const $ = (id) => document.getElementById(id)
const hall = $("hall")
const isStill = matchMedia("(prefers-reduced-motion: reduce)")
const exhibits = new Map()
const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"]
let current = -1

hall.insertAdjacentHTML(
  "beforeend",
  ROOMS.map(
    (room, i) => `<section class="room" id="${room.id}" aria-labelledby="${room.id}-title" style="--wall: ${room.wall}; --frame: ${room.frame}">
      <div class="room__inner">
        <div class="frame"><div class="exhibit exhibit--${room.id}"></div></div>
        <article class="placard">
          <h2 id="${room.id}-title">${room.title}</h2>
          <p class="placard__idea">${room.idea}</p>
          <dl>
            <div><dt>Borrow</dt><dd>${room.borrow}</dd></div>
            <div><dt>Avoid</dt><dd>${room.avoid}</dd></div>
          </dl>
          ${room.recipe ? `<button type="button" class="button button--plain" data-copy="${i}">Copy The Recipe</button>` : ""}
          <p class="placard__from">Saved from ${room.from}${room.credit ? `, ${room.credit}` : ""}.</p>
        </article>
      </div>
    </section>`,
  ).join(""),
)

const rooms = [...hall.querySelectorAll(".room")]
const stops = [{ title: "Lobby", wall: "#f7a58c" }, ...ROOMS]

$("count").textContent = NUMBERS[ROOMS.length] ?? ROOMS.length
// Two of the pictures hang large and take four places each, so this keeps the wall at four rows
$("salon").style.setProperty("--columns", Math.max(4, Math.ceil((ROOMS.length + 6) / 4)))
$("map").style.setProperty("--stops", stops.length)
$("salon").innerHTML = ROOMS.map(
  (room, i) => `<li><button type="button" data-room="${i + 1}" style="--frame: ${room.frame}"><svg viewBox="0 0 60 44" aria-hidden="true">${room.thumb}</svg><span>${room.title}</span></button></li>`,
).join("")
$("map").innerHTML = stops
  .map((stop, i) => `<li><button type="button" data-room="${i}" style="--wall: ${stop.wall}" title="${stop.title}" aria-label="${stop.title}"></button></li>`)
  .join("")
$("doorways").innerHTML = ROOMS.map(() => '<div class="doorway"></div>').join("")

const doorways = [...document.querySelectorAll(".doorway")]
const boards = document.querySelector(".ground__boards")
const mapButtons = [...$("map").querySelectorAll("button")]

// ---------- Walking ----------
/** The room being walked to, so quick key presses add up */
let heading = 0
function walkTo(i, isInstant = false) {
  heading = Math.max(0, Math.min(rooms.length - 1, i))
  hall.scrollTo({ left: heading * hall.clientWidth, behavior: isInstant || isStill.matches ? "instant" : "smooth" })
}

/** Moves the floor and the doorways with the wall */
function paint() {
  const width = hall.clientWidth
  const at = hall.scrollLeft
  boards.style.transform = `translate3d(${-(at % 480)}px, 0, 0)`
  doorways.forEach((door, i) => {
    const x = (i + 1) * width - at
    const isNear = x > 1 && x < width - 1
    door.style.visibility = isNear ? "visible" : "hidden"
    // Closer than the wall, so it passes a little faster and is out of the way once you stop
    if (isNear) door.style.transform = `translate3d(${x + (x - width / 2) * 0.275}px, 0, 0)`
  })
  arrive(Math.round(at / width))
}

async function open(i) {
  const room = ROOMS[i - 1]
  if (!room || exhibits.has(i)) return
  exhibits.set(i, null)
  const stage = rooms[i].querySelector(".exhibit")
  // An idea can hang as a picture until somebody builds the live piece
  if (room.picture) {
    stage.innerHTML = `<img class="exhibit__picture" src="${room.picture}" alt="${room.alt}" />`
    return
  }
  try {
    const { default: mount } = await import(`./exhibits/${room.id}.js`)
    const exhibit = mount(stage) ?? {}
    exhibits.set(i, exhibit)
    if (i === current) exhibit.start?.()
  } catch (error) {
    console.error(error)
    stage.innerHTML = '<p class="exhibit__sorry">This piece could not be hung. Reload the page to try again.</p>'
  }
}

function arrive(i) {
  if (i === current || !rooms[i]) return
  exhibits.get(current)?.stop?.()
  current = i
  // Only the room you are in can be tabbed through
  if (rooms.some((room, n) => n !== i && room.contains(document.activeElement))) hall.focus({ preventScroll: true })
  rooms.forEach((room, n) => (room.inert = n !== i))
  open(i).then(() => [i + 1, i - 1].forEach(open))
  exhibits.get(i)?.start?.()
  mapButtons.forEach((button, n) => (n === i ? button.setAttribute("aria-current", "true") : button.removeAttribute("aria-current")))
  $("where").textContent = i ? `Room ${i} Of ${ROOMS.length}` : "Lobby"
  document.querySelector('.walk [data-walk="-1"]').disabled = i === 0
  document.querySelector('.walk [data-walk="1"]').disabled = i === rooms.length - 1
  document.title = i ? `${ROOMS[i - 1].title} | Design Museum` : "Design Museum"
  history.replaceState(null, "", i ? `#${ROOMS[i - 1].id}` : location.pathname + location.search)
}

let frame = 0
hall.addEventListener("scroll", () => {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(paint)
})
hall.addEventListener("scrollend", () => (heading = Math.round(hall.scrollLeft / hall.clientWidth)))
addEventListener("resize", () => {
  walkTo(Math.max(0, current), true)
  paint()
})

document.addEventListener("click", (e) => {
  const button = e.target.closest("button")
  if (!button) return
  if (button.dataset.walk) walkTo(heading + Number(button.dataset.walk))
  else if (button.dataset.room) walkTo(Number(button.dataset.room))
  else if (button.dataset.copy) copy(button)
})

addEventListener("keydown", (e) => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input, textarea, [data-own-keys]")) return
  const to = { ArrowRight: heading + 1, ArrowLeft: heading - 1, PageDown: heading + 1, PageUp: heading - 1, Home: 0, End: rooms.length - 1 }[e.key]
  if (to === undefined) return
  e.preventDefault()
  walkTo(to)
})

let restUntil = 0
addEventListener(
  "wheel",
  (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    const now = performance.now()
    // A piece that listens to the wheel keeps it until it reaches its end
    if (e.target.closest(".frame") && exhibits.get(current)?.wheel?.(e.deltaY * (e.deltaMode ? 33 : 1))) {
      e.preventDefault()
      restUntil = now + 450
      return
    }
    const room = rooms[current]
    const canScroll = e.deltaY > 0 ? room.scrollTop + room.clientHeight < room.scrollHeight - 2 : room.scrollTop > 1
    if (canScroll) {
      restUntil = now + 350
      return
    }
    e.preventDefault()
    if (now < restUntil || Math.abs(e.deltaY) < 4) return
    restUntil = now + 550
    walkTo(heading + Math.sign(e.deltaY))
  },
  { passive: false },
)

async function copy(button) {
  try {
    await navigator.clipboard.writeText(ROOMS[button.dataset.copy].recipe)
    button.textContent = "Copied"
  } catch {
    button.textContent = "Copying Is Blocked Here"
  }
  setTimeout(() => (button.textContent = "Copy The Recipe"), 1600)
}

const start = ROOMS.findIndex((room) => `#${room.id}` === location.hash) + 1
walkTo(start, true)
paint()
