"""Clicks through the real window without showing it. Run with: uv run --with pygame-ce --with numpy python -m unittest discover -s tests"""

import os
import sys
import unittest
from pathlib import Path

os.environ["SDL_VIDEODRIVER"] = "dummy"
sys.path.insert(0, str(Path(__file__).parent.parent))
import pygame

import app as window
from phone import Search


class Window(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        pygame.init()
        cls.screen = pygame.display.set_mode((window.WIDTH, window.HEIGHT))
        cls.app = window.App()

    def setUp(self):
        self.app.change(**vars(Search()))
        self.app.held = None

    def click(self, at):
        for kind in (pygame.MOUSEBUTTONDOWN, pygame.MOUSEBUTTONUP):
            self.app.handle(pygame.event.Event(kind, button=1, pos=at))
        self.app.draw(self.screen)

    def drag(self, start, end):
        self.app.handle(pygame.event.Event(pygame.MOUSEBUTTONDOWN, button=1, pos=start))
        self.app.handle(pygame.event.Event(pygame.MOUSEMOTION, pos=end, rel=(0, 0), buttons=(1, 0, 0)))
        self.app.handle(pygame.event.Event(pygame.MOUSEBUTTONUP, button=1, pos=end))
        self.app.draw(self.screen)

    def key(self, key):
        self.app.handle(pygame.event.Event(pygame.KEYDOWN, key=key))
        self.app.draw(self.screen)

    def test_picking_and_unpicking(self):
        everything = len(self.app.found)
        self.click(self.app.rows["Noor"].center)
        self.assertEqual(self.app.search.person, "Noor")
        self.assertTrue(0 < len(self.app.found) < everything)
        self.assertEqual(self.app.per_person["Noor"], len(self.app.found))
        self.click(self.app.tabs[self.app.months[1]].center)
        self.assertEqual(self.app.search.month, self.app.months[1])
        self.click(self.app.rows["Noor"].center)
        self.assertIsNone(self.app.search.person)
        self.click(self.app.clear.center)
        self.assertEqual(self.app.search, Search())
        self.assertEqual(len(self.app.found), everything)

    def test_clicking_the_map(self):
        at = self.app.projection.to_screen((-79.3957, 43.6629))
        self.click(at)
        self.assertEqual(self.app.search.area, "University")
        self.assertEqual(self.app.per_area["University"], len(self.app.found))
        self.click((10, window.HEIGHT - 80))  # the lake
        self.assertIsNone(self.app.search.area)

    def test_the_slider(self):
        track = self.app.track
        middle = (track.centerx, track.centery)
        self.drag((track.x, track.centery), middle)
        self.assertEqual((self.app.search.shortest, self.app.search.longest), (30, None))
        self.assertTrue(all(c.minutes >= 30 for c in self.app.found))
        self.drag((track.right, track.centery), (track.x, track.centery))  # can't pass the other handle
        self.assertEqual((self.app.search.shortest, self.app.search.longest), (30, 30))
        self.drag(middle, (track.x, track.centery))
        self.assertEqual((self.app.search.shortest, self.app.search.longest), (0, 30))
        self.drag(middle, (track.right + 50, track.centery))
        self.assertIsNone(self.app.search.longest)

    def test_keys(self):
        self.key(pygame.K_DOWN)
        self.assertEqual(self.app.search.person, "Amina")
        self.key(pygame.K_UP)
        self.assertIsNone(self.app.search.person)
        self.key(pygame.K_LEFT)
        self.assertEqual(self.app.search.month, self.app.months[-1])
        self.key(pygame.K_ESCAPE)
        self.assertEqual(self.app.search, Search())


if __name__ == "__main__":
    unittest.main()
