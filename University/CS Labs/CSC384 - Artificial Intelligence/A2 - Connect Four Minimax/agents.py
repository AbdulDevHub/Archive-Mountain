import time
import argparse
from typing import List
from connect_four import State, Game, Player
from copy import deepcopy
from heapq import heappush, heappop
from random import randint


class MinimaxNode:
    """
    One node in the Minimax search tree.

    """
    def __init__(self, state: State, alpha=-1000000, beta=1000000):
        """
        Stores the node's state, (heuristic) value, alpha-beta values, Minimax selection status
        (pruned nodes are not selected), and a dictionary of successor nodes,
        where the keys are possible moves and the values are the successor nodes resulting from those moves

        :param  state: The state associated with this node
        :type state: State
        :param  alpha: Minimax alpha value
        :type state: float
        :param  beta: Minimax beta value
        :type state: float
        """
        self.state = state
        self.was_selected = False
        self.alpha = alpha
        self.beta = beta
        self.value = 0
        self.heur = 0
        self.successors = []

    def __eq__(self, other):
        """
        Recursively compares two MinimaxNodes, producing true if all have the same heuristic value,
        state, and successors. Used by the == operator.

        :param  other: The other MinimaxNode
        :type other: MinimaxNode
        :return: True if the nodes are equal, False otherwise
        :rtype: bool
        """
        return self.state == other.state and self.value == other.value and self.successors == other.successors and \
            self.alpha == other.alpha and self.beta == other.beta



def minimax(node: MinimaxNode, depth: int, max_role: str, heuristic_fn):
    """
    Performs minimax search from the given node out to a maximum depth, when heuristic evaluation is performed.
    Uses alpha-beta pruning.

    :param node: The node that will be the root of this search. This node may be mutated.
    :type node: MinimaxNode
    :param depth: The search depth. When depth is 0, perform a heuristic evaluation.
    :type depth: int
    :param max_role: The maximizing player
    :type max_role: str (one of 'x' or 'o')
    :param heuristic_fn: The heuristic evaluation function to be used at the max search depth
    :type heuristic_fn: Function (State str -> float), which consumes the state to be evaluated and
    :                   the maximizing player's role (either 'x' or 'o')
    :return: A tuple (value, move). value is the Minimax value of the given node.
             move is a column that achieves that value for the player about to move
             (a maximizing choice when it is max_role's turn, otherwise a minimizing choice).
             move is None when the node is terminal or depth is 0.
    :rtype: tuple
    """
    node.was_selected = True
    if node.state.is_terminal or depth == 0:
        node.heur = heuristic_fn(node.state, max_role)
        node.value = node.heur
        return (node.value, None)
    return expand(node, depth, max_role, heuristic_fn)


def child_state(state: State, move: int):
    """
    Produces a new State resulting from playing the given move, leaving the given state untouched.
    """
    board = [col[:] for col in state.board]
    board[move][state.get_first_empty_row(move)] = state.turn
    next_turn = 'o' if state.turn == 'x' else 'x'
    return State(state.num_cols, state.num_rows, next_turn, board)


def expand(node: MinimaxNode, depth: int, max_role: str, heuristic_fn):
    """
    Expands a non-terminal node with depth > 0: generates and heuristically orders its successors
    (best-first for the player to move, ties broken by ascending column), then searches them with
    alpha-beta pruning. Successors cut off by pruning stay in node.successors with was_selected False.
    """
    state = node.state
    is_max = state.turn == max_role
    leaf_level = depth - 1 == 0

    children = []
    for move in state.get_legal_moves():
        child = MinimaxNode(child_state(state, move))
        child.heur = heuristic_fn(child.state, max_role)
        if leaf_level or child.state.is_terminal:
            child.value = child.heur
        children.append((move, child))
    # Python's sort is stable (also with reverse=True), so ties keep ascending column order
    children.sort(key=lambda mc: mc[1].heur, reverse=is_max)
    node.successors = children

    value = -float('inf') if is_max else float('inf')
    best_move = None
    for move, child in children:
        child.alpha = node.alpha
        child.beta = node.beta
        if leaf_level or child.state.is_terminal:
            child.was_selected = True
            v = child.value
        else:
            v, _ = expand_selected(child, depth - 1, max_role, heuristic_fn)
        if is_max:
            if v > value:
                value, best_move = v, move
            node.alpha = max(node.alpha, value)
        else:
            if v < value:
                value, best_move = v, move
            node.beta = min(node.beta, value)
        if node.alpha >= node.beta:
            break

    node.value = value
    return (value, best_move)


def expand_selected(node: MinimaxNode, depth: int, max_role: str, heuristic_fn):
    node.was_selected = True
    return expand(node, depth, max_role, heuristic_fn)



def three_line_heur(state: State, max_role: str):
    """
    Performs a heuristic evaluation of the given state, equal to the number of three-in-a-rows for the
    maximizing player minus the number of three-in-a-rows for the minimizing player.
    If the state is terminal, gives the true evaluation instead (100 if the maximizer has won,
    0 for a draw, or -100 if the minimizer has won)

    :param state: The state to evaluate
    :type state: State
    :param max_role: The role of the maximizing player
    :type max_role: str (one of 'x' or 'o')
    :return: The evaluation of the given state
    :rtype: float
    """
    if state.is_terminal:
        if state.winner == '':
            return 0
        elif state.winner == max_role:
            return 100
        else:
            return -100

    min_role = 'o' if max_role == 'x' else 'x'
    board = state.board
    cols, rows = state.num_cols, state.num_rows
    counts = {'x': 0, 'o': 0}
    for c in range(cols):
        for r in range(rows):
            piece = board[c][r]
            if piece == '.':
                continue
            # horizontal, diagonal up-right, vertical, diagonal up-left (each window counted once)
            for dc, dr in ((1, 0), (1, 1), (0, 1), (-1, 1)):
                c2, r2 = c + 2 * dc, r + 2 * dr
                if 0 <= c2 < cols and 0 <= r2 < rows and \
                        board[c + dc][r + dr] == piece and board[c2][r2] == piece:
                    counts[piece] += 1
    return counts[max_role] - counts[min_role]


def zero_heur(state: State, max_role: str):
    """
    Produces 0 for any non-terminal state.
    If the state is terminal, gives the true evaluation instead (100 if the maximizer has won,
    0 for a draw, or -100 if the minimizer has won)

    :param state: The state to evaluate
    :type state: State
    :param max_role: The role of the maximizing player
    :type max_role: str (one of 'x' or 'o')
    :return: The evaluation of the given state
    :rtype: int
    """

    #If the state is terminal, give the true evaluation
    if state.is_terminal:
        if state.winner == '':
            return 0
        elif state.winner == max_role:
            return 100
        else:
            return -100

    #If the state is not terminal, produce 0
    return 0



def my_heuristic(state: State, max_role: str):
    """
    Performs a heuristic evaluation of the given state.
    If the state is terminal, gives the true evaluation instead (100 if the maximizer has won,
    0 for a draw, or -100 if the minimizer has won)

    :param state: The state to evaluate
    :type state: State
    :param max_role: The role of the maximizing player
    :type max_role: str (one of 'x' or 'o')
    :return: The evaluation of the given state
    :rtype: float
    """
    if state.is_terminal:
        if state.winner == '':
            return 0
        elif state.winner == max_role:
            return 100
        else:
            return -100

    min_role = 'o' if max_role == 'x' else 'x'
    board = state.board
    cols, rows = state.num_cols, state.num_rows

    # Every four-cell window that still can become a four-in-a-row for one side only is scored by how many
    # pieces that side already has in it. Windows holding both colours are dead and score nothing.
    window_score = (0, 1, 4, 16)
    score = 0
    for c in range(cols):
        for r in range(rows):
            for dc, dr in ((1, 0), (1, 1), (0, 1), (-1, 1)):
                c_end, r_end = c + 3 * dc, r + 3 * dr
                if not (0 <= c_end < cols and 0 <= r_end < rows):
                    continue
                mine = theirs = 0
                for k in range(4):
                    piece = board[c + k * dc][r + k * dr]
                    if piece == max_role:
                        mine += 1
                    elif piece == min_role:
                        theirs += 1
                if mine and not theirs:
                    score += window_score[mine]
                elif theirs and not mine:
                    score -= window_score[theirs]

    # Pieces in the centre columns take part in more potential fours
    for c in range(cols):
        weight = 3 - abs(c - cols // 2)
        for r in range(rows):
            piece = board[c][r]
            if piece == max_role:
                score += weight
            elif piece == min_role:
                score -= weight

    # Keep non-terminal evaluations strictly inside (-100, 100)
    return max(-99, min(99, score))



def print_tree(root: MinimaxNode):
    """
    Prints out a Minimax tree in a human-readable format. Used for debugging.
    Note that IDs are just for readability, and are not part of the actual tree.

    :param root: The root of the Minimax tree to print
    :type root: MinimaxNode
    """
    nextID = 0
    stack = []
    stack.append((nextID, root))
    nextID += 1
    while len(stack) > 0:
        currID, currNode = stack.pop()
        print("Node ID: " + str(currID))
        print("Selected?: " + str(currNode.was_selected))
        print("Minimax Value: " + str(currNode.value))
        print("Heuristic Value: " + str(currNode.heur))
        print("Alpha: " + str(currNode.alpha))
        print("Beta: " + str(currNode.beta))
        succ = []
        temp_list = []
        for (move, s) in currNode.successors:
            succ.append((move, "ID: " + str(nextID)))
            temp_list.append((nextID, s))
            nextID += 1
        for (nodeID, s) in reversed(temp_list):
            stack.append((nodeID, s))

        print("Successors: " + str(succ))
        print("Board:")
        currNode.state.display()
        print()



class MinimaxPlayer(Player):
    """
    An agent that uses minimax to select moves.

    """

    def __init__(self, depth: int, heuristic_fn, display=True):
        """
        Stores minimax parameters

        :param depth: The depth at which search is terminated and a heuristic evaluation is performed
        :type depth: int
        :param heuristic_fn: The heuristic evaluation function to be used at the max search depth
        :type heuristic_fn: Function (State str -> float), which consumes the state to be evaluated and
        :           the maximizing player's role (either 'x' or 'o')
        :param display: If true, print board every play
        :type display: bool
        """
        self.role = ''
        self.depth = depth
        self.heuristic_fn = heuristic_fn
        self.display = display

    def initialize(self, role: str):
        """
        This function is called once for each agent at the beginning of a game, before any moves are made

        :param role: The role of the player
        :type role: str (one of 'x' or 'o')
        """
        self.role = role

    def play(self, state: State):
        """
        This function is called every time it is the player's turn. It produces the column number that a
        piece should be dropped into

        :param state: the game's current State
        :type state: State
        :return: A column number representing a valid move to be played
        :rtype: int
        """
        if self.display:
            state.display()
        root = MinimaxNode(state)
        _, move = minimax(root, self.depth, self.role, self.heuristic_fn)
        return move



class FirstMovePlayer(Player):
    """
    An agent that always plays the first legal move.

    """

    def initialize(self, role: str):
        pass

    def play(self, state: State):
        state.display()
        return state.get_legal_moves()[0]



class RandomPlayer(Player):
    """
    An agent that always plays a random move.

    """

    def initialize(self, role: str):
        pass

    def play(self, state: State):
        state.display()
        moves = state.get_legal_moves()
        return moves[randint(0,len(moves)-1)]


class HumanPlayer(Player):
    """
    An agent that allows you to play by keyboard input!

    """

    def initialize(self, role: str):
        pass

    def play(self, state: State):
        state.display()
        moves = state.get_legal_moves()
        valid = False
        col = -1
        while not valid:
            str = input("Enter a column number in the range [0,6]: ")
            try:
                col = int(str)
                if col in moves:
                    valid = True
                else:
                    print("Selected column is not valid.")
            except ValueError:
                print("Unable to parse input.")
        return col



if __name__ == "__main__":

    # This is the code that gets run when you run this file. You can set up games to be played here.

    # Here are some more examples of game initialization:
    # game = Game(MinimaxPlayer(4, three_line_heur), MinimaxPlayer(4, zero_heur))
    # game = Game(RandomPlayer(), FirstMovePlayer())
    game = Game(HumanPlayer(), RandomPlayer())
    winner = game.play_game()
    game.display()