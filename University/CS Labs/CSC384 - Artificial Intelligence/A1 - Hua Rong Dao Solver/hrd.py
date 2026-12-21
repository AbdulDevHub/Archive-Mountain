# CSC384 Assignment 1, Question 2: Hua Rong Dao solver (DFS and A* with multiple-path pruning).
# GenAI citation: drafted with Google Gemini 3.8 Flash (Antigravity); audited and revised
# with Claude (Anthropic) (leaner DFS memory use, stronger heuristic). See A1GenAI.pdf.
import argparse
import sys
import heapq
import re

#====================================================================================

char_single = '2'

class Piece:
    """
    This represents a piece on the Hua Rong Dao puzzle.
    """
    __slots__ = ("is_2_by_2", "is_single", "coord_x", "coord_y", "orientation")

    def __init__(self, is_2_by_2, is_single, coord_x, coord_y, orientation):
        """
        :param is_2_by_2: True if the piece is a 2x2 piece and False otherwise.
        :type is_2_by_2: bool
        :param is_single: True if this piece is a 1x1 piece and False otherwise.
        :type is_single: bool
        :param coord_x: The x coordinate of the top left corner of the piece.
        :type coord_x: int
        :param coord_y: The y coordinate of the top left corner of the piece.
        :type coord_y: int
        :param orientation: The orientation of the piece (one of 'h' or 'v') 
            if the piece is a 1x2 piece. Otherwise, this is None
        :type orientation: str
        """

        self.is_2_by_2 = is_2_by_2
        self.is_single = is_single
        self.coord_x = coord_x
        self.coord_y = coord_y
        self.orientation = orientation

    def set_coords(self, coord_x, coord_y):
        """
        Move the piece to the new coordinates. 

        :param coord_x: The new x coordinate.
        :type coord_x: int
        :param coord_y: The new y coordinate.
        :type coord_y: int
        """

        self.coord_x = coord_x
        self.coord_y = coord_y

    def clone_with_move(self, dx, dy):
        """
        Create a new Piece offset by dx and dy.
        """
        return Piece(
            self.is_2_by_2,
            self.is_single,
            self.coord_x + dx,
            self.coord_y + dy,
            self.orientation
        )

    def __repr__(self):
        return '{} {} {} {} {}'.format(self.is_2_by_2, self.is_single, \
            self.coord_x, self.coord_y, self.orientation)

class Board:
    """
    Board class for setting up the playing board.
    """
    __slots__ = ("width", "height", "pieces", "grid", "key")

    def __init__(self, height, pieces):
        """
        :param pieces: The list of Pieces
        :type pieces: List[Piece]
        """

        self.width = 4
        self.height = height
        self.pieces = pieces

        # self.grid is a 2-d (size * size) array automatically generated
        # using the information on the pieces when a board is being created.
        # A grid contains the symbol for representing the pieces on the board.
        self.grid = []
        self.__construct_grid()

        self.key = "".join("".join(row) for row in self.grid)

    # customized eq for object comparison.
    def __eq__(self, other):
        if isinstance(other, Board):
            return self.key == other.key
        return False

    def __hash__(self):
        return hash(self.key)

    def __construct_grid(self):
        """
        Called in __init__ to set up a 2-d grid based on the piece location information.
        """

        for i in range(self.height):
            line = []
            for j in range(self.width):
                line.append('.')
            self.grid.append(line)

        for piece in self.pieces:
            if piece.is_2_by_2:
                self.grid[piece.coord_y][piece.coord_x] = '1'
                self.grid[piece.coord_y][piece.coord_x + 1] = '1'
                self.grid[piece.coord_y + 1][piece.coord_x] = '1'
                self.grid[piece.coord_y + 1][piece.coord_x + 1] = '1'
            elif piece.is_single:
                self.grid[piece.coord_y][piece.coord_x] = char_single
            else:
                if piece.orientation == 'h':
                    self.grid[piece.coord_y][piece.coord_x] = '<'
                    self.grid[piece.coord_y][piece.coord_x + 1] = '>'
                elif piece.orientation == 'v':
                    self.grid[piece.coord_y][piece.coord_x] = '^'
                    self.grid[piece.coord_y + 1][piece.coord_x] = 'v'
      
    def display(self):
        """
        Print out the current board.
        """
        for i, line in enumerate(self.grid):
            for ch in line:
                print(ch, end='')
            print()
        

class State:
    """
    State class wrapping a Board with some extra current state information.
    Note that State and Board are different. Board has the locations of the pieces. 
    State has a Board and some extra information that is relevant to the search: 
    heuristic function, f value, current depth and parent.
    """
    __slots__ = ("board", "hfn", "f", "depth", "parent", "h")

    def __init__(self, board, hfn, f, depth, parent=None):
        """
        :param board: The board of the state.
        :type board: Board
        :param hfn: The heuristic function.
        :type hfn: Optional[Heuristic]
        :param f: The f value of current state.
        :type f: int
        :param depth: The depth of current state in the search tree.
        :type depth: int
        :param parent: The parent of current state.
        :type parent: Optional[State]
        """
        self.board = board
        self.hfn = hfn
        self.f = f
        self.depth = depth
        self.parent = parent
        self.h = f - depth if f is not None else 0

    def __lt__(self, other):
        if self.f != other.f:
            return self.f < other.f
        return self.h < other.h


def read_from_file(filename):
    """
    Load initial board from a given file.

    :param filename: The name of the given file.
    :type filename: str
    :return: (initial_board, goal_board)
    :rtype: (Board, Board)
    """

    with open(filename, "r") as puzzle_file:
        content = puzzle_file.read().strip()

    # Split initial state and goal state by empty line
    parts = re.split(r'\n\s*\n', content)
    init_lines = [line.strip() for line in parts[0].splitlines() if line.strip()]
    goal_lines = [line.strip() for line in parts[1].splitlines() if line.strip()]

    return parse_lines(init_lines), parse_lines(goal_lines)


def parse_lines(lines):
    """Build a Board from a list of grid strings (4 characters per row)."""
    height = len(lines)
    pieces = []
    seen_2by2 = set()
    for y, line in enumerate(lines):
        for x, ch in enumerate(line):
            if ch == '1':
                if (x, y) not in seen_2by2:
                    pieces.append(Piece(True, False, x, y, None))
                    seen_2by2.update([(x, y), (x + 1, y), (x, y + 1), (x + 1, y + 1)])
            elif ch == char_single:
                pieces.append(Piece(False, True, x, y, None))
            elif ch == '^':
                pieces.append(Piece(False, False, x, y, 'v'))
            elif ch == '<':
                pieces.append(Piece(False, False, x, y, 'h'))
    return Board(height, pieces)


def grid_to_string(grid):
    string = ""
    for i, line in enumerate(grid):
        for ch in line:
            string += ch
        string += "\n"
    return string


def goal_test(state, goal_board):
    """
    Returns True if the state matches the goal board, False otherwise.
    """
    return state.board.key == goal_board.key


def _min_matching(cur, goal):
    """Min-cost assignment (Manhattan) between equal-size point lists (Hungarian algorithm)."""
    n = len(cur)
    if n == 0:
        return 0
    if n == 1:
        return abs(cur[0][0] - goal[0][0]) + abs(cur[0][1] - goal[0][1])
    INF = float('inf')
    cost = [[abs(a[0] - b[0]) + abs(a[1] - b[1]) for b in goal] for a in cur]
    u = [0] * (n + 1)
    v = [0] * (n + 1)
    p = [0] * (n + 1)
    way = [0] * (n + 1)
    for i in range(1, n + 1):
        p[0] = i
        j0 = 0
        minv = [INF] * (n + 1)
        used = [False] * (n + 1)
        while True:
            used[j0] = True
            i0, delta, j1 = p[j0], INF, 0
            for j in range(1, n + 1):
                if not used[j]:
                    cur_c = cost[i0 - 1][j - 1] - u[i0] - v[j]
                    if cur_c < minv[j]:
                        minv[j], way[j] = cur_c, j0
                    if minv[j] < delta:
                        delta, j1 = minv[j], j
            for j in range(n + 1):
                if used[j]:
                    u[p[j]] += delta
                    v[j] -= delta
                else:
                    minv[j] -= delta
            j0 = j1
            if p[j0] == 0:
                break
        while True:
            j1 = way[j0]
            p[j0] = p[j1]
            j0 = j1
            if j0 == 0:
                break
    return -v[0]


_match_cache = {}


def _cached_matching(cur, goal):
    key = (tuple(sorted(cur)), tuple(goal))
    val = _match_cache.get(key)
    if val is None:
        val = _min_matching(cur, goal)
        _match_cache[key] = val
    return val


def heuristic(board, goal_board):
    """
    Consistent and admissible: for each piece type (2x2, horizontal, vertical, single),
    the minimum-cost matching of current to goal top-left positions under Manhattan distance.
    Every move shifts one piece by one cell, so the sum changes by at most 1 per move.
    """
    total = 0
    for pred in (lambda p: p.is_2_by_2,
                 lambda p: p.is_single,
                 lambda p: not p.is_2_by_2 and not p.is_single and p.orientation == 'h',
                 lambda p: not p.is_2_by_2 and not p.is_single and p.orientation == 'v'):
        cur = [(p.coord_x, p.coord_y) for p in board.pieces if pred(p)]
        goal = [(p.coord_x, p.coord_y) for p in goal_board.pieces if pred(p)]
        if len(cur) == len(goal):
            total += _cached_matching(cur, goal)
    return total


def get_successors(state):
    """
    Generates all valid successor Boards resulting from moving a single piece
    one space in any orthogonal direction into adjacent blank spaces.
    """
    board = state.board
    grid = board.grid
    h, w = board.height, board.width
    successors = []

    for i, p in enumerate(board.pieces):
        x, y = p.coord_x, p.coord_y
        valid_moves = []

        if p.is_single:
            if y > 0 and grid[y - 1][x] == '.':
                valid_moves.append((0, -1))
            if y + 1 < h and grid[y + 1][x] == '.':
                valid_moves.append((0, 1))
            if x > 0 and grid[y][x - 1] == '.':
                valid_moves.append((-1, 0))
            if x + 1 < w and grid[y][x + 1] == '.':
                valid_moves.append((1, 0))

        elif p.is_2_by_2:
            if y > 0 and grid[y - 1][x] == '.' and grid[y - 1][x + 1] == '.':
                valid_moves.append((0, -1))
            if y + 2 < h and grid[y + 2][x] == '.' and grid[y + 2][x + 1] == '.':
                valid_moves.append((0, 1))
            if x > 0 and grid[y][x - 1] == '.' and grid[y + 1][x - 1] == '.':
                valid_moves.append((-1, 0))
            if x + 2 < w and grid[y][x + 2] == '.' and grid[y + 1][x + 2] == '.':
                valid_moves.append((1, 0))

        elif p.orientation == 'h':
            if y > 0 and grid[y - 1][x] == '.' and grid[y - 1][x + 1] == '.':
                valid_moves.append((0, -1))
            if y + 1 < h and grid[y + 1][x] == '.' and grid[y + 1][x + 1] == '.':
                valid_moves.append((0, 1))
            if x > 0 and grid[y][x - 1] == '.':
                valid_moves.append((-1, 0))
            if x + 2 < w and grid[y][x + 2] == '.':
                valid_moves.append((1, 0))

        elif p.orientation == 'v':
            if y > 0 and grid[y - 1][x] == '.':
                valid_moves.append((0, -1))
            if y + 2 < h and grid[y + 2][x] == '.':
                valid_moves.append((0, 1))
            if x > 0 and grid[y][x - 1] == '.' and grid[y + 1][x - 1] == '.':
                valid_moves.append((-1, 0))
            if x + 1 < w and grid[y][x + 1] == '.' and grid[y + 1][x + 1] == '.':
                valid_moves.append((1, 0))

        for dx, dy in valid_moves:
            new_pieces = list(board.pieces)
            new_pieces[i] = p.clone_with_move(dx, dy)
            new_board = Board(h, new_pieces)
            successors.append(new_board)

    return successors


def get_solution(goal_state):
    """
    Backtracks from the goal state to the initial state using parent pointers.
    Returns the sequence of states starting from the initial state to the goal state.
    """
    path = []
    curr = goal_state
    while curr is not None:
        path.append(curr)
        curr = curr.parent
    path.reverse()
    return path


def board_from_key(key, height):
    """Rebuild a Board from its 4*height character key."""
    return parse_lines([key[4 * r:4 * r + 4] for r in range(height)])


def dfs_search(initial_board, goal_board):
    """
    Depth-First Search with multiple-path pruning.
    To keep memory low, states are stored compactly as (board key, parent index) and the
    Board is rebuilt only when a state is expanded. A board is marked as seen when it is
    first generated, so each distinct board is pushed at most once; every reachable state
    is still expanded, so the search remains complete.
    """
    height = initial_board.height
    keys = [initial_board.key]
    parents = [-1]
    seen = {initial_board.key}
    frontier = [0]
    goal_key = goal_board.key

    found = -1
    while frontier:
        idx = frontier.pop()
        if keys[idx] == goal_key:
            found = idx
            break
        board = initial_board if idx == 0 else board_from_key(keys[idx], height)
        for succ_board in get_successors(State(board, None, 0, 0, None)):
            if succ_board.key not in seen:
                seen.add(succ_board.key)
                keys.append(succ_board.key)
                parents.append(idx)
                frontier.append(len(keys) - 1)

    if found < 0:
        return None

    path_idx = []
    while found != -1:
        path_idx.append(found)
        found = parents[found]
    path_idx.reverse()

    solution = []
    parent_state = None
    for depth, i in enumerate(path_idx):
        board = initial_board if i == 0 else board_from_key(keys[i], height)
        parent_state = State(board, None, depth, depth, parent_state)
        solution.append(parent_state)
    return solution


def astar_search(initial_board, goal_board):
    """
    A* Search with multiple-path pruning and consistent Manhattan heuristic.
    """
    init_h = heuristic(initial_board, goal_board)
    initial_state = State(initial_board, heuristic, init_h, 0, None)

    frontier = []
    counter = 0
    heapq.heappush(frontier, (initial_state.f, initial_state.h, counter, initial_state))

    explored = {initial_board.key: 0}

    while frontier:
        f, h, _, curr = heapq.heappop(frontier)

        if goal_test(curr, goal_board):
            return get_solution(curr)

        if curr.depth > explored.get(curr.board.key, float('inf')):
            continue

        for succ_board in get_successors(curr):
            succ_g = curr.depth + 1
            if succ_g < explored.get(succ_board.key, float('inf')):
                explored[succ_board.key] = succ_g
                succ_h = heuristic(succ_board, goal_board)
                succ_state = State(succ_board, heuristic, succ_g + succ_h, succ_g, curr)
                counter += 1
                heapq.heappush(frontier, (succ_state.f, succ_state.h, counter, succ_state))

    return None


def solve_puzzle(in_file_name, out_file_name, algo):
    """
    Solve the puzzle using the given type of algorithm.

    :param in_file_name: name of file to read puzzle from (e.g. "med1.txt")
    :type in_file_name: str
    :param out_file_name: name of file to write solution to
    :type out_file_name: str
    :param algo: dfs or astar (or a_star)
    :type algo: str
    """
    board, goal_board = read_from_file(in_file_name)

    algo_normalized = algo.lower().replace("_", "")
    if algo_normalized == 'astar':
        solution = astar_search(board, goal_board)
    elif algo_normalized == 'dfs':
        solution = dfs_search(board, goal_board)
    else:
        raise ValueError(f"Unknown algorithm: {algo}")

    with open(out_file_name, 'w') as f:
        if solution is None:
            f.write("No solution\n")
        else:
            for state in solution:
                for line in state.board.grid:
                    f.write("".join(line) + "\n")
                f.write("\n")


if __name__ == "__main__":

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
    parser.add_argument(
        "--algo",
        type=str,
        required=True,
        choices=['astar', 'dfs'],
        help="The searching algorithm."
    )
    args = parser.parse_args()
    
    solve_puzzle(args.inputfile, args.outputfile, args.algo)