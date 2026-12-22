"""People, their calls, searching through the calls, and what a month costs. Nothing here draws."""

import json
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime
from pathlib import Path

from city import DATA, Place


@dataclass(frozen=True)
class Plan:
    """Money is in cents, so that adding it up is exact."""

    name: str
    monthly: int
    free_minutes: int
    per_minute: int


PLANS = {
    "light": Plan("Light", 1500, 60, 10),
    "chatty": Plan("Chatty", 3000, 240, 5),
    "as you go": Plan("As You Go", 0, 0, 20),
}


@dataclass(frozen=True)
class Person:
    name: str
    plan: Plan
    home: str


@dataclass(frozen=True)
class Call:
    caller: str
    receiver: str
    start: datetime
    seconds: int
    origin: Place
    target: Place
    origin_area: str
    target_area: str

    @property
    def month(self) -> str:
        return f"{self.start:%Y-%m}"

    @property
    def minutes(self) -> int:
        """Started minutes, which is what a bill counts."""
        return -(-self.seconds // 60)


@dataclass(frozen=True)
class Search:
    """What to look for. Anything left as None matches every call."""

    person: str | None = None
    area: str | None = None
    month: str | None = None
    shortest: int = 0  # minutes
    longest: int | None = None

    def matches(self, call: Call) -> bool:
        return (
            (self.person is None or self.person in (call.caller, call.receiver))
            and (self.area is None or self.area in (call.origin_area, call.target_area))
            and (self.month is None or self.month == call.month)
            and self.shortest <= call.minutes
            and (self.longest is None or call.minutes <= self.longest)
        )

    def run(self, calls: Iterable[Call]) -> list[Call]:
        return [call for call in calls if self.matches(call)]


@dataclass(frozen=True)
class Bill:
    plan: Plan
    minutes: int
    extra_minutes: int

    @property
    def extra(self) -> int:
        return self.extra_minutes * self.plan.per_minute

    @property
    def total(self) -> int:
        return self.plan.monthly + self.extra


def bill(person: Person, calls: Iterable[Call], month: str) -> Bill:
    """Only the caller pays. Every call is rounded up to a whole minute."""
    minutes = sum(call.minutes for call in calls if call.caller == person.name and call.month == month)
    return Bill(person.plan, minutes, max(0, minutes - person.plan.free_minutes))


def money(cents: int) -> str:
    return f"${cents // 100:,}.{cents % 100:02}"


def load_calls(path: Path = DATA / "calls.json") -> tuple[dict[str, Person], list[Call]]:
    raw = json.loads(path.read_text(encoding="utf-8"))
    people = {p["name"]: Person(p["name"], PLANS[p["plan"]], p["home"]) for p in raw["people"]}
    calls = [
        Call(c["from"], c["to"], datetime.fromisoformat(c["at"]), c["seconds"], tuple(c["origin"]), tuple(c["target"]), c["origin_area"], c["target_area"])
        for c in raw["calls"]
    ]
    return people, calls
