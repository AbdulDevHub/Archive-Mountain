import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.mjs";

ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
ort.env.wasm.numThreads = 1;

const PIECE_NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const $ = (id) => document.getElementById(id);

let game = new Chess();
let human = "w";
let selected = null;
let session, vocab;

// ---------- Model ----------

// Same steps as src/evaluate.py: score every move, then keep only the legal ones.
async function rankLegalMoves(position) {
  const history = position.history({ verbose: true }).map((m) => vocab.move_to_id[m.lan] ?? vocab.pad_id);
  const tokens = [vocab.bos_id, ...history.slice(-(vocab.max_len - 1))];
  const input = new ort.Tensor("int64", BigInt64Array.from(tokens, BigInt), [1, tokens.length]);
  const logits = (await session.run({ tokens: input })).logits.data;

  const moves = position.moves({ verbose: true })
    .map((move) => ({ move, score: logits[vocab.move_to_id[move.lan]] ?? -Infinity }))
    .sort((a, b) => b.score - a.score);
  const weights = moves.map((m) => Math.exp(m.score - moves[0].score));
  const total = weights.reduce((a, b) => a + b, 0);
  return moves.map(({ move }, i) => ({ move, probability: weights[i] / total }));
}

async function modelMove() {
  const current = game;
  let ranked;
  try {
    ranked = await rankLegalMoves(current);
  } catch (error) {
    console.error(error);
    $("status").textContent = "The model couldn't pick a move. Start a new game.";
    return;
  }
  if (current !== game) return; // a new game started while the model was thinking
  game.move(ranked[0].move.san);
  showTopMoves(ranked.slice(0, 3));
  render();
}

// ---------- Page ----------

function showTopMoves(ranked) {
  $("top-moves").replaceChildren(...ranked.map(({ move, probability }) => {
    const percent = `${Math.round(probability * 100)}%`;
    const row = document.createElement("li");
    row.innerHTML = `<strong>${move.san}</strong><div class="bar"><span style="width:${percent}"></span></div><span class="percent">${percent}</span>`;
    return row;
  }));
}

function clearTopMoves() {
  $("top-moves").innerHTML = '<li class="empty">Its three likeliest moves show up here after it plays.</li>';
}

function statusText() {
  if (game.isCheckmate()) return game.turn() === human ? "Checkmate. The model wins." : "Checkmate. You win!";
  if (game.isGameOver()) return "The game is a draw.";
  if (game.turn() !== human) return "The model is thinking…";
  return game.inCheck() ? "Your move. You are in check." : "Your move.";
}

const squareAt = (i) => {
  const index = human === "w" ? i : 63 - i;
  return "abcdefgh"[index % 8] + (8 - Math.floor(index / 8));
};

function render() {
  const last = game.history({ verbose: true }).at(-1);
  const targets = selected ? game.moves({ square: selected, verbose: true }).map((m) => m.to) : [];

  [...$("board").children].forEach((button, i) => {
    const square = squareAt(i);
    const piece = game.get(square);
    button.className = "square";
    button.classList.toggle("dark", game.squareColor(square) === "dark");
    button.classList.toggle("last", square === last?.from || square === last?.to);
    button.classList.toggle("selected", square === selected);
    button.classList.toggle("target", targets.includes(square));
    button.classList.toggle("occupied", Boolean(piece));
    button.innerHTML = piece ? `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="pieces.svg#${piece.color}${piece.type}"/></svg>` : "";
    const name = piece ? `${piece.color === "w" ? "white" : "black"} ${PIECE_NAMES[piece.type]}` : "empty";
    button.ariaLabel = `${square}, ${name}${targets.includes(square) ? ", legal move" : ""}`;
  });

  $("status").textContent = statusText();
  $("undo").disabled = game.turn() !== human || game.history().length < 2;
}

function clickSquare(square) {
  if (!session || game.turn() !== human || game.isGameOver()) return;
  const move = selected && game.moves({ square: selected, verbose: true }).find((m) => m.to === square);
  if (move) {
    game.move({ from: selected, to: square, promotion: "q" });
    selected = null;
    render();
    if (!game.isGameOver()) modelMove();
    return;
  }
  selected = square !== selected && game.get(square)?.color === human ? square : null;
  render();
}

function newGame(color) {
  game = new Chess();
  human = color;
  selected = null;
  clearTopMoves();
  render();
  if (human === "b") modelMove();
}

function buildBoard() {
  for (let i = 0; i < 64; i++) {
    const button = document.createElement("button");
    button.tabIndex = i === 0 ? 0 : -1; // one Tab stop, then arrow keys move around the board
    button.onclick = () => clickSquare(squareAt(i));
    button.onfocus = () => {
      for (const other of $("board").children) other.tabIndex = -1;
      button.tabIndex = 0;
    };
    button.onkeydown = (event) => {
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ?? [0, 0];
      const x = (i % 8) + dx, y = Math.floor(i / 8) + dy;
      if ((!dx && !dy) || x < 0 || x > 7 || y < 0 || y > 7) return;
      event.preventDefault();
      $("board").children[y * 8 + x].focus();
    };
    $("board").append(button);
  }
}

$("new-white").onclick = () => newGame("w");
$("new-black").onclick = () => newGame("b");
$("undo").onclick = () => {
  game.undo();
  game.undo();
  selected = null;
  clearTopMoves();
  render();
};

buildBoard();
render();
const buttons = [$("new-white"), $("new-black")];
buttons.forEach((b) => (b.disabled = true));
$("status").textContent = "Loading the model (23 MB)…";
try {
  vocab = await (await fetch("model/vocab.json")).json();
  session = await ort.InferenceSession.create("model/model.onnx");
  buttons.forEach((b) => (b.disabled = false));
  render();
} catch (error) {
  console.error(error);
  $("status").textContent = "The model didn't load. Check your connection and reload the page.";
}
