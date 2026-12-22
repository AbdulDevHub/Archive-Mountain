import { format, readMessages, simplify } from "./extract.js"

const $ = (id) => document.getElementById(id)
const input = $("input")
const options = $("options")

let items = []
let result = ""

function readOptions() {
  const form = new FormData(options)
  const on = (name) => form.has(name)
  return { format: form.get("format"), dates: on("dates"), replies: on("replies"), extras: on("extras"), events: on("events"), bots: on("bots") }
}

function setSummary(text, isError = false) {
  $("summary").textContent = text
  $("summary").classList.toggle("error", isError)
}

const count = (n, word, plural = `${word}s`) => `${n.toLocaleString()} ${n === 1 ? word : plural}`

function read() {
  items = []
  if (!input.value.trim()) setSummary("")
  else {
    try {
      items = simplify(readMessages(input.value))
      const day = (i) => new Date(i.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
      const [first, last] = [day(items[0]), day(items.at(-1))]
      const people = new Set(items.map((i) => i.author)).size
      setSummary(`${count(items.length, "message")} from ${count(people, "person", "people")}, ${first === last ? first : `${first} to ${last}`}`)
    } catch (error) {
      setSummary(error.message, true)
    }
  }
  write()
}

function write() {
  // JSON always holds everything, so these choices don't apply to it.
  // Set this before reading the form: disabled boxes would count as unticked.
  for (const name of ["dates", "replies", "extras"]) options.elements[name].disabled = options.elements.format.value === "json"
  const chosen = readOptions()
  result = items.length ? format(items, chosen) : ""
  $("output").textContent = result
  $("output").scrollTop = 0
  $("copy").disabled = $("save").disabled = !result
}

input.addEventListener("input", read)
options.addEventListener("change", write)
options.addEventListener("submit", (event) => event.preventDefault())

$("clear").addEventListener("click", () => {
  input.value = ""
  read()
  input.focus()
})

let copied = 0
$("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(result)
    $("copy").textContent = "Copied"
  } catch {
    // Some browsers refuse; select the text so Ctrl+C works
    getSelection().selectAllChildren($("output"))
    $("copy").textContent = "Press Ctrl+C"
  }
  clearTimeout(copied)
  copied = setTimeout(() => ($("copy").textContent = "Copy"), 2000)
})

$("save").addEventListener("click", () => {
  const extension = { text: "txt", markdown: "md", json: "json" }[readOptions().format]
  const url = URL.createObjectURL(new Blob([result], { type: "text/plain" }))
  Object.assign(document.createElement("a"), { href: url, download: `discord-conversation.${extension}` }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
})

input.addEventListener("dragover", (event) => {
  event.preventDefault()
  input.classList.add("dropping")
})
input.addEventListener("dragleave", () => input.classList.remove("dropping"))
input.addEventListener("drop", async (event) => {
  input.classList.remove("dropping")
  if (!event.dataTransfer.files.length) return // dropped text goes in as usual
  event.preventDefault()
  const texts = await Promise.all([...event.dataTransfer.files].map((file) => file.text()))
  input.value = [input.value.trim(), ...texts].filter(Boolean).join("\n\n")
  read()
})

$("example").addEventListener("click", () => {
  const robin = { id: "1", username: "robin", global_name: "Robin" }
  const sky = { id: "2", username: "sky", global_name: "Sky" }
  const helper = { id: "3", username: "Trail Bot", bot: true }
  const at = (day, clock) => `2026-05-${day}T${clock}:00`
  const make = (id, author, timestamp, content, more) => ({ id, type: 0, author, timestamp, content, mentions: [], ...more })
  const first = make("101", robin, at("16", "18:02"), "Who's in for the ridge hike on Saturday?")
  input.value = JSON.stringify(
    [
      make("107", robin, at("17", "09:15"), "Booked the van. Leaving at 7 <:boots:55>", { edited_timestamp: at("17", "09:16"), reactions: [{ emoji: { id: null, name: "🎉" }, count: 2 }] }),
      make("106", sky, at("17", "08:40"), "", { type: 6 }),
      make("105", helper, at("16", "18:10"), "Saturday: 14 degrees, light wind."),
      make("104", sky, at("16", "18:06"), "Here's the route.", { attachments: [{ filename: "ridge-route.pdf", url: "https://cdn.discordapp.com/attachments/1/2/ridge-route.pdf" }] }),
      make("103", sky, at("16", "18:05"), "Me! <@1> can you drive?", { type: 19, referenced_message: first, mentions: [robin] }),
      make("102", robin, at("16", "18:03"), "About 11 km, back by four."),
      first,
    ],
    null,
    2,
  )
  read()
})

read()
