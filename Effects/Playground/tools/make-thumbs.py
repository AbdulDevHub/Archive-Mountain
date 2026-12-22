"""Makes thumbs/<slug>.webp for every effect from its own Screenshot.png.

Run from the repo root after adding an effect or changing its screenshot:
    uv run --with pillow Effects/Playground/tools/make-thumbs.py
"""
import json
from pathlib import Path

from PIL import Image, ImageOps

playground = Path(__file__).resolve().parents[1]
root = playground.parents[1]
(playground / "thumbs").mkdir(exist_ok=True)
for effect in json.loads((playground / "effects.json").read_text("utf-8")):
    shot = root / (effect.get("folder") or effect["source"]) / "Screenshot.png"
    image = ImageOps.fit(Image.open(shot).convert("RGB"), (480, 284), centering=(0.5, 0.3))
    image.save(playground / "thumbs" / f"{effect['slug']}.webp", quality=74)
print("thumbs ready")
