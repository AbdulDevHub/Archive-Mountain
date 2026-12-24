"""Flat drawings for cards on the Inside The Mountain page whose projects have nothing nice to photograph.

Each function returns the inside of an 800x500 SVG that shows what the project does. They share one look
with the island: solid colour behind, simple shapes with a light and a dark side, few words, no people.
Phones crop the picture to a square, so the main thing stays in the middle.
"""
from math import cos, pi, sin

INK = "#1b2a3a"
PAPER = "#fffdf8"


def rect(x, y, w, h, fill, r=0, extra=""):
    return f"<rect x='{x}' y='{y}' width='{w}' height='{h}' rx='{r}' fill='{fill}' {extra}/>"


def path(d, fill="none", stroke="", width=0, extra=""):
    line = f"stroke='{stroke}' stroke-width='{width}' stroke-linecap='round' stroke-linejoin='round'" if stroke else ""
    return f"<path d='{d}' fill='{fill}' {line} {extra}/>"


def dot(x, y, r, fill, extra=""):
    return f"<circle cx='{x}' cy='{y}' r='{r}' fill='{fill}' {extra}/>"


def words(x, y, text, size, fill=INK, anchor="start", weight=700):
    return f"<text x='{x}' y='{y}' font-size='{size}' font-weight='{weight}' fill='{fill}' text-anchor='{anchor}'>{text}</text>"


def at(x, y, body, scale=1, turn=0):
    return f"<g transform='translate({x} {y}) rotate({turn}) scale({scale})'>{body}</g>"


def shade(x, y, w, h, r=0, by=10):
    """A soft flat shadow for something that stands off the background"""
    return rect(x + by * 0.6, y + by, w, h, "#0b1624", r, "opacity='.18'")


def tick(x, y, size, colour="#fff", width=6):
    return path(f"M{x - size} {y}l{size * 0.7} {size * 0.7} {size * 1.3}-{size * 1.4}", stroke=colour, width=width)


def scenery(x, y, w, h, sky, sun, far, near, ident):
    """A small landscape, used wherever a project handles pictures"""
    return (
        f"<clipPath id='{ident}'><rect x='{x}' y='{y}' width='{w}' height='{h}'/></clipPath><g clip-path='url(#{ident})'>"
        + rect(x, y, w, h, sky)
        + dot(x + w * 0.72, y + h * 0.3, h * 0.13, sun)
        + path(f"M{x - w * 0.1} {y + h}L{x + w * 0.32} {y + h * 0.28}L{x + w * 0.75} {y + h}z", far)
        + path(f"M{x + w * 0.32} {y + h * 0.28}l{-w * 0.08} {h * 0.137}l{w * 0.05} {-h * 0.02}l{w * 0.04} {h * 0.06}l{w * 0.055} {-h * 0.065}z", "#fff")
        + path(f"M{x + w * 0.3} {y + h}L{x + w * 0.72} {y + h * 0.5}L{x + w * 1.15} {y + h}z", near)
        + path(f"M{x} {y + h * 0.86}Q{x + w * 0.4} {y + h * 0.72} {x + w} {y + h * 0.88}V{y + h}H{x}z", near, extra="opacity='.75'")
        + "</g>"
    )


def gear(x, y, r, fill, hole, teeth=8):
    points = []
    for i in range(teeth * 4):
        reach = r if i % 4 in (0, 1) else r * 0.77
        turn = (i - 0.5) * 2 * pi / (teeth * 4)
        points.append(f"{x + reach * cos(turn):.1f} {y + reach * sin(turn):.1f}")
    return path("M" + "L".join(points) + "z", fill) + dot(x, y, r * 0.34, hole)


def envelope(x, y, w, h, body, flap):
    return shade(x, y, w, h, 12) + rect(x, y, w, h, body, 12) + path(f"M{x + 6} {y + 6}L{x + w / 2} {y + h * 0.58}L{x + w - 6} {y + 6}z", flap)


# ---------- Coursework ----------
def databases():
    def table(x, y, name, colour, rows):
        out = shade(x, y, 214, 52 + 38 * len(rows), 16) + rect(x, y, 214, 52 + 38 * len(rows), PAPER, 16)
        out += path(f"M{x} {y + 46}V{y + 16}a16 16 0 0 1 16-16h182a16 16 0 0 1 16 16v30z", colour) + words(x + 18, y + 33, name, 24, "#fff")
        for i, row in enumerate(rows):
            top = y + 58 + i * 38
            if i == 0:
                out += dot(x + 28, top + 13, 8, "#f0a92e") + path(f"M{x + 36} {top + 13}h15m-5 0v7", stroke="#f0a92e", width=5)
            else:
                out += rect(x + 20, top + 6, 14, 14, "#d9d3ea", 4)
            out += words(x + 62, top + 21, row, 20, "#3b3560", weight=600)
        return out

    def diamond(x, y, name):
        return path(f"M{x} {y - 42}l86 42-86 42-86-42z", "#ffd479") + words(x, y + 7, name, 20, "#4a2f86", "middle")

    # Members join a branch, and a branch borrows copies from the others
    links = path("M248 160H552M645 240V376H500", stroke="#ffd479", width=8) + diamond(400, 160, "membership") + diamond(645, 376, "book loan")
    return rect(0, 0, 800, 500, "#6a4bbd") + dot(690, 440, 190, "#7a5bcf") + dot(80, 40, 130, "#5d3fae") + links + table(48, 84, "Member", "#e0567a", ["member_id", "first_name", "last_name"]) + table(538, 84, "Branch", "#2f9e8f", ["name", "city", "opening_year"]) + table(293, 262, "Book Copy", "#2f6fe0", ["book_id", "title", "condition"])


# ---------- Backend and experiments ----------
def hono_practice():
    flame = path("M0-150C46-96 96-52 96 22 96 84 52 124 0 124S-96 84-96 22C-96-20-72-48-52-72-46-50-36-40-22-34-26-84-22-118 0-150z", "#f2542d")
    flame += path("M0-150C46-96 96-52 96 22 96 84 52 124 0 124z", "#d83e1c") + path("M4-34C28-6 50 18 50 52 50 88 28 108 0 108S-50 88-50 52C-50 24-20 4 4-34z", "#ffb52e") + path("M4-34C28-6 50 18 50 52 50 88 28 108 0 108z", "#ff9a1f")
    rows = ""
    for i, (colour, method, name, done) in enumerate([("#2f6fe0", "GET", "All tasks", True), ("#2f9e62", "POST", "Buy milk", True), ("#b5651d", "PUT", "Mark as done", True), ("#c8372d", "DELETE", "Old task", False)]):
        y = 92 + i * 82
        rows += shade(352, y, 392, 66, 16, 7) + rect(352, y, 392, 66, PAPER, 16) + rect(366, y + 13, 104, 40, colour, 10) + words(418, y + 41, method, 21, "#fff", "middle") + words(488, y + 42, name, 24)
        rows += dot(712, y + 33, 17, "#2f9e62" if done else "#e3ddd2") + (tick(712, y + 33, 8, width=5) if done else "")
    return rect(0, 0, 800, 500, "#ffc97a") + dot(178, 250, 210, "#ffd798") + at(178, 268, flame, 1.2) + rows


def redis_learning():
    def slab(y, top, left, right):
        return path(f"M400 {y}l170 74-170 74-170-74z", top) + path(f"M230 {y + 74}l170 74v52l-170-74z", left) + path(f"M570 {y + 74}l-170 74v52l170-74z", right)

    stack = slab(226, "#f26a5c", "#c62f27", "#9f211b") + slab(158, "#f26a5c", "#c62f27", "#9f211b") + slab(90, "#ff8a7a", "#d8392f", "#ad261f")
    stack += path("M424 96l-74 62h42l-22 50 78-66h-44z", "#ffe08a")

    def chip(x, y, key, value, colour):
        return shade(x, y, 196, 74, 18, 7) + rect(x, y, 196, 74, PAPER, 18) + words(x + 20, y + 31, key, 19, "#7c5a55", weight=600) + words(x + 20, y + 59, value, 25, colour)

    clock = dot(668, 372, 58, PAPER) + dot(668, 372, 46, "#ffe1dc") + path("M668 342V372L690 386", stroke="#9f211b", width=8) + rect(656, 300, 24, 14, "#9f211b", 5)
    return rect(0, 0, 800, 500, "#ffd9d2") + dot(400, 270, 250, "#ffc6bc") + stack + chip(36, 92, "Cache", "Fast copy", "#c62f27") + chip(568, 120, "Rate limit", "5 left", "#c62f27") + chip(36, 326, "Session", "Signed in", "#c62f27") + clock


def web_scrapers():
    colours = ["#e07a5f", "#3f8fc4", "#e8b04a", "#5fa56b", "#8a5be0", "#e0567a"]
    page = shade(44, 74, 330, 352, 18) + rect(44, 74, 330, 352, PAPER, 18) + path("M44 116V92a18 18 0 0 1 18-18h294a18 18 0 0 1 18 18v24z", "#24506b") + "".join(dot(70 + i * 22, 95, 6, c) for i, c in enumerate(["#ff8a80", "#ffd479", "#8fe3a4"]))
    for i, c in enumerate(colours):
        x, y = 70 + i % 3 * 100, 140 + i // 3 * 140
        page += rect(x, y, 76, 98, c, 6) + rect(x, y, 11, 98, "#0b1624", 5, "opacity='.2'") + rect(x + 22, y + 20, 42, 8, "#fff", 4) + rect(x + 22, y + 35, 28, 8, "#fff", 4, "opacity='.7'") + rect(x, y + 108, 52, 9, "#cfd8df", 4)
    sheet = shade(470, 110, 288, 280, 16) + rect(470, 110, 288, 280, PAPER, 16) + path("M470 156V126a16 16 0 0 1 16-16h256a16 16 0 0 1 16 16v30z", "#2f9e62") + words(490, 142, "Title", 22, "#fff") + words(676, 142, "Price", 22, "#fff")
    for i, (c, w) in enumerate(zip(colours[:5], [118, 92, 128, 80, 108])):
        y = 172 + i * 43
        sheet += rect(490, y, 22, 28, c, 4) + rect(524, y + 8, w, 12, "#b9c6cf", 6) + rect(684, y + 8, 48, 12, "#2f9e62", 6) + (rect(470, y + 35, 288, 2, "#e6ebee") if i < 4 else "")
    arrow = path("M392 250h52m-20-22 22 22-22 22", stroke=INK, width=11)
    return rect(0, 0, 800, 500, "#ffe08f") + path("M0 380Q240 320 460 400T800 360V500H0z", "#ffd061") + page + arrow + sheet


def opentelemetry_demo():
    spans = [("API handler", 0, 640, "#ffb52e"), ("DB query", 60, 300, "#5fd3c4"), ("Redis get", 380, 110, "#ff7d6e"), ("Payment", 400, 210, "#b99bff"), ("Send receipt", 520, 120, "#7cc4ff")]
    out = rect(0, 0, 800, 500, "#142c4f") + "".join(rect(80 + i * 160, 60, 2, 380, "#294a78") for i in range(5))
    out += "".join(words(80 + i * 160, 44, f"{i * 25} ms", 20, "#9db7da", "middle", 600) for i in range(5))
    for i, (name, start, length, colour) in enumerate(spans[:3]):
        y = 92 + i * 118
        if i:
            out += path(f"M{58 + 40 * i} {y - 58}V{y + 32}H{80 + start - 6}", stroke="#5a7db0", width=5)
        out += rect(80 + start, y, length, 68, colour, 16) + rect(80 + start, y + 48, length, 20, "#0b1624", 10, "opacity='.14'")
        inside = length > 180
        out += words(80 + start + (22 if inside else length + 18), y + 43, name, 28, INK if inside else "#fff")
    return out


def n8n_workflows():
    def node(x, y, body, colour=PAPER):
        return shade(x - 56, y - 56, 112, 112, 28, 9) + rect(x - 56, y - 56, 112, 112, colour, 28) + body

    clock = dot(116, 250, 36, "#ff8f6b") + dot(116, 250, 27, "#fff") + path("M116 233V250H103", stroke=INK, width=6)
    sun = "".join(path(f"M{352 + 32 * cos(a)} {114 + 32 * sin(a)}L{352 + 42 * cos(a)} {114 + 42 * sin(a)}", stroke="#f5a623", width=7) for a in [i * pi / 4 for i in range(8)]) + dot(352, 114, 23, "#ffc83d")
    cloud = path("M326 270a20 20 0 0 1 2-40 30 30 0 0 1 56-4 22 22 0 0 1 2 44z", "#8fb4d0")
    snow = "".join(path(f"M{352 - 34 * cos(a)} {386 - 34 * sin(a)}L{352 + 34 * cos(a)} {386 + 34 * sin(a)}", stroke="#4aa7e8", width=7) for a in [i * pi / 3 for i in range(3)])
    lines = "".join(path(d, stroke="#fff", width=9) for d in ["M172 250H296", "M172 250C240 250 230 114 296 114", "M172 250C240 250 230 386 296 386", "M408 114C480 114 470 250 534 250", "M408 250H534", "M408 386C480 386 470 250 534 250"])
    mail = envelope(534, 170, 220, 160, PAPER, "#ffd9a0") + words(644, 306, "7:00 am", 30, "#24506b", "middle")
    return rect(0, 0, 800, 500, "#4fa8dc") + dot(700, 60, 150, "#66b8e6") + dot(60, 470, 170, "#3f98cd") + lines + node(116, 250, clock) + node(352, 114, sun) + node(352, 250, cloud) + node(352, 386, snow) + mail


def bullmq_demo():
    def crate(x, y, c, dark, mark):
        return rect(x, y, 96, 96, c, 10) + rect(x + 48, y, 48, 96, dark, 10) + rect(x + 44, y, 10, 96, dark) + mark

    belt = rect(30, 330, 740, 54, "#2a1a52", 27) + "".join(dot(70 + i * 82, 357, 17, "#8f78c9") + dot(70 + i * 82, 357, 7, "#2a1a52") for i in range(9)) + rect(70, 384, 22, 116, "#2a1a52") + rect(708, 384, 22, 116, "#2a1a52")
    boxes = crate(56, 234, "#ffc857", "#eba92f", "") + crate(176, 234, "#ffc857", "#eba92f", "")
    machine = shade(320, 118, 190, 212, 22) + rect(320, 118, 190, 212, "#e9e1ff", 22) + rect(415, 118, 95, 212, "#d3c6f7", 22) + rect(400, 118, 40, 212, "#d3c6f7") + rect(320, 250, 190, 80, "#3b2670") + gear(388, 186, 42, "#7a57d1", "#e9e1ff") + gear(446, 210, 26, "#f2643d", "#d3c6f7") + rect(394, 78, 42, 44, "#b9a7ec", 6)
    done = crate(560, 234, "#57c98a", "#3dae70", tick(606, 284, 20, width=11)) + crate(676, 234, "#57c98a", "#3dae70", tick(722, 284, 20, width=11))
    retry = path("M540 100C510 30 300 14 214 96", stroke="#ffd0c2", width=11, extra="stroke-dasharray='4 22'") + path("M246 98l-36 6-2-38", stroke="#ffd0c2", width=11) + at(520, 92, rect(0, 0, 80, 80, "#f2643d", 10) + path("M24 24l32 32M56 24 24 56", stroke="#fff", width=10), 1, 9)
    return rect(0, 0, 800, 500, "#6643b5") + dot(415, 230, 240, "#7552c4") + retry + belt + boxes + done + machine


def webhook_demo():
    def seal(x, y, r, c, dark):
        petals = "".join(dot(round(x + r * 0.86 * cos(a), 1), round(y + r * 0.86 * sin(a), 1), r * 0.26, dark) for a in [i * pi / 6 for i in range(12)])
        return petals + dot(x, y, r * 0.94, c) + dot(x, y, r * 0.68, dark) + path(f"M{x} {y - r * 0.42}l{r * 0.36} {r * 0.14}v{r * 0.26}q0 {r * 0.32}-{r * 0.36} {r * 0.46}q-{r * 0.36}-{r * 0.14}-{r * 0.36}-{r * 0.46}v-{r * 0.26}z", "#fff")

    letter = envelope(64, 120, 380, 260, PAPER, "#ffe6d2") + seal(254, 268, 56, "#e0445f", "#bd2f49")
    glass = path("M628 330L716 432", stroke="#3a2140", width=26) + dot(576, 250, 122, "#3a2140") + dot(576, 250, 100, "#fff6ef") + seal(576, 250, 68, "#e0445f", "#bd2f49")
    good = dot(690, 118, 52, "#2f9e62") + tick(690, 120, 23, width=12)
    return rect(0, 0, 800, 500, "#f7a8b0") + path("M0 0H800V120Q560 220 300 110T0 160z", "#fabcc1") + letter + path("M322 268H444", stroke="#bd2f49", width=8, extra="stroke-dasharray='2 18'") + glass + good


def next_js_oauth():
    door = rect(440, 60, 250, 440, "#0f3b45", 14) + rect(462, 82, 206, 418, "#f2a73b", 6) + rect(565, 82, 103, 418, "#dd8f24", 6) + "".join(rect(x, y, 70, 130, "#0b1624", 8, "opacity='.13'") for x in (484, 576) for y in (108, 330))
    lock = rect(524, 250, 82, 70, "#fff4dc", 14) + path("M540 252v-20a25 25 0 0 1 50 0v20", stroke="#fff4dc", width=13) + dot(565, 280, 10, "#0f3b45") + rect(560.5, 282, 9, 20, "#0f3b45", 4)
    badge = shade(84, 128, 250, 300, 24) + path("M160 0 198 138M258 0 220 138", stroke="#ffd479", width=14) + rect(84, 128, 250, 300, PAPER, 24) + rect(180, 146, 58, 14, "#b8cdd0", 7)
    badge += dot(209, 238, 56, "#20313f") + path("M192 212v54M192 246q34 2 34-26", stroke="#fff", width=8) + dot(192, 210, 10, "#fff") + dot(192, 268, 10, "#fff") + dot(226, 216, 10, "#fff")
    badge += words(209, 340, "Member", 32, INK, "middle") + rect(132, 362, 154, 12, "#c9d8da", 6) + rect(158, 386, 102, 12, "#c9d8da", 6)
    glow = path("M440 500L330 500 440 420z", "#f2a73b", extra="opacity='.35'")
    return rect(0, 0, 800, 500, "#23808a") + dot(565, 260, 270, "#2f919b") + rect(0, 470, 800, 30, "#17616a") + door + lock + glow + badge + path("M352 282h56m-20-22 22 22-22 22", stroke="#fff", width=11)


def github_actions_reference():
    out = rect(0, 0, 800, 500, "#cfeac4") + path("M0 330Q200 270 400 330T800 310V500H0z", "#b2dba4")
    out += rect(0, 330, 800, 16, "#46536b") + "".join(rect(18 + i * 62, 346, 34, 16, "#8a5f3c", 3) for i in range(13))

    def wagon(x, colour, dark, name, body):
        return rect(x, 176, 198, 130, colour, 16) + rect(x, 262, 198, 44, dark, 12) + words(x + 99, 294, name, 28, "#fff", "middle") + body + dot(x + 48, 316, 23, INK) + dot(x + 48, 316, 9, "#cfd8df") + dot(x + 150, 316, 23, INK) + dot(x + 150, 316, 9, "#cfd8df")

    ok = lambda x: dot(x, 218, 32, "#fff") + tick(x, 219, 14, "#2f9e62", 9)
    engine = rect(560, 214, 160, 92, "#e0445f", 16) + rect(560, 144, 84, 162, "#c22f4a", 14) + rect(576, 162, 52, 44, "#d8f0ff", 8) + rect(672, 166, 28, 52, INK, 5) + path("M718 306h40l-26-44h-14z", "#46536b") + dot(604, 316, 23, INK) + dot(604, 316, 9, "#cfd8df") + dot(690, 316, 23, INK) + dot(690, 316, 9, "#cfd8df")
    smoke = dot(688, 122, 22, "#fff") + dot(654, 92, 30, "#fff") + dot(606, 74, 24, "#fff")
    push = at(120, 90, path("M0 34V-14m-20 18L0-18 20 4", stroke="#2f6fe0", width=11)) + words(160, 100, "Push", 34, "#1f4fa8")
    return out + rect(230, 284, 340, 12, "#46536b") + wagon(48, "#3f8fe8", "#2a6fc2", "Test", ok(147)) + wagon(304, "#8a5be0", "#6d40c0", "Build", ok(403)) + engine + smoke + push


def vitest_testing():
    out = rect(0, 0, 800, 500, "#12483a")
    # 149 lamps, one per test: 15 columns, 10 rows, one short
    for i in range(149):
        x, y = 50 + i % 15 * 50, 25 + i // 15 * 50
        near = abs(x - 400) < 190 and 140 < y < 360
        if not near:
            out += dot(x, y, 16, ["#2f9e62", "#3cb974", "#57c98a"][(i * 7) % 3]) + tick(x, y + 1, 7, "#eafff2", 4)
    return out + shade(212, 128, 376, 244, 40) + rect(212, 128, 376, 244, "#ffd23f", 40) + words(400, 282, "149", 150, "#12483a", "middle", 800) + words(400, 334, "tests pass", 34, "#12483a", "middle")


def bun_playground():
    bun = path("M-190 40C-190-80-100-140 0-140S190-80 190 40C190 96 110 116 0 116S-190 96-190 40z", "#fff1dc") + path("M0-140C100-140 190-80 190 40 190 96 110 116 0 116 90 60 120-50 0-140z", "#f5d9b4")
    bun += "".join(path(d, stroke="#e2b98a", width=9) for d in ["M0-138C-30-104-44-70-46-30", "M0-138C34-104 46-70 50-34", "M0-138C-70-118-104-76-120-26", "M0-138C74-116 104-78 122-30"]) + path("M-18-142q18-26 36 0-18 14-36 0z", "#e2b98a")
    speed = "".join(path(f"M{x} {y}h{w}", stroke="#fff", width=13) for x, y, w in [(46, 178, 120), (20, 250, 100), (62, 322, 118)])
    steam = "".join(path(f"M{x} 96q-16-20 0-38t0-38", stroke="#fff", width=10, extra="opacity='.75'") for x in (370, 420, 470))
    basket = path("M200 356H640L608 444H232z", "#b9793f") + path("M420 356H640L608 444H420z", "#9f6330") + rect(186, 338, 468, 34, "#d39a5c", 17) + "".join(path(f"M{250 + i * 68} 374l-6 68", stroke="#8a5226", width=5) for i in range(6))
    flash = path("M676 112L604 232h50l-24 92 92-130h-52z", "#f2542d")
    return rect(0, 0, 800, 500, "#ffb638") + dot(420, 250, 236, "#ffc65e") + speed + steam + at(420, 252, bun, 1.02) + basket + flash


def pino_demo():
    def pine(x, y, s, light, dark):
        return rect(x - 8 * s, y - 20 * s, 16 * s, 24 * s, "#7a5233") + "".join(path(f"M{x} {y - t * s}l{-w * s} {h * s}h{2 * w * s}z", light) + path(f"M{x} {y - t * s}v{h * s}h{w * s}z", dark) for t, w, h in [(130, 62, 114), (176, 50, 90), (216, 36, 70)])

    def log(x, y, colour, name):
        end = dot(x, y, 54, "#8a5a35") + dot(x, y, 46, "#f0cf9c") + dot(x, y, 33, "#e2b67c") + dot(x, y, 24, "#f0cf9c") + dot(x, y, 10, "#c98f55")
        return rect(x, y - 54, 330, 108, "#8a5a35", 50) + rect(x, y + 6, 330, 48, "#6f4527", 24) + end + rect(x + 92, y - 24, 184, 48, colour, 12) + words(x + 184, y + 10, name, 26, "#fff", "middle")

    trees = pine(70, 380, 1.5, "#4f9a5f", "#3b7f50") + pine(178, 356, 1.05, "#3f7d54", "#2f6545") + pine(734, 384, 1.6, "#4f9a5f", "#3b7f50") + pine(632, 350, 1.0, "#3f7d54", "#2f6545")
    return rect(0, 0, 800, 500, "#bfe6ea") + dot(640, 84, 40, "#fff3c4") + path("M0 350Q220 300 430 340T800 330V500H0z", "#8cc47e") + trees + path("M0 420Q300 380 800 420V500H0z", "#79b56c") + log(86, 412, "#2f6fe0", "info") + log(430, 412, "#c8372d", "error") + log(258, 316, "#a8620c", "warn")


def bots_and_hooks():
    def hook(x, body):
        return path(f"M{x} 92v44a30 30 0 1 0 30 30", stroke="#f6e3d6", width=15) + dot(x, 86, 17, "#f6e3d6") + path(f"M{x} 196V226", stroke="#5a2a20", width=6) + body

    def tag(x, colour, dark, icon, name):
        return shade(x - 98, 226, 196, 206, 24) + path(f"M{x - 98} 258a32 32 0 0 1 32-32h132a32 32 0 0 1 32 32v142a32 32 0 0 1-32 32h-132a32 32 0 0 1-32-32z", colour) + path(f"M{x - 98} 380H{x + 98}v20a32 32 0 0 1-32 32h-132a32 32 0 0 1-32-32z", dark) + dot(x, 248, 9, "#5a2a20") + icon + words(x, 416, name, 25, "#fff", "middle")

    paw = dot(146, 336, 25, "#fff") + "".join(dot(x, y, 11, "#fff") for x, y in [(112, 310), (132, 288), (160, 288), (180, 310)])
    parcel = path("M400 276l52 24v54l-52 24-52-24v-54z", "#ffd9a0") + path("M400 324l52-24v54l-52 24z", "#e0a860") + path("M348 300l52 24 52-24-52-24z", "#ffefd2") + path("M374 288l52 24v20", stroke="#c98f45", width=7)
    guard = path("M654 272l54 20v32q0 40-54 58-54-18-54-58v-32z", "#fff") + tick(654, 326, 22, "#4b3fb0", 11)
    return rect(0, 0, 800, 500, "#f08a68") + path("M0 0H800V300Q400 400 0 260z", "#f49a7b") + rect(0, 58, 800, 40, "#a8553c") + rect(0, 80, 800, 18, "#8c4330") + hook(146, tag(146, "#2f9e8f", "#227a6e", paw, "Husky")) + hook(400, tag(400, "#2f6fe0", "#2354b3", parcel, "Dependabot")) + hook(654, tag(654, "#6a5bd8", "#4b3fb0", guard, "Snyk"))


def git_practice():
    line = lambda d, c: path(d, stroke=c, width=20)
    stop = lambda x, y, c: dot(x, y, 24, c) + dot(x, y, 14, "#fff")
    out = rect(0, 0, 800, 500, "#e4e9ff") + "".join(rect(0, y, 800, 34, "#d8dffc") for y in (66, 233, 400))
    out += line("M190 250C260 250 230 104 312 104H470C556 104 530 250 610 250", "#e0567a") + line("M330 250C400 250 380 396 450 396H640", "#2f9e8f") + line("M44 250H756", "#3d57d6")
    out += "".join(stop(x, 250, "#3d57d6") for x in (96, 240, 480, 720)) + "".join(stop(x, 104, "#e0567a") for x in (330, 454)) + "".join(stop(x, 396, "#2f9e8f") for x in (486, 630))
    out += dot(614, 250, 36, "#3d57d6") + dot(614, 250, 25, "#ffd23f") + path("M614 240v20m-10-10h20", stroke=INK, width=5)

    def flag(x, y, name, colour, w):
        return rect(x, y, w, 46, colour, 23) + words(x + w / 2, y + 32, name, 24, "#fff", "middle")

    return out + flag(500, 80, "greet", "#e0567a", 104) + flag(670, 374, "farewell", "#2f9e8f", 122) + flag(56, 174, "main", "#3d57d6", 96)


# ---------- Things you install ----------
def script_valley():
    def tile(x, y, colour, body):
        return rect(x, y, 400, 250, colour) + at(x + 200, y + 125, body)

    sheet = lambda x, y, c="#fff": rect(x, y, 78, 102, c, 8) + "".join(rect(x + 13, y + 20 + i * 18, w, 7, "#c3cdd6", 3) for i, w in enumerate([52, 44, 52, 30]))
    pdf = at(-150, -72, sheet(0, 0), 1, -8) + at(-116, -12, sheet(0, 0), 1, 7) + path("M-14 0h48m-18-20 20 20-20 20", stroke="#fff", width=10) + rect(66, -62, 96, 124, "#0b1624", 10, "opacity='.2'") + rect(60, -72, 96, 124, "#fff", 10) + rect(60, 14, 96, 38, "#b3261e", 8) + words(108, 43, "PDF", 28, "#fff", "middle") + "".join(rect(76, -52 + i * 18, w, 8, "#c3cdd6", 4) for i, w in enumerate([64, 52, 60]))
    pictures = rect(-122, -84, 244, 176, "#fff", 12) + scenery(-110, -72, 106, 72, "#9fd8f5", "#ffd23f", "#7a93a8", "#5fa56b", "s1") + scenery(4, -72, 106, 72, "#ffc9a3", "#fff3c4", "#a3627f", "#6d4a7c", "s2") + scenery(-110, 8, 106, 72, "#28437a", "#fff", "#4a6aa8", "#1d3058", "s3") + scenery(4, 8, 106, 72, "#ffe08f", "#f2643d", "#c98f55", "#8a9a4a", "s4")
    audio = "".join(rect(-150 + i * 26, -h / 2, 15, h, "#fff", 7) for i, h in enumerate([30, 66, 112, 150, 96, 54, 120, 160, 104, 62, 90, 34]))
    book = path("M0-52C-40-82-100-82-140-66V72C-100 58-40 58 0 86z", "#fff") + path("M0-52C40-82 100-82 140-66V72C100 58 40 58 0 86z", "#e9edf2") + "".join(path(f"M-116 {-34 + i * 26}q46-10 92 12", stroke="#b9c6cf", width=7) for i in range(3)) + path("M46-14v30h20l28 24v-78L66-14z", "#c2542c") + path("M108-18q14 19 0 38M124-34q28 35 0 70", stroke="#c2542c", width=8)
    return tile(0, 0, "#e0567a", pdf) + tile(400, 0, "#2f9e8f", pictures) + tile(0, 250, "#5b4bb5", audio) + tile(400, 250, "#f2a73b", at(0, -4, book))


def screen_recorder():
    screen = shade(130, 52, 540, 336, 24, 14) + rect(130, 52, 540, 336, "#241a45", 24) + scenery(152, 74, 496, 292, "#ffb98f", "#fff3c4", "#8a6fb8", "#4d3f8f", "rec") + path("M340 388h120l22 58H318z", "#1a1233") + rect(270, 440, 260, 20, "#241a45", 10)
    frame = "".join(path(d, stroke="#fff", width=11) for d in ["M214 160V126H248", "M586 126H552M586 126V160", "M214 280V314H248", "M586 280V314H552"])
    live = shade(280, 180, 240, 80, 40, 7) + rect(280, 180, 240, 80, PAPER, 40) + dot(324, 220, 21, "#e5313f") + words(424, 233, "00:12", 38, INK, "middle")
    return rect(0, 0, 800, 500, "#a58af0") + dot(400, 240, 300, "#b59df5") + screen + frame + live


def image_resizer():
    big = shade(60, 60, 440, 330, 10, 12) + rect(60, 60, 440, 330, "#fff", 10) + scenery(74, 74, 412, 302, "#9fdcf5", "#ffd23f", "#7f98ad", "#4f9a5f", "big")
    handles = "".join(rect(x - 13, y - 13, 26, 26, "#fff", 6, "stroke='#0b4f4a' stroke-width='6'") for x in (60, 500) for y in (60, 390))
    small = shade(566, 268, 184, 138, 8, 9) + rect(566, 268, 184, 138, "#fff", 8) + scenery(574, 276, 168, 122, "#9fdcf5", "#ffd23f", "#7f98ad", "#4f9a5f", "small")
    arrow = path("M536 108C620 108 660 150 660 228m-24-22 24 26 24-26", stroke="#ffd23f", width=13)
    return rect(0, 0, 800, 500, "#17897f") + dot(660, 340, 210, "#219a8f") + big + handles + arrow + small + words(280, 446, "800 x 600", 30, "#fff", "middle") + words(658, 446, "400 x 300", 26, "#fff", "middle")


def gallery_bookmark_viewer():
    looks = [("#9fdcf5", "#ffd23f", "#7f98ad", "#4f9a5f"), ("#ffb98f", "#fff3c4", "#b0628a", "#6d4a8c"), ("#28437a", "#fff6d8", "#5577b8", "#1d3058")]
    window = shade(210, -30, 380, 560, 0, 14) + rect(210, -30, 380, 560, "#fff") + "".join(scenery(226, y, 348, 190, *looks[i], f"g{i}") for i, y in enumerate([-60, 146, 352]))
    bar = rect(604, 60, 16, 380, "#f0b79b", 8) + rect(604, 170, 16, 130, "#7a3a24", 8)
    folder = shade(48, 178, 176, 140, 18, 9) + path("M48 196a16 16 0 0 1 16-16h48l18 20h78a16 16 0 0 1 16 16v86a16 16 0 0 1-16 16H64a16 16 0 0 1-16-16z", "#f2a73b") + path("M48 226h176v76a16 16 0 0 1-16 16H64a16 16 0 0 1-16-16z", "#ffc65e") + path("M136 246l9 18 20 3-15 14 4 20-18-10-18 10 4-20-15-14 20-3z", "#fff")
    wheel = shade(660, 178, 92, 146, 46, 9) + rect(660, 178, 92, 146, "#fff", 46) + rect(698, 204, 16, 38, "#e0567a", 8) + path("M706 340v44m-18-18 18 20 18-20", stroke="#7a3a24", width=9)
    return rect(0, 0, 800, 500, "#ffd3bd") + window + bar + folder + wheel


def android_codelabs():
    def phone(x, y, back, body):
        return shade(x, y, 150, 268, 24, 10) + rect(x, y, 150, 268, "#1d2b33", 24) + rect(x + 9, y + 9, 132, 250, back, 16) + dot(x + 75, y + 20, 4, "#1d2b33") + at(x + 75, y + 134, body)

    dice = at(0, -14, rect(-42, -42, 84, 84, "#fff", 18) + "".join(dot(a, b, 8, "#c8372d") for a, b in [(-22, -22), (22, -22), (0, 0), (-22, 22), (22, 22)]), 1, -12) + rect(-38, 62, 76, 28, "#ffd23f", 14)
    cake = rect(-46, 8, 92, 48, "#e0567a", 8) + path("M-46 24q12 16 23 0t23 0 23 0 23 0V8h-92z", "#fff") + rect(-30, -28, 60, 38, "#ffc857", 6) + rect(-4, -62, 8, 34, "#fff") + path("M0-88q14 16 0 28-14-12 0-28z", "#ff8f3a")
    lemon = path("M-36-52h72l-10 116h-52z", "#fff", extra="opacity='.85'") + path("M-32-14h64l-7 78h-50z", "#ffd83d") + dot(34, -56, 25, "#ffe989") + dot(34, -56, 18, "#fff7c9") + path("M8-20L-8-92", stroke="#2f9e62", width=8)
    tip = rect(-46, -72, 92, 44, "#fff", 10) + words(0, -40, "15%", 29, "#1f6f4a", "middle") + "".join(rect(-46 + i % 3 * 33, -14 + i // 3 * 33, 26, 26, "#fff" if i != 8 else "#ffd23f", 7) for i in range(9))
    card = rect(-48, -60, 96, 126, "#fff", 8) + path("M0 34C-46 4-34-34-10-30-3-29 0-22 0-18 0-22 3-29 10-30 34-34 46 4 0 34z", "#e0567a")
    quote = scenery(-52, -84, 104, 88, "#ffb98f", "#fff3c4", "#b0628a", "#6d4a8c", "aff") + "".join(rect(-w / 2, 24 + i * 18, w, 9, "#fff", 4) for i, w in enumerate([92, 74, 50]))
    out = rect(0, 0, 800, 500, "#8fd6ae") + dot(400, 250, 300, "#a3e0be")
    for x, y, back, body in [(20, 150, "#c8372d", dice), (146, 60, "#8a5be0", cake), (274, 150, "#7fcf8a", lemon), (400, 60, "#2f9e8f", tip), (528, 150, "#f7a8b0", card), (640, 60, "#3d57a6", quote)]:
        out += phone(x, y, back, body)
    return out


DRAWINGS = {
    make.__name__.replace("_", "-"): make
    for make in (
        databases, hono_practice, redis_learning, web_scrapers, opentelemetry_demo, n8n_workflows, bullmq_demo,
        webhook_demo, next_js_oauth, github_actions_reference, vitest_testing, bun_playground, pino_demo,
        bots_and_hooks, git_practice, script_valley, screen_recorder, image_resizer, gallery_bookmark_viewer, android_codelabs,
    )
}


def drawing_html(slug: str) -> str:
    font = "<link rel='stylesheet' href='https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800&display=block'>"
    return font + f"<svg viewBox='0 0 800 500' width='800' height='500' style='display:block;font-family:Outfit,Inter,\"Segoe UI\",sans-serif'>{DRAWINGS[slug]()}</svg>"
