"""Local test runner for the Battleship solver (not submitted).

Solves every input_*.txt next to this file, compares with solution_*.txt
when it exists (exact match, or any grid that obeys all the rules), then
solves randomly generated puzzles and checks the rules. Prints timings.
Run: uv run python check_solutions.py [num_random]
"""
import glob
import os
import random
import sys
import tempfile
import time

from battle import solve_battleship


def read_puzzle(path):
    parts = open(path).read().split()
    rows = [int(ch) for ch in parts[0]]
    cols = [int(ch) for ch in parts[1]]
    fleet = [int(ch) for ch in parts[2]]
    fleet += [0] * (4 - len(fleet))
    grid = parts[3:]
    return rows, cols, fleet, grid


def ships_of(grid):
    '''Return a list of ships (each a list of cells) or None if any shape is bad.'''
    n = len(grid)
    seen = set()
    ships = []
    for r in range(n):
        for c in range(n):
            if grid[r][c] == '.' or (r, c) in seen:
                continue
            ch = grid[r][c]
            if ch == 'S':
                cells = [(r, c)]
            elif ch in '<^':
                dr, dc = (0, 1) if ch == '<' else (1, 0)
                end = '>' if ch == '<' else 'v'
                cells = [(r, c)]
                rr, cc = r + dr, c + dc
                while rr < n and cc < n and grid[rr][cc] == 'M':
                    cells.append((rr, cc))
                    rr, cc = rr + dr, cc + dc
                if rr >= n or cc >= n or grid[rr][cc] != end:
                    return None
                cells.append((rr, cc))
            else:
                return None  # a stray 'M', '>' or 'v' not reached from a start
            seen.update(cells)
            ships.append(cells)
    return ships


def valid(rows, cols, fleet, hints, grid):
    n = len(rows)
    if len(grid) != n or any(len(row) != n for row in grid):
        return False, 'wrong size'
    for r in range(n):
        for c in range(n):
            if hints[r][c] != '0' and hints[r][c] != grid[r][c]:
                return False, 'hint broken at %d,%d' % (r, c)
    if [sum(ch != '.' for ch in row) for row in grid] != rows:
        return False, 'row sums'
    if [sum(grid[r][c] != '.' for r in range(n)) for c in range(n)] != cols:
        return False, 'col sums'
    ships = ships_of(grid)
    if ships is None:
        return False, 'bad ship shape'
    counts = [0, 0, 0, 0]
    owner = {}
    for i, cells in enumerate(ships):
        if len(cells) > 4:
            return False, 'ship too long'
        counts[len(cells) - 1] += 1
        for cell in cells:
            owner[cell] = i
    if counts != fleet:
        return False, 'fleet %s != %s' % (counts, fleet)
    for (r, c), i in owner.items():
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1):
                j = owner.get((r + dr, c + dc))
                if j is not None and j != i:
                    return False, 'ships touch'
    return True, ''


def solve(path):
    out = os.path.join(tempfile.gettempdir(), 'battle_check_out.txt')
    start = time.time()
    solve_battleship(path, out)
    elapsed = time.time() - start
    return open(out).read().split(), elapsed


def random_puzzle(n, fleet, rng, hint_rate):
    '''Place the fleet at random, then reveal some cells as hints.'''
    while True:
        grid = [['.'] * n for _ in range(n)]
        taken = set()
        ok = True
        for length in [4] * fleet[3] + [3] * fleet[2] + [2] * fleet[1] + [1] * fleet[0]:
            for _ in range(200):
                horiz = rng.random() < 0.5
                r = rng.randrange(n - (0 if horiz else length - 1))
                c = rng.randrange(n - (length - 1 if horiz else 0))
                cells = [(r, c + k) if horiz else (r + k, c) for k in range(length)]
                if any((rr + dr, cc + dc) in taken for rr, cc in cells
                       for dr in (-1, 0, 1) for dc in (-1, 0, 1)):
                    continue
                for k, (rr, cc) in enumerate(cells):
                    if length == 1:
                        grid[rr][cc] = 'S'
                    elif k == 0:
                        grid[rr][cc] = '<' if horiz else '^'
                    elif k == length - 1:
                        grid[rr][cc] = '>' if horiz else 'v'
                    else:
                        grid[rr][cc] = 'M'
                taken.update(cells)
                break
            else:
                ok = False
                break
        if ok:
            break
    rows = ''.join(str(sum(ch != '.' for ch in row)) for row in grid)
    cols = ''.join(str(sum(grid[r][c] != '.' for r in range(n))) for c in range(n))
    hints = [''.join(ch if rng.random() < hint_rate else '0' for ch in row) for row in grid]
    return '%s\n%s\n%s\n%s\n' % (rows, cols, ''.join(map(str, fleet)), '\n'.join(hints))


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    failures = 0
    for path in sorted(glob.glob(os.path.join(here, 'input_*.txt'))):
        rows, cols, fleet, hints = read_puzzle(path)
        grid, t = solve(path)
        ok, why = valid(rows, cols, fleet, hints, grid)
        expected = path.replace('input_', 'solution_')
        exact = os.path.exists(expected) and open(expected).read().split() == grid
        print('%-20s %6.2fs  %s%s' % (os.path.basename(path), t, 'OK' if ok else 'FAIL ' + why,
                                       ' (matches given solution)' if exact else ''))
        failures += not ok

    num_random = int(sys.argv[1]) if len(sys.argv) > 1 else 6
    rng = random.Random(384)
    configs = [(6, [3, 2, 1, 0]), (8, [4, 3, 2, 1]), (10, [4, 3, 2, 1]), (12, [5, 4, 3, 2])]
    worst = 0.0
    for k in range(num_random):
        n, fleet = configs[k % len(configs)]
        text = random_puzzle(n, fleet, rng, hint_rate=0.04)
        path = os.path.join(tempfile.gettempdir(), 'battle_check_in.txt')
        open(path, 'w').write(text)
        rows, cols, fleet_, hints = read_puzzle(path)
        grid, t = solve(path)
        worst = max(worst, t)
        ok, why = valid(rows, cols, fleet_, hints, grid)
        print('random %2d (%dx%d)     %6.2fs  %s' % (k, n, n, t, 'OK' if ok else 'FAIL ' + why))
        if not ok:
            print(text)
        failures += not ok
    print('failures: %d, slowest random: %.2fs' % (failures, worst))
    sys.exit(1 if failures else 0)


if __name__ == '__main__':
    main()
