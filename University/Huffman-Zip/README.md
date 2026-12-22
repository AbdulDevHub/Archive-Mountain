# 🪶 Huffman Zip: See How A File Gets Smaller

[<img src="./Screenshot.png" alt="A Huffman tree drawn as a hanging mobile: a big red disc for the letter s near the top, smaller yellow and blue discs further down" width="100%">](https://archive-mountain.netlify.app/University/Huffman-Zip/)

Makes any file smaller with Huffman coding and restores it exactly. The web page draws the tree as a hanging mobile: common letters are big discs near the top, rare ones hang small and low. A Python command-line tool reads and writes the same files.

**[Try it in the browser](https://archive-mountain.netlify.app/University/Huffman-Zip/)**. Files stay on your computer.

---

## ✨ Features

- **Live tree**: type and the mobile rearranges itself. Point at a disc to follow its code from the top.
- **Any file**: drop one in to pack it, or drop a `.huf` file to get the original back.
- **Checked**: a checksum catches damaged files, and the code lengths have to form a complete tree.
- **Never much bigger**: photos, music and zip files don't shrink with this method, so they are stored as they are.

---

## 🐍 Python Tool

Needs Python 3.10 or newer and no packages.

```bash
python huffman.py zip notes.txt
python huffman.py unzip notes.txt.huf
python huffman.py codes notes.txt
```

---

## ⚙️ How It Works

1. Count how often each byte value occurs.
2. Join the two rarest groups, again and again, until one is left. Each join adds one bit to the codes of everything inside it, so rare values end up with long codes.
3. Turn the lengths into canonical codes, so that the file only has to store the lengths. [FORMAT.md](./FORMAT.md) describes the file.

| File | What it does |
| --- | --- |
| `huffman.py` | The whole Python version |
| `src/huffman.js` | The same in JavaScript |
| `src/mobile.js` | Lays out and draws the tree |
| `src/worker.js` | Handles files in the background, so the page doesn't freeze |

Both versions break ties the same way, so they produce identical files. A test compares them byte for byte.

---

## 🚀 Development

Serve the folder with any static server and open `index.html`. The tests need Node 22 or newer and [uv](https://docs.astral.sh/uv/):

```bash
npm test
```

This is a from-scratch rewrite of an earlier course project.

---

## 🙏 Credits

Font: Jost (SIL Open Font License, see `fonts/`). Sample poem: "Where Go the Boats?" by Robert Louis Stevenson. Code: [MIT](./LICENSE).
