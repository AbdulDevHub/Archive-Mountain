import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
import * as sound from "./sound.js";
import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/ort.wasm.min.mjs";

ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/";
ort.env.wasm.numThreads = 1;

const PIECE_NAMES = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" };
const $ = (id) => document.getElementById(id);

const options = new URLSearchParams(location.search); // ?flat, ?speed=8 and ?fen=… are for tests
let game = new Chess(options.get("fen") ?? undefined);
let human = "w";
let selected = null;
let session, vocab;
let expected = null; // the model's ranking of your possible moves, worked out while you think
let hintOn = false;
let drag = null;
let view = null; // the 3D board, when the browser can show it
let reads = []; // for each of your moves: 0 = its first guess, 1–2 = its second or third, 3 = a surprise

// ---------- Model ----------

// Same steps as src/evaluate.py: score every move, then keep only the legal ones.
// The model blocks the page while it computes, so let the last move or battle finish first, but never wait for it forever.
// The timeout covers background tabs, where nothing is painted.
const painted = () => new Promise((resolve) => {
  requestAnimationFrame(() => setTimeout(resolve));
  setTimeout(resolve, 200);
});

// One question at a time: the model can't answer two at once
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let queue = Promise.resolve();
function rankLegalMoves(position) {
  const answer = queue.then(() => Promise.race([moving, pause(view ? 9000 : 900)])).then(painted).then(() => rankNow(position));
  queue = answer.catch(() => {});
  return answer;
}

async function rankNow(position) {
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
  showTopMoves("What It Considered", ranked.slice(0, 3));
  if (view) {
    // Let you see the moves it imagines before it plays one
    await view.imagine(ranked.slice(0, 3));
    await view?.wait(ranked[0].probability > 0.95 ? 450 : 1200);
    if (current !== game) return;
  }
  const played = game.move(ranked[0].move.san);
  render();
  showMove(played);
  await guessHuman();
}

/** Ranks your moves before you make one, for the hint and for "Can It Read You?" */
async function guessHuman() {
  const current = game;
  const length = game.history().length;
  expected = null;
  if (game.isGameOver()) return;
  try {
    const ranked = await rankLegalMoves(current);
    // Ignore the answer if you moved, undid or restarted in the meantime
    if (current !== game || length !== game.history().length) return;
    expected = ranked;
    if (hintOn) showHint();
    render();
  } catch (error) {
    console.error(error); // only the hint is lost, the game goes on
  }
}

// ---------- Page ----------

function showTopMoves(title, ranked) {
  $("moves-title").textContent = title;
  $("top-moves").replaceChildren(...ranked.map(({ move, probability }) => {
    const percent = `${Math.round(probability * 100)}%`;
    const row = document.createElement("li");
    row.innerHTML = `<strong>${move.san}</strong><div class="bar"><span style="width:${percent}"></span></div><span class="percent">${percent}</span>`;
    return row;
  }));
}

function clearTopMoves() {
  $("moves-title").textContent = "What It Considered";
  view?.paper.clear();
  $("top-moves").innerHTML = '<li class="empty">Its three likeliest moves show up here after it plays.</li>';
}

function statusText() {
  if (game.isCheckmate()) return game.turn() === human ? "Checkmate. The model wins." : "Checkmate. You win!";
  if (game.isGameOver()) return "The game is a draw.";
  if (game.turn() !== human) return "The model is thinking…";
  return game.inCheck() ? "Your move. You are in check." : "Your move.";
}

const READS = ["It guessed that", "Its second guess", "Its third guess", "You surprised it"];

const pieceSvg = (color, type) => `<svg viewBox="0 0 40 40" aria-hidden="true"><use href="pieces.svg#${color}${type}"/></svg>`;

function showHint() {
  if (!expected) return;
  showTopMoves("What It Would Play As You", expected.slice(0, 3));
  view?.imagine(expected.slice(0, 3), { mine: true });
}

function showRead() {
  if (!reads.length) {
    $("read").textContent = "Make a move and it will tell you if it saw it coming.";
    return;
  }
  const guessed = reads.filter((r) => r !== null);
  if (!guessed.length) {
    $("read").textContent = "You moved before it could guess.";
    return;
  }
  const latest = reads.at(-1) === null ? "You moved before it could guess." : ["It guessed that move.", "That was its second guess.", "That was its third guess.", "It didn't see that coming."][reads.at(-1)];
  const right = reads.filter((r) => r === 0).length;
  $("read").textContent = `${latest} So far it has guessed ${right} of ${guessed.length} ${guessed.length === 1 ? "move" : "moves"}.`;
}

function showHistory() {
  const moves = game.history();
  const rows = [];
  for (let i = 0; i < moves.length; i += 2) {
    const row = document.createElement("li");
    row.innerHTML = `<span>${moves[i]}</span><span>${moves[i + 1] ?? ""}</span>`;
    rows.push(row);
  }
  view?.paper.write(moves);
  $("history").replaceChildren(...rows);
  $("history").scrollTop = $("history").scrollHeight;
}

const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9 };
function showCaptured() {
  const taken = { w: [], b: [] }; // by the colour that lost them
  for (const move of game.history({ verbose: true })) if (move.captured) taken[move.color === "w" ? "b" : "w"].push(move.captured);
  const model = human === "w" ? "b" : "w";
  const worth = (list) => list.reduce((sum, type) => sum + VALUE[type], 0);
  const lead = worth(taken[model]) - worth(taken[human]);
  for (const [id, color, ahead] of [["captured-top", human, -lead], ["captured-bottom", model, lead]]) {
    const pieces = taken[color].sort((a, b) => VALUE[b] - VALUE[a]).map((type) => pieceSvg(color, type)).join("");
    $(id).innerHTML = pieces + (ahead > 0 ? `<span>+${ahead}</span>` : "");
  }
}

const squareAt = (i) => {
  const index = human === "w" ? i : 63 - i;
  return "abcdefgh"[index % 8] + (8 - Math.floor(index / 8));
};

// Pieces glide to their new square as if a hand moved them. The model waits for them to arrive.
let moving = Promise.resolve();
const stillness = matchMedia("(prefers-reduced-motion: reduce)");
const buttonAt = (square) => [...$("board").children].find((_, i) => squareAt(i) === square);

function glide(from, to, captured) {
  if (stillness.matches) return;
  const start = buttonAt(from), end = buttonAt(to), piece = end.querySelector("svg");
  if (!piece) return;
  const dx = start.offsetLeft - end.offsetLeft, dy = start.offsetTop - end.offsetTop;
  const time = Math.min(700, 280 + (Math.hypot(dx, dy) / end.offsetWidth) * 70);
  let taken;
  if (captured) {
    // The captured piece stays until the other one lands on it
    taken = document.createElement("i");
    taken.className = "taken";
    taken.innerHTML = pieceSvg(captured.color, captured.type);
    buttonAt(captured.square).append(taken);
  }
  piece.classList.add("gliding");
  const flight = piece.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: `translate(${dx * 0.94}px, ${dy * 0.94}px) scale(1.1)`, offset: 0.16 },
      { transform: `translate(${dx * 0.05}px, ${dy * 0.05}px) scale(1.1)`, offset: 0.86 },
      { transform: "none" },
    ],
    { duration: time, easing: "cubic-bezier(0.45, 0, 0.25, 1)" },
  );
  const landed = flight.finished.catch(() => {}).then(() => {
    piece.classList.remove("gliding");
    taken?.remove();
  });
  moving = Promise.all([moving, landed]);
}

const rookPath = (move) => {
  const rank = move.from[1];
  if (move.isKingsideCastle()) return [`h${rank}`, `f${rank}`];
  if (move.isQueensideCastle()) return [`a${rank}`, `d${rank}`];
};

/** Once a 3D move has landed, tidies up, unless the game has gone on or started again since */
function settle(landing) {
  const current = game, { length } = game.history();
  moving = landing.then(() => {
    if (current !== game || length !== game.history().length) return;
    view?.repair(game);
    if (game.isCheckmate()) view?.finish(game.turn());
  });
}

function showMove(move, carried) {
  if (view) {
    settle(view.play(move, { carried, mate: game.isCheckmate() }));
    return;
  }
  const rook = rookPath(move);
  if (rook) glide(...rook);
  if (carried) return; // you already dragged it there
  const square = move.isEnPassant() ? move.to[0] + move.from[1] : move.to;
  glide(move.from, move.to, move.captured && { color: move.color === "w" ? "b" : "w", type: move.captured, square });
}

function render() {
  const last = game.history({ verbose: true }).at(-1);
  const hint = hintOn && expected && game.turn() === human ? expected[0].move : null;
  const canMove = Boolean(session) && game.turn() === human && !game.isGameOver();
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
    button.classList.toggle("movable", canMove && piece?.color === human);
    button.classList.toggle("check", piece?.type === "k" && piece.color === game.turn() && game.inCheck());
    button.classList.toggle("hinted", square === hint?.from || square === hint?.to);
    if (i % 8 === 0) button.dataset.rank = square[1];
    if (i > 55) button.dataset.file = square[0];
    // Leave unchanged squares alone, so a piece on its way isn't cut short
    const holds = `${square}${piece ? piece.color + piece.type : ""}`;
    if (button.dataset.holds !== holds) {
      button.dataset.holds = holds;
      button.innerHTML = (piece ? pieceSvg(piece.color, piece.type) : "") + (i > 55 ? `<small aria-hidden="true">${square[0]}</small>` : "");
    }
    button.querySelector("svg")?.style.removeProperty("transform");
    const name = piece ? `${piece.color === "w" ? "white" : "black"} ${PIECE_NAMES[piece.type]}` : "empty";
    button.ariaLabel = `${square}, ${name}${targets.includes(square) ? ", legal move" : ""}`;
  });

  const king = game.inCheck() && game.board().flat().find((p) => p?.type === "k" && p.color === game.turn()).square;
  view?.mark({ last, selected, targets, check: king, occupied: (square) => Boolean(game.get(square)) });
  if (session) $("status").textContent = statusText();
  $("undo").disabled = !session || game.turn() !== human || game.history().length < 2;
  $("hint").disabled = !session || game.isGameOver();
  showHistory();
  showCaptured();
  showRead();
}

function clickSquare(square) {
  if (!session || game.turn() !== human || game.isGameOver()) return;
  const move = selected && game.moves({ square: selected, verbose: true }).find((m) => m.to === square);
  if (move) {
    if (move.promotion) askPromotion(selected, square);
    else playHuman(selected, square);
    return;
  }
  selected = square !== selected && game.get(square)?.color === human ? square : null;
  if (selected && view) sound.tap(0.5);
  render();
}

let carried = false; // whether the last piece was dropped by dragging
function playHuman(from, to, promotion) {
  const played = game.move({ from, to, promotion });
  if (expected) {
    const place = expected.findIndex((e) => e.move.lan === played.lan);
    reads.push(place > 2 || place < 0 ? 3 : place);
  } else reads.push(null); // you moved before it had a guess
  expected = null;
  selected = null;
  render();
  showMove(played, carried);
  if (reads.at(-1) !== null) view?.say(to, READS[reads.at(-1)], reads.at(-1) === 0);
  carried = false;
  if (!game.isGameOver()) modelMove();
}

let closePromotion = () => {};
function askPromotion(from, to) {
  const box = $("promotion");
  const close = () => {
    box.hidden = true;
    carried = false;
    selected = null;
    render();
    view?.repair(game);
  };
  closePromotion = close;
  box.replaceChildren(...["q", "r", "b", "n"].map((type) => {
    const button = document.createElement("button");
    button.innerHTML = pieceSvg(human, type);
    button.ariaLabel = PIECE_NAMES[type];
    button.onclick = () => {
      box.hidden = true;
      playHuman(from, to, type);
    };
    return button;
  }));
  box.onkeydown = (event) => event.key === "Escape" && close();
  box.onclick = (event) => event.target === box && close();
  box.hidden = false;
  box.firstChild.focus();
}

// Drag a piece with a mouse or finger. A press without movement stays a normal click.
function startDrag(event, button, square) {
  if (event.button || !button.classList.contains("movable")) return;
  drag = { button, square, x: event.clientX, y: event.clientY, moved: false };
}

addEventListener("pointermove", (event) => {
  if (!drag) return;
  const dx = event.clientX - drag.x;
  const dy = event.clientY - drag.y;
  if (!drag.moved) {
    if (Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    selected = drag.square;
    render();
    drag.button.classList.add("dragging");
  }
  drag.button.querySelector("svg").style.transform = `translate(${dx}px, ${dy}px)`;
});

addEventListener("pointerup", (event) => {
  if (!drag) return;
  const { moved } = drag;
  drag = null;
  if (!moved) return;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest(".square");
  // The browser may also send a click right after a drag; ignore that one only
  const ignore = (click) => click.stopPropagation();
  addEventListener("click", ignore, { capture: true });
  setTimeout(() => {
    removeEventListener("click", ignore, { capture: true });
    const square = target && squareAt([...$("board").children].indexOf(target));
    carried = true;
    if (square && square !== selected) clickSquare(square);
    else render();
    if ($("promotion").hidden) carried = false;
  });
});
addEventListener("pointercancel", () => {
  drag = null;
  render();
});

function newGame(color) {
  game = new Chess();
  human = color;
  carried = false;
  selected = null;
  expected = null;
  reads = [];
  $("promotion").hidden = true;
  clearTopMoves();
  view?.reset(game, human);
  render();
  if (human === "b") modelMove();
  else guessHuman();
}

function buildBoard() {
  for (let i = 0; i < 64; i++) {
    const button = document.createElement("button");
    button.tabIndex = i === 0 ? 0 : -1; // one Tab stop, then arrow keys move around the board
    button.onclick = () => clickSquare(squareAt(i));
    button.onpointerdown = (event) => startDrag(event, button, squareAt(i));
    button.onblur = () => view?.focus(null);
    button.onfocus = () => {
      if (button.matches(":focus-visible")) view?.focus(squareAt(i));
      for (const other of $("board").children) other.tabIndex = -1;
      button.tabIndex = 0;
    };
    button.onkeydown = (event) => {
      const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key] ?? [0, 0];
      const x = (i % 8) + dx, y = Math.floor(i / 8) + dy;
      if ((!dx && !dy) || x < 0 || x > 7 || y < 0 || y > 7) return;
      event.preventDefault();
      $("board").children[y * 8 + x].focus();
      view?.focus(squareAt(y * 8 + x));
    };
    $("board").append(button);
  }
}

$("new-white").onclick = () => newGame("w");
$("new-black").onclick = () => newGame("b");
$("undo").onclick = () => {
  carried = false;
  $("promotion").hidden = true;
  const undone = [game.undo(), game.undo()];
  reads.pop();
  selected = null;
  clearTopMoves();
  render();
  if (view) {
    view.clearGhosts();
    const back = undone.map((move) => view.unplay(move));
    settle(Promise.all(back));
  } else for (const move of undone) {
    glide(move.to, move.from);
    const rook = rookPath(move);
    if (rook) glide(...rook.reverse());
  }
  guessHuman();
};
$("hint").onclick = () => {
  hintOn = !hintOn;
  $("hint").setAttribute("aria-pressed", String(hintOn));
  if (hintOn) {
    if (game.turn() === human) showHint();
  } else {
    if (game.turn() === human) {
      clearTopMoves();
      view?.clearGhosts();
    }
  }
  render();
};

/** Downloads the model while filling the progress bar */
async function loadModel() {
  const response = await fetch("model/model.onnx");
  if (!response.ok) throw new Error(`Model download failed (${response.status})`);
  const size = 23_100_000; // shown as progress only: compressed downloads don't report their real size
  const reader = response.body.getReader();
  const parts = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    received += value.length;
    $("loading").value = Math.min(99, (received / size) * 100);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

// ---------- 3D ----------

const wide = matchMedia("(min-width: 801px)");
const movable = (square) => Boolean(session) && game.turn() === human && !game.isGameOver() && $("promotion").hidden && game.get(square)?.color === human && game.moves({ square }).length > 0;

/** Shows the 3D hill instead of the flat board. If the browser can't, the flat board simply stays. */
async function startScene() {
  if (options.has("flat")) return;
  const probe = document.createElement("canvas").getContext("webgl2");
  if (!probe) return;
  probe.getExtension("WEBGL_lose_context")?.loseContext();
  const canvas = $("scene");
  try {
    const { createScene } = await import("./scene.js");
    canvas.hidden = false;
    document.body.classList.add("hill");
    view = createScene({
      canvas,
      tags: $("tags"),
      sheet: $("sheet"),
      speed: Number(options.get("speed")) || 1,
      room: () => ({ bottom: getComputedStyle($("panel")).position === "absolute" ? $("panel").offsetHeight + 26 : 12 }),
      onBattle: (on) => document.body.classList.toggle("fight", on),
      press: movable,
      tap: (square, dragging) => {
        if (!$("promotion").hidden) return closePromotion();
        if (!dragging) return clickSquare(square);
        selected = square;
        render();
      },
      drop: (from, to) => {
        selected = from;
        carried = true;
        const legal = from !== to && game.moves({ square: from, verbose: true }).some((m) => m.to === to);
        if (legal) clickSquare(to);
        else render();
        if ($("promotion").hidden) carried = false;
        return legal;
      },
    });
    view.targets((square) => Boolean(selected) && game.moves({ square: selected, verbose: true }).some((m) => m.to === square));
    view.battles($("battles").value);
    view.reset(game, human);
    $("history").tabIndex = -1; // the moves are on the score sheet; this list is for screen readers
    render();
    canvas.addEventListener("gone", leaveScene);
    if (options.has("speed")) window.hill = view; // for tests
  } catch (error) {
    console.error(error);
    leaveScene();
  }
}
function leaveScene() {
  view = null;
  sound.sleep();
  moving = Promise.resolve();
  document.body.classList.remove("hill", "fight");
  $("history").tabIndex = 0;
  $("scene").hidden = true;
  $("tags").replaceChildren();
  render();
}

// ---------- Battles and sound ----------

// Browsers only allow sound after a click or a key, and phones only once the finger lifts
for (const type of ["pointerdown", "pointerup", "click", "keydown"]) addEventListener(type, () => view && sound.wake(), { capture: true });
$("skip").onclick = () => view?.skip();
addEventListener("keydown", (event) => {
  if (!view?.fighting() || ![" ", "Enter", "Escape"].includes(event.key)) return;
  event.preventDefault();
  event.stopPropagation();
  if (!event.repeat) view.skip();
}, { capture: true });

try { $("battles").value = localStorage.getItem("chess-battles") ?? "auto"; } catch {}
if (!$("battles").value) $("battles").value = "auto";
$("battles").onchange = () => {
  view?.battles($("battles").value);
  try { localStorage.setItem("chess-battles", $("battles").value); } catch {}
};
const showSound = () => { $("sound").textContent = sound.isOn() ? "Sound On" : "Sound Off"; };
$("sound").onclick = () => { sound.toggle(); showSound(); };
showSound();

buildBoard();
render();
const buttons = [$("new-white"), $("new-black")];
buttons.forEach((b) => (b.disabled = true));
$("status").textContent = "Loading the model (23 MB)…";
clearTopMoves();
startScene(); // the model loads at the same time
try {
  vocab = await (await fetch("model/vocab.json")).json();
  session = await ort.InferenceSession.create(await loadModel());
  buttons.forEach((b) => (b.disabled = false));
  $("loading").hidden = true;
  render();
  guessHuman();
} catch (error) {
  console.error(error);
  $("loading").hidden = true;
  $("status").textContent = "The model didn't load. Check your connection and reload the page.";
}
