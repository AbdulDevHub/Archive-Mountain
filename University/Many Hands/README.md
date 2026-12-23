# 🖐️ Many Hands: Watch Processor Cores Share The Work

[<img src="./Screenshot.png" alt="A mountain lake at sunset, half painted, with coloured squares showing which worker is busy where" width="100%">](https://archive-mountain.netlify.app/University/Many%20Hands/)

Your browser paints a mountain lake with 1 to 8 workers at once. Every piece is timed, then replayed slowly, so you can see who worked and who waited. Below the lake, seven more experiments show what else can go wrong, or right, when hands share work.

**[Try it in the browser](https://archive-mountain.netlify.app/University/Many%20Hands/)**

---

## ✨ Features

- **Real work, real times**: each worker is a Web Worker on its own thread. The replay is a recording of what your computer just did.
- **Four ways to share**: one strip each, taking turns, taking the next piece, or shrinking batches.
- **Piece size**: big pieces leave someone waiting. When workers ask for the next piece, tiny ones waste time on asking.
- **Look closer**: drag the slider to any moment, point at a worker to see their pieces, point at a piece to see how long it took, or colour the slow pieces.
- **The race**: times 1 to 8 workers and charts how much faster each number was.

### Seven More Experiments

| Experiment | What you see | In parallel computing |
| --- | --- | --- |
| Counting Together | Four workers count pixels and lose some, then four ways to stop that | Race conditions, mutexes, fine-grained locks, atomics, reduction |
| Memory Likes Neighbours | Rows against columns, memory from 16 KB to 64 MB, and counts that sit too close | Cache lines, locality, memory hierarchy, false sharing |
| Waiting Well | A framing shop with a small shelf, and a book that many read and few write in | Busy waiting, condition variables, bounded buffers, read-write locks |
| Two Steps, One Meeting | An edge filter that goes wrong if nobody waits between its two steps | Barriers, convolution, block and cyclic scheduling, work queues, lock contention |
| Matching Two Lists | Three ways to match, then three ways to share the best one | Nested loop, sort-merge and hash joins, replication, partitioning |
| Turning A Picture By Post | Four rooms swap parcels to flip a picture (a drawing) | Message passing, matrix transpose, gather, all-to-all |
| Hundreds Of Small Hands | The edge filter in five ways on your graphics card, and a sum by folding | Coalescing, striding, workgroup memory, tree reduction, transfer cost |

---

## ⚙️ How It Works

Every pixel sends a ray into the scene. Sky is quick, mountains take many small steps, and water makes the ray bounce and travel again. That makes equal shares unequal work, which is the whole problem.

| Sharing | In parallel computing |
| --- | --- |
| One Strip Each | Static block scheduling |
| Take Turns | Static cyclic scheduling |
| Take The Next Piece | Dynamic scheduling from a shared queue |
| Shrinking Batches | Guided scheduling |

| File | What it does |
| --- | --- |
| `src/render.js` | Draws the scene, one pixel at a time |
| `src/schedule.js` | Cuts the picture, shares it out and adds up a run |
| `src/worker.js` | Paints pieces and notes when each one started and ended |
| `src/crew.js` | Starts the workers and hands out pieces |
| `src/main.js`, `src/chart.js` | The page, the replay and the chart |
| `src/sync.js` | Locks, a bell to sleep next to, a barrier and a read-write lock, built on `Atomics` |
| `src/tasks.js` | What each worker does in the experiments |
| `src/lab.js`, `src/lab-worker.js` | Runs a task on several workers, one experiment at a time |
| `src/gpu.js` | The edge filter and the folding sum in WebGPU |
| `src/turn.js`, `src/fold.js` | The steps behind the two drawings |
| `src/lessons/` | One file per experiment, and the parts they share |

Each worker measures the ground and warms up before the clock starts, so the times cover only painting and asking for pieces. The race times everything twice and keeps the better result. Its one-worker time is the least painting any run needed in total, because a lone worker can land on a slow core and make the others look too good.

---

## 🚀 Run It

No build step. Start the small server and open http://localhost:4190:

```bash
npm start
```

Browsers let workers share memory only when a page is sent with two extra headers (`Cross-Origin-Opener-Policy` and `Cross-Origin-Embedder-Policy`), and this server sends them. With any other server, the experiments that need shared memory say so and the rest still work. The graphics card needs a browser with WebGPU.

Tests need Node 20 or newer:

```bash
npm test
```

---

## 🙏 Credits

The font is [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) (SIL Open Font License, in `fonts/`).
