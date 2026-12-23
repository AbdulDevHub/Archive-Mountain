# Chess Whisperer: Summit Version

Status on 2026-12-23: **built on the local branch `chess-3d`, not merged or pushed.** `main` and the live site still have the old flat demo. Ask the owner before merging and pushing, because that updates the live site.

## What the owner asked for
> "go with the summit design better since I think we can make it a cinematic experience where those pieces do battle and sfx and maybe some idea that incorporates the paper or something."

- They like the ghost pieces: keep them.
- After the sketch: "It looks amazing", with fewer clouds and a place on the mountain, "like a hill".
- Agreed: Full battles for captured pieces and checkmate, Quick for pawns, with a setting (Big Ones, All, Quick, Off). The score sheet replaces the visible lists. No human figures or faces.

## How it is built (`AI/Chess Whisperer/demo/`)
- `app.js`: rules, model and page. It decides every move.
- `scene.js`: board, animation, camera, input and the queue of jobs. `chain()` runs jobs one after another; a new game raises `era`, which drops the old game's jobs.
- `battles.js`: `ATTACKS` (one story per piece type) and `checkmate`. A story has `pace`, `last`, `step(s)`, `look()` and maybe `end()`.
- `hill.js`: sky, peaks, slope, trees. The slope climbs on the left only: too much hill hides the peaks and the sunset.
- `paper.js`: a plain canvas, worn by the boulder as a texture and shown under the board on phones.
- `pieces.js` (shapes and shards), `sound.js`, `tools.js`.
- The controls are one strip under the board; `room()` tells the scene how tall it is.
- The move list and ideas stay in the page as hidden lists for screen readers, and show in the flat version.

## Lessons
- Keep the camera high enough and tall pieces short, or the king hides the pawn behind it.
- Never let an animation decide whether the model moves (`rankLegalMoves` stops waiting after 9 seconds).
- `wait()` keeps real time with reduced motion, or the ideas vanish at once.
- Open one WebGL context per page.
- `python -m http.server` answers nothing when started in the background without a terminal: use `demo/tests/serve.py`.

## Ideas left
- The weather or time of day could follow who is winning.
