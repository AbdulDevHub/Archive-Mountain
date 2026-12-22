"""Makes data/calls.json: invented people calling each other around Toronto for three months.

    uv run tools/make_calls.py

The same seed always gives the same calls. Nobody in here is real.
"""

import json
import math
import random
import sys
from datetime import datetime, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from city import DATA, load_city

NAMES = "Amina Bilal Celine Daniyal Elif Farid Grace Hassan Imani Jonas Khadija Leo Maryam Noor Omar Petra".split()
HOMES = [
    "Annex", "West Rouge", "High Park North", "The Beaches", "Leaside-Bennington", "Thorncliffe Park", "Mimico-Queensway", "Malvern West",
    "Junction Area", "Willowdale West", "Etobicoke City Centre", "Moss Park", "Agincourt North", "Weston", "York University Heights", "Birchcliffe-Cliffside",
]
WORK = ["Yonge-Bay Corridor", "Wellington Place", "Downtown Yonge East", "University", "Yorkdale-Glen Park"]
START, DAYS = datetime(2026, 9, 1), 91
CALLS = 720


def main():
    rng = random.Random(148)
    city = load_city()

    def spot(area):
        left, low, right, high = city[area].box
        while True:
            place = round(rng.uniform(left, right), 5), round(rng.uniform(low, high), 5)
            if place in city[area]:
                return place

    people = [{"name": name, "plan": rng.choice(["light", "chatty", "as you go"]), "home": home} for name, home in zip(NAMES, HOMES, strict=True)]
    homes = {p["name"]: (p["home"], spot(p["home"])) for p in people}
    offices = {name: (area := rng.choice(WORK), spot(area)) for name in NAMES}
    # Everyone has three people they call most
    friends = {name: rng.sample([n for n in NAMES if n != name], 3) for name in NAMES}
    talks = {name: rng.uniform(0.5, 1.8) for name in NAMES}

    def where(name, at):
        """At work on weekday daytimes, otherwise mostly at home, sometimes anywhere."""
        if rng.random() < 0.22:
            area = rng.choice(list(city))
            return area, spot(area)
        return offices[name] if at.weekday() < 5 and 9 <= at.hour < 17 and rng.random() < 0.8 else homes[name]

    calls = []
    for _ in range(CALLS):
        caller = rng.choices(NAMES, [talks[n] for n in NAMES])[0]
        receiver = rng.choice(friends[caller]) if rng.random() < 0.7 else rng.choice([n for n in NAMES if n != caller])
        at = START + timedelta(days=rng.randrange(DAYS), hours=min(23, max(7, rng.gauss(16, 3.5))), minutes=rng.randrange(60))
        at = at.replace(second=0, microsecond=0)
        (origin_area, origin), (target_area, target) = where(caller, at), where(receiver, at)
        seconds = min(3600, max(8, int(math.exp(rng.gauss(5.6, 1)))))
        calls.append({"from": caller, "to": receiver, "at": at.isoformat(), "seconds": seconds, "origin": origin, "target": target, "origin_area": origin_area, "target_area": target_area})
    calls.sort(key=lambda c: c["at"])

    rows = lambda items: ",\n".join("  " + json.dumps(item, ensure_ascii=False) for item in items)
    (DATA / "calls.json").write_text(f'{{\n"people": [\n{rows(people)}\n],\n"calls": [\n{rows(calls)}\n]\n}}\n', encoding="utf-8")
    print(f"{len(people)} people, {len(calls)} calls")


main()
