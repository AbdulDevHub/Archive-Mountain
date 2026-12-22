"""Makes data/neighbourhoods.json from the City of Toronto's open data.

    uv run tools/make_map.py neighbourhoods.geojson

Download "Neighbourhoods - 4326.geojson" from https://open.toronto.ca/dataset/neighbourhoods/ first.
Outlines lose the points that move a line by less than about 15 metres, which makes the file far smaller.
"""

import json
import sys
from pathlib import Path

CLOSE = 0.00015  # in degrees


def simplify(points):
    """Ramer-Douglas-Peucker: keep the point furthest from the straight line, then do both halves."""
    if len(points) < 3:
        return points
    (ax, ay), (bx, by) = points[0], points[-1]
    length = ((bx - ax) ** 2 + (by - ay) ** 2) ** 0.5
    far, at = 0, 0
    for i, (x, y) in enumerate(points[1:-1], 1):
        gap = abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length if length else ((x - ax) ** 2 + (y - ay) ** 2) ** 0.5
        if gap > far:
            far, at = gap, i
    if far < CLOSE:
        return [points[0], points[-1]]
    return simplify(points[: at + 1])[:-1] + simplify(points[at:])


def main():
    areas = []
    for feature in json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))["features"]:
        shape = feature["geometry"]
        parts = [shape["coordinates"]] if shape["type"] == "Polygon" else shape["coordinates"]
        rings = [simplify([tuple(p[:2]) for p in part[0]]) for part in parts]
        name = feature["properties"]["AREA_NAME"]
        areas.append({"name": name, "rings": [[[round(x, 5), round(y, 5)] for x, y in ring] for ring in rings if len(ring) > 3]})
    areas.sort(key=lambda area: area["name"])
    out = Path(__file__).parent.parent / "data" / "neighbourhoods.json"
    out.write_text(json.dumps(areas, separators=(",", ":"), ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"{len(areas)} neighbourhoods, {out.stat().st_size // 1024} KB")


main()
