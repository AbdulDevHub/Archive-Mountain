const kettle = `<svg class="colour__art" viewBox="0 0 420 330" aria-hidden="true">
  <circle cx="225" cy="150" r="128" class="c2"/>
  <path d="M0 268h420v62H0z" class="c3"/>
  <path d="M136 128c0-98 178-98 178 0" fill="none" stroke-width="15" class="l5"/>
  <path d="M112 270c-8-92 34-146 113-146s121 54 113 146z" class="c4"/>
  <path d="M225 124c79 0 121 54 113 146H252c22-56 10-122-27-146z" class="c5"/>
  <path d="M126 196c-34-4-44-34-74-44l-10 16c26 14 28 62 76 74z" class="c5"/>
  <path d="M176 126c0-24 98-24 98 0z" class="c6"/><circle cx="225" cy="102" r="11" class="c6"/>
  <path d="M150 230c-2-34 8-58 26-72" fill="none" stroke-width="9" stroke-linecap="round" class="l1"/>
  <path d="M330 270c0-34-2-46-2-46h62s-2 46-10 46z" class="c1"/><path d="M388 234c22 0 20 28-4 26" fill="none" stroke-width="7" class="l1"/>
  <path class="steam l1" d="M346 210c-8-14 8-20 0-36M368 210c-8-14 8-20 0-36" fill="none" stroke-width="6" stroke-linecap="round"/>
</svg>`

export default function mount(stage) {
  stage.innerHTML = `<div class="colour__page">
      <div class="colour__hero"><div><h3>Tea At Four</h3><p>A stovetop kettle in one colour, and a shop that matches it.</p><span class="colour__buy">Pick This Colour</span></div>${kettle}</div>
      <ul class="colour__facts"><li><b>1.2 L</b> holds five cups</li><li><b>1</b> hue on this page</li><li><b>360</b> to choose from</li></ul>
    </div>
    <div class="exhibit__panel">
      <label class="colour__hue"><span>Hue</span><input type="range" aria-label="Hue" min="0" max="359" value="155" /></label>
      <label class="tickbox"><input type="checkbox" checked /><span>Tint The Greys</span></label>
    </div>`
  const [hue, tint] = stage.querySelectorAll("input")
  const set = () => {
    stage.style.setProperty("--hue", hue.value)
    stage.classList.toggle("is-untinted", !tint.checked)
  }
  hue.addEventListener("input", set)
  tint.addEventListener("change", set)
  set()
}
