# CSC384: Introduction to Artificial Intelligence

Python assignments from CSC384 at the University of Toronto Mississauga (Fall 2026). They need Python 3.11 or newer and nothing else. Run each command from inside that assignment's folder.

| Folder | What it does | Main ideas |
| --- | --- | --- |
| [A1 - Hua Rong Dao Solver](A1%20-%20Hua%20Rong%20Dao%20Solver/) | Solves the Hua Rong Dao (Klotski) sliding-block puzzle | Depth-first search, A* with an admissible heuristic, multiple-path pruning |
| [A2 - Connect Four Minimax](A2%20-%20Connect%20Four%20Minimax/) | Plays Connect Four by looking several moves ahead | Minimax, alpha-beta pruning, board-scoring heuristics |
| [A3 - Battleship Solitaire CSP](A3%20-%20Battleship%20Solitaire%20CSP/) | Solves Battleship Solitaire puzzles | Constraint satisfaction, backtracking search, generalized arc consistency |
| [A4 - Naive Bayes](A4%20-%20Naive%20Bayes/) | Predicts salary range from census data and checks the model for bias | Bayesian networks, variable elimination, fairness checks |

```bash
uv run hrd.py --algo astar --inputfile hard1.txt --outputfile out.txt    # A1
uv run agents.py                                                         # A2: you against a random player
uv run battle.py --inputfile input_hard1.txt --outputfile out.txt        # A3
uv run check_solutions.py                                                # A3: check the solver
uv run naive_bayes.py                                                    # A4
uv run autotester.py                                                     # A4: run the tests
```

## Credits

The course staff provided starter code. `connect_four.py`, `csp.py` and `bnetbase.py` are theirs, and the other solution files fill in their templates. The A4 data is a simplified version of the [UCI Adult dataset](https://archive.ics.uci.edu/dataset/2/adult).
