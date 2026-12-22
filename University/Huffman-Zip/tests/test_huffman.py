import random
import sys
import tempfile
import unittest
from collections import Counter
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE.parent))
import huffman as h


def samples():
    rng = random.Random(4)
    yield "empty", b""
    yield "one byte", b"a"
    yield "one value", b"a" * 1000
    yield "two values", b"ab" * 500
    yield "text", (HERE / "sample.txt").read_bytes()
    yield "every value", bytes(range(256)) * 20
    yield "noise", rng.randbytes(5000)
    yield "skewed", bytes(min(255, int(rng.expovariate(0.08))) for _ in range(200_000))
    yield "deep tree", b"".join(bytes([i]) * n for i, n in enumerate(fibonacci(24)))


def fibonacci(n):
    a, b, out = 1, 1, []
    for _ in range(n):
        out.append(a)
        a, b = b, a + b
    return out


class Huffman(unittest.TestCase):
    def test_round_trip(self):
        for name, data in samples():
            with self.subTest(name):
                blob = h.compress(data, "naïve.txt")
                self.assertEqual(h.decompress(blob), ("naïve.txt", data))
                self.assertLessEqual(len(blob), len(data) + 18 + len("naïve.txt".encode()))

    def test_no_code_starts_another(self):
        for name, data in samples():
            codes = sorted(h.codes_from(h.code_lengths(Counter(data))).values()) if data else []
            for a, b in zip(codes, codes[1:]):
                self.assertFalse(b.startswith(a), name)

    def test_shortest_possible(self):
        # A known example: these counts need 224 bits, and no set of codes does better
        counts = dict(zip(b"abcdef", [45, 13, 12, 16, 9, 5]))
        lengths = h.code_lengths(counts)
        self.assertEqual([lengths[v] for v in b"abcdef"], [1, 3, 3, 3, 4, 4])
        self.assertEqual(sum(counts[v] * lengths[v] for v in counts), 224)

    def test_damage_is_noticed(self):
        blob = h.compress((HERE / "sample.txt").read_bytes(), "sample.txt")
        rng = random.Random(1)
        for _ in range(300):
            broken = bytearray(blob)
            at = rng.choice([*range(17), *range(28, len(blob) - 1)])  # a changed name can't be noticed
            broken[at] ^= 1 << rng.randrange(8)
            with self.assertRaises(h.BadFile):
                h.decompress(bytes(broken))
        for end in range(0, len(blob), 7):
            with self.assertRaises(h.BadFile):
                h.decompress(blob[:end])

    def test_same_file_as_the_web_page(self):
        # tests/huffman.test.js compares the page's output with this same file
        self.assertEqual(h.compress((HERE / "sample.txt").read_bytes(), "sample.txt"), (HERE / "sample.txt.huf").read_bytes())

    def test_commands(self):
        import contextlib
        import io
        from unittest import mock

        def run(*args):
            with mock.patch.object(sys, "argv", ["huffman.py", *map(str, args)]), contextlib.redirect_stdout(io.StringIO()) as out:
                h.main()
            return out.getvalue()

        with tempfile.TemporaryDirectory() as folder:
            original = Path(folder) / "note.txt"
            original.write_bytes(b"she sells sea shells " * 50)
            run("zip", original)
            packed = original.with_name("note.txt.huf")
            with self.assertRaises(SystemExit):
                run("unzip", packed)  # note.txt is still there
            original.unlink()
            run("unzip", packed)
            self.assertEqual(original.read_bytes(), b"she sells sea shells " * 50)
            self.assertIn("space", run("codes", original))
            # A name that tries to leave the folder is cut down to its last part
            sneaky = b"..\\..\\out.txt"
            blob = bytearray(h.compress(b"hello", "z" * len(sneaky)))
            blob[18 : 18 + len(sneaky)] = sneaky
            packed.write_bytes(blob)
            run("unzip", packed)
            self.assertEqual((Path(folder) / "out.txt").read_bytes(), b"hello")
            packed.write_bytes(h.compress(b"hello", "zzzzz").replace(b"zzzzz", b"C:a?b"))
            run("unzip", packed)
            self.assertEqual((Path(folder) / "C_a_b").read_bytes(), b"hello")
            with self.assertRaises(SystemExit):
                run("unzip", packed, "-o", Path(folder) / "missing" / "x")


if __name__ == "__main__":
    unittest.main()
