from csp import Constraint, Variable, CSP
from constraints import *
from backtracking import bt_search
import sys
import argparse


# The following is a set of suggested tasks to complete to complete
# the assignment. You are free to ignore these and pursue your own
# implementation, but note that a lot of scaffolding is already in
# place to help you work through this list. These instructions assume
# that you will implement GAC, but you may instead implement AC-3 with
# a pre-processing step that reduces higher-order constraints to binary.
#
# 2. battle.py, solve_battleship: add the constraints described below
#    "YOUR CODE STARTS HERE". The hint constraints and the connect
#    constraint that links the Boolean and symbol variables are already
#    implemented above that line.
#    Plain backtracking can check a small board once each constraint's
#    check method exists.
# 3. constraints.py: implement IfAllThenOneConstraint.check and
#    hasSupport. You will probably want to use this class for the
#    middle-segment constraints.
#    Plain backtracking calls check. GAC calls hasSupport, so write check
#    first and test a small board before writing propagation.
# 4. battle.py: implement fleet_matches. Ship counts stay out of the CSP.
#    The search keeps a finished grid whose fleet matches ship_targets.
# 5. backtracking.py: implement GacEnforce. GAC and the call from
#    bt_search are already written. Forward checking is not required,
#    but may be implemented to work up to GAC.
#    The row and column constraints have more than two variables, so
#    if you are using AC-3 rather than GAC, you have to break them into
#    binary constraints.
# 6. battle.py, solve_battleship: change bt_search from 'BT' to 'GAC'.
#    Leave allSolutions True so fleet_matches can reject a completion
#    that has the wrong ships.


def solution_grid(solution, size):
    '''Return a size x size grid of symbol assignments.

    solution is the list of (Variable, value) pairs returned by bt_search.
    Boolean variables have negative names and are ignored. grid[r][c] is
    the symbol at padded coordinate (r, c). The puzzle itself is the
    interior, grid[1][1] through grid[size - 2][size - 2].
    '''
    grid = [['' for _ in range(size)] for _ in range(size)]
    for (var, val) in solution:
        index = int(var.name())
        if index >= 0:
            grid[index // size][index % size] = val
    return grid


def print_solution(solution, size):
    '''Write the interior of a solution grid to stdout.'''
    grid = solution_grid(solution, size)
    for i in range(1, size - 1):
        print(''.join(grid[i][1:size - 1]))


def fleet_matches(grid, ship_targets):
    '''Return True if grid has exactly the requested fleet.

    ship_targets is [submarines, destroyers, cruisers, battleships],
    i.e. the number of ships of length 1, 2, 3, and 4. Count each 'S' as
    one submarine. Walk right from each '<' until the matching '>', and
    down from each '^' until the matching 'v'; the number of cells walked,
    including both ends, is that ship's length. A ship longer than 4, or
    an end with no partner, does not match. Do not count a ship twice:
    '<' and '^' are the only starts.
    '''
    # AI-assisted (see A3GenAI.pdf).
    counts = [0, 0, 0, 0]
    n = len(grid)
    for r in range(n):
        for c in range(n):
            cell = grid[r][c]
            if cell == 'S':
                length = 1
            elif cell == '<' or cell == '^':
                dr, dc = (0, 1) if cell == '<' else (1, 0)
                end = '>' if cell == '<' else 'v'
                length = 1
                rr, cc = r + dr, c + dc
                while 0 <= rr < n and 0 <= cc < n and grid[rr][cc] == 'M':
                    length += 1
                    rr, cc = rr + dr, cc + dc
                if not (0 <= rr < n and 0 <= cc < n) or grid[rr][cc] != end:
                    return False  # end with no partner
                length += 1
            else:
                continue
            if length > 4:
                return False
            counts[length - 1] += 1
    return counts == list(ship_targets)


def solve_battleship(inputfile: str, outputfile: str):
    '''solves the battleship solitaire puzzle stored in <inputfile> and writes the solution
        to <outputfile>. If there is more than one solution, any will do.'''

    # You will probably want to read through the following, but you do
    # not need to change anything in this function until you see
    # "YOUR CODE STARTS HERE"

    # Read input. The CSP grid is (N+2) by (N+2): a border of water is around
    # the N by N puzzle, so a row or column whose target is 0 needs no
    # special case. Row 0, row size-1, column 0, and column size-1 are
    # that border.
    file = open(inputfile, 'r')
    b = file.read()
    b2 = b.split()
    size = len(b2[0])
    size = size + 2

    # Targets line up with padded coordinates. Border entries are 0.
    # ship_targets is [submarines, destroyers, cruisers, battleships].
    row_targets = [0] + [int(ch) for ch in b2[0]] + [0]
    col_targets = [0] + [int(ch) for ch in b2[1]] + [0]
    ship_targets = [int(ch) for ch in b2[2]]
    ship_targets += [0] * (4 - len(ship_targets))  # tolerate a 3-digit fleet line

    b3 = []
    b3 += ['0' + b2[0] + '0']
    b3 += ['0' + b2[1] + '0']
    b3 += [b2[2] + ('0' if len(b2[2]) == 3 else '')]
    b3 += ['0' * size]
    for i in range(3, len(b2)):
        b3 += ['0' + b2[i] + '0']
    b3 += ['0' * size]
    board = "\n".join(b3)

    varlist = []
    varn = {}
    conslist = []

    # Each board position is stored twice in varlist, under two indexes.
    # For cell (r, c) the index is r * size + c.
    # The symbol variable's name is that index: '0', '1', '2', ...
    # The Boolean variable's name is the negative index -1 - (r * size + c):
    # '-1', '-2', '-3', ... The sign of the name is which representation
    # you have, and the two names cannot collide.
    # Both exist because the rules split cleanly. Row sums, column sums,
    # and "ships do not touch diagonally" ask only whether a cell contains
    # a ship. A domain of {0, 1} is what those constraints should propagate.
    # The symbol domain says which part of a ship it is (water, submarine,
    # an end and its direction, or a middle). Shape constraints need that
    # domain. The connect table posted below forces the two to agree:
    # Boolean 0 is '.', and Boolean 1 is one of the ship symbols.
    #
    # Boolean ship/water variables, one per padded cell.
    # Border domain is {0}; interior domain is {0, 1}.
    for i in range(0, size):
        for j in range(0, size):
            if i == 0 or i == size - 1 or j == 0 or j == size - 1:
                domain = [0]
            else:
                domain = [0, 1]
            v = Variable(str(-1 - (i * size + j)), domain)
            varlist.append(v)
            varn[v.name()] = v

    # Symbol variables, one per padded cell.
    # Names are '0', '1', '2', ... Domain:
    #   '.' water
    #   'S' submarine (length 1)
    #   '<' left end of a horizontal ship
    #   '>' right end of a horizontal ship
    #   '^' top end of a vertical ship
    #   'v' bottom end of a vertical ship
    #   'M' middle of a straight ship
    for i in range(0, size):
        for j in range(0, size):
            v = Variable(str(i * size + j), ['.', 'S', '<', '^', 'v', 'M', '>'])
            varlist.append(v)
            varn[v.name()] = v

    def bool_at(r, c):
        '''Boolean ship/water variable at padded coordinate (r, c).'''
        return varn[str(-1 - (r * size + c))]

    def sym_at(r, c):
        '''Symbol variable at padded coordinate (r, c).'''
        return varn[str(r * size + c)]

    # Already done: known ship parts are 1, known water is 0.
    # '0' in the padded grid means "no hint", including the border.
    ii = 0
    for i in board.split()[3:]:
        jj = 0
        for j in i:
            if j != '0' and j != '.':
                conslist.append(TableConstraint('boolean_match', [bool_at(ii, jj)], [[1]]))
            elif j == '.':
                conslist.append(TableConstraint('boolean_match', [bool_at(ii, jj)], [[0]]))
            jj += 1
        ii += 1

    # Already done: 0 pairs only with '.', and 1 pairs only with a ship
    # symbol. The border's Boolean domain {0} therefore forces every
    # border symbol to '.'; no extra border constraint is needed.
    for i in range(0, size):
        for j in range(0, size):
            conslist.append(TableConstraint('connect', [bool_at(i, j), sym_at(i, j)],
                                            [[0, '.'], [1, 'S'], [1, '<'], [1, '^'], [1, 'v'], [1, 'M'], [1, '>']]))

    # Already done: a hinted cell's symbol is fixed to that hint.
    ii = 0
    for i in board.split()[3:]:
        jj = 0
        for j in i:
            if j != '0':
                conslist.append(TableConstraint('value_match', [sym_at(ii, jj)], [[j]]))
            jj += 1
        ii += 1


    # YOUR CODE STARTS HERE
    # AI-assisted (see A3GenAI.pdf).

    # Row and column sums over the Boolean variables. The border rows and
    # columns have target 0, which also pins the border to water.
    for r in range(size):
        conslist.append(NValuesConstraint('row_%d' % r, [bool_at(r, c) for c in range(size)],
                                          [1], row_targets[r], row_targets[r]))
    for c in range(size):
        conslist.append(NValuesConstraint('col_%d' % c, [bool_at(r, c) for r in range(size)],
                                          [1], col_targets[c], col_targets[c]))

    # Diagonal separation: two diagonally adjacent cells are never both
    # ship. (This also rules out an 'L' bend at any cell, because the two
    # neighbours of a cell on different axes are diagonal to each other.)
    not_both = [[0, 0], [0, 1], [1, 0]]
    for r in range(size - 1):
        for c in range(size - 1):
            conslist.append(TableConstraint('diag', [bool_at(r, c), bool_at(r + 1, c + 1)], not_both))
            conslist.append(TableConstraint('anti', [bool_at(r, c + 1), bool_at(r + 1, c)], not_both))

    # Horizontal shape: legal (left, right) symbol pairs.
    horiz = {
        '.': ['.', 'S', '<', '^', 'v', 'M'],
        'S': ['.'], '>': ['.'], '^': ['.'], 'v': ['.'],
        '<': ['M', '>'],
        'M': ['M', '>', '.'],
    }
    # Vertical shape: legal (top, bottom) symbol pairs.
    vert = {
        '.': ['.', 'S', '^', '<', '>', 'M'],
        'S': ['.'], 'v': ['.'], '<': ['.'], '>': ['.'],
        '^': ['M', 'v'],
        'M': ['M', 'v', '.'],
    }
    h_table = [[a, b] for a in horiz for b in horiz[a]]
    v_table = [[a, b] for a in vert for b in vert[a]]
    for r in range(size):
        for c in range(size - 1):
            conslist.append(TableConstraint('horiz', [sym_at(r, c), sym_at(r, c + 1)], h_table))
    for r in range(size - 1):
        for c in range(size):
            conslist.append(TableConstraint('vert', [sym_at(r, c), sym_at(r + 1, c)], v_table))

    # Middles stay straight. If a side of an 'M' is water, the ship runs
    # along the other axis, so both cells on that axis continue it.
    # The "ship on one side => water on the other axis" rule is already
    # implied by the diagonal constraints above, so only rule 1 is posted.
    for r in range(1, size - 1):
        for c in range(1, size - 1):
            m = sym_at(r, c)
            up, down = sym_at(r - 1, c), sym_at(r + 1, c)
            left, right = sym_at(r, c - 1), sym_at(r, c + 1)
            for water in (up, down):
                conslist.append(IfAllThenOneConstraint('m_horiz_l', [m, water], [left], ['M', '.'], ['M', '<']))
                conslist.append(IfAllThenOneConstraint('m_horiz_r', [m, water], [right], ['M', '.'], ['M', '>']))
            for water in (left, right):
                conslist.append(IfAllThenOneConstraint('m_vert_u', [m, water], [up], ['M', '.'], ['M', '^']))
                conslist.append(IfAllThenOneConstraint('m_vert_d', [m, water], [down], ['M', '.'], ['M', 'v']))

    # Ship length cap (extra pruning, not required for correctness): no
    # run of longest+1 consecutive ship cells, where longest is the
    # biggest ship type the puzzle actually uses.
    longest = max([i + 1 for i in range(4) if ship_targets[i] > 0] or [1])
    run = longest + 1
    for r in range(1, size - 1):
        for c in range(1, size - run):
            conslist.append(NValuesConstraint('hrun', [bool_at(r, c + k) for k in range(run)], [1], 0, longest))
    for c in range(1, size - 1):
        for r in range(1, size - run):
            conslist.append(NValuesConstraint('vrun', [bool_at(r + k, c) for k in range(run)], [1], 0, longest))

    # Part counts implied by the fleet (extra pruning; sound because every
    # ship has exactly one start, one end, and length-2 middles). These do
    # not pin down the fleet completely, so fleet_matches still filters.
    subs, destroyers, cruisers, battleships = ship_targets
    long_ships = destroyers + cruisers + battleships
    interior = [sym_at(r, c) for r in range(1, size - 1) for c in range(1, size - 1)]
    conslist.append(NValuesConstraint('subs', interior, ['S'], subs, subs))
    conslist.append(NValuesConstraint('starts', interior, ['<', '^'], long_ships, long_ships))
    conslist.append(NValuesConstraint('ends', interior, ['>', 'v'], long_ships, long_ships))
    conslist.append(NValuesConstraint('middles', interior, ['M'], cruisers + 2 * battleships,
                                      cruisers + 2 * battleships))

    # Battleship count. A battleship is the only ship with two adjacent
    # 'M' cells, and it has exactly one such pair. An auxiliary 0/1
    # variable per adjacent interior pair is 1 iff both cells are 'M'
    # (a 3-variable table), and exactly `battleships` of them are 1.
    # With the counts above this fixes every ship type: cruisers =
    # middles - 2 * battleships, destroyers = starts - cruisers -
    # battleships. Auxiliary names are below every Boolean name, so
    # solution_grid ignores them.
    syms = ['.', 'S', '<', '^', 'v', 'M', '>']
    pair_table = [[a, b, 1 if a == 'M' and b == 'M' else 0] for a in syms for b in syms]
    pair_vars = []
    for r in range(1, size - 1):
        for c in range(1, size - 1):
            for (r2, c2) in ((r, c + 1), (r + 1, c)):
                if r2 < size - 1 and c2 < size - 1:
                    p = Variable(str(-1 - size * size - len(pair_vars)), [0, 1])
                    varlist.append(p)
                    pair_vars.append(p)
                    conslist.append(TableConstraint('mm_pair', [sym_at(r, c), sym_at(r2, c2), p], pair_table))
    conslist.append(NValuesConstraint('battleships', pair_vars, [1], battleships, battleships))

    csp = CSP('battleship', varlist, conslist)
    # GAC search. The part counts above already imply the fleet, but
    # fleet_matches stays as the final check, as the handout asks: the
    # accept callback rejects any completion whose fleet is wrong and the
    # search moves on. That is the same as enumerating every completion
    # (allSolutions True) and filtering, but it stops at the first
    # completion that matches. 'domwdeg' is MRV weighted by how often a
    # variable's constraints caused a wipe-out (see backtracking.py).
    def fleet_ok(solution):
        return fleet_matches(solution_grid(solution, size), ship_targets)

    # Fleet pruning during search (sound: it only looks at cells whose
    # current domain is a single symbol, which can no longer change in
    # this branch). A ship that starts with a fixed '<' or '^' is at least
    # as long as its fixed run; if that run already ends with a fixed
    # '>' or 'v', its length is exact. Fail if more ships are exactly L
    # long than the target, or more ships are at least L long than the
    # fleet has ships of length >= L.
    sym_grid = [[sym_at(r, c) for c in range(size)] for r in range(size)]
    at_least_target = [sum(ship_targets[k] for k in range(L, 4)) for L in range(4)]

    def fixed(r, c):
        v = sym_grid[r][c]
        if v.isAssigned():
            return v.getValue()
        dom = v.curDomain()
        return dom[0] if len(dom) == 1 else None

    def fleet_feasible():
        exact = [0, 0, 0, 0]
        at_least = [0, 0, 0, 0]
        for r in range(1, size - 1):
            for c in range(1, size - 1):
                ch = fixed(r, c)
                if ch == 'S':
                    length, done = 1, True
                elif ch == '<' or ch == '^':
                    dr, dc = (0, 1) if ch == '<' else (1, 0)
                    end = '>' if ch == '<' else 'v'
                    length = 1
                    rr, cc = r + dr, c + dc
                    while fixed(rr, cc) == 'M':
                        length += 1
                        rr, cc = rr + dr, cc + dc
                    done = fixed(rr, cc) == end
                    length += 1  # the end cell, fixed or still to come
                else:
                    continue
                if length > 4:
                    return False
                if done:
                    exact[length - 1] += 1
                    if exact[length - 1] > ship_targets[length - 1]:
                        return False
                for L in range(length):
                    at_least[L] += 1
                    if at_least[L] > at_least_target[L]:
                        return False
        return True

    solutions, num_nodes = bt_search('GAC', csp, 'domwdeg', False, False, fleet_ok, fleet_feasible)
    with open(outputfile, 'w') as out:
        for solution in solutions:
            # Write one grid whose fleet matches ship_targets, and nothing else.
            if fleet_ok(solution):
                grid = solution_grid(solution, size)
                for i in range(1, size - 1):
                    out.write(''.join(grid[i][1:size - 1]) + '\n')
                break


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--inputfile",
        type=str,
        required=True,
        help="The input file that contains the puzzles."
    )
    parser.add_argument(
        "--outputfile",
        type=str,
        required=True,
        help="The output file that contains the solution."
    )
    args = parser.parse_args()
    solve_battleship(args.inputfile, args.outputfile)
