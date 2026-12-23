# Chess Whisperer: Summit Version (Plan)

Start here in a new session. Status on 2026-12-22: the lake version works but is **not approved for publishing**. The owner chose a new direction. Step 1 is done: the owner likes the playable sketch (below).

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

## The sketch (2026-12-22, look approved)
- Private page: https://claude.ai/artifact/DFz9qjgcipbPmXUc4mBRJV. Source: `demo/tests/summit/` (serve `demo/`, open `/tests/summit/`). Three.js comes from a CDN there.
- One real exchange: your knight takes on f6, then the model takes back with its bishop (75%, its real number). Battles can be Full, Quick or Off, and Full can be skipped.
- `scene.js` keeps the main function names of `demo/scene.js`. Still missing: `unplay`, `repair`, `say`, `finish`, `focus`, dragging, castling, promotion, the board turning for Black, lost 3D, `speed` and room for the side panel. Port them from the lake.
- Adding a battle: one entry in `ATTACKS` (`pace`, `step(s)`, `look`, `end`). Rook, queen, pawn and king have none yet and just slide.
- The owner said "it looks amazing" and asked for fewer clouds and a place on the mountain, like a hill. The board now stands on a grassy hillside: the slope climbs on the left, a valley opens on the right, with a few low clouds (`heightAt` in `scene.js`). Too much hill hides the peaks and the sunset, so keep one side open.
- Not answered yet: Full battles only for big captures and checkmate (suggested), and the paper replacing the side panel's lists (suggested).
- `paper.js` is a plain canvas: a texture on the boulder, and shown under the board on phones.
- Watch out: `rankLegalMoves` in `app.js` waits at most 900 ms for a move to land, so the model would start thinking (and block the page) in the middle of a battle. `wait()` must keep real time with reduced motion, or the ideas vanish at once (the lake has this bug).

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
