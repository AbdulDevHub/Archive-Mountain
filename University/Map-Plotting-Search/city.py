"""Toronto's neighbourhoods: loading them and finding which one a place is in."""

import json
from dataclasses import dataclass
from pathlib import Path

DATA = Path(__file__).parent / "data"
Place = tuple[float, float]  # longitude, latitude


@dataclass(frozen=True)
class Neighbourhood:
    name: str
    rings: tuple[tuple[Place, ...], ...]

    def __contains__(self, place: Place) -> bool:
        """Count how many edges lie east of the place. An odd number means it is inside."""
        x, y = place
        inside = False
        for ring in self.rings:
            for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
                if (ay > y) != (by > y) and x < ax + (y - ay) / (by - ay) * (bx - ax):
                    inside = not inside
        return inside

    @property
    def box(self) -> tuple[float, float, float, float]:
        xs, ys = zip(*(point for ring in self.rings for point in ring))
        return min(xs), min(ys), max(xs), max(ys)


def load_city() -> dict[str, Neighbourhood]:
    areas = json.loads((DATA / "neighbourhoods.json").read_text(encoding="utf-8"))
    return {a["name"]: Neighbourhood(a["name"], tuple(tuple(map(tuple, ring)) for ring in a["rings"])) for a in areas}


def find(city: dict[str, Neighbourhood], place: Place) -> str | None:
    return next((name for name, area in city.items() if place in area), None)
