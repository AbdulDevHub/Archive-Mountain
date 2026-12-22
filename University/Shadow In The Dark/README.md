# 🕯️ Shadow In The Dark: A Horror Game In RISC-V Assembly

[<img src="./Screenshot.png" alt="The game in the browser: a dark room on the left, and on the right the assembly lines that just ran, lit up" width="100%">](https://archive-mountain.netlify.app/University/Shadow%20In%20The%20Dark/index.html)

A turn-based horror game written in RISC-V assembly (about 1,700 lines). You are alone in a dark room with a shadow. Find the match, then light the candle before your fear reaches 100.

**[Play it in the browser](https://archive-mountain.netlify.app/University/Shadow%20In%20The%20Dark/index.html)**. The page doesn't copy the game into JavaScript. It assembles [`Shadow In The Dark.s`](./Shadow%20In%20The%20Dark.s) into machine code and runs it on a small RISC-V processor built into the page. Every rule, random number and score comes from the assembly; the page only draws what the program prints and keeps in memory.

---

## 🎮 Controls

| Key | Action |
| --- | --- |
| `W` `A` `S` `D` or arrow keys | Move one tile (you can also click or tap where you want to go) |
| `U` | Undo, as many times as you like |
| `R` | Restart the same room |
| `Q` | Quit |

- The shadow takes one step towards you every turn. If it ends up next to you, diagonals included, your fear rises and it disappears to another tile.
- Lighting the candle needs the match first.
- With several players, everyone gets the same room. The lowest fear wins, and ties are shared.

---

## ✨ Features

- **Watch the code run**: the lines that ran in your last move light up, next to a count of how many instructions each function used.
- **Replay a move slowly**: "Watch The Last Move" steps through it on a copy of the machine, showing the registers as they change.
- **Raw output**: switch from the drawn room to the plain text the assembly prints.

---

## ⚙️ How It Works

### The Assembly

- **Random numbers**: the Lehmer generator from Park and Miller's paper, `X(n+1) = 16807 × X(n) mod (2³¹ − 1)`, seeded from the clock. The product needs up to 46 bits, so it uses both `mul` and `mulhu`.
- **The shadow's new tile**: it looks at every tile and picks evenly among the allowed ones. On a small board it accepts closer tiles when nothing else fits, so it always finishes.
- **Unlimited undo**: each move saves 8 bytes on the program stack (both positions, fear, match and candle). Undo restores the newest state and gives the space back.
- **Unlimited players**: the score arrays are sized while the game runs, also on the program stack, and released at the end. A bubble sort puts the scores in order.

### The Page

| File | What it does |
| --- | --- |
| `src/assembler.js` | Turns the source into real RV32IM machine words, in two passes |
| `src/machine.js` | The processor: 1 MB of memory, 32 registers, and the system calls the game uses |
| `src/game.js` | Sends key presses to the machine and reads the game's state back from its memory |
| `src/room.js` | Draws the room as SVG |
| `src/codeView.js` | Shows the source, the lines that ran, and the registers |

No libraries and no build step.

---

## 🚀 Development

Serve the folder with any static server and open `index.html`. Run the tests with Node 22 or newer:

```bash
npm test
```

To play the original way, load `Shadow In The Dark.s` in [CPUlator](https://cpulator.01xz.net/?sys=rv32-spim) and press Run. The [User Guide](./Shadow%20In%20The%20Dark%20-%20User%20Guide.pdf) covers that version.

---

## 🙏 Credits

Fonts: Jolly Lodger, Alegreya Sans and JetBrains Mono (SIL Open Font License, see `fonts/`).
