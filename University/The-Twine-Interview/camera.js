/**
 * Your eyes. The room is drawn flat, as seen from the chair; every piece knows how far away it is, so when the
 * camera moves each one slides and grows by the right amount. Distances are in centimetres.
 */
const HORIZON = 420 // where your eye level is in the picture when you sit
const MIDDLE = 800
const LENS = 1068
const EYES_OVER_TABLE = 45 // when you sit

/** Where you can be: how far back from your chair, to the side, and above sitting height; `tilt` looks down (minus) */
export const PLACES = {
  seat: { back: 0, side: 0, up: 0, tilt: 0 },
  beside: { back: 240, side: 0, up: 42, tilt: -60 },
  risen: { back: 34, side: 0, up: 42, tilt: -70 },
  inside: { back: 400, side: 34, up: 46, tilt: -10 },
  threshold: { back: 530, side: 34, up: 46, tilt: 0 },
  outside: { back: 670, side: 14, up: 46, tilt: 0 },
  hall: { back: 820, side: -60, up: 46, tilt: 10 },
}

/** The way in: a door in the wall behind your chair, which opens into the room. Measured from eye level when you sit. */
const DOOR = { back: 440, hinge: -16, width: 100, top: -105, bottom: 105 }

/** The start screen: the door on the right with the title beside it, or in the middle when the picture is narrow */
export function startPlace(width, height, isWide) {
  const back = 820
  if (!isWide) return { back, side: 8, up: 46, tilt: -35 }
  const half = Math.min(1100, (400 * width) / height)
  return { back, side: 34 - ((half - 225) * (back - DOOR.back)) / LENS, up: 46, tilt: -35 }
}

/** How a flat piece at this distance moves in the picture */
export function project(depth, cam) {
  const far = Math.max(1, depth + cam.back)
  const scale = depth / far
  return {
    scale,
    x: MIDDLE - MIDDLE * scale - (LENS * cam.side) / far,
    y: HORIZON - HORIZON * scale + (LENS * cam.up) / far + cam.tilt,
  }
}

/** Where a point lying on the table, drawn at (x, y) as seen from the chair, ends up */
export function onTable(x, y, cam) {
  const depth = (LENS * EYES_OVER_TABLE) / (y - HORIZON)
  const p = project(depth, cam)
  return [p.x + x * p.scale, p.y + y * p.scale]
}

const isStill = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)") // no window in the tests
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const mix = (a, b, t) => a + (b - a) * t
const n = (v) => v.toFixed(2)

export function makeCamera(room, onMove) {
  const flat = [...room.querySelectorAll("[data-depth]")]
  const lying = [...room.querySelectorAll("[data-lies]")].map((el) => [el, ...el.dataset.lies.split(" ").map(Number)])
  const top = room.querySelector("#table-top")
  const edge = room.querySelector("#table-edge")
  const front = room.querySelector("#table-front")
  const floor = room.querySelector("#floor")
  const mine = room.querySelector("#my-chair")
  const hall = room.querySelector("#hall")
  const leaf = room.querySelector("#door-leaf")
  const panels = [...leaf.querySelectorAll("[data-panel]")].map((el) => [el, ...el.dataset.panel.split(" ").map(Number)])
  let cam = { ...PLACES.hall }
  let frame = 0
  let swing = 0 // 0 is shut, 1 is wide open
  let swinging = 0
  let done = () => {}

  function draw() {
    for (const el of flat) {
      const p = project(Number(el.dataset.depth), cam)
      el.setAttribute("transform", `translate(${n(p.x)} ${n(p.y)}) scale(${p.scale.toFixed(4)})`)
    }
    // Things lying on the table look less squashed from above
    for (const [el, y0, y1] of lying) {
      const [, a] = onTable(0, y0, cam)
      const [, b] = onTable(0, y1, cam)
      const [left] = onTable(0, (y0 + y1) / 2, cam)
      const [right] = onTable(1000, (y0 + y1) / 2, cam)
      const tall = (b - a) / (y1 - y0)
      el.setAttribute("transform", `matrix(${((right - left) / 1000).toFixed(4)} 0 0 ${tall.toFixed(4)} ${n(left)} ${n(a - y0 * tall)})`)
    }
    const corner = (x, y) => onTable(x, y, cam).map(n).join(" ")
    top.setAttribute("d", `M${corner(60, 690)}L${corner(1540, 690)}L${corner(1900, 900)}L${corner(-300, 900)}Z`)
    edge.setAttribute("d", `M${corner(60, 690)}L${corner(1540, 690)}L${corner(1555, 700)}L${corner(45, 700)}Z`)
    const [x0, y0] = onTable(-300, 900, cam)
    const [x1] = onTable(1900, 900, cam)
    const drop = (LENS * 72) / (100 + cam.back)
    front.setAttribute("d", `M${n(x0)} ${n(y0)}H${n(x1)}v${n(drop * 0.13)}H${n(x0)}ZM${n(x0 + drop * 0.1)} ${n(y0)}h${n(drop * 0.13)}v${n(drop)}h${n(-drop * 0.13)}ZM${n(x1 - drop * 0.23)} ${n(y0)}h${n(drop * 0.13)}v${n(drop)}h${n(-drop * 0.13)}Z`)
    const wall = project(400, cam)
    floor.setAttribute("y", n(wall.y + 700 * wall.scale - 1))
    // Your own chair is right behind your eyes once you sit
    const away = cam.back - 18
    mine.style.display = away > 45 ? "" : "none"
    if (away > 45) mine.setAttribute("transform", `translate(${n(MIDDLE - (LENS * cam.side) / away)} ${n(HORIZON + (LENS * (cam.up + 28)) / away + cam.tilt)}) scale(${n(LENS / away)})`)
    drawHall()
    onMove(project(205, cam).scale)
  }

  function drawHall() {
    const away = cam.back - DOOR.back
    const isOutside = away > 12
    hall.style.display = isOutside ? "" : "none"
    if (isOutside) hall.setAttribute("transform", `translate(${n(MIDDLE - (LENS * cam.side) / away)} ${n(HORIZON + (LENS * cam.up) / away + cam.tilt)}) scale(${n(LENS / away)})`)
    // The open door stands in the room, so you pass it on your way in
    const isSeen = isOutside || (swing > 0.9 && away > -DOOR.width + 10)
    leaf.style.display = isSeen ? "" : "none"
    if (!isSeen) return
    const angle = (swing * Math.PI) / 2
    const point = (u, y) => {
      const far = Math.max(4, away + u * Math.sin(angle))
      return `${n(MIDDLE + (LENS * (DOOR.hinge + u * Math.cos(angle) - cam.side)) / far)} ${n(HORIZON + (LENS * (y + cam.up)) / far + cam.tilt)}`
    }
    for (const [el, u0, y0, u1, y1] of panels) el.setAttribute("d", `M${point(u0, y0)}L${point(u1, y0)}L${point(u1, y1)}L${point(u0, y1)}Z`)
  }

  function run(ms, at) {
    cancelAnimationFrame(frame)
    done()
    return new Promise((resolve) => {
      done = resolve
      if (isStill.matches || !ms) {
        cam = at(1)
        draw()
        return resolve()
      }
      let from
      const step = (now) => {
        from ??= now
        const t = Math.min(1, (now - from) / ms)
        cam = at(t)
        draw()
        if (t < 1) frame = requestAnimationFrame(step)
        else resolve()
      }
      frame = requestAnimationFrame(step)
    })
  }

  return {
    /** Open (1) or shut (0) the door */
    door(to, ms = 0) {
      cancelAnimationFrame(swinging)
      const from = swing
      let start
      const step = (now) => {
        start ??= now
        const t = isStill.matches || !ms ? 1 : Math.min(1, (now - start) / ms)
        swing = mix(from, to, ease(t))
        draw()
        if (t < 1) swinging = requestAnimationFrame(step)
      }
      if (ms) swinging = requestAnimationFrame(step)
      else step(0)
    },
    /** Glide to a place, by name or as numbers. `steps` adds the small rise and fall of walking. */
    go(place, ms = 0, steps = 0) {
      const from = { ...cam }
      const to = PLACES[place] ?? place
      return run(ms, (t) => {
        const k = ease(t)
        const calm = Math.sin(Math.PI * t) // no bob at either end
        const stride = t * steps * Math.PI
        return {
          back: mix(from.back, to.back, k),
          side: mix(from.side, to.side, k) + Math.sin(stride) * 1.6 * calm * (steps ? 1 : 0),
          up: mix(from.up, to.up, k) - Math.abs(Math.sin(stride)) * 2.4 * calm * (steps ? 1 : 0),
          tilt: mix(from.tilt, to.tilt, k),
        }
      })
    },
    /** Step around the chair, look down at it, lower yourself, sink in a little, look up */
    sit(ms) {
      const from = { ...cam }
      return run(ms, (t) => {
        const walk = ease(Math.min(1, t / 0.68))
        const down = ease(Math.min(1, Math.max(0, (t - 0.46) / 0.38)))
        const glance = Math.sin(Math.PI * Math.min(1, t / 0.8)) ** 2 // down at the seat, then up at them
        const settle = Math.max(0, (t - 0.8) / 0.2)
        return {
          back: mix(from.back, 0, walk),
          side: mix(from.side, 0, walk) - Math.sin(Math.PI * Math.min(1, t / 0.68)) * 38,
          up: mix(from.up, 0, down) - Math.sin(Math.PI * settle) * 3.5,
          tilt: mix(from.tilt, 0, ease(Math.min(1, Math.max(0, (t - 0.5) / 0.5)))) - glance * 330,
        }
      })
    },
  }
}
