/** The pile itself is the Snow Drift effect from the Effects Playground */
export default function mount(stage) {
  stage.innerHTML = `<h3>First Snow</h3>
    <div class="snow__wrap"><div class="snow__grab" aria-hidden="true"></div>
      <div class="snow__card"><p>Snow settles on the top of this card.</p><div><button type="button" data-more>More Snow</button><button type="button" data-clear>Clear It</button></div></div>
    </div>`
  let pile
  return {
    stop: () => pile?.pause(),
    start() {
      pile?.resume()
      pile ??= createSnowPile({ host: stage, card: stage.querySelector(".snow__card"), zone: stage.querySelector(".snow__grab"), flakes: 70, maxDepth: 34, maxBall: 26 })
      if (!stage.dataset.isReady) {
        stage.dataset.isReady = "true"
        pile.addSnow(12)
        stage.querySelector("[data-more]").addEventListener("click", () => pile.addSnow(10))
        stage.querySelector("[data-clear]").addEventListener("click", () => pile.clear())
      }
    },
  }
}
