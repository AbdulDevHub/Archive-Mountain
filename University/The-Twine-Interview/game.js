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
  if (!file) return player.removeAttribute("src")
  player.src = encodeURI(file)
  if (voices) player.play().catch(() => {}) // the browser may want a click first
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
    player.currentTime = 0
    player.play().catch(() => {})
  }
})

// ---------- The room ----------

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

  // Each interviewer speaks from above their own chair
  const speeches = new Map()
  const narration = []
  for (const { who, text } of passage.lines) {
    if (who?.startsWith("Mr.")) speeches.set(who, [...(speeches.get(who) ?? []), text])
    else narration.push(who ? `<em>"${escape(text)}"</em>` : escape(text))
  }
  const last = [...speeches.keys()].at(-1)
  const seat = (who) => (who === "Mr. Thompson" ? "thompson" : "rodriguez")
  talk.innerHTML = [...speeches]
    .map(([who, texts], i) => `<div class="bubble bubble--${seat(who)} ${who === last ? "is-last" : ""}" style="--turn:${i}"><b>${who}</b>${texts.map((t) => `<p>${escape(t)}</p>`).join("")}</div>`)
    .join("")
  for (const id of ["thompson", "rodriguez"]) $(`chair-${id}`).classList.toggle("is-talking", last ? seat(last) === id : false)

  const leave = passage.choices.find((c) => STORY[c.to]?.walkOut)
  const answers = passage.choices.filter((c) => c !== leave)
  $("door").onclick = leave ? () => show(leave.to) : null
  document.body.classList.toggle("can-leave", Boolean(leave))

  const title = passage.question || passage.walkOut || passage.mark ? "" : passage.lines.some((l) => l.who) ? `<h1>Candidate ${passage.level} Of 3</h1>` : ""
  table.innerHTML = `
    ${title}
    <p class="story">${narration.join("<br />")}</p>
    ${
      answers.length > 1
        ? `<ol class="answers">${answers.map((c, i) => `<li><button type="button" class="answer" data-to="${escape(c.to)}"><kbd>${i + 1}</kbd><span>${escape(c.text)}</span></button></li>`).join("")}</ol>`
        : `<button type="button" class="button" data-to="${escape(answers[0].to)}">${escape(answers[0].text)}</button>`
    }
    ${leave ? `<button type="button" class="leave" data-to="${escape(leave.to)}">Walk Out Of This Interview</button>` : ""}`
  say(passage.voice)
  arrive()
}

/** Put the reader at the start of the new screen */
function arrive() {
  scrollTo(0, 0)
  table.tabIndex = -1
  table.focus({ preventScroll: true })
}

// ---------- Start and end ----------

function start() {
  runs = freshRuns()
  document.body.dataset.screen = "start"
  document.body.classList.remove("can-leave")
  setMood(null)
  setProgress(1, 0)
  talk.innerHTML = ""
  say("")
  table.innerHTML = `
    <h1 class="title">The Interview</h1>
    <p class="story">One job, three candidates. You sit in the chair for all of them, but nobody tells you who you are until the end.</p>
    <button type="button" class="button" data-to="${FIRST}">Play Now</button>
    <p class="hint">It has voices, and takes about five minutes.</p>`
}

function reveal() {
  document.body.dataset.screen = "reveal"
  document.body.classList.remove("can-leave")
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
  if (button.dataset.to) show(button.dataset.to)
  else if (button.dataset.open) openFile(button)
  else if ("again" in button.dataset) start()
})

// 1, 2 and 3 pick an answer
document.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
  table.querySelectorAll(".answer")[Number(e.key) - 1]?.click()
})

showVoices()
start()
