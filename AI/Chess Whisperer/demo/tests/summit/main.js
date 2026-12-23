// One exchange from the French Defence. The percentages are the real model's for this position.
import { createScene } from "./scene.js";
import * as sound from "./sound.js";

const $ = (id) => document.getElementById(id);
const START = "rnbqk2r/ppp1bppp/4pn2/6B1/3PN3/8/PPP2PPP/R2QKBNR";
const SO_FAR = ["e4", "e6", "d4", "d5", "Nc3", "Nf6", "Bg5", "dxe4", "Nxe4", "Be7"];
const move = (color, piece, from, to, san, captured) => ({ color, piece, from, to, san, captured, lan: from + to, isEnPassant: () => false });
const YOU = move("w", "n", "e4", "f6", "Nxf6+", "n");
const IDEAS = [{ move: move("b", "b", "e7", "f6", "Bxf6", "n"), probability: 0.7547 }, { move: move("b", "p", "g7", "f6", "gxf6", "n"), probability: 0.2446 }];

const position = { board: () => START.split("/").map((row, r) => { let c = 0; return [...row].flatMap((q) => { if (+q) { c += +q; return []; } return [{ square: "abcdefgh"[c++] + (8 - r), color: q === q.toLowerCase() ? "b" : "w", type: q.toLowerCase() }]; }); }) };

let turn = "you", selected = false, moves = SO_FAR;
let view;
const occupied = () => true;
const tell = (words) => ($("line").textContent = words);
function show(last, check) { view.mark({ last, check, selected: selected ? YOU.from : null, targets: selected ? [YOU.to] : [], occupied }); }
function ready() {
  turn = "you"; selected = false; moves = SO_FAR; view.reset(position); view.paper.write(moves); show();
  tell("Your knight on e4 can take the knight on f6."); $("go").textContent = "Play Nxf6"; $("go").disabled = false;
}
async function play() {
  if (turn === "over") return ready();
  if (turn !== "you") return;
  turn = "busy"; selected = false; $("go").disabled = true;
  moves = [...moves, YOU.san]; view.paper.write(moves); show(YOU);
  tell("Your knight takes on f6.");
  await view.play(YOU); show(YOU, "e8");
  tell("Check. The model is thinking about what a person would play…");
  await view.imagine(IDEAS); await view.wait(1100);
  const best = IDEAS[0].move;
  moves = [...moves, best.san]; view.paper.write(moves); show(best);
  tell("It plays Bxf6, the move it was 75% sure of.");
  await view.play(best);
  turn = "over"; $("go").textContent = "Play It Again"; $("go").disabled = false;
  tell("That's the exchange. Try it again with Quick battles.");
}

try {
  view = createScene({
    canvas: $("scene"), tags: $("tags"), sheet: $("sheet"),
    press: (square) => turn === "you" && square === YOU.from,
    tap: (square) => { if (turn !== "you") return; if (selected && square === YOU.to) return play(); selected = square === YOU.from && !selected; sound.tap(0.5); show(); },
    onBattle: (on) => document.body.classList.toggle("fight", on),
  });
  view.targets((square) => selected && square === YOU.to);
  ready();
} catch (error) {
  console.error(error);
  tell("This sketch needs 3D graphics (WebGL), and this browser couldn't start them.");
}

addEventListener("pointerdown", sound.wake, { capture: true });
addEventListener("keydown", sound.wake, { capture: true });
$("go").onclick = play;
$("skip").onclick = () => view.skip();
$("scene").addEventListener("pointerdown", () => view?.fighting() && view.skip());
addEventListener("keydown", (e) => { if (view?.fighting() && !e.repeat && [" ", "Enter", "Escape"].includes(e.key)) { e.preventDefault(); view.skip(); } });
document.querySelectorAll("[name=battles]").forEach((r) => (r.onchange = () => view?.battles(r.value)));
const label = () => { $("sound").textContent = sound.isOn() ? "Sound On" : "Sound Off"; $("sound").setAttribute("aria-pressed", String(sound.isOn())); };
$("sound").onclick = () => { sound.toggle(); label(); };
label();
window.summit = view; // for tests
