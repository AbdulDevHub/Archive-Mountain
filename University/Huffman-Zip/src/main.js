import { codesFrom, compress, packedBits } from "./huffman.js"
import { Mobile, nameOf, shade, signOf } from "./mobile.js"

const $ = (id) => document.getElementById(id)
const POEM = `Dark brown is the river,
Golden is the sand.
It flows along for ever,
With trees on either hand.

Green leaves a-floating,
Castles of the foam,
Boats of mine a-boating -
Where will all come home?

On goes the river
And out past the mill,
Away down the valley,
Away down the hill.

Away down the river,
A hundred miles or more,
Other little children
Shall bring my boats ashore.

Robert Louis Stevenson, 1885`

const number = new Intl.NumberFormat("en")
const size = (bytes) => {
  if (bytes < 10_000) return `${number.format(bytes)} byte${bytes === 1 ? "" : "s"}`
  const [unit, step] = bytes < 1e6 ? ["KB", 1e3] : ["MB", 1e6]
  return `${number.format((bytes / step).toFixed(bytes / step < 100 ? 1 : 0))} ${unit}`
}

let result = null // what the download button saves: { name, bytes }
let codes = []
let counts = []
let job = null

const mobile = new Mobile($("hang"), point)

function point(bits) {
  mobile.point(bits)
  const found = codes.find((c) => c.bits === bits)
  $("caption").textContent = found
    ? `${nameOf(found.value)} occurs ${counts[found.value] === 1 ? "once" : `${number.format(counts[found.value])} times`}. Its code is ${found.bits}.`
    : codes.length
      ? "Go down from the top: left is 0, right is 1. Common bytes hang higher, so their codes are shorter."
      : "Type something and its tree appears here."
  for (const item of document.querySelectorAll("#bits [data-bits]")) item.classList.toggle("on", item.dataset.bits === bits)
}

/** Shows a tree, the start of the data in codes, and the list of codes */
function show(nextCounts, lengths, head, total) {
  counts = nextCounts
  codes = codesFrom(lengths)
  mobile.show(counts, lengths)
  const by = new Map(codes.map((c) => [c.value, c]))

  $("bits").replaceChildren(
    ...[...head].map((value) => {
      const code = by.get(value)
      const item = document.createElement("span")
      item.className = `s${shade(code.length, codes)}`
      item.dataset.bits = code.bits
      const letter = document.createElement("b")
      letter.textContent = signOf(value)
      item.append(letter, code.bits)
      return item
    }),
  )
  $("bits-note").textContent = !total ? "" : total > head.length ? `The first ${head.length} of ${number.format(total)} bytes. Without codes, each would take 8 bits.` : "Without codes, each of these would take 8 bits."

  $("codes").replaceChildren(
    ...codes.map((code) => {
      const row = document.createElement("tr")
      const cells = [nameOf(code.value), number.format(counts[code.value]), code.bits].map((text, i) => {
        const cell = document.createElement(i ? "td" : "th")
        if (!i) cell.scope = "row"
        cell.textContent = text
        return cell
      })
      row.append(...cells)
      return row
    }),
  )
  point(null)
}

function say(headline, detail = "") {
  $("headline").textContent = headline
  $("detail").textContent = detail
}

function offer(label, name, bytes) {
  result = bytes && { name, bytes }
  $("download").hidden = !result
  $("download").textContent = label
}

// Typing

function typed() {
  const data = new TextEncoder().encode($("message").value)
  const { file, counts, lengths, packed } = compress(data, "message.txt")
  const bytes = Math.ceil(packedBits(counts, lengths) / 8)
  if (!data.length) {
    say("Nothing to pack yet")
    offer("", "", null)
  } else {
    say(
      `${size(data.length)} fit in ${number.format(bytes)}`,
      packed ? `The whole .huf file is ${size(file.length)}. It also holds the code lengths, the name and a checksum.` : "The .huf file also has to hold the code lengths, which takes more than a message this short can save. So it keeps the text as it is.",
    )
    offer("Download .huf", "message.txt.huf", file)
  }
  show(counts, lengths, data.subarray(0, 120), data.length)
}

$("message").addEventListener("input", typed)
$("poem").addEventListener("click", () => {
  $("message").value = POEM
  startTyping()
})
$("back").addEventListener("click", () => {
  startTyping()
  $("message").focus()
})

function startTyping() {
  job?.terminate()
  setMode("typing")
  typed()
}

function setMode(mode) {
  $("typing").hidden = mode !== "typing"
  $("loaded").hidden = $("back").hidden = mode === "typing"
  $("poem").hidden = mode !== "typing"
}

// Files

function open(file) {
  if (!file) return
  job?.terminate()
  setMode("file")
  $("file-name").textContent = file.name
  say("Working on it")
  offer("", "", null)
  show(new Array(256).fill(0), new Array(256).fill(0), [], 0)

  job = new Worker(new URL("worker.js", import.meta.url), { type: "module" })
  job.onerror = () => say("This file couldn't be opened", "Try a smaller one, or reload the page.")
  job.onmessage = ({ data }) => {
    job.terminate()
    if (data.error) return say("This file couldn't be opened", `${data.error}.`)
    const { name, size: before, out, packed } = data
    const after = out.length
    if (data.restored) {
      // Only the last part counts, in case the name holds a folder
      const plainName = name.split(/[\\/]/).pop() || "restored"
      say(`Restored ${size(after)}`, `${plainName} is back exactly as it was. The checksum matches.`)
      offer("Download The Original", plainName, out)
    } else {
      if (packed && after < before) say(`${Math.round((1 - after / before) * 100)}% smaller`, `${size(before)} became ${size(after)}. Drop the .huf file here later to get the original back.`)
      else if (packed) say("No smaller", `This file is so small that the code lengths and the name take more room than the codes save. ${size(before)} became ${size(after)}.`)
      else if (before && before < 2000 && packedBits(data.counts, data.lengths) / 8 < before * 0.9) say("No smaller", "The .huf file also has to hold the code lengths, which takes more than a file this small can save. So it keeps the data as it is.")
      else say("No smaller", before ? "Its bytes are all about equally common, as in most photos, music and zip files, so no code can be much shorter than 8 bits. The .huf file keeps the data as it is." : "This file is empty.")
      offer("Download .huf", `${name}.huf`, out)
    }
    show(data.counts, data.lengths, data.head, data.restored ? after : before)
  }
  job.postMessage(file)
}

$("choose").addEventListener("click", () => $("file").click())
$("file").addEventListener("change", () => {
  open($("file").files[0])
  $("file").value = ""
})
let inside = 0
addEventListener("dragenter", (e) => {
  if (!e.dataTransfer.types.includes("Files")) return
  inside++
  document.body.classList.add("dropping")
})
addEventListener("dragleave", (e) => {
  if (e.dataTransfer.types.includes("Files") && --inside <= 0) endDrop()
})
const endDrop = () => {
  inside = 0
  document.body.classList.remove("dropping")
}
addEventListener("dragover", (e) => e.dataTransfer.types.includes("Files") && e.preventDefault())
addEventListener("drop", (e) => {
  endDrop()
  if (!e.dataTransfer.files.length) return
  e.preventDefault()
  open(e.dataTransfer.files[0])
})

$("download").addEventListener("click", () => {
  const link = document.createElement("a")
  link.href = URL.createObjectURL(new Blob([result.bytes]))
  link.download = result.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
})

$("bits").addEventListener("pointerover", (e) => point(e.target.closest("[data-bits]")?.dataset.bits ?? null))
$("bits").addEventListener("pointerleave", () => point(null))

let room = innerWidth
addEventListener("resize", () => {
  if (innerWidth === room) return
  room = innerWidth
  if (codes.length) mobile.show(counts, Array.from({ length: 256 }, (_, v) => codes.find((c) => c.value === v)?.length ?? 0))
})

$("message").value ||= "she sells sea shells by the sea shore"
typed()
