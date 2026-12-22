import sys
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))
from city import Neighbourhood, find, load_city
from phone import PLANS, Call, Person, Search, bill, load_calls, money


def call(caller="Ann", receiver="Bo", at="2026-09-05T10:00", seconds=90, origin_area="North", target_area="South"):
    return Call(caller, receiver, datetime.fromisoformat(at), seconds, (0, 0), (1, 1), origin_area, target_area)


class Bills(unittest.TestCase):
    def pay(self, plan, *seconds):
        return bill(Person("Ann", PLANS[plan], "North"), [call(seconds=s) for s in seconds], "2026-09").total

    def test_started_minutes_count(self):
        self.assertEqual([call(seconds=s).minutes for s in (1, 60, 61)], [1, 1, 2])

    def test_plans(self):
        self.assertEqual(self.pay("light"), 1500)
        self.assertEqual(self.pay("light", 60 * 60), 1500)
        self.assertEqual(self.pay("light", 60 * 60, 61), 1520)
        self.assertEqual(self.pay("chatty", 250 * 60), 3050)
        self.assertEqual(self.pay("as you go"), 0)
        self.assertEqual(self.pay("as you go", 61), 40)

    def test_only_the_caller_and_only_that_month(self):
        calls = [call(), call("Bo", "Ann"), call(at="2026-10-01T09:00")]
        self.assertEqual(bill(Person("Ann", PLANS["as you go"], "North"), calls, "2026-09").minutes, 2)

    def test_money(self):
        self.assertEqual([money(c) for c in (0, 5, 1520, 123456)], ["$0.00", "$0.05", "$15.20", "$1,234.56"])


class Searching(unittest.TestCase):
    calls = [call(), call("Cy", "Ann", seconds=600, origin_area="East"), call("Cy", "Bo", "2026-10-02T08:00", 1200, "West", "West")]

    def found(self, **search):
        return [self.calls.index(c) for c in Search(**search).run(self.calls)]

    def test_each_filter(self):
        self.assertEqual(self.found(), [0, 1, 2])
        self.assertEqual(self.found(person="Ann"), [0, 1])
        self.assertEqual(self.found(area="South"), [0, 1])
        self.assertEqual(self.found(month="2026-10"), [2])
        self.assertEqual(self.found(shortest=10), [1, 2])
        self.assertEqual(self.found(longest=10), [0, 1])

    def test_filters_add_up(self):
        self.assertEqual(self.found(person="Ann", shortest=5), [1])
        self.assertEqual(self.found(person="Ann", area="West"), [])


class City(unittest.TestCase):
    def test_inside(self):
        square = Neighbourhood("Square", (((0, 0), (4, 0), (4, 4), (0, 4)),))
        self.assertIn((1, 1), square)
        self.assertNotIn((5, 1), square)
        self.assertNotIn((-1, 1), square)

    def test_known_places(self):
        city = load_city()
        self.assertEqual(len(city), 158)
        self.assertEqual(find(city, (-79.3957, 43.6629)), "University")
        self.assertIsNone(find(city, (-79.38, 43.55)))  # in the lake

    def test_data_adds_up(self):
        city = load_city()
        people, calls = load_calls()
        for c in calls:
            self.assertIn(c.origin, city[c.origin_area])
            self.assertIn(c.target, city[c.target_area])
            self.assertTrue({c.caller, c.receiver} <= set(people) and c.caller != c.receiver)


if __name__ == "__main__":
    unittest.main()
