# /// script
# requires-python = ">=3.10"
# dependencies = ["pygame-ce>=2.5", "numpy"]
# ///
"""Map Plotting Search: who calls whom across Toronto, as a map you can search.

    uv run app.py

Click a person, a month or a neighbourhood to narrow the calls down, and drag the two handles to pick
how long the calls lasted. Esc clears everything.
"""

import argparse
import os
import sys
from collections import Counter
from dataclasses import replace
from datetime import datetime
from pathlib import Path

os.environ.setdefault("PYGAME_HIDE_SUPPORT_PROMPT", "1")
import numpy as np
import pygame

from city import find, load_city
from phone import Search, bill, load_calls, money

WIDTH, HEIGHT = 1280, 800
MAP = pygame.Rect(0, 0, 920, HEIGHT)
PANEL = pygame.Rect(920, 0, 360, HEIGHT)
EDGE = 24  # space between the panel's edge and what is in it

LAKE, LAND, STREET = (9, 22, 38), (22, 46, 68), (43, 76, 102)
PANEL_BACK, RAISED, CHOSEN = (15, 33, 52), (28, 56, 80), (255, 190, 92)
INK, SOFT, DARK = (240, 246, 250), (163, 187, 204), (20, 26, 34)
CALLER, RECEIVER = np.array([255, 166, 64], float), np.array([70, 205, 232], float)
LONGEST = 60  # the last stop on the length slider means "or more"


class Projection:
    """Longitude and latitude to pixels. Over one city, squeezing east-west by cos(latitude) is enough."""

    def __init__(self, city, room: pygame.Rect):
        boxes = np.array([area.box for area in city.values()])
        self.left, self.low = boxes[:, 0].min(), boxes[:, 1].min()
        right, high = boxes[:, 2].max(), boxes[:, 3].max()
        self.squeeze = np.cos(np.radians((self.low + high) / 2))
        wide, tall = (right - self.left) * self.squeeze, high - self.low
        self.scale = min(room.width / wide, room.height / tall)
        self.x = room.x + (room.width - wide * self.scale) / 2
        self.y = room.y + (room.height + tall * self.scale) / 2

    def to_screen(self, place):
        return self.x + (place[0] - self.left) * self.squeeze * self.scale, self.y - (place[1] - self.low) * self.scale

    def to_place(self, pixel):
        return (pixel[0] - self.x) / self.scale / self.squeeze + self.left, (self.y - pixel[1]) / self.scale + self.low


def curve(start, end, steps):
    """Points along a gentle arc between two pixels, always bending to the same side of its direction."""
    a, b = np.array(start, float), np.array(end, float)
    side = np.array([b[1] - a[1], a[0] - b[0]]) * 0.18
    t = np.linspace(0, 1, steps)[:, None]
    return (1 - t) ** 2 * a + 2 * t * (1 - t) * ((a + b) / 2 + side) + t**2 * b, t


class Glow:
    """Adds light along lines, so places where many calls pass become brighter instead of a tangle.

    Where each line falls is worked out once. After that, a search only adds up the lines it found.
    """

    def __init__(self, lines, size):
        self.size = width, height = size
        self.parts = []
        for start, end in lines:
            points, t = curve(start, end, int(np.hypot(end[0] - start[0], end[1] - start[1]) * 1.4) + 12)
            whole = np.floor(points).astype(int)
            part = points - whole
            cells, colours = [], []
            # Each point shares its light between the four pixels around it, which keeps the lines smooth
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
                share = np.abs(1 - dx - part[:, 0]) * np.abs(1 - dy - part[:, 1])
                x, y = whole[:, 0] + dx, whole[:, 1] + dy
                seen = (x >= 0) & (x < width) & (y >= 0) & (y < height)
                cells.append((x * height + y)[seen])
                colours.append(((CALLER * (1 - t) + RECEIVER * t) * share[:, None])[seen])
            self.parts.append((np.concatenate(cells), np.concatenate(colours)))

    def draw(self, chosen) -> np.ndarray:
        cells = np.concatenate([self.parts[i][0] for i in chosen])
        colours = np.concatenate([self.parts[i][1] for i in chosen])
        light = np.stack([np.bincount(cells, colours[:, c], self.size[0] * self.size[1]) for c in range(3)], axis=1)
        strength = max(0.3, min(1.3, 12 / len(chosen) ** 0.55))
        brightest = light.max(axis=1, keepdims=True)
        lit = brightest[:, 0] > 0
        light, brightest = light[lit], brightest[lit]
        # Dimming by the strongest colour keeps orange orange. Only the busiest places turn towards white
        level = 1 - np.exp(-brightest * strength / 255)
        white = np.clip(brightest * strength / 255 / 9 - 0.25, 0, 0.75)
        picture = np.zeros((self.size[0] * self.size[1], 3), np.uint8)
        picture[lit] = 255 * level * (light / brightest * (1 - white) + white)
        return picture.reshape(*self.size, 3)


class App:
    def __init__(self):
        self.city = load_city()
        self.people, self.calls = load_calls()
        self.months = sorted({call.month for call in self.calls})
        self.search = Search()
        self.hover = None  # the neighbourhood under the mouse
        self.held = None  # the slider handle being dragged
        self.clock = 0.0
        fonts = Path(__file__).parent / "fonts"
        self.fonts = {
            name: pygame.font.Font(fonts / f"Barlow-{weight}.ttf", size)
            for name, weight, size in [("text", "Medium", 17), ("strong", "Bold", 17), ("small", "Medium", 15), ("big", "Bold", 40), ("title", "Bold", 28)]
        }
        self.projection = Projection(self.city, pygame.Rect(24, 96, MAP.width - 48, 620))
        self.shapes = {name: [[self.projection.to_screen(p) for p in ring] for ring in area.rings] for name, area in self.city.items()}
        self.ends = [(self.projection.to_screen(c.origin), self.projection.to_screen(c.target)) for c in self.calls]
        self.glow = Glow(self.ends, MAP.size)
        self.land = self.draw_land()
        self.lay_out()
        self.refresh()

    # Searching

    def refresh(self):
        chosen = [i for i, call in enumerate(self.calls) if self.search.matches(call)]
        self.found = [self.calls[i] for i in chosen]
        self.lines = [self.ends[i] for i in chosen]
        self.per_person = Counter(n for call in replace(self.search, person=None).run(self.calls) for n in (call.caller, call.receiver))
        self.per_area = Counter(n for call in replace(self.search, area=None).run(self.calls) for n in {call.origin_area, call.target_area})
        self.map = self.draw_map(chosen)

    def change(self, **changes):
        self.search = replace(self.search, **changes)
        self.refresh()

    def toggle(self, field, value):
        self.change(**{field: None if getattr(self.search, field) == value else value})

    # Layout

    def lay_out(self):
        x, width = PANEL.x + EDGE, PANEL.width - 2 * EDGE
        self.rows = {name: pygame.Rect(x + i % 2 * (width // 2 + 3), 126 + i // 2 * 35, width // 2 - 3, 32) for i, name in enumerate(self.people)}
        self.tabs = {month: pygame.Rect(x + i * (width + 6) // len(self.months), 454, (width + 6) // len(self.months) - 6, 34) for i, month in enumerate(self.months)}
        self.track = pygame.Rect(x + 10, 560, width - 20, 4)
        self.clear = pygame.Rect(PANEL.right - EDGE - 92, 26, 92, 34)

    def handle_x(self, end):
        value = self.search.shortest if end == "shortest" else (self.search.longest or LONGEST)
        return self.track.x + self.track.width * value / LONGEST

    # Input

    def handle(self, event):
        if event.type == pygame.MOUSEMOTION:
            if self.held:
                self.slide(event.pos[0])
            else:
                self.hover = find(self.city, self.projection.to_place(event.pos)) if MAP.collidepoint(event.pos) else None
        elif event.type == pygame.MOUSEBUTTONUP and event.button == 1:
            self.held = None
        elif event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
            self.press(event.pos)
        elif event.type == pygame.KEYDOWN:
            self.key(event.key)

    def press(self, at):
        if MAP.collidepoint(at):
            area = find(self.city, self.projection.to_place(at))
            if area or self.search.area:
                self.toggle("area", area or self.search.area)
        elif self.clear.collidepoint(at):
            self.change(**vars(Search()))
        elif self.track.inflate(28, 36).collidepoint(at):
            gaps = {end: abs(self.handle_x(end) - at[0]) for end in ("shortest", "longest")}
            # When both handles are in one spot, the first movement decides which one it is
            self.held = min(gaps, key=gaps.get) if gaps["shortest"] != gaps["longest"] else "either"
            self.slide(at[0])
        for field, boxes in (("person", self.rows), ("month", self.tabs)):
            for value, box in boxes.items():
                if box.collidepoint(at):
                    self.toggle(field, value)

    def slide(self, x):
        value = round(max(0, min(1, (x - self.track.x) / self.track.width)) * LONGEST)
        longest = self.search.longest or LONGEST
        if self.held == "either":
            if value == longest:
                return
            self.held = "shortest" if value < longest else "longest"
        if self.held == "shortest":
            changes = {"shortest": min(value, longest)}
        else:
            value = max(value, self.search.shortest, 1)
            changes = {"longest": None if value == LONGEST else value}
        if any(getattr(self.search, k) != v for k, v in changes.items()):
            self.change(**changes)

    def key(self, key):
        people, months = [None, *self.people], [None, *self.months]
        if key == pygame.K_ESCAPE:
            self.change(**vars(Search()))
        elif key in (pygame.K_DOWN, pygame.K_UP):
            step = 1 if key == pygame.K_DOWN else -1
            self.change(person=people[(people.index(self.search.person) + step) % len(people)])
        elif key in (pygame.K_RIGHT, pygame.K_LEFT):
            step = 1 if key == pygame.K_RIGHT else -1
            self.change(month=months[(months.index(self.search.month) + step) % len(months)])

    # Drawing

    def write(self, screen, text, at, font="text", colour=INK, align="left"):
        image = self.fonts[font].render(text, True, colour)
        box = image.get_rect(**{{"left": "topleft", "right": "topright", "centre": "center"}[align]: at})
        screen.blit(image, box)
        return box

    def fit(self, text, font, width):
        while self.fonts[font].size(text)[0] > width:
            text = text.removesuffix("…")[:-1].rstrip() + "…"
        return text

    def draw_land(self):
        surface = pygame.Surface(MAP.size)
        surface.fill(LAKE)
        for name, rings in self.shapes.items():
            for ring in rings:
                pygame.draw.polygon(surface, LAND, ring)
        for name, rings in self.shapes.items():
            for ring in rings:
                pygame.draw.aalines(surface, STREET, True, ring)
        return surface

    def draw_map(self, chosen):
        """The part that only changes with the search."""
        surface = self.land.copy()
        for ring in self.shapes.get(self.search.area, []):
            pygame.draw.polygon(surface, RAISED, ring)
            pygame.draw.lines(surface, CHOSEN, True, ring, 2)
        if chosen:
            surface.blit(pygame.surfarray.make_surface(self.glow.draw(chosen)), (0, 0), special_flags=pygame.BLEND_ADD)
        if len(self.lines) <= 150:
            for start, end in self.lines:
                pygame.draw.aacircle(surface, CALLER, start, 3)
                pygame.draw.aacircle(surface, RECEIVER, end, 3)
        return surface

    def draw(self, screen):
        screen.blit(self.map, MAP)
        if self.hover:
            for ring in self.shapes[self.hover]:
                pygame.draw.aalines(screen, INK, True, ring)
        self.draw_pulses(screen)
        self.write(screen, "Map Plotting Search", (28, 22), "title")
        self.write(screen, self.describe(), (28, 58), colour=SOFT)
        self.draw_legend(screen)
        self.draw_panel(screen)

    def draw_pulses(self, screen):
        """A light runs along each call, from the caller to the receiver, when there are few enough to follow."""
        if len(self.lines) > 80:
            return
        for i, (start, end) in enumerate(self.lines):
            points, _ = curve(start, end, 60)
            at = points[int((self.clock / 2.4 + i * 0.618) % 1 * 60)]
            pygame.draw.aacircle(screen, INK, at, 3)

    def describe(self):
        s = self.search
        text = "Calls" if s.person is None else f"Calls to and from {s.person}"
        if s.area:
            text += f" that touch {s.area}"
        if s.month:
            text += f" in {self.month_name(s.month)}"
        if s.shortest or s.longest:
            text += f", {self.length_text()}"
        return self.fit(text if s != Search() else "Every call in three months. Click a person, a month or a neighbourhood.", "text", MAP.width - 56)

    def length_text(self):
        low, high = self.search.shortest, self.search.longest
        if not high:
            return f"{low} minute{'s' * (low != 1)} or longer" if low else "any length"
        return f"{low} to {high} minutes" if low else f"up to {high} minute{'s' * (high != 1)}"

    @staticmethod
    def month_name(month):
        return f"{datetime.fromisoformat(month + '-01'):%B}"

    def draw_legend(self, screen):
        y = HEIGHT - 40
        for x in range(28, 88):
            t = (x - 28) / 60
            pygame.draw.line(screen, CALLER * (1 - t) + RECEIVER * t, (x, y + 9), (x, y + 12))
        self.write(screen, "From the caller to the receiver", (100, y), "small", SOFT)
        if self.hover:
            count = self.per_area[self.hover]
            self.write(screen, f"{self.hover}: {count} call{'s' * (count != 1)}", (MAP.right - 28, y - 2), "strong", align="right")
        else:
            self.write(screen, "Map: City of Toronto Open Data", (MAP.right - 28, y), "small", SOFT, "right")

    def draw_panel(self, screen):
        pygame.draw.rect(screen, PANEL_BACK, PANEL)
        x, right = PANEL.x + EDGE, PANEL.right - EDGE
        count = self.write(screen, f"{len(self.found):,}", (x, 18), "big")
        self.write(screen, "call" if len(self.found) == 1 else "calls", (count.right + 8, 37))
        if self.search != Search():
            self.button(screen, self.clear, "Clear All")

        self.write(screen, "People", (x, 94), "strong")
        for name, box in self.rows.items():
            chosen = name == self.search.person
            self.button(screen, box, "", chosen)
            colour = DARK if chosen else INK
            self.write(screen, name, (box.x + 10, box.y + 6), "strong" if chosen else "text", colour)
            self.write(screen, str(self.per_person[name]), (box.right - 10, box.y + 7), "small", DARK if chosen else SOFT, "right")

        self.write(screen, "Month", (x, 422), "strong")
        for month, box in self.tabs.items():
            self.button(screen, box, self.month_name(month), month == self.search.month)

        self.write(screen, "Call Length", (x, 510), "strong")
        self.write(screen, self.length_text(), (right, 511), "small", SOFT, "right")
        pygame.draw.rect(screen, RAISED, self.track, border_radius=2)
        low, high = self.handle_x("shortest"), self.handle_x("longest")
        pygame.draw.rect(screen, CHOSEN, (low, self.track.y, high - low, 4), border_radius=2)
        for at in (low, high):
            pygame.draw.aacircle(screen, INK, (at, self.track.centery), 10)
        self.draw_bill(screen, x, 606, right)

    def draw_bill(self, screen, x, y, right):
        person = self.people.get(self.search.person)
        if not person:
            self.write(screen, "Monthly Bill", (x, y), "strong")
            self.write(screen, "Pick a person to see what they pay.", (x, y + 28), colour=SOFT)
            return
        self.write(screen, f"{person.name}'s Bill", (x, y), "strong")
        self.write(screen, f"{person.plan.name} plan", (right, y + 1), "small", SOFT, "right")
        for i, month in enumerate(self.months):
            row = y + 32 + i * 40
            owed = bill(person, self.calls, month)
            colour = CHOSEN if month == self.search.month else INK
            self.write(screen, self.month_name(month), (x, row), colour=colour)
            self.write(screen, money(owed.total), (right, row), "strong", colour, "right")
            extra = f", {owed.extra_minutes} of them extra" if owed.extra_minutes and person.plan.free_minutes else ""
            self.write(screen, f"{owed.minutes} minutes{extra}", (x, row + 18), "small", SOFT)
        self.write(screen, "Counts all their calls, not just the ones shown.", (x, HEIGHT - 32), "small", SOFT)

    def button(self, screen, box, text, chosen=False):
        under = box.collidepoint(pygame.mouse.get_pos())
        pygame.draw.rect(screen, CHOSEN if chosen else (40, 74, 102) if under else RAISED, box, border_radius=8)
        if text:
            self.write(screen, text, box.center, "strong" if chosen else "text", DARK if chosen else INK, "centre")


def main():
    parser = argparse.ArgumentParser(description="Who calls whom across Toronto, as a map you can search.")
    parser.add_argument("--picture", type=Path, help="save a picture of the window to this file and quit")
    parser.add_argument("--person", help="start with this person picked")
    args = parser.parse_args()
    if args.picture:
        os.environ["SDL_VIDEODRIVER"] = "dummy"
    pygame.init()
    pygame.display.set_caption("Map Plotting Search")
    screen = pygame.display.set_mode((WIDTH, HEIGHT), 0 if args.picture else pygame.SCALED | pygame.RESIZABLE)
    app = App()
    if args.person:
        if args.person not in app.people:
            sys.exit(f"There is nobody called {args.person}. Try one of: {', '.join(app.people)}")
        app.change(person=args.person)
    if args.picture:
        app.clock = 1.1
        app.draw(screen)
        pygame.image.save(screen, args.picture)
        return
    clock = pygame.time.Clock()
    while True:
        events = pygame.event.get()
        for event, after in zip(events, [*events[1:], None]):
            if event.type == pygame.MOUSEMOTION and after and after.type == pygame.MOUSEMOTION:
                continue  # only the latest position matters, which keeps the slider quick
            if event.type == pygame.QUIT:
                pygame.quit()
                return
            app.handle(event)
        app.clock += clock.tick(60) / 1000
        app.draw(screen)
        pygame.display.flip()


if __name__ == "__main__":
    main()
