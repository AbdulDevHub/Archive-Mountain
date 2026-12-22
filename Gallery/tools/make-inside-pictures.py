"""Makes every picture on the Inside The Mountain page (Gallery/public/inside/).

Run it from the repo root after adding an entry to Gallery/inside.json:

    uv run --no-project --with pillow --with pygments --with pypdfium2 --with playwright \
        --with numpy --with opencv-python-headless Gallery/tools/make-inside-pictures.py [slug ...]

With slugs it makes only those. Each entry gets its picture from one of these:
  PHOTOS     a screenshot already in the repo, sometimes cropped
  CODE       an excerpt read from the project's own source
  TERMINAL   output captured from a real run (tools/inside-captures/*.txt)
  DRAWN      a small drawing made from the project's own data
Entries with "pages" are papers: every page becomes its own picture. PowerPoint files are read
from a PDF export passed as --slides=<file.pdf> (PowerPoint has to make that one).
Pictures are re-encoded, so camera details such as location never reach the site.
"""
import html
import json
import re
import sys
import types
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

sys.dont_write_bytecode = True  # reading the ASCII player must not leave a cache in its folder
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "Gallery/public/inside"
CAPTURES = ROOT / "Gallery/tools/inside-captures"
LABS = "University/CS Labs/"

# slug -> (file, crop box as fractions of the picture: left, top, right, bottom)
FULL = (0, 0, 1, 1)
PHOTOS = {
    "shadow-in-the-dark": ("University/Shadow In The Dark/Banner.png", FULL),
    "inventory-server": ("University/Inventory-Server/instructions/inventory_system_architecture.png", FULL),
    "space-invaders": ("University/Space-Invaders/Screenshot.png", FULL),
    "map-plotting-search": ("University/Map-Plotting-Search/Screenshot.png", FULL),
    "huffman-zip": ("University/Huffman-Zip/TestFiles/huffman.png", FULL),
    "boggle-game": ("University/Boggle Game/boggle.jpeg", FULL),
    "reddit-housing-research": ("University/Reddit-Housing-Research/Banner.png", FULL),
    "todoist": ("University/Todoist/Screenshots/Example View 1.PNG", (0, 0.05, 1, 1)),
    "databases": (LABS + "CSC343 - Database/Lab 1/Lab1.jpg", FULL),
    "my-mcp-server": ("AI/My MCP Server/Screenshot.png", FULL),
    "vercel-ai-chat": ("AI/Vercel-AI-Chat/Screenshot.png", FULL),
    "langchain-practice": ("AI/LangChain-Practice/Youtube Assistant/YouTube-Assistant.png", (0, 0.04, 1, 1)),
    "hono-practice": ("Backend/Hono-Practice/Screenshot.png", FULL),
    "redis-learning": ("Backend/Redis-Learning/Screenshot.png", FULL),
    "web-scrapers": ("Backend/Scrapers/Bookstore/Screenshot.png", FULL),
    "opentelemetry-demo": ("Experiments/OpenTelemetry-Demo/Screenshot.png", FULL),
    "n8n-workflows": ("Experiments/N8N Workflows/Screenshot.png", (0.17, 0.28, 0.98, 0.86)),
    "github-actions-reference": ("Experiments/Github-Actions-Reference/Screenshot.png", FULL),
    "vitest-testing": ("Experiments/VitestTesting/Screenshot.png", FULL),
    "midnight-chronicles": ("Chrome Extensions/Midnight Chronicles/docs/screenshots/grid.png", FULL),
    "recurrly": ("Mobile/Recurrly/Screenshot.jpg", FULL),
    "screen-recorder": ("Desktop Apps/Screen Recorder/Screenshot.png", FULL),
    # Cropped above the line that shows a folder path
    "image-resizer": ("Desktop Apps/Image Resizer/assets/screen.png", (0, 0.09, 1, 0.75)),
    "gallery-bookmark-viewer": ("Chrome Extensions/Gallery Bookmark Viewer/images/Screenshot 1.png", FULL),
}

# slug -> (file, text the excerpt starts at, number of lines)
CODE = {
    "computer-architecture": (LABS + "CSC258 - Assembly/lab4.s", "mystery:", 14),
    "software-design": (LABS + "CSC207 - Java/Lab07/lab07/Evaluator.java", "    public void VisitBinOp", 13),
    "introduction-to-computer-science": (LABS + "CSC148 - Python/lab8/tree.py", "        if self.is_empty():\n            return 0, 0", 10),
    "cli-chat": ("AI/Cli-Chat/chatOllam.ts", "type Role", 6),
    "bullmq-demo": ("Experiments/BullMQ-Demo/src/workerFail.js", "const worker", 14),
    "webhook-demo": ("Experiments/Webhook-Demo/server.js", "  const expectedSignature", 12),
    "next-js-oauth": ("Experiments/Nextjs-OAuth/auth.ts", "import NextAuth", 11),
    "bots-and-hooks": ("Experiments/Bots-And-Hooks/.github/dependabot.yml", "version", 6),
}

TERMINAL = {
    "pino-demo": ("pino.txt", "node after-pretty.js", 13),
    "bun-playground": ("bun.txt", "bun test", 8),
    "git-practice": ("git.txt", "git log --graph --oneline", 12),
}

STYLE = """
* { box-sizing: border-box } body { margin: 0; width: 800px; height: 500px; overflow: hidden;
  font-family: Inter, "Segoe UI", sans-serif; color: #1b2a3a }
pre { margin: 0; font-family: "Cascadia Code", Consolas, monospace; font-weight: 500; line-height: 1.52; white-space: pre;
  font-variant-ligatures: none }
.code, .term { height: 500px; padding: 0 36px; display: flex; align-items: center }
.code { background: #f8fbfe } .term { background: #1b2a3a; color: #dfe9f2 } .term .cmd { color: #7fe3dc }
"""


def text_size(lines: list[str]) -> int:
    """The largest size (15 to 32 px) at which the whole excerpt fits its 800x500 picture"""
    widest = max(len(line) for line in lines)
    return max(15, min(32, int(728 / (widest * 0.587)), int(440 / (len(lines) * 1.52))))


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


def code_html(slug: str) -> str:
    from pygments import highlight
    from pygments.formatters import HtmlFormatter
    from pygments.lexers import get_lexer_for_filename

    path, start, count = CODE[slug]
    source = (ROOT / path).read_text(encoding="utf-8").replace("\r\n", "\n")
    if start not in source:
        raise SystemExit(f'{slug}: "{start}" is no longer in {path}')
    lines = source[source.index(start):].split("\n")[:count]
    indent = min(len(line) - len(line.lstrip()) for line in lines if line.strip())
    text = "\n".join(line[indent:] for line in lines)
    formatter = HtmlFormatter(style="friendly", nowrap=True)
    lexer = get_lexer_for_filename("x.asm" if path.endswith(".s") else path)
    css = HtmlFormatter(style="friendly").get_style_defs("pre")
    return f"<style>{css} pre {{ background: none }}</style><div class='code'><pre style='font-size:{text_size(text.splitlines())}px'>{highlight(text, lexer, formatter)}</pre></div>"


ANSI = {"31": "#ff8a80", "32": "#8fe3a4", "33": "#ffd479", "35": "#d9a8ff", "36": "#7fe3dc", "2": "#8fa3b5"}


def terminal_html(slug: str) -> str:
    name, command, count = TERMINAL[slug]
    raw = (CAPTURES / name).read_text(encoding="utf-8")
    plain = [f"$ {command}", *re.sub(r"\x1b\[[\d;]*m", "", raw).splitlines()[:count]]
    out, colour = [], None
    for piece in re.split(r"(\x1b\[[\d;]*m)", "\n".join(raw.splitlines()[:count])):
        code = re.fullmatch(r"\x1b\[([\d;]*)m", piece)
        if code:
            colour = next((ANSI[c] for c in code[1].split(";") if c in ANSI), None)
        elif piece:
            out.append(f"<span style='color:{colour or 'inherit'}'>{html.escape(piece)}</span>")
    return f"<div class='term'><pre style='font-size:{text_size(plain)}px'><span class='cmd'>$ {command}</span>\n{''.join(out)}</pre></div>"


def puzzle_html() -> str:
    """One of the Hua Rong Dao boards the solver was given, and the goal it has to reach."""
    folder = ROOT / LABS / "CSC384 - Artificial Intelligence/A1 - Hua Rong Dao Solver"
    boards = [b.split("\n") for b in (folder / "hard1.txt").read_text().replace("\r", "").strip().split("\n\n")]

    def draw(rows, size=78):
        parts = []
        for y, row in enumerate(rows):
            for x, cell in enumerate(row):
                shape = {"2": (1, 1, "#e8b04a"), "^": (1, 2, "#3f8fc4"), "<": (2, 1, "#5fa56b")}.get(cell)
                if cell == "1" and (y == 0 or rows[y - 1][x] != "1") and (x == 0 or row[x - 1] != "1"):
                    shape = (2, 2, "#e07a5f")
                if shape:
                    w, h, fill = shape
                    parts.append(f"<rect x='{x*size+4}' y='{y*size+4}' width='{w*size-8}' height='{h*size-8}' rx='12' fill='{fill}'/>")
        return f"<svg width='{4*size}' height='{5*size}' style='background:#dbe7f0;border-radius:18px'>{''.join(parts)}</svg>"

    return (
        "<div style='height:500px;display:flex;align-items:center;justify-content:center;gap:34px;background:#f8fbfe'>"
        + draw(boards[0])
        + "<svg width='60' height='40'><path d='M4 20h48M36 6l16 14-16 14' fill='none' stroke='#4d5f71' stroke-width='5' stroke-linecap='round' stroke-linejoin='round'/></svg>"
        + draw(boards[1])
        + "</div>"
    )


def machine_html() -> str:
    """The states of binaryIncrementar.vp, which adds one to a binary number."""
    source = (ROOT / LABS / "CSC363 - Turing Machines/binaryIncrementar.vp").read_text(encoding="utf-8")
    rules = re.findall(r"^(\w+)\s+\((\w+)\)\s+(\w+)\s+\((\w+)\)\s+\((\w+)\)", source, re.M)
    show = {"BLANK": "␣"}
    arrow = {"LEFT": "←", "RIGHT": "→", "STAY": "•"}
    label = {}
    for state, read, target, write, move in rules:
        label.setdefault((state, target), []).append(f"{show.get(read, read)} : {show.get(write, write)} {arrow[move]}")

    def text(x, y, key):
        return "".join(f"<text x='{x}' y='{y + i * 27}' text-anchor='middle' font-size='22' fill='#4d5f71'>{t}</text>" for i, t in enumerate(label[key]))

    def state(x, name, fill):
        return f"<circle cx='{x}' cy='215' r='66' fill='{fill}'/><text x='{x}' y='224' text-anchor='middle' font-size='26' font-weight='700' fill='#fff'>{name}</text>"

    line = "fill='none' stroke='#1b2a3a' stroke-width='4' marker-end='url(#a)'"
    tape = "".join(
        f"<rect x='{190 + i * 70}' y='375' width='62' height='62' rx='10' fill='{'#e8b04a' if i == 4 else '#dbe7f0'}'/>"
        f"<text x='{221 + i * 70}' y='416' text-anchor='middle' font-size='30' font-weight='700' fill='#1b2a3a'>{c}</text>"
        for i, c in enumerate(["", "1", "0", "1", "1", ""])
    )
    return f"""<svg width='800' height='500' style='background:#f8fbfe;font-family:Inter,"Segoe UI",sans-serif'>
      <defs><marker id='a' viewBox='0 0 10 10' refX='8' refY='5' markerWidth='5' markerHeight='5' orient='auto-start-reverse'><path d='M0 0 10 5 0 10Z' fill='#1b2a3a'/></marker></defs>
      <path d='M100 158C75 80 185 80 160 158' {line}/><path d='M375 158C350 80 460 80 430 158' {line}/>
      <path d='M196 215H328' {line}/><path d='M471 215H603' {line}/>
      {state(130, 'start', '#3f8fc4')}{state(403, 'carry', '#e07a5f')}{state(673, 'halt', '#5fa56b')}
      {text(130, 48, ('start', 'start'))}{text(403, 75, ('carry', 'carry'))}{text(262, 200, ('start', 'carry'))}{text(537, 173, ('carry', 'halt'))}
      {tape}</svg>"""


def rag_html() -> str:
    """The question and stored passages are the demo's own; the highlighted passage is the match."""
    source = (ROOT / "AI/Rag-Demo/ingest.py").read_text(encoding="utf-8")
    passages = re.findall(r'^\s+"([^"]{20,})",?\s*$', source, re.M)
    match = next(p for p in passages if re.search(r"photosynth", p, re.I))
    shown = [p for p in passages if p != match and "INSERT" not in p][:3]
    shown.insert(1, match)
    rows = "".join(
        f"<div style='padding:13px 18px;border-radius:12px;font-size:20px;line-height:1.35;{'background:#ffe3a3;font-weight:600' if p == match else 'background:#fff;color:#4d5f71'}'>{html.escape(p)}</div>"
        for p in shown
    )
    return f"""<div style='height:500px;padding:34px 40px;background:#dcebe0;display:flex;flex-direction:column;justify-content:center;gap:20px'>
      <div style='align-self:flex-end;background:#2f6fe0;color:#fff;padding:14px 22px;border-radius:20px 20px 4px 20px;font-size:25px;font-weight:600'>How do plants make food?</div>
      <div style='display:grid;gap:10px'>{rows}</div></div>"""


def labels_html() -> str:
    source = (ROOT / "Automation/GitHub Valley/lib/labels.sh").read_text(encoding="utf-8")

    def items(name):
        return re.findall(r'"([^"]+)"', re.search(rf"^{name}=\((.*)\)$", source, re.M)[1])

    pairs = list(zip(items("NEW_NAMES") + items("RENAME_NEWS"), items("NEW_COLORS") + items("RENAME_COLORS")))
    pills = ""
    for name, colour in pairs:
        r, g, b = (int(colour[i : i + 2], 16) for i in (0, 2, 4))
        ink = "#1b2a3a" if r * 0.299 + g * 0.587 + b * 0.114 > 140 else "#fff"
        pills += f"<span style='background:#{colour};color:{ink};padding:9px 17px;border-radius:99px;font-size:21px;font-weight:600'>{html.escape(name)}</span>"
    return f"<div style='height:500px;padding:30px 36px;display:flex;flex-wrap:wrap;gap:12px;align-content:center;background:#f8fbfe'>{pills}</div>"


def userscripts_html() -> str:
    names = []
    for path in sorted((ROOT / "Automation/Tampermonkey Valley").glob("*.js")):
        names.append(re.search(r"@name\s+(.+)", path.read_text(encoding="utf-8"))[1].strip())
    rows = "".join(
        f"<div style='display:flex;align-items:center;gap:18px;font-size:24px;font-weight:500'><span style='width:50px;height:28px;border-radius:99px;background:#3f9b62;padding:4px;display:flex;justify-content:flex-end'><i style='width:20px;height:20px;border-radius:50%;background:#fff'></i></span>{html.escape(n)}</div>"
        for n in names
    )
    return f"<div style='height:500px;padding:30px 44px;display:grid;align-content:center;gap:22px;background:#f8fbfe'>{rows}</div>"


def plots() -> Image.Image:
    """Four figures the notebooks produced, straight from their saved output."""
    import base64
    import io

    sheet = Image.new("RGB", (1160, 830), "white")
    wanted = [("lab03", 7, 0), ("lab07", 11, 1), ("lab06", 52, 0), ("lab07", 3, 1)]
    for i, (lab, cell, output) in enumerate(wanted):
        path = ROOT / LABS / f"CSC311 - Machine Learning/{lab}/{lab} - Solved.ipynb"
        data = json.loads(path.read_text(encoding="utf-8"))["cells"][cell]["outputs"][output]["data"]["image/png"]
        figure = Image.open(io.BytesIO(base64.b64decode("".join(data)))).convert("RGB")
        figure = ImageOps.contain(figure, (560, 400))
        sheet.paste(figure, (10 + i % 2 * 580, 10 + i // 2 * 415))
    return sheet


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


def script_valley() -> Image.Image:
    """What the Images Combine script does: many pictures in, one sheet out."""
    names = ["space-invaders", "recurrly", "midnight-chronicles", "boggle-game", "web-scrapers", "huffman-zip", "todoist", "reddit-housing-research", "shadow-in-the-dark"]
    sheet = Image.new("RGB", (1200, 750), "white")
    for i, name in enumerate(names):
        sheet.paste(ImageOps.fit(photo(name), (400, 250)), (i % 3 * 400, i // 3 * 250))
    return sheet


def android_codelabs() -> Image.Image:
    shot = Image.open(ROOT / "Mobile/Android Codelabs/Happy Birthday/Happy Birthday Screenshot.png").convert("RGB")
    canvas = Image.new("RGB", (1200, 750), "#dfe8f7")
    shot = ImageOps.contain(shot, (1200, 690))
    canvas.paste(shot, ((1200 - shot.width) // 2, 30))
    return canvas


HTML = {
    "artificial-intelligence": puzzle_html,
    "turing-machines": machine_html,
    "rag-demo": rag_html,
    "github-valley": labels_html,
    "tampermonkey-valley": userscripts_html,
}
IMAGES = {
    "machine-learning": plots,
    "ascii-terminal-player": ascii_frame,
    "script-valley": script_valley,
    "android-codelabs": android_codelabs,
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
        elif slug in CODE:
            pages.append((slug, code_html(slug), width))
        elif slug in TERMINAL:
            pages.append((slug, terminal_html(slug), width))
        elif slug in HTML:
            pages.append((slug, HTML[slug](), width))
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
                save(Image.open(io.BytesIO(tab.screenshot())), slug, width)
            browser.close()
    print(f"{len(items)} entries done")


if __name__ == "__main__":
    main()
