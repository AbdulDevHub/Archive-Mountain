# Demo Checks

Browser checks for the chess demo, not published. From the repo root, serve the demo with `uv run --no-project python "AI/Chess Whisperer/demo/tests/serve.py"`, then run a script with `uv run --no-project --with playwright --with pillow python <script> <folder for pictures> …`. Run one browser at a time if memory is short.

| Script | What it checks | Extra arguments |
| --- | --- | --- |
| `bot.py` | Plays random moves and compares the 3D board with the real game each turn | `w` or `b`, seconds, optional `"&flat"` |
| `rare_moves.py` | Promotion (and cancelling it), en passant, undo, checkmate, keyboard outline | |
| `interruptions.py` | Hint off while thinking, losing the 3D view, new game mid-move; `3`: new game, skip, undo and lost 3D in the middle of a battle | `1`, `2` or `3` |
| `battles.py` | Films a battle for the rook, queen, pawn and king, and a checkmate, into one picture | optional letters, such as `rq` |
| `pictures.py` | Pictures at 1280, 390 and sideways phone sizes | |

`make-three.mjs` makes `vendor/three.js` again when the demo needs a new `THREE.*` name.

`three-looks.js` and `three-looks.html` are the source of the three design sketches (Morning Mist, Summit Board, The Study). `THREEPATH` stands for the path to `three.module.js`; bundle the script and put it in place of `/*APP*/`.
