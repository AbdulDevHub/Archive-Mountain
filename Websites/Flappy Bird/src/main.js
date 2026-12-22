import kaboom from "kaboom"

// initialize context
kaboom()

// load assets
loadSprite("bird", "sprites/bird.png")
loadSprite("bg", "sprites/bg.png")
loadSprite("pipe", "sprites/pipe.png")

// load sounds
loadSound("jump", "sounds/jump.mp3")
loadSound("bruh", "sounds/bruh.mp3")
loadSound("pass", "sounds/pass.mp3")

const PIPE_GAP = 140
let highScore = 0

/** Space, a click and a tap all do the same thing (Kaboom turns taps into clicks) */
function onPress(action) {
  onKeyPress("space", action)
  onClick(action)
}

/** The sky fills any window shape without stretching */
function addSky() {
  const sky = add([sprite("bg"), pos(center()), anchor("center"), scale(1)])
  sky.onUpdate(() => sky.scaleTo(Math.max(width() / sky.width, height() / sky.height)))
}

/** Centred white text with a dark outline, sized to fit narrow phones */
function addTitle(message, y, size) {
  const fitted = Math.min(size, width() / 11)
  const options = { size: fitted, width: width() - 32, align: "center", lineSpacing: 8 }
  for (const [dx, dy] of [[-2, -2], [2, -2], [-2, 2], [2, 3]]) {
    add([text(message, options), pos(width() / 2 + dx, y + dy), anchor("center"), color(20, 40, 60)])
  }
  add([text(message, options), pos(width() / 2, y), anchor("center")])
}

scene("start", () => {
  addSky()
  addTitle("Flappy Bird", height() * 0.28, 64)
  const bird = add([sprite("bird"), scale(1.6), pos(center()), anchor("center")])
  bird.onUpdate(() => { bird.pos.y = height() / 2 + Math.sin(time() * 4) * 12 })
  addTitle("Tap, click or press space to fly", height() * 0.72, 30)
  onPress(() => go("game"))
})

scene("game", () => {
  let score = 0
  setGravity(1600)
  addSky()

  const scoreText = add([text(score), pos(16, 16), z(10)])
  const player = add([sprite("bird"), scale(1.2), pos(Math.min(100, width() / 5), height() / 2 - 30), area(), body()])

  function createPipes() {
    const offset = rand(-50, 50)
    // bottom pipe
    add([
      sprite("pipe"),
      pos(width(), height() / 2 + offset + PIPE_GAP / 2),
      "pipe",
      scale(2),
      area(),
      offscreen({ destroy: true, distance: 200 }),
      { passed: false },
    ])

    // top pipe
    add([
      sprite("pipe", { flipY: true }),
      pos(width(), height() / 2 + offset - PIPE_GAP / 2),
      "pipe",
      anchor("botleft"),
      scale(2),
      area(),
      offscreen({ destroy: true, distance: 200 }),
    ])
  }

  // A second to get the feel of it before the first pipe
  wait(1, () => loop(1.5, createPipes))

  onUpdate("pipe", (pipe) => {
    pipe.move(-300, 0)

    if (pipe.passed === false && pipe.pos.x < player.pos.x) {
      pipe.passed = true
      score += 1
      scoreText.text = score
      play("pass")
    }
  })

  const lose = () => go("gameover", score)
  player.onCollide("pipe", lose)
  player.onUpdate(() => {
    if (player.pos.y > height() || player.pos.y < -200) lose()
  })

  function flap() {
    play("jump")
    player.jump(400)
  }
  flap()
  onPress(flap)
})

scene("gameover", (score) => {
  highScore = Math.max(highScore, score)
  play("bruh")
  addSky()
  addTitle("Game Over", height() * 0.28, 64)
  addTitle(`Score: ${score}\nBest: ${highScore}`, height() * 0.48, 40)

  // A short pause, so a last frantic tap doesn't skip this screen
  wait(0.6, () => {
    addTitle("Tap, click or press space to try again", height() * 0.72, 30)
    onPress(() => go("game"))
  })
})

go("start")
