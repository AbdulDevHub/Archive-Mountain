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


# ---------- Course projects ----------
def inventory_server():
    def server(y, colour, dark, icon):
        return shade(352, y, 178, 100, 18, 8) + rect(352, y, 178, 100, colour, 18) + rect(352, y + 66, 178, 34, dark, 14) + icon + "".join(dot(472 + i * 20, y + 34, 6, c) for i, c in enumerate(["#fff", "#8ff0b0"]))

    def box(x, y, s=1):
        return at(x, y, rect(0, 0, 62, 56, "#ffc857", 6) + rect(31, 0, 31, 56, "#eba92f", 6) + rect(25, 0, 12, 24, "#fff3d6"), s)

    lines = "".join(path(d, stroke="#fff", width=10) for d in ["M214 250C290 250 270 94 352 94", "M214 250H352", "M214 250C290 250 270 406 352 406", "M530 94C590 94 580 250 620 250", "M530 250H620", "M530 406C590 406 580 250 620 250"])
    cart = path("M376 72h12l10 34h34l8-24h-46", stroke="#fff", width=7) + dot(404, 118, 5, "#fff") + dot(426, 118, 5, "#fff")
    tag = path("M384 222h28l24 24-28 28-24-24z", "#fff") + dot(396, 234, 5, "#7c4fd0")
    key = dot(394, 398, 14, "none", "stroke='#fff' stroke-width='8'") + path("M408 398h32v12m-12-12v9", stroke="#fff", width=8)
    store = shade(624, 142, 142, 226, 26, 9) + rect(624, 142, 142, 226, "#ffe9c2", 26) + "".join(f"<ellipse cx='695' cy='{y}' rx='71' ry='24' fill='{c}'/>" for y, c in [(368, "#f3cf92"), (292, "#f3cf92"), (218, "#f3cf92"), (144, "#fff7e6")])
    split = dot(196, 250, 62, "#ffd23f") + path("M170 250h22m0 0 26-26m-26 26 26 26", stroke=INK, width=10)
    return rect(0, 0, 800, 500, "#2f6fe0") + dot(440, 250, 270, "#4380ea") + lines + box(36, 122) + box(20, 222) + box(36, 322) + server(44, "#e0567a", "#bd3f61", cart) + server(200, "#7c4fd0", "#6239b0", tag) + server(356, "#2f9e8f", "#227a6e", key) + split + store


def todoist():
    board = shade(210, 58, 330, 410, 26, 12) + rect(210, 58, 330, 410, "#b9793f", 26) + rect(232, 88, 286, 358, PAPER, 10) + rect(310, 36, 130, 56, "#46536b", 14) + rect(350, 22, 50, 34, "#46536b", 16)
    for i, (colour, w, done) in enumerate([("#2f9e62", 150, True), ("#2f9e62", 118, True), ("#f2a73b", 140, False), ("#e0567a", 100, False)]):
        y = 124 + i * 78
        board += rect(256, y, 46, 46, colour if done else "#fff", 12, f"stroke='{colour}' stroke-width='6'") + (tick(278, y + 23, 12, width=8) if done else "") + rect(324, y + 16, w, 15, "#b9c6cf" if done else "#6d7f8e", 7)
    bell = at(130, 236, path("M0-78C40-78 54-46 54-8 54 26 62 36 76 50H-76C-62 36-54 26-54-8-54-46-40-78 0-78z", "#ffd23f") + path("M0-78C40-78 54-46 54-8 54 26 62 36 76 50H0z", "#f0b429") + dot(0, 64, 17, "#c98512") + dot(0, -82, 11, "#c98512"), 0.92, -12) + path("M36 160q-18 26-12 60M58 122q-8 6-14 14", stroke="#fff", width=9)
    graph = "".join(rect(590 + i * 46, 400 - h, 34, h, c, 8) for i, (h, c) in enumerate([(90, "#5fd3c4"), (160, "#ffd23f"), (124, "#ff9d7a"), (226, "#fff")])) + rect(578, 400, 194, 12, "#fff", 6)
    return rect(0, 0, 800, 500, "#e2574c") + dot(390, 250, 270, "#ea6a5f") + board + bell + graph


# ---------- Labs ----------
def artificial_intelligence():
    slide = shade(34, 96, 212, 262, 20) + rect(34, 96, 212, 262, "#24407c", 20)
    for x, y, w, h, c in [(0, 0, 2, 2, "#ff7d6e"), (2, 0, 1, 1, "#ffd23f"), (3, 0, 1, 2, "#5cb8f0"), (2, 1, 1, 1, "#ffd23f"), (0, 2, 1, 2, "#5cb8f0"), (1, 2, 2, 1, "#57c98a"), (1, 3, 2, 1, "#57c98a"), (3, 2, 1, 2, "#5cb8f0"), (0, 4, 1, 1, "#ffd23f"), (3, 4, 1, 1, "#ffd23f")]:
        slide += rect(44 + x * 48, 106 + y * 48.4, w * 48 - 5, h * 48.4 - 5, c, 9)
    four = shade(270, 120, 270, 236, 24) + rect(270, 120, 270, 236, "#2f7bf0", 24) + rect(254, 356, 302, 22, "#1d56b8", 11)
    picks = {(0, 4): "r", (1, 4): "y", (2, 4): "r", (3, 4): "y", (4, 4): "y", (1, 3): "r", (2, 3): "y", (3, 3): "r", (2, 2): "r", (3, 2): "y", (4, 3): "y"}
    for x in range(5):
        for y in range(5):
            four += dot(303 + x * 51, 149 + y * 44.5, 18, {"r": "#ff5d5d", "y": "#ffd23f"}.get(picks.get((x, y)), "#173a80"))
    drop = dot(303 + 3 * 51, 78, 20, "#ff5d5d") + path("M456 34V16M436 40V24M476 40V24", stroke="#9fc4ff", width=6)
    sea = shade(564, 122, 206, 206, 18) + rect(564, 122, 206, 206, "#39c0d0", 18) + "".join(rect(564 + i * 41.2, 122, 3, 206, "#7edbe5") + rect(564, 122 + i * 41.2, 206, 3, "#7edbe5") for i in range(1, 5))
    sea += rect(571, 170, 116, 28, "#46536b", 14) + rect(695, 211, 28, 110, "#46536b", 14) + "".join(dot(x, y, 9, "#ff5d5d") for x, y in [(586, 184), (709, 266)]) + "".join(dot(x, y, 8, "#fff") for x, y in [(750, 143), (626, 266), (585, 307)])
    return rect(0, 0, 800, 500, "#16295a") + dot(405, 250, 290, "#1d3570") + slide + four + drop + sea


def machine_learning():
    chart = shade(236, 60, 328, 380, 24, 12) + rect(236, 60, 328, 380, PAPER, 24) + path("M274 98V398H530", stroke="#8a97a8", width=6)
    for i in range(26):
        x = 292 + i * 9
        t = i / 25
        y = 372 - 236 * (1 - (2 * t - 1.05) ** 2) + sin(i * 2.7) * 19
        chart += dot(x, round(y, 1), 7, "#3f8fe8")
    curve = " ".join(f"{292 + 225 * i / 30:.1f} {372 - 236 * (1 - (2 * i / 30 - 1.05) ** 2):.1f}" for i in range(31))
    chart += path("M" + curve, stroke="#f2542d", width=9)

    tree = path("M120 130 70 238M120 130 172 238M70 238 38 346M70 238 104 346", stroke="#fff", width=8)
    tree += rect(76, 96, 88, 62, "#ffd23f", 16) + words(120, 138, "?", 38, INK, "middle") + rect(34, 212, 72, 52, "#ffd23f", 14) + words(70, 249, "?", 30, INK, "middle")
    tree += "".join(dot(x, y, 27, c) for x, y, c in [(174, 246, "#57c98a"), (38, 354, "#57c98a"), (106, 354, "#ff7d6e")])
    groups = ""
    for x, y, c, d in [(650, 142, "#ff9fc0", "#e0447a"), (716, 262, "#a9e8c4", "#1f8a55"), (640, 364, "#ffe08a", "#c47a00")]:
        groups += dot(x, y, 62, c) + "".join(dot(round(x + r * cos(a), 1), round(y + r * sin(a), 1), 8, d) for a, r in [(0, 0), (0.4, 34), (1.6, 28), (2.7, 38), (3.9, 30), (5.2, 36)])
    return rect(0, 0, 800, 500, "#12897f") + dot(400, 250, 280, "#1b988d") + chart + tree + groups


def turing_machines():
    tape = rect(-20, 316, 840, 104, "#fff3d6") + rect(-20, 402, 840, 18, "#ead2a2")
    for i, c in enumerate(["", "1", "0", "1", "1", "", ""]):
        x = 36 + i * 104
        tape += rect(x, 330, 92, 66, "#ffd23f" if i == 3 else "#fffdf8", 12) + words(x + 46, 379, c, 46, INK, "middle")
    machine = shade(214, 66, 340, 188, 30, 12) + rect(214, 66, 340, 188, "#6a4bbd", 30) + rect(214, 196, 340, 58, "#4f35a0", 26) + path("M354 254h60l-30 48z", "#4f35a0") + rect(246, 38, 38, 30, "#4f35a0", 6) + rect(484, 38, 38, 30, "#4f35a0", 6)
    for x, c, name in [(274, "#8d74d6", "start"), (384, "#ffd23f", "carry"), (494, "#8d74d6", "halt")]:
        machine += (dot(x, 130, 46, "#ffe99a", "opacity='.35'") if name == "carry" else "") + dot(x, 130, 34, c) + words(x, 233, name, 25, "#fff", "middle")
    arrow = path("M176 200H92m24-24-24 24 24 24", stroke="#fff", width=12)
    reels = "".join(dot(x, 368, 86, "#c2542c") + dot(x, 368, 62, "#e07a4f") + dot(x, 368, 18, "#fff3d6") for x in (-10, 810))
    return rect(0, 0, 800, 500, "#f58a5c") + dot(384, 200, 250, "#f79b72") + tape + reels + machine + arrow


def computer_architecture():
    traces = ""
    for i, y in enumerate([154, 202, 250, 298, 346]):
        out = (i - 2) * 52
        for side in (-1, 1):
            traces += path(f"M{400 + side * 130} {y}H{400 + side * 190}L{400 + side * 236} {250 + out * 1.6:.0f}H{400 + side * 330}", stroke="#8fe3a4", width=8) + dot(400 + side * 336, round(250 + out * 1.6), 14, "#ffd23f") + dot(400 + side * 336, round(250 + out * 1.6), 6, "#0f5c43")
    for x in [304, 352, 400, 448, 496]:
        traces += path(f"M{x} 120V44M{x} 380V456", stroke="#8fe3a4", width=8) + dot(x, 40, 11, "#ffd23f") + dot(x, 460, 11, "#ffd23f")
    pins = "".join(rect(x, y - 9, 30, 18, "#dfe6ee", 4) for x in (254, 516) for y in (154, 202, 250, 298, 346)) + "".join(rect(x - 9, y, 18, 30, "#dfe6ee", 4) for y in (104, 366) for x in (304, 352, 400, 448, 496))
    chip = shade(270, 120, 260, 260, 26, 12) + rect(270, 120, 260, 260, "#20313f", 26) + rect(292, 142, 216, 216, "#2d4454", 16)
    # A stack: every recursive call sits on the one before it
    for i, (c, n) in enumerate([("#ff7d6e", "n = 0"), ("#ffb52e", "n = 1"), ("#5fd3c4", "n = 2"), ("#7cc4ff", "n = 3")]):
        chip += rect(312, 158 + i * 47, 176, 40, c, 9) + words(400, 187 + i * 47, n, 26, INK, "middle")
    return rect(0, 0, 800, 500, "#0f5c43") + rect(24, 24, 752, 452, "#14704f", 30) + traces + pins + chip


def software_design():
    links = path("M400 118 256 240M400 118 556 240M256 240 166 374M256 240 346 374", stroke="#fff", width=11)

    def node(x, y, text, fill, dark, r=56):
        return dot(x + 4, y + 9, r, "#0b1624", "opacity='.18'") + dot(x, y, r, dark) + dot(x, y - 5, r, fill) + words(x, y + 14, text, 54, "#fff" if fill != "#fffdf8" else INK, "middle", 800)

    tree = node(400, 118, "×", "#f2542d", "#c43c1a", 64) + node(256, 240, "+", "#f2542d", "#c43c1a", 60) + node(556, 240, "2", PAPER, "#d9cfee") + node(166, 374, "3", PAPER, "#d9cfee") + node(346, 374, "4", PAPER, "#d9cfee")
    answer = shade(486, 338, 230, 104, 28, 9) + rect(486, 338, 230, 104, "#ffd23f", 28) + words(601, 412, "= 14", 62, INK, "middle", 800)
    return rect(0, 0, 800, 500, "#7b4fd6") + dot(400, 250, 280, "#8a61df") + links + tree + answer


def introduction_to_computer_science():
    ground = path("M0 356Q200 326 400 344T800 336V500H0z", "#8a5a35") + path("M0 356Q200 326 400 344T800 336V366Q600 372 400 372T0 384z", "#6fb35a")
    trunk = path("M400 356V250M400 262 262 176M400 262 538 176M262 176 196 92M262 176 326 84M538 176 474 84M538 176 604 92", stroke="#7a5233", width=20)
    crown = "".join(dot(x, y, r, c) for x, y, r, c in [(196, 104, 78, "#5fa552"), (604, 104, 78, "#5fa552"), (330, 90, 88, "#6fb35a"), (470, 90, 88, "#6fb35a"), (400, 150, 96, "#79bd63"), (262, 180, 74, "#6fb35a"), (538, 180, 74, "#6fb35a")])

    def fruit(x, y, n, c="#e0445f"):
        return dot(x, y, 34, c) + words(x, y + 12, n, 34, "#fff", "middle")

    fruits = fruit(400, 246, "8", "#c22f4a") + fruit(262, 170, "4") + fruit(538, 170, "12") + fruit(196, 80, "2") + fruit(326, 72, "6") + fruit(474, 72, "10") + fruit(604, 80, "14")
    chain = ""
    for i, n in enumerate(["3", "5", "7", "9"]):
        x = 116 + i * 152
        chain += rect(x, 402, 104, 66, "#ffd9a0", 12) + rect(x + 68, 402, 36, 66, "#f2a73b", 12) + words(x + 34, 448, n, 36, INK, "middle") + (path(f"M{x + 88} 435h54m-13-12 13 12-13 12", stroke="#fff", width=8) if i < 3 else "")
    return rect(0, 0, 800, 500, "#a9dff2") + dot(700, 260, 40, "#fff3c4") + ground + crown + trunk + fruits + chain


def first_python_programs():
    bars = "".join(rect(40 + i * 76, 372 - h, 56, h, c, 10) for i, (h, c) in enumerate([(90, "#ff9d7a"), (150, "#ffb52e"), (118, "#ff7d6e")])) + "".join(rect(560 + i * 76, 372 - h, 56, h, c, 10) for i, (h, c) in enumerate([(178, "#ff7d6e"), (264, "#ffb52e"), (206, "#ff9d7a")]))
    pear = "M0-168C46-168 62-118 78-70 96-22 126 10 126 62 126 124 70 164 0 164S-126 124-126 62C-126 10-96-22-78-70-62-118-46-168 0-168z"
    fruit = at(404, 204, path(pear, "#2f6b3c"), 1.02) + at(400, 200, path(pear, "#3f8a4c") + at(0, 4, path(pear, "#cfe36a"), 0.9) + at(0, 8, path(pear, "#f3efa0"), 0.76) + dot(0, 62, 58, "#8a5230") + dot(-8, 54, 46, "#a5683f") + dot(-22, 38, 13, "#c98a5c"))
    word = ""
    for i, c in enumerate("AVO_ADO"):
        x = 176 + i * 66
        word += rect(x, 402, 56, 66, PAPER if c != "_" else "#ffd23f", 12) + words(x + 28, 450, c if c != "_" else "?", 40, INK, "middle")
    return rect(0, 0, 800, 500, "#f7d9ea") + dot(400, 210, 230, "#fbe6f1") + rect(28, 372, 744, 10, "#c77ba3", 5) + bars + fruit + word


# ---------- AI ----------
def rag_demo():
    def sheet(x, y, turn, body="", fill="#fff", ink="#c9d6cf"):
        return at(x, y, rect(-84, -112, 180, 236, "#0b1624", 14, "opacity='.14'") + rect(-90, -120, 180, 236, fill, 14) + (body or "".join(rect(-66, -88 + i * 28, w, 12, ink, 6) for i, w in enumerate([130, 108, 124, 90, 130, 112, 70]))), 1, turn)

    leaf = path("M0 40C-62 20-62-50 0-92 62-50 62 20 0 40z", "#3cb974") + path("M0 40C62 20 62-50 0-92z", "#2f9e62") + path("M0 66V-50M0 6 26-18M0 22-26-2", stroke="#e6ffef", width=7)
    found = sheet(400, 268, 0, at(0, -10, leaf, 0.86) + rect(-62, 66, 124, 12, "#d9a520", 6) + rect(-44, 88, 88, 12, "#d9a520", 6), "#ffe08a")
    others = sheet(130, 320, -14) + sheet(236, 292, -7) + sheet(670, 320, 14) + sheet(564, 292, 7)
    glass = path("M494 366L574 446", stroke="#1b2a3a", width=26) + f"<circle cx='412' cy='262' r='122' fill='#fff' fill-opacity='.16' stroke='{INK}' stroke-width='20'/>"
    ask = shade(204, 28, 392, 72, 36, 7) + rect(204, 28, 392, 72, "#2f6fe0", 36) + path("M480 92l44 34-6-38z", "#2f6fe0") + words(400, 74, "How do plants make food?", 28, "#fff", "middle")
    return rect(0, 0, 800, 500, "#1f8a68") + dot(400, 290, 260, "#2b9b78") + others + found + glass + ask


def my_mcp_server():
    cloud = dot(66, -46, 38, "#ffd23f") + path("M-70 40a40 40 0 0 1 4-80 58 58 0 0 1 108-10 45 45 0 0 1 6 90z", "#fff")
    parcel = path("M0-74l78 36v78L0 76l-78-36v-78z", "#ffc77d") + path("M0-2l78-36v78L0 76z", "#dd9a4c") + path("M-78-38L0-2l78-36L0-74z", "#ffe3b8") + path("M-39-56 39-20V10", stroke="#c2803a", width=11)
    pin = path("M0 46C-34 6-42-10-42-28a42 42 0 0 1 84 0C42-10 34 6 0 46z", "#2f6fe0") + dot(0, -28, 16, "#fff")
    box = shade(190, 288, 420, 172, 22, 12) + rect(190, 288, 420, 172, "#e0445f", 22) + rect(190, 396, 420, 64, "#bd2f49", 20) + rect(174, 268, 452, 52, "#f0607a", 16) + rect(352, 298, 96, 54, "#ffd23f", 12) + rect(384, 314, 32, 22, "#a8620c", 6)
    lid = path("M196 268 148 176", stroke="#bd2f49", width=22) + path("M604 268 652 176", stroke="#bd2f49", width=22)
    sparks = "".join(path(f"M{x} {y - 18}v36m-18-18h36", stroke="#fff", width=8) for x, y in [(96, 96), (712, 104), (92, 372), (716, 380)])
    return rect(0, 0, 800, 500, "#4a55c8") + dot(400, 250, 270, "#5a66d8") + sparks + lid + at(298, 174, cloud, 1.08) + at(502, 194, parcel, 1.08) + at(502, 76, pin, 0.9) + box


def vercel_ai_chat():
    ask = shade(250, 40, 494, 88, 40, 8) + rect(250, 40, 494, 88, "#fff", 40) + path("M690 112l44 40-2-56z", "#fff") + words(497, 96, "Weather in Toronto?", 38, "#1f4fa8", "middle")
    card = shade(70, 172, 500, 222, 36, 10) + rect(70, 172, 500, 222, "#143a7d", 36) + path("M116 372l-40 50 86-34z", "#143a7d")
    card += dot(236, 244, 40, "#ffd23f") + path("M126 340a42 42 0 0 1 4-84 60 60 0 0 1 112-8 46 46 0 0 1 6 92z", "#fff") + words(326, 300, "18°", 112, "#fff", "start", 800)
    card += path("M340 330q-22 28 0 42 22-14 0-42z", "#7cc4ff") + words(370, 366, "72% humid", 30, "#bfe0ff", weight=600)
    typing = shade(604, 316, 150, 78, 39, 7) + rect(604, 316, 150, 78, "#ffd23f", 39) + "".join(dot(644 + i * 36, 355, 11, INK, f"opacity='{o}'") for i, o in enumerate([1, 0.65, 0.35]))
    return rect(0, 0, 800, 500, "#3d9be9") + path("M0 420Q200 370 420 420T800 400V500H0z", "#58adf0") + ask + card + typing


def langchain_practice():
    def link(x, y, colour):
        return rect(x, y, 116, 62, "none", 31, f"stroke='{colour}' stroke-width='18'")

    chain = link(286, 224, "#ffd23f") + link(400, 224, "#f0a92e") + path("M385 224h-32", stroke="#ffd23f", width=18)
    tag = shade(52, 120, 244, 244, 122, 10) + dot(174, 242, 122, "#e0567a") + dot(174, 242, 100, "#ee7192") + dot(174, 148, 13, "#8f2546")
    tag += dot(174, 232, 31, "#fff") + "".join(dot(x, y, 14, "#fff") for x, y in [(132, 202), (156, 176), (192, 176), (216, 202)]) + words(174, 312, "Name?", 38, "#fff", "middle")
    video = shade(502, 132, 260, 196, 26, 10) + rect(502, 132, 260, 196, "#fff", 26) + rect(518, 148, 228, 134, "#e5313f", 16) + path("M610 182v66l58-33z", "#fff") + rect(518, 298, 228, 10, "#dbe3ea", 5) + rect(518, 298, 96, 10, "#e5313f", 5) + dot(614, 303, 11, "#e5313f")
    ask = rect(548, 354, 214, 70, PAPER, 35) + path("M700 362l32-32 6 40z", PAPER) + words(655, 401, "What is it about?", 24, INK, "middle")
    return rect(0, 0, 800, 500, "#17766f") + dot(400, 250, 280, "#208880") + chain + tag + video + ask


def cli_chat():
    out = rect(0, 0, 800, 500, "#f2b63c") + dot(400, 250, 290, "#f6c55f")
    out += shade(110, 50, 580, 386, 28, 14) + rect(110, 50, 580, 386, "#1c2433", 28) + path("M110 108V78a28 28 0 0 1 28-28h524a28 28 0 0 1 28 28v30z", "#34415a") + "".join(dot(146 + i * 30, 79, 9, c) for i, c in enumerate(["#ff7d6e", "#ffd23f", "#57c98a"]))
    out += rect(400, 134, 256, 64, "#3f8fe8", 16) + words(528, 177, "Hello there", 32, "#fff", "middle")
    out += rect(144, 222, 316, 64, "#57c98a", 16) + words(302, 265, "How can I help?", 32, INK, "middle")
    return out + path("M150 330l32 28-32 28", stroke="#ffd23f", width=13) + rect(206, 334, 28, 50, "#fff", 4) + rect(256, 352, 190, 14, "#4a5a78", 7) + rect(466, 352, 90, 14, "#4a5a78", 7)


# ---------- Automation ----------
def github_valley():
    hills = path("M-40 330L150 90 330 330z", "#8fa3b5") + path("M150 90l-45 57 30-6 18 24 20-26 22 10z", "#fff") + path("M470 330L650 70 850 330z", "#7d92a6") + path("M650 70l-46 66 30-8 20 26 20-28 26 8z", "#fff") + path("M0 300Q200 250 400 290T800 280V500H0z", "#6fb35a") + path("M0 400Q300 360 800 400V500H0z", "#5fa552")
    sun = dot(400, 116, 50, "#ffd23f") + "".join(path(f"M{400 + 66 * cos(a):.1f} {116 + 66 * sin(a):.1f}L{400 + 84 * cos(a):.1f} {116 + 84 * sin(a):.1f}", stroke="#ffd23f", width=9) for a in [i * pi / 4 for i in range(8)])
    crates = ""
    for x in (40, 290, 540):
        crates += shade(x, 226, 220, 210, 16, 10) + rect(x, 226, 220, 210, "#c98f55", 16) + rect(x, 226, 220, 30, "#a8713c", 12) + rect(x, 406, 220, 30, "#a8713c", 12)
        for i, (name, c, ink) in enumerate([("Bug", "#d93f0b", "#fff"), ("Feature", "#a2eeef", INK), ("Done", "#0e7a0d", "#fff")]):
            y = 266 + i * 46
            crates += path(f"M{x + 26} {y + 19}l22-19h132a10 10 0 0 1 10 10v18a10 10 0 0 1-10 10H{x + 48}z", c) + dot(x + 50, y + 19, 5, "#fff" if ink == "#fff" else INK) + words(x + 122, y + 28, name, 25, ink, "middle")
    return rect(0, 0, 800, 500, "#bfe6f5") + hills + sun + crates


def tampermonkey_valley():
    out = rect(0, 0, 800, 500, "#f2643d") + dot(400, 250, 290, "#f57a57")
    out += shade(130, 60, 540, 380, 26, 14) + rect(130, 60, 540, 380, PAPER, 26) + path("M130 118V86a26 26 0 0 1 26-26h488a26 26 0 0 1 26 26v32z", "#33415c") + "".join(dot(164 + i * 28, 89, 8, c) for i, c in enumerate(["#ff8a80", "#ffd479", "#8fe3a4"])) + rect(262, 76, 370, 26, "#56668a", 13)
    out += rect(280, 212, 240, 124, "#2f9e62", 62) + dot(458, 274, 48, "#fff") + tick(342, 276, 22, width=13)

    def patch(x, y, colour, icon):
        return dot(x + 3, y + 7, 46, "#0b1624", "opacity='.16'") + dot(x, y, 46, colour) + at(x, y, icon)

    line = lambda d, w=8: path(d, stroke="#fff", width=w)
    moon = path("M8-26A27 27 0 1 0 26 12 22 22 0 0 1 8-26z", "#fff")
    full = line("M-22-8V-22H-8M22-8V-22H8M-22 8V22H-8M22 8V22H8")
    sideways = line("M-24 0H24M12-12 24 0 12 12M-12-12-24 0-12 12")
    stretch = rect(-15, -20, 30, 40, "none", 5, "stroke='#fff' stroke-width='7'") + line("M-28-8v16M28-8v16", 7)
    hide = rect(-7, -25, 14, 50, "#fff", 7) + line("M-24 22 24-22", 7)
    play = path("M-13-20v40l34-20z", "#fff")
    stop = line("M0-24V8m-12-10L0 10 12-2M-20 24h40")
    return out + patch(154, 190, "#4b3fb0", moon) + patch(154, 326, "#2f6fe0", full) + patch(646, 190, "#e0445f", play) + patch(646, 326, "#8a5be0", sideways) + patch(276, 412, "#c47a00", stop) + patch(400, 412, "#12897f", hide) + patch(524, 412, "#46536b", stretch)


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
        inventory_server, todoist, artificial_intelligence, machine_learning, turing_machines,
        computer_architecture, software_design, introduction_to_computer_science, first_python_programs, rag_demo,
        my_mcp_server, vercel_ai_chat, langchain_practice, cli_chat, github_valley,
        tampermonkey_valley,
        databases, hono_practice, redis_learning, web_scrapers, opentelemetry_demo, n8n_workflows, bullmq_demo,
        webhook_demo, next_js_oauth, github_actions_reference, vitest_testing, bun_playground, pino_demo,
        bots_and_hooks, git_practice, script_valley, screen_recorder, image_resizer, gallery_bookmark_viewer, android_codelabs,
    )
}


def drawing_html(slug: str) -> str:
    font = "<link rel='stylesheet' href='https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800&display=block'>"
    return font + f"<svg viewBox='0 0 800 500' width='800' height='500' style='display:block;font-family:Outfit,Inter,\"Segoe UI\",sans-serif'>{DRAWINGS[slug]()}</svg>"
