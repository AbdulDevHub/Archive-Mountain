export const RULES = [
  ["12 characters", (p) => [...p].length >= 12],
  ["A capital letter", (p) => /\p{Lu}/u.test(p)],
  ["A number", (p) => /\d/.test(p)],
  ["A symbol", (p) => /[^\p{L}\d\s]/u.test(p)],
]

export default function mount(stage) {
  stage.innerHTML = `<div class="rules__card">
      <h3>Make Up A Password</h3>
      <p class="rules__note">Nothing is sent or saved. This one is only for playing.</p>
      <div class="rules__field">
        <input id="rules-word" type="password" autocomplete="off" spellcheck="false" placeholder=" " aria-describedby="rules-left" />
        <label for="rules-word">Password</label>
        <button type="button" aria-pressed="false" aria-label="Show what I type">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.500-6.500 10-6.500S22 12 22 12s-3.500 6.500-10 6.500S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M4 20 20 4"/></svg>
        </button>
        <i class="rules__line"></i>
      </div>
      <ul id="rules-left" aria-live="polite">${RULES.map(([name]) => `<li>${name}</li>`).join("")}<li class="rules__done">Strong enough</li></ul>
    </div>`
  const field = stage.querySelector("input")
  const eye = stage.querySelector("button")
  const items = [...stage.querySelectorAll("li")]
  const check = () => {
    const met = RULES.map(([, isMet]) => isMet(field.value))
    // Length counts bit by bit, so the line moves with every key
    const length = Math.min(1, [...field.value].length / 12)
    const strength = field.value ? (length + met.slice(1).filter(Boolean).length) / RULES.length : 0
    stage.style.setProperty("--strength", strength.toFixed(3))
    met.forEach((isMet, i) => items[i].classList.toggle("is-met", isMet))
    items.at(-1).classList.toggle("is-met", !met.every(Boolean))
  }
  field.addEventListener("input", check)
  eye.addEventListener("click", () => {
    const isShown = field.type === "password"
    field.type = isShown ? "text" : "password"
    eye.setAttribute("aria-pressed", String(isShown))
    field.focus()
  })
  check()
}
