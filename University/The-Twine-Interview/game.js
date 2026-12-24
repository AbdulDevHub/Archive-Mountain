import { makeCamera, startPlace } from "./camera.js"
import { CANDIDATES, FIRST, marksNeeded, QUESTIONS, resultFor, REVEAL, TOP_MARK } from "./rules.js"
import { STORY } from "./story.js"

const $ = (id) => document.getElementById(id)
const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c])
const points = (n) => `${n.toLocaleString("en")} points`

const table = $("table")
const talk = $("talk")
const player = $("player")
const MOODS = { positive: "Positive", neutral: "Neutral", negative: "Negative", confusion: "Confusion" }

/** One run per candidate: the mark for every answer, and how the room felt at the end */
let runs = []
const freshRuns = () => CANDIDATES.map(() => ({ marks: [], atmosphere: 0, walkedOut: false }))

// ---------- Voices ----------

const VOICE_KEY = "the-interview:voices"
let voices = true
try {
  voices = localStorage.getItem(VOICE_KEY) !== "off"
} catch {
  // Private windows may refuse storage; voices simply start on
}

function showVoices() {
  $("voice").setAttribute("aria-pressed", String(voices))
  $("voice").querySelector("span").textContent = voices ? "Voices On" : "Voices Off"
}

function say(file) {
  player.pause()
  isBlocked = false
  if (!file) return player.removeAttribute("src")
  player.src = encodeURI(file)
  if (voices) play()
}

/** The browser may want a click first, or the file may be missing; then the lines simply appear in time */
let isBlocked = false
function play() {
  isBlocked = false
  player.play().catch((error) => (isBlocked = error.name !== "AbortError"))
}

$("voice").addEventListener("click", () => {
  voices = !voices
  try {
    localStorage.setItem(VOICE_KEY, voices ? "on" : "off")
  } catch {
    // Not remembered, but it works for this visit
  }
  showVoices()
  if (!voices) player.pause()
  else if (player.hasAttribute("src")) {
    if (clock < 0) {
      // Still walking up to the door: it plays when you get there, but phones need it started in this click
      play()
      player.pause()
      return
    }
    // Carry on from the line you are at; once everything is said, hear it again
    if (cues.length && clock >= player.duration) return
    player.currentTime = cues.length ? clock : 0
    play()
  }
})

// ---------- Timing: every line waits for its moment in the recording ----------

let cues = [] // what is still to come: { at, run }, in order
let clock = 0
let ticking = 0

/** `lead` is how many seconds pass before the recording starts */
function follow(list, lead = 0) {
  cancelAnimationFrame(ticking)
  cues = list.sort((a, b) => a.at - b.at)
  clock = -lead
  let last = performance.now()
  const tick = (now) => {
    const passed = (now - last) / 1000
    last = now
    const isSpeaking = voices && player.hasAttribute("src") && !player.ended && !player.error && !isBlocked
    // Never ahead of the voice, even while it loads or something else has paused it. Skip Ahead still works.
    if (clock < 0) {
      clock = Math.min(0, clock + passed)
      if (clock === 0 && voices) play()
    } else if (isSpeaking) clock = Math.max(clock, player.currentTime)
    else clock += voices ? passed : passed * 1.5 // reading is quicker than listening
    while (cues.length && cues[0].at <= clock) cues.shift().run()
    if (cues.length) ticking = requestAnimationFrame(tick)
  }
  ticking = requestAnimationFrame(tick)
}

function skip() {
  if (!cues.length) return
  player.pause()
  player.removeAttribute("src")
  cancelAnimationFrame(ticking)
  while (cues.length) cues.shift().run(true)
}

// ---------- The room ----------

const camera = makeCamera($("room"), (nearness) => talk.style.setProperty("--near", nearness))
let level = 0

function setMood(mood) {
  document.body.dataset.mood = mood ?? "positive"
  $("mood").hidden = !mood
  $("mood").innerHTML = mood ? `<span class="mood__label">Atmosphere </span>${MOODS[mood]}` : ""
}

/** Clock, folder, notes and the row of dots, for a candidate and how many answers they have given */
function setProgress(level, answered) {
  const minutes = answered * 15
  $("minute").style.transform = `rotate(${minutes * 6 + (level - 1) * 360}deg)`
  $("hour").style.transform = `rotate(${270 + (level - 1) * 30 + minutes / 2}deg)`
  document.querySelectorAll("[data-waiting]").forEach((f) => (f.style.display = Number(f.dataset.waiting) < level || (level === Number(f.dataset.waiting) && document.body.dataset.screen !== "start") ? "none" : ""))
  $("folder-name").textContent = `Candidate ${level}`
  for (const id of ["notes-thompson", "notes-rodriguez"]) $(id).style.setProperty("--written", answered / QUESTIONS)
  $("progress").innerHTML = CANDIDATES.map(({ level: l }) => {
    const done = l < level ? QUESTIONS : l === level ? answered : 0
    const dots = Array.from({ length: QUESTIONS }, (_, i) => `<i class="${i < done ? "is-done" : ""}"></i>`).join("")
    return `<li ${l === level ? 'aria-current="step"' : ""}><span class="progress__name">Candidate ${l}</span><span class="progress__dots" aria-hidden="true">${dots}</span></li>`
  }).join("")
}

// ---------- One passage of the story ----------

function show(name) {
  if (name === REVEAL) return reveal()
  const passage = STORY[name]
  const run = runs[passage.level - 1]
  if (passage.mark) run.marks.push(passage.mark)
  if (passage.finalAtmosphere !== undefined) run.atmosphere = passage.finalAtmosphere
  if (passage.walkOut) run.walkedOut = true

  document.body.dataset.screen = passage.walkOut ? "out" : "room"
  setMood(passage.walkOut ? "confusion" : passage.mood)
  setProgress(passage.level, run.walkedOut ? QUESTIONS : run.marks.length)

  // Each interviewer speaks from above their own chair; everything starts out of sight
  const seat = (who) => (who === "Mr. Thompson" ? "thompson" : "rodriguez")
  const speakers = [...new Set(passage.lines.filter((l) => l.who?.startsWith("Mr.")).map((l) => l.who))]
  talk.innerHTML = speakers
    .map((who) => `<div class="bubble bubble--${seat(who)}" hidden><b>${who}</b>${passage.lines.map((l, i) => (l.who === who ? `<p id="line-${i}" hidden>${escape(l.text)}</p>` : "")).join("")}</div>`)
    .join("")
  const narration = passage.lines.map((l, i) => (speakers.includes(l.who) ? "" : `<span id="line-${i}" class="is-coming">${l.who ? `<em>"${escape(l.text)}"</em>` : escape(l.text)}</span>`))

  const leave = passage.choices.find((c) => STORY[c.to]?.walkOut)
  const answers = passage.choices.filter((c) => c !== leave)

  const isArrival = !passage.question && !passage.walkOut && !passage.mark && passage.lines.some((l) => l.who)
  table.innerHTML = `
    ${isArrival ? `<h1>Candidate ${passage.level} Of 3</h1>` : ""}
    <p class="story">${narration.filter(Boolean).join("")}</p>
    <div class="next is-coming" id="next">
      ${
        answers.length > 1
          ? `<ol class="answers">${answers.map((c, i) => `<li><button type="button" class="answer" data-to="${escape(c.to)}"><kbd>${i + 1}</kbd><span>${escape(c.text)}</span></button></li>`).join("")}</ol>`
          : `<button type="button" class="button" ${isArrival ? "data-sit " : ""}data-to="${escape(answers[0].to)}">${escape(answers[0].text)}</button>`
      }
      ${leave ? `<button type="button" class="leave" data-to="${escape(leave.to)}">Walk Out Of This Interview</button>` : ""}
      <button type="button" class="skip" id="skip">Skip Ahead</button>
    </div>`

  const list = passage.lines.flatMap((line, i) => [
    { at: Math.max(0.05, line.from - 0.1), run: () => speak(line, i, speakers.includes(line.who) && seat(line.who)) },
    { at: line.to, run: () => $("room").querySelectorAll(".is-talking").forEach((c) => c.classList.remove("is-talking")) },
  ])
  const end = passage.lines.at(-1).to
  const isLeaving = !passage.question && !passage.mark && !passage.walkOut && !isArrival
  list.push({ at: end + (isLeaving ? 3.75 : 0.25), run: answer }) // after the door has shut

  // Where you are: coming in, sitting, or getting up to go. The door moves when you hear it in the recording.
  let lead = 0
  const goOut = (at, seconds) => list.push({ at, run: (isQuick) => (isQuick ? jump("outside") : camera.go("outside", seconds * 1000, 7)) })
  const lines = passage.lines
  if (isArrival) {
    lead = 1.9
    camera.door(0)
    jump("hall")
    list.push({ at: -1.7, run: (isQuick) => isQuick || camera.go("threshold", 1650, 3) })
    list.push({ at: 0.15, run: (isQuick) => isQuick || camera.door(1, 550) })
    list.push({ at: 0.45, run: (isQuick) => isQuick || camera.go("inside", 1150, 2) })
    list.push({ at: 1.9, run: (isQuick) => (isQuick ? jump("beside") : camera.go("beside", Math.max(3, lines[0].to - 3) * 1000, 5)) })
  } else if (passage.walkOut) {
    camera.door(1)
    list.push({ at: 2.2, run: (isQuick) => isQuick || camera.go("risen", 1300) })
    goOut(3.6, 3.2)
    list.push({ at: 6.8, run: (isQuick) => camera.door(0, isQuick ? 0 : 320) })
  } else if (isLeaving) {
    camera.door(1)
    list.push({ at: lines.at(-1).from, run: (isQuick) => isQuick || camera.go("risen", 1700) })
    goOut(end - 0.9, 4.1)
    list.push({ at: end + 3.35, run: (isQuick) => camera.door(0, isQuick ? 0 : 330) })
  } else camera.go("seat")
  level = passage.level

  say(passage.voice)
  if (lead) player.pause() // started and stopped within the click, because phones only allow sound that a click began
  arrive()
  follow(list, lead)
}

function speak(line, i, chair) {
  const words = $(`line-${i}`)
  words.hidden = false
  words.classList.remove("is-coming")
  for (const id of ["thompson", "rodriguez"]) $(`chair-${id}`).classList.toggle("is-talking", chair === id)
  if (chair) words.closest(".bubble").hidden = false
}

/** They have finished: your turn */
function answer() {
  const hadFocus = document.activeElement === $("skip")
  $("skip").remove()
  $("next").classList.remove("is-coming")
  if (hadFocus) $("next").querySelector("button").focus({ preventScroll: true })
}

/** Be somewhere else at once, with a fade so it doesn't jolt */
function jump(place) {
  camera.go(place)
  $("room").classList.remove("is-new")
  void $("room").offsetWidth
  $("room").classList.add("is-new")
}

/** Lower yourself into the chair, then the interview goes on */
async function sit(to) {
  say("")
  talk.innerHTML = ""
  $("next").classList.add("is-coming")
  table.focus({ preventScroll: true })
  const here = $("next")
  await camera.sit(2900)
  if (here.isConnected) show(to)
}

/** Put the reader at the start of the new screen */
function arrive() {
  scrollTo(0, 0)
  table.tabIndex = -1
  table.focus({ preventScroll: true })
}

// ---------- Start and end ----------

/** The door and the title share the picture, whatever its shape */
const isWide = matchMedia("(min-width: 900px) and (min-height: 501px) and (min-aspect-ratio: 6/5)")
function waitOutside() {
  if (document.body.dataset.screen === "start") camera.go(startPlace($("room").clientWidth, $("room").clientHeight, isWide.matches))
}
addEventListener("resize", waitOutside)

function start() {
  follow([])
  runs = freshRuns()
  level = 0
  document.body.dataset.screen = "start"
  camera.door(0)
  setMood(null)
  setProgress(1, 0)
  talk.innerHTML = ""
  say("")
  table.innerHTML = `
    <h1 class="title">The Interview</h1>
    <p class="story">One job, three candidates. You sit in the chair for all of them, but nobody tells you who you are until the end.</p>
    <button type="button" class="button" data-to="${FIRST}">Play Now</button>
    <p class="hint">It has voices, and takes about five minutes.</p>`
  waitOutside() // once the page has its new height
}

function reveal() {
  document.body.dataset.screen = "reveal"
  setMood(null)
  setProgress(4, 0)
  talk.innerHTML = ""
  say("")
  const results = CANDIDATES.map((c, i) => resultFor(c, runs[i]))
  const total = results.reduce((sum, r) => sum + r.points + r.bonus, 0)
  const most = TOP_MARK * QUESTIONS * Math.max(...CANDIDATES.map((c) => c.weight))
  const at = (n) => `${(n / most) * 100}%`

  table.innerHTML = `
    <h1>Who Were You?</h1>
    <p class="story">The interviews are over. Open the folders.</p>
    <div class="files">
      ${CANDIDATES.map((c, i) => {
        const r = results[i]
        return `
        <article class="file" id="file-${i}">
          <button type="button" class="file__cover" data-open="${i}" aria-expanded="false" aria-controls="sheet-${i}"><span>Candidate ${c.level}</span><small>Open</small></button>
          <div class="file__sheet" id="sheet-${i}" hidden tabindex="-1">
            <h2>${c.name}</h2>
            <p>${c.who}</p>
            <p class="stamp stamp--${r.verdict === "Hired" ? "yes" : r.verdict === "Rejected" ? "no" : "out"}">${r.verdict}</p>
            <p><b>${points(r.points)}</b></p>
            <p>${r.verdict === "Walked Out" ? "You gave up the interview but kept your honour." : `The room ended up ${r.atmosphere.toLowerCase()} (+${r.bonus}).`}</p>
          </div>
        </article>`
      }).join("")}
    </div>
    <section class="truth" id="truth" hidden>
      <h2>The Part Nobody Told You</h2>
      <p>Your answers were marked out of ${TOP_MARK}, the same way for everyone. Then the marks were multiplied: by ${CANDIDATES[0].weight} for Linda, ${CANDIDATES[1].weight} for John and ${CANDIDATES[2].weight} for Tyson. Each of them also had a different score to beat.</p>
      <ul class="bars">
        ${CANDIDATES.map((c) => {
          const best = c.weight * TOP_MARK * QUESTIONS
          return `
          <li>
            <span class="bars__name">${c.name}</span>
            <span class="bars__track" aria-hidden="true"><span class="bars__fill" style="width:${at(best)}"></span><span class="bars__line" style="left:${at(c.bar)}"></span></span>
            <span class="bars__text">Perfect answers earn <b>${best.toLocaleString("en")}</b>. Getting hired takes <b>${marksNeeded(c)} of ${TOP_MARK * QUESTIONS}</b> marks.</span>
          </li>`
        }).join("")}
      </ul>
      <p class="bars__key"><span></span> The score each candidate had to beat</p>
      <p>Your total for all three: <b>${points(total)}</b></p>
      <div class="ends">
        <button type="button" class="button" data-again>Play Again</button>
        <a class="button button--plain" href="The%20Interview.html">See The Original Twine Game</a>
      </div>
    </section>`
  arrive()
}

function openFile(button) {
  const i = Number(button.dataset.open)
  button.setAttribute("aria-expanded", "true")
  button.disabled = true
  $(`file-${i}`).classList.add("is-open")
  $(`sheet-${i}`).hidden = false
  $(`sheet-${i}`).focus({ preventScroll: true })
  if (!table.querySelector('[aria-expanded="false"]')) $("truth").hidden = false
}

table.addEventListener("click", (e) => {
  const button = e.target.closest("button")
  if (!button) return
  if (button.id === "skip") skip()
  else if ("sit" in button.dataset) sit(button.dataset.to)
  else if (button.dataset.to) show(button.dataset.to)
  else if (button.dataset.open) openFile(button)
  else if ("again" in button.dataset) start()
})

// 1, 2 and 3 pick an answer, and the space bar skips ahead
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  if (e.key === " " && cues.length && !e.target.closest("button, a")) {
    e.preventDefault()
    skip()
  } else if (!cues.length) table.querySelectorAll(".answer")[Number(e.key) - 1]?.click()
})

showVoices()
start()
