import { pathFor, SHAPES, svgFor, wifiText } from "./draw.js"

/* global qrcode */
const $ = (id) => document.getElementById(id)

/** All dark enough on white to scan. The page takes its own colour from the one picked. */
const COLOURS = [
  ["Ink", "#1c2b45", 262],
  ["Blue", "#1746b8", 255],
  ["Teal", "#0b5a63", 200],
  ["Forest", "#1d5b2c", 150],
  ["Rust", "#97370c", 50],
  ["Berry", "#94174f", 0],
]
const SAMPLE = "https://archive-mountain.netlify.app/"
const PICTURE_SIZE = 1200 // pixels: sharp on a poster, still a small file

let colour = COLOURS[1]
let shape = "rounded"
/** What the last drawing needs again for saving; null while there is nothing to save */
let drawn = null

// The library only knows single-byte letters by itself; this gives it every language and emoji
qrcode.stringToBytes = (text) => [...new TextEncoder().encode(text)]

function encode(text) {
  const qr = qrcode(0, "M") // smallest size that fits, with 15% spare for smudges
  qr.addData(text)
  qr.make()
  return qr
}

const isWifi = () => new FormData($("form")).get("kind") === "wifi"

function textToEncode() {
  if (!isWifi()) return $("text").value.trim()
  const ssid = $("ssid").value
  return ssid.trim() ? wifiText(ssid, $("password").value) : ""
}

function draw() {
  const text = textToEncode()
  let qr
  try {
    qr = encode(text || SAMPLE)
    $("problem").textContent = ""
  } catch {
    // Keep the last code on screen, but don't let it be saved as if it were this text
    $("problem").textContent = "That's too long for a QR code. Try a shorter text."
    drawn = null
    refreshButtons()
    return
  }
  const count = qr.getModuleCount()
  const path = pathFor(count, (row, column) => qr.isDark(row, column), shape)
  drawn = text ? { count, path } : null
  $("code").innerHTML = svgFor(count, path, colour[1])
  $("code").firstElementChild.setAttribute("aria-hidden", "true")
  $("caption").textContent = text ? (isWifi() ? `Joins ${$("ssid").value.trim()}` : text) : "This sample opens Archive Mountain. Type something to make your own."
  document.documentElement.style.setProperty("--code", colour[1])
  document.documentElement.style.setProperty("--hue", colour[2])
  refreshButtons()
}

function refreshButtons() {
  for (const id of ["save-png", "save-svg", "copy"]) $(id).disabled = !drawn
}

// ---------- Choices ----------

function choices(root, name, options, checked) {
  root.innerHTML = options.map(({ value, label, art }) => `<label title="${label}"><input type="radio" name="${name}" value="${value}" ${value === checked ? "checked" : ""} /><span>${art}</span></label>`).join("")
}

choices(
  $("colours"),
  "colour",
  COLOURS.map(([name, hex]) => ({ value: name, label: name, art: `<i style="background:${hex}"></i><b class="visually-hidden">${name}</b>` })),
  colour[0],
)
const corner = (key) => {
  // The real top-left eye and a few squares, drawn by the same code as the big one
  const pattern = ["1010", "0111", "1101", "0110"]
  const path = pathFor(21, (r, c) => r >= 8 && r < 12 && c >= 8 && c < 12 && pattern[r - 8][c - 8] === "1", key)
  return `<svg viewBox="3.500 3.500 13 13" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${path}"/></svg>`
}
choices(
  $("shapes"),
  "shape",
  Object.entries(SHAPES).map(([value, { name }]) => ({ value, label: name, art: `${corner(value)}${name}` })),
  shape,
)

$("form").addEventListener("input", (e) => {
  const { name, value } = e.target
  if (name === "colour") colour = COLOURS.find(([n]) => n === value)
  if (name === "shape") shape = value
  if (name === "kind") {
    $("text-fields").hidden = value === "wifi"
    $("wifi-fields").hidden = value !== "wifi"
  }
  draw()
})
$("form").addEventListener("submit", (e) => e.preventDefault())

// ---------- Saving ----------

const svgText = () => svgFor(drawn.count, drawn.path, colour[1], PICTURE_SIZE)

async function pngBlob() {
  const url = URL.createObjectURL(new Blob([svgText()], { type: "image/svg+xml" }))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = PICTURE_SIZE
    canvas.getContext("2d").drawImage(image, 0, 0, PICTURE_SIZE, PICTURE_SIZE)
    return await new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error("no picture"))), "image/png"))
  } finally {
    URL.revokeObjectURL(url)
  }
}

function download(blob, name) {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(blob)
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

/** Run a button's job, then say how it went on the button itself */
function button(id, done, job) {
  const el = $(id)
  const label = el.textContent
  let timer = 0
  el.addEventListener("click", async () => {
    let said = done
    try {
      await job()
    } catch {
      said = "Didn't Work"
    }
    el.textContent = $("status").textContent = said
    clearTimeout(timer)
    timer = setTimeout(() => {
      el.textContent = label
      $("status").textContent = ""
    }, 1800)
  })
}

button("save-png", "Saved", async () => download(await pngBlob(), "qr-code.png"))
button("save-svg", "Saved", () => download(new Blob([svgText()], { type: "image/svg+xml" }), "qr-code.svg"))
// Safari only allows the copy when the picture is handed over as a promise
button("copy", "Copied", () => navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob() })]))

// ---------- The sticker leans towards the mouse ----------

if (matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) {
  const sticker = $("sticker")
  addEventListener("pointermove", (e) => {
    const { left, top, width, height } = sticker.parentElement.getBoundingClientRect()
    const lean = (at, middle, reach) => Math.max(-1, Math.min(1, (at - middle) / reach))
    sticker.style.setProperty("--ry", `${lean(e.clientX, left + width / 2, innerWidth / 2) * 9}deg`)
    sticker.style.setProperty("--rx", `${lean(e.clientY, top + height / 2, innerHeight / 2) * -9}deg`)
  })
}

draw()
