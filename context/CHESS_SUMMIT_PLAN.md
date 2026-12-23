# Chess Whisperer: Summit Version (Plan)

Start here in a new session. Status on 2026-12-22: the lake version works but is **not approved for publishing**. The owner chose a new direction, and nothing of it is built yet.

## What the owner asked for
> "It's not bad and I like the ghost piece movement before the actual movement, but I liked the "The study" design better because of that paper, no wait go with the summit design better since I think we can make it a cinematic experience where those pieces do battle and sfx and maybe some idea that incorporates the paper or something."

So:
- **Summit Board** look: low-poly board on a mountain top above the clouds (sketch: `summit` in `AI/Chess Whisperer/demo/tests/three-looks.js`).
- **Keep the ghost pieces** that show the model's three likeliest moves before it plays.
- **Cinematic battles** when a piece is taken.
- **Sound effects.**
- **Maybe the paper** from The Study, worked in somehow.

## Where things are
- Branch `chess-3d` (local, not pushed) holds the finished lake version, these notes and the checks. `main` and the live site still have the old flat demo.
- `demo/app.js`: rules, model and page. It decides every move. Reuse as is.
- `demo/scene.js`: the lake. It exports `createScene()`; `app.js` only calls `reset`, `play`, `unplay`, `repair`, `mark`, `imagine`, `clearGhosts`, `say`, `finish`, `wait`, `focus`, `targets`. A summit scene with the same functions can replace it without touching the rules.
- `demo/vendor/three.js`: only the `THREE.*` names `scene.js` uses, plus Reflector. Bundle again (Rolldown is in `Gallery/node_modules/.bin`) when a new name is needed.
- `demo/tests/`: checks and the sketches' source. Its README has the commands.

## Worth carrying over
- Ghosts and labels (`imagine`, `lay`), dissolving pieces (`misty`, `dissolve`, `appear`), specks, tweens that finish in background tabs, camera fit (`resize`), picking and dragging, keyboard outline, lost-3D fallback, and `repair`.

## Ideas, not yet agreed
Show the owner a short playable sketch of one battle before building them all.
- **Battles:** each piece type gets its own way to attack (a knight leaps, a rook rams, a bishop sends a beam, a queen sweeps, a pawn charges). The camera moves in close, slows down at the hit, and the taken piece breaks into low-poly shards that tumble off the summit. Pieces stay chess pieces: no human figures or faces.
- **Pace:** full close-up for big captures and checkmate, a quick version for the rest, a click or key to skip, and a setting to turn battles off. Reduced motion always gets the plain version.
- **Paper:** a weathered score sheet pinned to the rock beside the board. The model sketches its three ideas on it in pencil, then the ghosts rise from the drawings; the move list is written there too. On phones it becomes the panel's background.
- **Sound:** made in code like `Websites/UNO/src/sound.js` (stone taps, rumbles, wind, a hit), with a Sound On button.
- **Sky:** the weather or time of day could follow who is winning.

## Lessons from the lake version
- The king hid the pawn behind it: keep the camera high enough and tall pieces short.
- Show ideas next to their square: stacked labels need a line down to their piece.
- Never let an animation decide whether the model moves. Turning Hint off mid-thought once froze the game.
- Open one WebGL context per page: a sketch page with three crashed the test browser.
- Scenery behind the board must be close and tall, or the playing camera never shows it.

## Order of work
1. Agree on the battle style, pace and paper idea with one playable sketch.
2. Build the summit scene behind the same functions, then battles, sound and paper.
3. Run the checks in `demo/tests/`, then a code review and a screen check.
4. New `Screenshot.png`, gallery description, `AGENTS.md`, `PROGRESS_TRACKER.md` and the Chess Whisperer README (they describe the lake now).
5. Ask the owner before merging into `main` and pushing, because that updates the live site.
