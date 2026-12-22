# 🎲 Boggle: Shake The Dice And Find The Words

[<img src="./Screenshot.png" alt="A teal tray of white letter dice with a line spelling BOGGLE, a sand timer, and the words found so far" width="100%">](https://archive-mountain.netlify.app/University/Boggle%20Game/)

Shake a tray of letter dice, drag across them to spell words before the sand runs out, then see every word you missed. It began as a Java console game for a university course (kept in [`java/`](./java)) and now has a proper interface.

**[Play it in the browser](https://archive-mountain.netlify.app/University/Boggle%20Game/)**

---

## 🎮 How To Play

- Join dice that touch: sideways, up, down or diagonally. Each die counts once per word.
- Words need at least 4 letters. A 4-letter word is worth 1 point, a 5-letter word 2, and so on.
- When you finish, the computer finds the words you missed.

| Input | Action |
| --- | --- |
| Drag across the dice | Spell a word and submit it when you let go |
| Tap or click dice one by one | Spell a word; tap the last die again to submit |
| Type | Spell a word; the dice light up as you go |
| `Enter`, `Backspace`, `Esc` | Submit, take back a letter, clear the word |

---

## ✨ Features

- **Two boards**: 4 × 4 or 5 × 5, using the same dice as the Java version, or your own letters.
- **Up to four players**: take turns on one board, 30 seconds each. A word counts for whoever finds it first.
- **See it on the dice**: point at any word in the results to trace it on the board.
- **Pick up where you left off**: an unfinished round is saved in your browser, along with your best score and longest word.
- **Share a board**: copy a link that opens with the same letters.

---

## ⚙️ How It Works

| File | What it does |
| --- | --- |
| `src/board.js` | The dice, which tiles touch, and the search for every word |
| `src/round.js` | One round: turns, scoring and what counts |
| `src/tray.js` | The 3D dice, dragging and tapping |
| `src/store.js` | Remembers the unfinished round, records and sound setting |
| `src/clock.js`, `src/sound.js` | The sand timer, and sounds made with Web Audio |
| `src/main.js` | Connects the pieces to the page |

- **Finding every word**: the word list is sorted, so words with the same beginning sit next to each other. Each step across the board narrows that stretch and gives up once it is empty. A 5 × 5 board takes a few milliseconds.
- **Two word lists**: the computer only finds everyday words, so it never blames you for missing "gyplure". If you do find a rare one, it still counts.
- **Differences from the Java version**: a Q die reads "Qu", names of people and places don't count, and several players each keep their own score.

No libraries and no build step.

---

## 🚀 Development

Serve the folder with any static server and open `index.html`. Run the tests with Node 22 or newer:

```bash
npm test
```

`node tools/make-words.mjs` rebuilds `words.txt`. To play the Java version, run these inside `java/`:

```bash
javac Main.java
java Main
```

---

## 🙏 Credits

Word list: [ENABLE](https://github.com/dolph/dictionary) (public domain). Font: Archivo (SIL Open Font License, see `fonts/`). Boggle is a trademark of Hasbro; this is a student project with no connection to it.
