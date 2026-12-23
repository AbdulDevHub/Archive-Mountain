# 🖐️ Many Hands: Watch Processor Cores Share The Work

[<img src="./Screenshot.png" alt="A mountain lake at sunset, half painted, with coloured squares showing which worker is busy where" width="100%">](https://archive-mountain.netlify.app/University/Many%20Hands/)

Your browser paints a mountain lake with 1 to 8 workers at once. Every piece is timed, then replayed slowly, so you can see who worked and who waited.

**[Try it in the browser](https://archive-mountain.netlify.app/University/Many%20Hands/)**

---

## ✨ Features

- **Real work, real times**: each worker is a Web Worker on its own thread. The replay is a recording of what your computer just did.
- **Three ways to share**: one strip each, taking turns, or taking the next piece.
- **Piece size**: big pieces leave someone waiting. When workers ask for the next piece, tiny ones waste time on asking.
- **Look closer**: drag the slider to any moment, point at a worker to see their pieces, or point at a piece to see how long it took.
- **The race**: times 1 to 8 workers and charts how much faster each number was.

---

## ⚙️ How It Works

Every pixel sends a ray into the scene. Sky is quick, mountains take many small steps, and water makes the ray bounce and travel again. That makes equal shares unequal work, which is the whole problem.

| Sharing | In parallel computing |
| --- | --- |
| One Strip Each | Static block scheduling |
| Take Turns | Static cyclic scheduling |
| Take The Next Piece | Dynamic scheduling from a shared queue |

| File | What it does |
| --- | --- |
| `src/render.js` | Draws the scene, one pixel at a time |
| `src/schedule.js` | Cuts the picture, shares it out and adds up a run |
| `src/worker.js` | Paints pieces and notes when each one started and ended |
| `src/crew.js` | Starts the workers and hands out pieces |
| `src/main.js`, `src/chart.js` | The page, the replay and the chart |

Each worker measures the ground and warms up before the clock starts, so the times cover only painting and asking for pieces. The race times everything twice and keeps the better result. Its one-worker time is the least painting any run needed in total, because a lone worker can land on a slow core and make the others look too good.

---

## 🚀 Run It

No build step. Serve the folder and open it:

```bash
npx serve .
```

Tests need Node 20 or newer:

```bash
npm test
```

---

## 🙏 Credits

The font is [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) (SIL Open Font License, in `fonts/`).
