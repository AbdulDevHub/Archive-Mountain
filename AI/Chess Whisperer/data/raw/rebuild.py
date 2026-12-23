"""Remakes data/processed from the 7z in this folder (44,626 games; the report used 44,880).

Run from the "Chess Whisperer" folder:
    uv run --no-project --with py7zr --with numpy --with chess --with zstandard python data/raw/rebuild.py
"""
import json, subprocess, sys, tempfile
from pathlib import Path

import py7zr

archive = next(Path("data/raw").glob("*.7z"))
with tempfile.TemporaryDirectory() as tmp:
    raw, interim = Path(tmp, "raw"), Path(tmp, "interim")
    interim.mkdir()
    with py7zr.SevenZipFile(archive) as z:
        z.extractall(raw)
    with open(next(raw.glob("*.jsonl")), encoding="utf-8") as src, open(interim / "games.jsonl", "w", encoding="utf-8") as out:
        for line in src:
            g = json.loads(line)
            g["white"], g["black"], g["site"] = g.pop("white_rating"), g.pop("black_rating"), ""
            out.write(json.dumps(g) + "\n")
    subprocess.run([sys.executable, "src/preprocess.py", "build", "--interim", str(interim)] + sys.argv[1:], check=True)
