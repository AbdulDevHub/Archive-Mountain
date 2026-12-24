"""Makes every picture on the Inside The Mountain page (Gallery/public/inside/).

Run it from the repo root after adding an entry to Gallery/inside.json:

    uv run --no-project --with pillow --with pypdfium2 --with playwright \
        --with numpy --with opencv-python-headless Gallery/tools/make-inside-pictures.py [slug ...]

With slugs it makes only those. Each entry gets its picture from one of these:
  PHOTOS     a screenshot already in the repo, sometimes cropped
  DRAWINGS   an illustration of what the project does (tools/inside_drawings.py). Prefer this to a
             plain screenshot or a page of code.
Entries with "pages" are papers: every page becomes its own picture. PowerPoint files are read
from a PDF export passed as --slides=<file.pdf> (PowerPoint has to make that one).
Pictures are re-encoded, so camera details such as location never reach the site.
"""
import json
import re
import shutil
import sys
import types
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

sys.dont_write_bytecode = True  # reading the ASCII player must not leave a cache in its folder
from inside_drawings import DRAWINGS, drawing_html  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "Gallery/public/inside"

# slug -> (file, crop box as fractions of the picture: left, top, right, bottom)
FULL = (0, 0, 1, 1)
PHOTOS = {
    "space-invaders": ("University/Space-Invaders/Screenshot.png", FULL),
    "map-plotting-search": ("University/Map-Plotting-Search/Screenshot.png", FULL),
    "reddit-housing-research": ("University/Reddit-Housing-Research/Banner.png", FULL),
    "recurrly": ("Mobile/Recurrly/Screenshot.jpg", FULL),
}

STYLE = """
* { box-sizing: border-box } body { margin: 0; width: 800px; height: 500px; overflow: hidden;
  font-family: Inter, "Segoe UI", sans-serif; color: #1b2a3a }
"""


def slugify(name: str) -> str:
    """Must match slugify() in Gallery/src/data/projects.ts"""
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", name.lower()))


def save(image: Image.Image, name: str, width: int, quality: int = 82) -> None:
    image = image.convert("RGB")
    if image.width > width:
        image = image.resize((width, round(image.height * width / image.width)), Image.LANCZOS)
    target = OUT / f"{name}.webp"
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, quality=quality, method=6)


def photo(slug: str) -> Image.Image:
    path, (left, top, right, bottom) = PHOTOS[slug]
    image = ImageOps.exif_transpose(Image.open(ROOT / path)).convert("RGB")
    w, h = image.size
    return image.crop((round(left * w), round(top * h), round(right * w), round(bottom * h)))


def ascii_frame() -> Image.Image:
    """One frame of the sample video, converted by the player's own code."""
    import importlib.util

    import cv2

    # The player also needs these for sound; a single frame does not
    for name in ("moviepy", "pygame"):
        sys.modules.setdefault(name, types.ModuleType(name))
    sys.modules["moviepy"].VideoFileClip = None
    folder = ROOT / "Experiments/ASCII Terminal Player"
    spec = importlib.util.spec_from_file_location("ascii_player", folder / "ascii_player.py")
    player = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(player)

    video = cv2.VideoCapture(str(folder / "Sample-5s.mp4"))
    video.set(cv2.CAP_PROP_POS_FRAMES, int(video.get(cv2.CAP_PROP_FRAME_COUNT) * 0.5))
    ok, frame = video.read()
    if not ok:
        raise SystemExit("ascii-terminal-player: could not read the sample video")
    top, bottom = player.detect_crop(frame)
    columns, cell_w, cell_h = 150, 8, 15
    rows = round((bottom - top) / frame.shape[1] * columns * cell_w / cell_h)
    text = player.frame_to_ascii(frame, columns, rows, top, bottom)
    font = ImageFont.truetype("consolab.ttf", 14)
    image = Image.new("RGB", (columns * cell_w, rows * cell_h), "#0c1118")
    draw = ImageDraw.Draw(image)
    for y, line in enumerate(text.split("\n")):
        x = 0
        for r, g, b, run in re.findall(r"\x1b\[38;2;(\d+);(\d+);(\d+)m([^\x1b]*)", line):
            for ch in run:
                draw.text((x * cell_w, y * cell_h), ch, font=font, fill=(int(r), int(g), int(b)))
                x += 1
    return image


IMAGES = {
    "ascii-terminal-player": ascii_frame,
}


def papers(items: list[dict], slides: str | None) -> None:
    import pypdfium2 as pdfium

    for item in items:
        slug = slugify(item["name"])
        path = ROOT / item["file"]
        if path.suffix == ".pptx":
            if not slides:
                print(f"skipped {slug}: export the slides to PDF and pass --slides=<file.pdf>")
                continue
            path = Path(slides)
        pdf = pdfium.PdfDocument(path)
        for i in range(item["pages"]):
            page = pdf[i]
            width = 1280 if item.get("wide") else 1000
            save(page.render(scale=width * 1.5 / page.get_width()).to_pil(), f"{slug}/{i + 1}", width, 78)
        if item.get("audio"):
            shutil.copyfile(ROOT / item["audio"], OUT / slug / "audio.mp3")
        print(f"{slug}: {item['pages']} pages")


def main() -> None:
    args = sys.argv[1:]
    slides = next((a.split("=", 1)[1] for a in args if a.startswith("--slides=")), None)
    only = {a for a in args if not a.startswith("--")}
    layers = json.loads((ROOT / "Gallery/inside.json").read_text(encoding="utf-8"))
    items = [i for layer in layers for i in layer["items"] if not only or slugify(i["name"]) in only]

    if any(i.get("pages") for i in items):
        papers([i for i in items if i.get("pages")], slides)
    pages = []
    for item in (i for i in items if not i.get("pages")):
        slug, width = slugify(item["name"]), 1200 if item.get("lead") else 800
        if slug in PHOTOS:
            save(photo(slug), slug, width)
        elif slug in IMAGES:
            save(IMAGES[slug](), slug, width)
        elif slug in DRAWINGS:
            pages.append((slug, drawing_html(slug), width))
        else:
            raise SystemExit(f"{slug}: no picture recipe, add one to {Path(__file__).name}")

    if pages:
        import io

        from playwright.sync_api import sync_playwright

        with sync_playwright() as p:
            browser = p.chromium.launch(channel="chrome")
            tab = browser.new_page(viewport={"width": 800, "height": 500}, device_scale_factor=2)
            for slug, body, width in pages:
                tab.set_content(f"<!doctype html><meta charset='utf-8'><style>{STYLE}</style>{body}")
                tab.evaluate("document.fonts.ready.then(() => true)")
                save(Image.open(io.BytesIO(tab.screenshot())), slug, width)
            browser.close()
    print(f"{len(items)} entries done")


if __name__ == "__main__":
    main()
