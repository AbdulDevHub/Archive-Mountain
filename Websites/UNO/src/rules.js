// The rules of the game, with no drawing in them. Every move changes the state
// and returns a list of events, which the page then acts out one by one.

export const COLORS = ["red", "yellow", "green", "blue"];
const HAND = 7;

export function makeDeck(moreWilds = false) {
  const deck = [];
  const add = (color, value) => deck.push({ id: deck.length, color, value });
  for (const color of COLORS) {
    add(color, "0");
    for (const value of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "skip", "reverse", "+2"]) {
      add(color, value);
      add(color, value);
    }
  }
  for (let i = 0; i < (moreWilds ? 8 : 4); i++) {
    add("wild", "wild");
    add("wild", "+4");
  }
  return deck;
}

export function shuffle(cards, random = Math.random) {
  const out = [...cards];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** players: [{ name, human }] */
export function newGame(players, { moreWilds = false, random = Math.random, first = 0 } = {}) {
  const pile = shuffle(makeDeck(moreWilds), random);
  const seats = players.map((p) => ({ ...p, hand: pile.splice(0, HAND), said: false }));
  // The first card is always a plain number, so nobody is punished before playing.
  const start = pile.splice(pile.findIndex((c) => /^\d$/.test(c.value)), 1)[0];
  return {
    players: seats,
    pile,
    discard: [start],
    color: start.color,
    turn: first,
    dir: 1,
    drawn: null, // the card just drawn, which may be played at once
    unsaid: null, // who is down to one card and has not called UNO
    winner: null,
    random,
  };
}

export const top = (s) => s.discard[s.discard.length - 1];
export const matches = (s, card) => card.color === "wild" || card.color === s.color || card.value === top(s).value;

/** The cards the current player may play now. After drawing, only the drawn card. */
export function playable(s) {
  if (s.winner !== null) return [];
  const hand = s.players[s.turn].hand;
  return hand.filter((c) => (!s.drawn || c === s.drawn) && matches(s, c));
}

export const seatAfter = (s, from = s.turn, steps = 1) => {
  const n = s.players.length;
  return (((from + s.dir * steps) % n) + n) % n;
};

function take(s, player, count) {
  const cards = [];
  while (cards.length < count) {
    if (!s.pile.length) {
      if (s.discard.length < 2) break; // every other card is in someone's hand
      s.pile = shuffle(s.discard.slice(0, -1), s.random);
      s.discard = [top(s)];
    }
    cards.push(s.pile.pop());
  }
  s.players[player].hand.push(...cards);
  if (cards.length) s.players[player].said = false;
  return cards;
}

function endTurn(s, steps = 1) {
  s.turn = seatAfter(s, s.turn, steps);
  s.drawn = null;
}

export function play(s, card, color = null) {
  if (!playable(s).includes(card)) throw new Error("That card can't be played now");
  if (card.color === "wild" && !COLORS.includes(color)) throw new Error("A wild card needs a colour");
  const player = s.turn;
  const me = s.players[player];
  s.unsaid = null; // too late to catch the player before
  me.hand.splice(me.hand.indexOf(card), 1);
  s.discard.push(card);
  s.color = card.color === "wild" ? color : card.color;
  const events = [{ type: "play", player, card, color: s.color }];

  if (!me.hand.length) {
    s.winner = player;
    s.drawn = null;
    events.push({ type: "win", player });
    return events;
  }
  if (me.hand.length === 1 && !me.said) s.unsaid = player;

  if (card.value === "reverse" && s.players.length > 2) {
    s.dir *= -1;
    events.push({ type: "reverse", player });
    endTurn(s);
  } else if (card.value === "skip" || card.value === "reverse") {
    events.push({ type: "skip", player: seatAfter(s) });
    endTurn(s, 2);
  } else if (card.value === "+2" || card.value === "+4") {
    const victim = seatAfter(s);
    events.push({ type: "draw", player: victim, cards: take(s, victim, Number(card.value[1])), why: "hit" });
    endTurn(s, 2);
  } else {
    endTurn(s);
  }
  return events;
}

/** Draw one card. If it can be played the turn stays open, otherwise it ends. */
export function draw(s) {
  if (s.drawn || s.winner !== null) throw new Error("You can't draw now");
  const player = s.turn;
  s.unsaid = null;
  const cards = take(s, player, 1);
  if (cards.length && matches(s, cards[0])) s.drawn = cards[0];
  else endTurn(s);
  return [{ type: "draw", player, cards, why: "turn" }];
}

export function pass(s) {
  if (!s.drawn) throw new Error("Draw a card first");
  const player = s.turn;
  endTurn(s);
  return [{ type: "pass", player }];
}

/** You can call UNO just before playing your second-last card, or just after it. */
export const canSay = (s, player) =>
  s.winner === null && !s.players[player].said &&
  (s.unsaid === player || (s.turn === player && s.players[player].hand.length === 2 && playable(s).length > 0));

export function say(s, player) {
  if (!canSay(s, player)) return [];
  s.players[player].said = true;
  if (s.unsaid === player) s.unsaid = null;
  return [{ type: "uno", player }];
}

/** Someone noticed that a player forgot to call UNO: that player draws two. */
export function catchOut(s) {
  if (s.unsaid === null || s.winner !== null) return [];
  const player = s.unsaid;
  s.unsaid = null;
  return [{ type: "draw", player, cards: take(s, player, 2), why: "caught" }];
}

/** The computer only looks at its own hand and at how many cards the next player holds. */
export function choose(s) {
  const options = playable(s);
  if (!options.length) return null;
  const hand = s.players[s.turn].hand;
  const count = Object.fromEntries(COLORS.map((c) => [c, hand.filter((h) => h.color === c).length]));
  const danger = s.players[seatAfter(s)].hand.length <= 2;
  const score = (c) => {
    if (c.color === "wild") return (danger ? 8 : -20) + (c.value === "+4" ? (danger ? 6 : -2) : 0);
    const action = !/^\d$/.test(c.value);
    return count[c.color] + (action ? (danger ? 10 : 1.5) : Number(c.value) / 20);
  };
  const card = options.reduce((a, b) => (score(b) > score(a) ? b : a));
  const color = card.color === "wild" ? COLORS.reduce((a, b) => (count[b] > count[a] ? b : a)) : null;
  return { card, color };
}
