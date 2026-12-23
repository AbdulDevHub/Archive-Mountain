import * as R from "./rules.js";
import { PAINT, NAMES, SHAPES, picture, label } from "./cards.js";
import * as sound from "./sound.js";

const $ = (id) => document.getElementById(id);
const el = Object.fromEntries(
  ["banner", "seats", "deck", "top", "status", "keep", "uno", "catch", "hand", "leave", "sound", "menu", "wilds", "pick", "colors", "back", "pass", "passTitle", "ready", "end", "endTitle", "score", "again", "change"].map((id) => [id, $(id)]),
);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const speed = Number(new URLSearchParams(location.search).get("speed")) || 1; // for the tests
const wait = (ms) => new Promise((done) => setTimeout(done, ms / speed));
const COMPUTERS = ["Maple", "Cedar", "Birch"];
const CALL_TIME = 2800; // how long you have to call UNO after playing

let scene;
let game = null;
let round = 0; // grows with every new game, so an old one knows to stop
let me = 0; // whose cards are at the bottom of the screen
let friend = false;
let settings = null;
let wins = [];
let answer = null; // set while the game waits for your move
let heard = null; // set while the game waits for you to call UNO
let bubble = null;
let current = -1; // whose turn the page shows; the rules move on before the cards have landed
let passing = false; // the screen is changing hands, so show nobody's cards
let rows = false; // your cards stand in two rows
let keys = false; // the last input came from the keyboard
let held = null; // a dialog that must be answered with its own buttons

const svg = (color) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SHAPES[color]}" fill="currentColor"/></svg>`;
const images = new Map();
function image(card) {
  const key = card ? `${card.color} ${card.value}` : "back";
  if (!images.has(key)) images.set(key, `url(${picture(card).toDataURL()})`);
  return images.get(key);
}

const beside = () => innerWidth > 900 || innerHeight < 521; // the UNO button sits beside your cards, not above them
/** Everything on the table must stay above this line to be clear of your cards. */
const clearLine = () => innerHeight - el.hand.offsetHeight - (el.hand.classList.contains("two") ? 60 : 0) - (beside() ? 26 : 104);

/** Used when the browser can't draw 3D: the same moves, without the flights. */
function flatScene() {
  document.body.classList.add("flat");
  el.deck.style.backgroundImage = image(null);
  let count = 0;
  const pause = () => wait(260);
  return {
    resize() {},
    newRound: (counts) => (count = counts.length),
    playCard: pause,
    drawCards: pause,
    setMood() {}, setTurn() {}, setDeck() {},
    spots() {
      const w = innerWidth;
      // From top to bottom: the message, the other players, the piles, your cards.
      const names = el.status.getBoundingClientRect().bottom + 10;
      const room = clearLine() - names - 56;
      const cardWidth = Math.min(100, w * 0.2, room / 1.48);
      const y = names + 48 + room / 2;
      const xs = { 1: [0.5], 2: [0.25, 0.75], 3: [0.18, 0.5, 0.82] }[count] ?? [];
      return { deck: { x: w / 2 - cardWidth * 0.65, y }, pile: { x: w / 2 + cardWidth * 0.65, y }, cardWidth, seats: xs.map((x) => ({ x: x * w, y: names })) };
    },
  };
}

// ---- who sits where
const seatOf = (player) => ((player - me + game.players.length) % game.players.length) - 1;
const playerAt = (seat) => (me + 1 + seat) % game.players.length;
const nameOf = (player) => (player === me && !friend ? "You" : game.players[player].name);
const does = (player, you, they) => (player === me && !friend ? `You ${you}` : `${game.players[player].name} ${they}`);
const handMiddle = () => ({ x: innerWidth / 2, y: innerHeight - el.hand.offsetHeight / 2 });

// ---- drawing the page
const order = (c) => ["red", "yellow", "green", "blue", "wild"].indexOf(c.color) * 100 + ["skip", "reverse", "+2", "wild", "+4"].indexOf(c.value) * 10 + (/^\d$/.test(c.value) ? Number(c.value) - 50 : 0);

function showHand(hidden = []) {
  const cards = (passing ? [] : [...game.players[me].hand]).sort((a, b) => order(a) - order(b) || a.id - b.id);
  const ok = answer ? R.playable(game) : [];
  const old = new Map([...el.hand.children].map((b) => [Number(b.dataset.id), b]));
  const space = Math.min(innerWidth - (beside() ? 400 : 48), 980);
  // Too many cards to tap on a phone: use two rows.
  const two = !beside() && cards.length > 1 && (space - innerHeight * 0.149) / (cards.length - 1) < 42;
  if (el.hand.classList.toggle("two", two) !== rows) {
    rows = two;
    scene.resize();
  }
  const width = el.hand.offsetHeight / 1.48;
  const back = two ? Math.floor(cards.length / 2) : 0; // how many stand in the back row
  cards.forEach((card, i) => {
    let b = old.get(card.id);
    old.delete(card.id);
    if (!b) {
      b = document.createElement("button");
      b.type = "button";
      b.className = "card";
      b.dataset.id = card.id;
      b.style.backgroundImage = image(card);
    }
    const [n, at] = i < back ? [back, i] : [cards.length - back, i - back];
    const step = Math.min(width * 0.82, (space - width) / Math.max(1, n - 1));
    const bend = Math.min(3, 26 / n);
    const o = at - (n - 1) / 2;
    b.style.setProperty("--x", `${o * step}px`);
    b.style.setProperty("--y", `${10 + (Math.abs(o) * bend) ** 1.5 * 0.6 - (i < back ? 60 : 0)}px`);
    b.style.setProperty("--r", `${o * bend}deg`);
    b.style.zIndex = i;
    const can = ok.includes(card);
    b.classList.toggle("ok", can);
    b.classList.toggle("new", can && card === game.drawn);
    b.classList.toggle("wait", hidden.includes(card));
    b.setAttribute("aria-label", label(card));
    b.setAttribute("aria-disabled", String(!can));
    b.tabIndex = can ? 0 : -1;
    if (el.hand.children[i] !== b) el.hand.insertBefore(b, el.hand.children[i] ?? null);
  });
  old.forEach((b) => b.remove());
  el.hand.classList.toggle("mine", !!answer);
}

function place() {
  if (!game) return;
  const s = scene.spots();
  const h = s.cardWidth * 1.48 * (document.body.classList.contains("flat") ? 1 : 0.68);
  for (const [node, at] of [[el.deck, s.deck], [el.top, s.pile]]) {
    Object.assign(node.style, { left: `${at.x}px`, top: `${at.y}px`, width: `${s.cardWidth}px`, height: `${h}px` });
  }
  [...el.seats.children].forEach((node, i) => {
    const half = node.offsetWidth / 2 + 8;
    node.style.left = `${Math.max(half, Math.min(innerWidth - half, s.seats[i].x))}px`;
    node.style.top = `${s.seats[i].y}px`;
  });
}

function showTable(hidden) {
  if (el.seats.children.length !== game.players.length - 1) {
    el.seats.replaceChildren(...game.players.slice(1).map(() => Object.assign(document.createElement("div"), { className: "seat" })));
  }
  [...el.seats.children].forEach((node, i) => {
    const player = playerAt(i);
    const { name, hand } = game.players[player];
    node.innerHTML = `<span></span><b></b>`;
    node.firstChild.textContent = name;
    node.lastChild.textContent = hand.length;
    node.lastChild.setAttribute("aria-label", `${hand.length} cards`);
    node.classList.toggle("on", game.winner === null && current === player);
    node.classList.toggle("low", hand.length === 1);
    if (bubble?.player === player) node.append(Object.assign(document.createElement("em"), { textContent: bubble.text }));
  });
  el.deck.disabled = !answer || !!game.drawn;
  el.deck.classList.toggle("must", !!answer && !game.drawn && !R.playable(game).length);
  el.keep.hidden = !(answer && game.drawn);
  const late = game.unsaid === me && !!heard;
  el.uno.hidden = !(late || (answer && R.canSay(game, me)));
  el.uno.classList.toggle("late", late);
  const slip = game.unsaid !== null && game.unsaid !== me ? game.unsaid : null;
  el.catch.hidden = slip === null;
  if (slip !== null) el.catch.textContent = `Catch ${game.players[slip].name}!`;
  scene.setTurn(game.winner === null && current >= 0 ? seatOf(current) : -1);
  scene.setDeck(game.pile.length);
  if (document.body.classList.contains("flat")) el.top.style.backgroundImage = image(R.top(game));
  showHand(hidden);
  place();
}

function say(text, color = null, yours = false) {
  el.status.classList.toggle("you", yours);
  el.status.innerHTML = color ? svg(color) : "";
  if (color) el.status.firstChild.style.color = PAINT[color];
  el.status.append(text);
}
function yourTurn() {
  const t = R.top(game);
  if (game.drawn) return say(`You drew ${label(game.drawn)}. Play it or keep it.`, game.color, true);
  const sign = t.color === "wild" ? "" : ` or ${{ skip: "a skip", reverse: "a reverse", "+2": "a draw two" }[t.value] ?? (t.value === "8" ? "an 8" : `a ${t.value}`)}`;
  const lead = friend ? `${game.players[me].name}, match` : "Your turn. Match";
  say(R.playable(game).length ? `${lead} ${game.color}${sign}` : `Nothing matches ${game.color}${sign}. Draw a card.`, game.color, true);
}
async function shout(player, text) {
  bubble = { player, text };
  const mine = bubble;
  await wait(1300);
  if (bubble === mine) {
    bubble = null;
    if (game) showTable();
  }
}
function setMood(color) {
  if (document.body.dataset.mood !== color) sound.spread();
  document.body.dataset.mood = color;
  scene.setMood(color);
}

// ---- acting out what the rules decided
async function act(events, rect) {
  const id = round;
  for (const e of events) {
    if (id !== round) return;
    if (e.type === "play") {
      sound.card();
      say(does(e.player, `play ${label(e.card)}`, `plays ${label(e.card)}`), e.color);
      // Cards you are about to be given stay hidden until they arrive.
      showTable(events.flatMap((d) => (d.type === "draw" && d.player === me ? d.cards : [])));
      await scene.playCard(seatOf(e.player), e.card, rect);
      if (id !== round) return;
      setMood(e.color);
      if (e.card.color === "wild") say(does(e.player, `choose ${NAMES[e.color]}`, `chooses ${NAMES[e.color]}`), e.color);
      await wait(350);
    } else if (e.type === "draw") {
      const n = e.cards.length;
      if (!n) continue;
      const count = n === 1 ? "a card" : `${n} cards`;
      const why = e.why === "caught" ? " for not calling UNO" : "";
      say(does(e.player, `draw ${count}${why}`, `draws ${count}${why}`));
      if (e.why === "caught") sound.caught();
      else sound.card();
      const mine = e.player === me;
      showTable(mine ? e.cards : []);
      await scene.drawCards(seatOf(e.player), e.cards, mine ? handMiddle() : null);
      if (id !== round) return;
      showTable();
      if (n > 1) await wait(650);
      else if (friend && mine && !game.drawn) await wait(1200); // time to see it before the screen changes hands
    } else if (e.type === "skip") {
      say(does(e.player, "miss a turn", "misses a turn"));
      await wait(700);
    } else if (e.type === "reverse") {
      say("The order turns around");
      await wait(700);
    } else if (e.type === "uno") {
      sound.uno();
      say(does(e.player, "call UNO!", "calls UNO!"));
      if (e.player !== me) shout(e.player, "UNO!");
      showTable();
    }
  }
}

async function yourMove() {
  const id = round;
  const made = await new Promise((done) => {
    answer = done;
    showTable();
    yourTurn();
    // Keep the keyboard's place after a card has left the hand.
    const at = document.activeElement;
    if (keys && (at === document.body || at.matches(".card:not(.ok)"))) (el.keep.hidden ? el.hand.querySelector(".ok") ?? el.deck : el.keep).focus({ preventScroll: true });
  });
  answer = null;
  if (id !== round) return;
  await act(made.events, made.rect);
}

/** Browsers let a second Escape close any dialog, so one that needs an answer opens again. */
function hold(dialog) {
  held = dialog;
  dialog.showModal();
}
function release() {
  held = null;
  document.querySelectorAll("dialog[open]").forEach((d) => d.close());
}

async function handOver(player) {
  passing = true;
  showTable();
  el.passTitle.textContent = `${game.players[player].name}'s Turn`;
  hold(el.pass);
  const id = round;
  await new Promise((done) => (el.ready.onclick = done));
  release();
  passing = false;
  if (id !== round) return;
  me = player;
  scene.newRound([game.players[1 - me].hand.length], R.top(game));
  showTable();
}

async function computerMove() {
  const id = round;
  const player = game.turn;
  if (!game.drawn) say(`${game.players[player].name} is thinking`, game.color);
  // Leave time to catch someone who forgot to call UNO.
  await wait(game.unsaid !== null ? 2200 : 700 + Math.random() * 600);
  if (id !== round) return;
  const pick = R.choose(game);
  if (!pick) return act(game.drawn ? R.pass(game) : R.draw(game));
  if (game.players[player].hand.length === 2 && Math.random() < 0.8) await act(R.say(game, player));
  if (id !== round) return;
  await act(R.play(game, pick.card, pick.color));
}

/** You played your second-last card without a word: there is a moment left to call it. */
async function lastChance() {
  const id = round;
  const called = await Promise.race([new Promise((done) => { heard = done; showTable(); say("One card left. Call UNO!"); }), wait(CALL_TIME)]);
  heard = null;
  if (id !== round) return;
  showTable();
  if (!called && !friend) await act(R.catchOut(game));
}

async function announce(text) {
  sound.turn();
  const b = el.banner;
  b.hidden = true;
  void b.offsetWidth; // start the animation afresh
  b.textContent = text;
  b.hidden = false;
  const id = (announce.id = (announce.id ?? 0) + 1);
  await wait(1150);
  if (id === announce.id) b.hidden = true;
}

async function run() {
  const id = round;
  let before = -1;
  while (id === round && game.winner === null) {
    current = game.turn;
    if (current === me && !friend) announce(before === me ? "Go Again" : "Your Turn");
    before = current;
    showTable();
    if (game.players[game.turn].human) {
      if (game.turn !== me) await handOver(game.turn);
      if (id === round) await yourMove();
    } else await computerMove();
    if (id === round && game.winner === null && game.unsaid === me) await lastChance();
  }
  if (id === round) finish();
}

async function finish() {
  const id = round;
  const w = game.winner;
  wins[w]++;
  showTable();
  const good = friend || w === me;
  say("");
  good ? sound.win() : sound.lose();
  await wait(900);
  if (id !== round) return;
  el.endTitle.textContent = w === me && !friend ? "You Win!" : `${game.players[w].name} Wins`;
  el.score.textContent = "Rounds won: " + game.players.map((p, i) => `${friend || i ? p.name : "You"} ${wins[i]}`).join(", ");
  hold(el.end);
}

function start({ keepScore = false } = {}) {
  round++;
  answer = heard = bubble = null;
  current = -1;
  el.banner.hidden = true;
  passing = false;
  release();
  friend = settings.who === "friend";
  const players = friend
    ? [{ name: "Player 1", human: true }, { name: "Player 2", human: true }]
    : [{ name: "You", human: true }, ...COMPUTERS.slice(0, Number(settings.who)).map((name) => ({ name, human: false }))];
  if (!keepScore) wins = players.map(() => 0);
  me = 0;
  // Everyone gets their turn to begin.
  const first = keepScore ? wins.reduce((a, b) => a + b, 0) % players.length : 0;
  game = R.newGame(players, { moreWilds: settings.wilds, first });
  el.hand.replaceChildren();
  el.seats.replaceChildren();
  document.body.classList.remove("menu");
  scene.newRound(players.slice(1).map(() => 7), R.top(game));
  setMood(game.color);
  run();
}

function leave() {
  round++;
  answer = heard = game = null;
  current = -1;
  el.banner.hidden = true;
  passing = false;
  release();
  el.hand.replaceChildren();
  el.seats.replaceChildren();
  say("");
  document.body.classList.add("menu");
  scene.setTurn(-1);
  $("menu").querySelector(".main").focus();
}

// ---- buttons and keys
function chooseColor() {
  return new Promise((done) => {
    el.pick.returnValue = "";
    el.pick.onclose = () => done(el.pick.returnValue || null);
    el.pick.showModal();
  });
}
el.colors.innerHTML = R.COLORS.map((c) => `<button type="button" value="${c}" style="background:${PAINT[c]}">${svg(c)}${NAMES[c]}</button>`).join("");
el.colors.onclick = (e) => {
  const b = e.target.closest("button");
  if (b) el.pick.close(b.value);
};
el.back.onclick = () => el.pick.close("");
el.pass.oncancel = el.end.oncancel = (e) => e.preventDefault();
el.pass.onclose = el.end.onclose = (e) => held === e.target && held.showModal();

el.hand.onclick = async (e) => {
  const b = e.target.closest(".card");
  if (!b || !answer) return;
  const card = R.playable(game).find((c) => c.id === Number(b.dataset.id));
  if (!card) return;
  const waiting = answer;
  const box = b.getBoundingClientRect();
  const rect = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const color = card.color === "wild" ? await chooseColor() : null;
  if (answer !== waiting || (card.color === "wild" && !color)) return;
  answer = null;
  waiting({ events: R.play(game, card, color), rect });
};
el.deck.onclick = () => {
  if (!answer || game.drawn) return;
  const waiting = answer;
  answer = null;
  waiting({ events: R.draw(game) });
};
el.keep.onclick = () => {
  if (!answer || !game.drawn) return;
  const waiting = answer;
  answer = null;
  waiting({ events: R.pass(game) });
};
el.uno.onclick = async () => {
  if (!game || !R.canSay(game, me)) return;
  const events = R.say(game, me);
  heard?.(true);
  await act(events);
};
el.catch.onclick = async () => {
  if (!game || game.unsaid === null || game.unsaid === me) return;
  const events = R.catchOut(game);
  await act(events);
  if (answer) yourTurn();
};
el.leave.onclick = el.change.onclick = leave;
el.again.onclick = () => start({ keepScore: true });
el.menu.onsubmit = (e) => {
  e.preventDefault();
  sound.wake();
  settings = { who: new FormData(el.menu).get("who"), wilds: el.wilds.checked };
  start();
};
const showSound = () => {
  el.sound.textContent = sound.isOn() ? "Sound On" : "Sound Off";
  el.sound.setAttribute("aria-pressed", String(sound.isOn()));
};
el.sound.onclick = () => {
  sound.wake();
  sound.toggle();
  showSound();
};
addEventListener("pointerdown", () => (keys = false), true);
addEventListener("keydown", (e) => {
  keys = true;
  if (!game || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
  const key = e.key.toLowerCase();
  const button = { d: el.deck, k: el.keep, u: el.uno, c: el.catch }[key];
  if (button && !button.hidden) return button.click();
  if (key !== "arrowleft" && key !== "arrowright") return;
  e.preventDefault();
  const all = [...el.hand.querySelectorAll(".card.ok")];
  const cards = all.length ? all : [...el.hand.children];
  const at = cards.indexOf(document.activeElement);
  const next = at < 0 ? (key === "arrowright" ? 0 : cards.length - 1) : (at + (key === "arrowright" ? 1 : -1) + cards.length) % cards.length;
  cards[next]?.focus({ preventScroll: true });
});
addEventListener("resize", () => game && requestAnimationFrame(() => {
  if (!game) return;
  scene.resize();
  showTable();
}));

// ---- begin
await Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load("600 17px Outfit")]).catch(() => {});
try {
  if (new URLSearchParams(location.search).has("flat")) throw new Error("flat");
  const { createScene } = await import("./scene.js");
  scene = createScene($("scene"), { calm, speed, clearLine });
} catch {
  scene = flatScene();
}
showSound();
$("menu").querySelector(".main").disabled = false;
// While you choose, the fire tries out its colours.
const show = ["none", ...R.COLORS];
let shown = 0;
if (!calm) {
  setInterval(() => {
    if (game || document.hidden) return;
    shown = (shown + 1) % show.length;
    document.body.dataset.mood = show[shown];
    scene.setMood(show[shown]);
  }, 4200);
}
setInterval(() => { if (!document.hidden && Math.random() < 0.6) sound.crackle(); }, 260);
document.body.dataset.ready = "yes";
