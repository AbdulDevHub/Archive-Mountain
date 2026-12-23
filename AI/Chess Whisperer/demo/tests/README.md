# Demo Checks

Browser checks for the chess demo, not published. From the repo root, serve the demo with `uv run --no-project -m http.server 4192 --bind 127.0.0.1 -d "AI/Chess Whisperer/demo"`, then run a script with `uv run --no-project --with playwright --with pillow python <script> <folder for pictures> …`. Run one browser at a time if memory is short.

| Script | What it checks | Extra arguments |
| --- | --- | --- |
| `bot.py` | Plays random moves and compares the 3D board with the real game each turn | `w` or `b`, seconds, optional `"&flat"` |
| `rare_moves.py` | Promotion (and cancelling it), en passant, undo, checkmate, keyboard outline | |
| `interruptions.py` | Hint off while thinking, losing the 3D view, new game mid-move | `1` or `2` |
| `pictures.py` | Pictures at 1280, 390 and sideways phone sizes | |

`summit/` is a playable sketch of the Summit look with two battles: open `/tests/summit/` on the same server.

`three-looks.js` and `three-looks.html` are the source of the three design sketches (Morning Mist, Summit Board, The Study). `THREEPATH` stands for the path to `three.module.js`; bundle the script and put it in place of `/*APP*/`.
