import test from "node:test";
import assert from "node:assert/strict";
import * as R from "../src/rules.js";

// mulberry32: small, repeatable and well mixed
const seeded = (n) => () => {
  n = (n + 0x6d2b79f5) | 0;
  let t = Math.imul(n ^ (n >>> 15), 1 | n);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const table = (n) => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, human: false }));
let id = 1000;
const card = (color, value) => ({ id: id++, color, value });
/** A game with exact hands and a red 5 on top. */
function setUp(...hands) {
  const s = R.newGame(table(hands.length), { random: seeded(1) });
  s.discard = [card("red", "5")];
  s.color = "red";
  s.players.forEach((p, i) => (p.hand = hands[i]));
  return s;
}
const filler = () => [card("blue", "1"), card("blue", "2"), card("blue", "3")];

test("the deck has 108 cards, or 116 with more wilds", () => {
  assert.equal(R.makeDeck().length, 108);
  assert.equal(R.makeDeck(true).length, 116);
  assert.equal(new Set(R.makeDeck().map((c) => c.id)).size, 108);
});

test("a game starts with seven cards each and a number card", () => {
  for (let i = 1; i < 60; i++) {
    const s = R.newGame(table(4), { random: seeded(i) });
    assert.ok(s.players.every((p) => p.hand.length === 7));
    assert.match(R.top(s).value, /^\d$/);
    assert.equal(s.pile.length, 108 - 29);
  }
});

test("a card matches by colour, by value, or by being wild", () => {
  const [a, b, c, d] = [card("red", "9"), card("green", "5"), card("wild", "wild"), card("green", "9")];
  assert.deepEqual(R.playable(setUp([a, b, c, d], filler())), [a, b, c]);
});

test("cards that don't match are refused, and a wild needs a colour", () => {
  const [bad, wild] = [card("green", "9"), card("wild", "wild")];
  const s = setUp([bad, wild, ...filler()], filler());
  assert.throws(() => R.play(s, bad));
  assert.throws(() => R.play(s, wild));
  R.play(s, wild, "green");
  assert.equal(s.color, "green");
  assert.equal(s.turn, 1);
});

test("skip and +2 make the next player miss a turn", () => {
  const skip = card("red", "skip");
  let s = setUp([skip, ...filler()], filler(), filler());
  R.play(s, skip);
  assert.equal(s.turn, 2);
  const two = card("red", "+2");
  s = setUp([two, ...filler()], filler(), filler());
  R.play(s, two);
  assert.equal(s.players[1].hand.length, 5);
  assert.equal(s.turn, 2);
});

test("+4 gives four cards and sets the colour", () => {
  const four = card("wild", "+4");
  const s = setUp([four, ...filler()], filler());
  R.play(s, four, "blue");
  assert.equal(s.players[1].hand.length, 7);
  assert.equal(s.color, "blue");
  assert.equal(s.turn, 0);
});

test("reverse turns the order around, or skips when there are two players", () => {
  let r = card("red", "reverse");
  let s = setUp([r, ...filler()], filler(), filler());
  R.play(s, r);
  assert.equal(s.turn, 2);
  r = card("red", "reverse");
  s = setUp([r, ...filler()], filler());
  R.play(s, r);
  assert.equal(s.turn, 0);
});

test("a drawn card that matches can be played or kept, and nothing else can be played", () => {
  const red = card("red", "1");
  const s = setUp([red, ...filler()], filler());
  const lucky = card("red", "8");
  s.pile.push(lucky);
  R.draw(s);
  assert.equal(s.turn, 0);
  assert.deepEqual(R.playable(s), [lucky]);
  assert.throws(() => R.draw(s));
  R.pass(s);
  assert.equal(s.turn, 1);
});

test("a drawn card that doesn't match ends the turn", () => {
  const s = setUp(filler(), filler());
  s.pile.push(card("green", "8"));
  R.draw(s);
  assert.equal(s.turn, 1);
});

test("when the pile runs out the played cards are shuffled back in", () => {
  const s = setUp(filler(), filler());
  const last = R.top(s);
  s.discard = [card("green", "1"), card("green", "2"), last];
  s.pile = [];
  R.draw(s);
  assert.equal(s.players[0].hand.length, 4);
  assert.deepEqual(s.discard, [last]);
  assert.equal(s.pile.length, 1);
});

test("forgetting to call UNO costs two cards, if someone notices in time", () => {
  const go = () => {
    const a = card("red", "1");
    const s = setUp([a, card("blue", "9")], filler());
    return { s, a };
  };
  let { s, a } = go();
  R.play(s, a);
  assert.equal(s.unsaid, 0);
  R.catchOut(s);
  assert.equal(s.players[0].hand.length, 3);

  ({ s, a } = go());
  R.say(s, 0);
  R.play(s, a);
  assert.equal(s.unsaid, null);
  assert.deepEqual(R.catchOut(s), []);

  ({ s, a } = go());
  R.play(s, a);
  assert.equal(R.say(s, 0).length, 1);
  assert.deepEqual(R.catchOut(s), []);

  ({ s, a } = go());
  R.play(s, a);
  s.pile.push(card("green", "8"));
  R.draw(s); // the next player moved on, so it is too late
  assert.deepEqual(R.catchOut(s), []);
});

test("UNO can't be called early, and drawing cancels an earlier call", () => {
  const s = setUp([card("red", "1"), card("red", "2")], filler());
  assert.equal(R.canSay(s, 1), false);
  R.say(s, 0);
  s.pile.push(card("red", "8"));
  R.draw(s);
  assert.equal(s.players[0].said, false);
});

test("the last card wins", () => {
  const a = card("red", "1");
  const s = setUp([a], filler());
  assert.equal(R.play(s, a).at(-1).type, "win");
  assert.equal(s.winner, 0);
  assert.deepEqual(R.playable(s), []);
});

test("the computer attacks when the next player is almost out", () => {
  const cards = [card("red", "9"), card("red", "skip"), card("blue", "1"), card("blue", "2")];
  assert.equal(R.choose(setUp(cards, filler().slice(0, 1))).card.value, "skip");
  assert.equal(R.choose(setUp([card("green", "9")], filler())), null);
});

test("400 whole games finish with no card lost or doubled", () => {
  for (let g = 0; g < 400; g++) {
    const s = R.newGame(table(2 + (g % 3)), { random: seeded(g + 1), moreWilds: g % 2 === 0 });
    const total = g % 2 === 0 ? 116 : 108;
    let turns = 0;
    while (s.winner === null) {
      assert.ok(turns++ < 5000, `game ${g} never ended`);
      const pick = R.choose(s);
      if (pick) R.play(s, pick.card, pick.color);
      else if (s.drawn) R.pass(s);
      else R.draw(s);
      if (g % 5 === 0 && turns % 3 === 0) R.catchOut(s); // nobody could win if always caught
    }
    const all = [...s.pile, ...s.discard, ...s.players.flatMap((p) => p.hand)];
    assert.equal(new Set(all).size, total);
    assert.equal(all.length, total);
  }
});
