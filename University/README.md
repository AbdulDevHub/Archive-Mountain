# Exceptional University Projects 🎓💻

This repository is a curated collection of **notable software projects, labs, and assignments** completed during my time at the **University of Toronto Mississauga**. It highlights my work across **Java, Python, SQL, RISC-V Assembly, HTML/CSS/JavaScript, object-oriented design, design patterns, data structures, algorithms, databases, distributed systems, machine learning, theory of computation, and interactive media**.

Rather than serving as a single application, this repo acts as a **portfolio of academic and technical growth**, showcasing both small foundational exercises and larger, system-level projects.

---

## 📂 Repository Overview

The repository is organized into several major projects and collections:

- **Boggle Game** — Word game playable in the browser, with the original Java console version
- **Computer Science Labs & Assignments** — Python, Java, RISC-V Assembly, SQL, and Turing machine labs covering OOP, design patterns, data structures, computer architecture, databases, machine learning, and theory of computation
- **Shadow In The Dark** — Horror game written in RISC-V assembly, playable in the browser
- **Inventory Server** — Distributed microservice backend with load balancing, caching, and persistence
- **Map Plotting & Search** — Phone calls over a map of Toronto, with filters and bills, in Python
- **The Twine Interview** — Interactive narrative game exploring bias and decision-making
- **[Papers And Slides](./Papers%20And%20Slides)** — Essays, design studies, slide decks and a podcast, readable page by page on [Inside The Mountain](https://archive-mountain.netlify.app/inside/#papers)
- **Merged-In Projects** — Pygame arcade shooter, interactive web exhibition, Huffman compression tool, Reddit data analysis, and Tkinter task manager

Each section below links directly to its folder and explains its technical focus.

---

## 🔗 Merged-In Projects

These projects started as their own GitHub repositories and were merged into this one with `git subtree`, keeping every original commit, author, and date. Each folder has its own README.

| Project | What it is | Tech |
| --- | --- | --- |
| **[Space-Invaders](./Space-Invaders)** | Enhanced arcade shooter with spawning enemies, a giant final boss, dynamic music, and power-ups | Python, Pygame |
| **[Console-Wars](./Console-Wars)** | Interactive digital exhibition on the console wars between Nintendo, Sega, Sony, and Microsoft (1989–2005) | HTML, CSS, JavaScript, Anime.js, Plyr.js |
| **[Huffman-Zip](./Huffman-Zip)** | Makes any file smaller and restores it exactly, as a [web page](https://archive-mountain.netlify.app/University/Huffman-Zip/) that draws the tree and a command-line tool | JavaScript, Python |
| **[Many Hands](./Many%20Hands)** | Paints a mountain lake with 1 to 8 processor cores and [replays who worked and who waited](https://archive-mountain.netlify.app/University/Many%20Hands/), with seven more live experiments in parallel computing | JavaScript, Web Workers, WebGPU |
| **[Reddit-Housing-Research](./Reddit-Housing-Research)** | Research project on public sentiment about Canadian housing, with sentiment analysis and topic modelling of Reddit data | Python, PRAW, Pandas, NLTK, Gensim, pyLDAvis, Jupyter |
| **[Todoist](./Todoist)** | Desktop task manager with create/edit/delete, saving, reminders, and activity-tracking graphs | Python, Tkinter, Matplotlib |

To merge in another project with its full history (leave out `--squash` so the original commits and their contribution-graph dates are kept):

```bash
git subtree add --prefix=Repository-Name https://github.com/AbdulDevHub/Repository-Name main
```

---

## 🎲 Boggle Game (Java And JavaScript)

📁 `Boggle Game/` — [Full README](./Boggle%20Game/README.md)

The **Boggle word game**, first written in Java for the console and then rebuilt for the browser with dice you can drag across. [Play it here](https://archive-mountain.netlify.app/University/Boggle%20Game/).

### Key Features

- Object-oriented design with clear separation of concerns
- Dictionary-based word validation
- Persistent storage for saved games and scores
- Unit tests to verify correctness
- Modular architecture (game logic, grid, stats, storage)
- Browser version with 3D dice, a sand timer, turns for up to four players, and a search that finds every word on the board

### Technologies & Concepts

- Java and JavaScript
- OOP principles
- File I/O
- Unit testing
- Data persistence

### Screenshot

![Boggle Game Screenshot](./Boggle%20Game/Screenshot.png)

---

## 🧪 Computer Science Labs & Assignments

📁 `CS Labs/`

A comprehensive collection of labs across **core computer science courses**, covering programming fundamentals, data structures, algorithms, computer architecture, databases, machine learning, and theory of computation.

---

### 📁 CCT111 - Python

First Python programs: Hangman, avocado sales charts and an earthquake converter.

---

### 📁 CSC148 - Python

Python labs covering core computer science concepts and data structures.

#### Topics Covered

- Object-Oriented Programming
- Abstract Data Types
- Recursion & Iteration
- Trees, BSTs, Linked Lists
- Sorting algorithms (TimSort)
- Testing & test-driven development

#### Notable Highlights

- **Tree & BST Implementation** (Lab08, Lab09)
- **Recursive List Structures** (Lab06, Lab07)
- **Performance Profiling** (Lab09)
- **TimSort Implementation** (Lab11)

---

### 📁 CSC207 - Java

Java labs emphasizing object-oriented design and software design patterns.

#### Topics Covered

- Object-Oriented Programming (Java)
- Design Patterns:
  - Adapter Pattern
  - Decorator Pattern
  - Observer Pattern
  - Visitor Pattern
- Testing & test-driven development
- Event-driven programming

#### Notable Highlights

- **AST Expression Evaluator** (Lab07) — Visitor pattern implementation
- **Tree Visualization & Filtering** (Lab05) — Event handling and data visualization
- **Braille Translator** (Lab04) — Character encoding and translation
- **Design Pattern Implementations** (Lab06, Lab08, Lab09, Lab10)

---

### 📁 CSC258 - Assembly (RISC-V)

RISC-V assembly projects demonstrating low-level programming, processor behavior, memory systems, pipelining, and performance optimization.

All programs were written and tested using [**CPU-Lator**](https://cpulator.01xz.net/?sys=rv32-spim) and [**Ripes**](https://ripes.me/).

#### Labs Covered

- **Lab 1** — Basic I/O and Arithmetic
- **Lab 2** — Branching and Loops
- **Lab 3** — Arrays and Functions
- **Lab 4** — Recursion and Stack Management
- **Lab 5** — Datapath and Control Signals
- **Lab 6** — Pipelining and Hazards
- **Lab 7** — Cache Performance and Optimization

#### Key Concepts

- RISC-V instruction set architecture
- Function calls and stack frames
- Recursive algorithms in assembly
- 5-stage pipelined processor (IF, ID, EX, MEM, WB)
- Data hazards and forwarding
- Cache locality and memory optimization
- Syscall interface and I/O operations

---

### 📁 CSC311 - Machine Learning

Python labs applying core machine learning algorithms to real-world data (including the NHANES heart-disease dataset), using NumPy, Pandas, Scikit-Learn, and Matplotlib in Jupyter notebooks. Each lab pairs a starter notebook with a fully solved reference notebook.

#### Topics Covered

- NumPy/Pandas fundamentals, vectorization, and data preprocessing
- Supervised learning: k-Nearest Neighbors, Linear & Logistic Regression, Decision Trees, SVMs
- Ensemble methods: Random Forests, Bagging, Boosting
- Unsupervised learning: K-Means clustering, PCA / dimensionality reduction
- Model evaluation (accuracy, precision, recall, train/validation/test splits)

#### Notable Highlights

- **k-NN Classification & EDA** (Lab02) — exploratory data analysis and distance-based classification on the NHANES heart-disease dataset
- **Linear & Logistic Regression** (Lab03, Lab04) — closed-form and gradient-descent regression, plus binary classification with cross-entropy loss
- **Decision Trees & SVMs** (Lab06, Lab07) — information gain/entropy-based splitting and margin-maximizing classifiers with the kernel trick
- **Ensemble Learning** (Lab08) — Random Forests, bagging, and boosting on a train/validation/test pipeline
- **Unsupervised Learning** (Lab10) — K-Means clustering and PCA for dimensionality reduction

---

### 📁 CSC343 - Database

Relational database design and theory using **PostgreSQL**, from writing schemas and queries to normalization and transaction processing.

#### Topics Covered

- Schema definition (DDL) with primary/foreign keys and `CHECK` constraints
- Data manipulation (DML) and SQL queries run through `psql`
- Functional dependencies, attribute closure, and candidate keys
- Normalization: minimal covers, BCNF decomposition, and 3NF
- Transactions: serializability, recoverability, two-phase locking, and isolation levels

#### Notable Highlights

- **Community Library Schema** (Lab 1) — DDL for a library domain (`starter.ddl`) with tables, keys, and integrity constraints
- **Sample Data & DML** (Lab 2) — populating and querying the library schema (`Tutorial2-SQL.dml`)
- **Normalization Report** (Checkpoint 4) — closure and candidate key, minimal cover, BCNF decomposition, and a 3NF dependency-preservation check, written in LaTeX
- **Transactions Report** (Checkpoint 5) — precedence graphs and serializability, aborts and recoverability, two-phase locking, choosing an isolation level, and a read–decide–write hazard

---

### 📁 CSC384 - Artificial Intelligence

Python assignments covering the main search and reasoning methods in classical AI. See the [folder README](./CS%20Labs/CSC384%20-%20Artificial%20Intelligence/README.md) for how to run them.

#### Notable Highlights

- **Hua Rong Dao Solver** (A1): solves the sliding-block puzzle with depth-first search and A*
- **Connect Four Player** (A2): Minimax with alpha-beta pruning and a custom board-scoring heuristic
- **Battleship Solitaire Solver** (A3): constraint satisfaction with backtracking and generalized arc consistency
- **Naive Bayes Classifier** (A4): variable elimination on census data, with fairness checks by gender and race

---

### 📁 CSC363 - Turing Machines

Theory of computation labs implementing single-tape and multi-tape **Turing machines** as explicit state-transition tables written in [**Varphi**](https://docs.varphi-lang.com/) (`.vp` format), covering deterministic computation, tape symbol manipulation, and multi-tape coordination.

#### Topics Covered

- Turing machine design via state-transition tables
- Single-tape and multi-tape (dual read/write head) machines
- Binary arithmetic (carry propagation) on a tape
- String comparison across tapes
- Tracing and reverse-engineering machine behavior from transition tables alone

#### Notable Highlights

- **Binary Incrementer** (`binaryIncrementar.vp`) — scans to the end of a binary string, then propagates a carry leftward to increment the value by one, including the overflow case (e.g. `11 + 1 = 100`)
- **Two-Tape Palindrome Checker** (`mystery2.vp`) — copies the input from tape 1 onto tape 2, rewinds tape 1 to the start, then simultaneously scans tape 1 forward and tape 2 backward to verify the input is a palindrome
- **Mystery Machines** (`mystery.vp`, `a1q1.vp`) — larger, undocumented single-tape machines (up to 17 states) used to practice tracing and deducing computed behavior directly from the transition table
- **Hello World Machine** (`hello.vp`) — minimal one-state halting machine used as a baseline sanity check

---

## 🎮 Shadow In The Dark (RISC-V Assembly Game)

📁 `Shadow In The Dark/` — [Full README](./Shadow%20In%20The%20Dark/README.md)

![Shadow In The Dark Banner](./Shadow%20In%20The%20Dark/Banner.png)

A turn-based horror game written in RISC-V assembly (about 1,700 lines). Find the match and light the candle before your fear reaches 100, while a shadow follows you.

[Play it in the browser](https://archive-mountain.netlify.app/University/Shadow%20In%20The%20Dark/index.html): the page assembles the original source and runs it on a small RISC-V processor written in JavaScript.

**Highlights:**

- Park and Miller's random number generator, using the upper and lower halves of a multiplication
- Unlimited undo and any number of players, both kept on the program stack
- The same room for every player, with sorted scores and shared ties

See the [project README](./Shadow%20In%20The%20Dark/README.md) for the controls and how it works.

---

## 🧾 Inventory Server (Distributed Systems Project)

📁 `Inventory-Server/`

A large-scale **inventory management backend** built as a distributed microservices system, rebuilt from scratch with a focus on correctness, scalability, and persistence.

### Architecture

- **OrderService** — public-facing entry point, orchestrates orders
- **UserService** — manages users with full CRUD
- **ProductService** — manages products with full CRUD
- **ISCS** (Inter-Service Communication Service) — internal router with Redis caching
- **nginx** — load balancer distributing traffic across OrderService workers
- **PostgreSQL** — persistent storage surviving restarts
- **Redis** — in-memory cache layer reducing database load

### Features

- Fully async REST APIs (FastAPI + asyncpg)
- Redis caching with automatic cache invalidation on writes
- nginx load balancing across multiple OrderService workers
- Race condition protection via PostgreSQL row-level locking (`SELECT FOR UPDATE`)
- Data persistence across restarts via PostgreSQL Docker volume
- System-wide wipe endpoint for clean test runs
- Workload parser with sequential and concurrent modes
- Multi-machine LAN deployment support via config-driven IPs/ports
- Config supports multiple instances per service for horizontal scaling

### Technologies & Concepts

- Python (FastAPI, asyncpg, aiohttp, redis)
- PostgreSQL, Redis
- Docker + Docker Compose
- nginx reverse proxy / load balancing
- Async I/O and connection pooling
- Microservice architecture
- Distributed systems (race conditions, caching, persistence, fault tolerance)

### Architecture Diagram

![Inventory Server Architecture](./Inventory-Server/instructions/inventory_system_architecture.png)

---

## 🗺️ Map Plotting & Search (Python)

📁 `Map-Plotting-Search/`

A Python window that draws **made-up phone calls over a map of Toronto**, with filters and monthly bills.

### Features

- Calls drawn as light that adds up, so busy routes glow
- Filters by person, month, neighbourhood and call length
- Monthly bills for three kinds of plan
- Automated tests

### Technologies

- Python, Pygame and NumPy
- Data visualization
- Open data from the City of Toronto

### Screenshot

![Map Plotting Screenshot](./Map-Plotting-Search/Screenshot.png)

---

## 🎭 The Twine Interview (Interactive Narrative)

📁 `The-Twine-Interview/`

An **interactive narrative game**, first made in Twine and now played in a drawn interview room, that explores **bias, decision-making, and systemic inequality** through branching dialogue and outcomes.

### Highlights

- Multiple characters and story paths
- Dynamic outcomes based on player choices
- Recorded voices, and a room whose light follows the interviewers' mood
- An ending that shows how each candidate was scored
- Social commentary through game design

### Technologies

- JavaScript, HTML and CSS
- Twine (the original version)

### Screenshots

![Interview Home Screen](./The-Twine-Interview/Screenshots/Home.png)
![Interview Main Screen](./The-Twine-Interview/Screenshots/Main.png)

---

## 🛠️ Skills Demonstrated Across This Repository

- **Languages:** Java, Python, SQL, RISC-V Assembly, HTML, CSS, JavaScript
- **Frameworks & Libraries:** FastAPI, Pygame, Tkinter, Twine, Anime.js
- **Databases & Caching:** PostgreSQL, Redis
- **Paradigms:** Object-Oriented Design, Procedural Programming, Low-Level Programming
- **Design Patterns:** Observer, Decorator, Adapter, Visitor
- **Data Structures & Algorithms:** Trees, BSTs, Linked Lists, Stacks, Sorting, Recursion, Pathfinding, Huffman Coding
- **Data Science & NLP:** Pandas, NumPy, Scikit-Learn, Matplotlib, Jupyter, PRAW, NLTK, Gensim (topic modelling)
- **Machine Learning:** k-NN, Regression, Decision Trees, SVMs, Ensemble Methods, Clustering, PCA
- **Database Theory:** ER Modeling, Normalization (BCNF, 3NF), Serializability, Two-Phase Locking
- **Computer Architecture:** Datapath & Control, Pipelining, Cache Performance, Memory Management
- **Theory of Computation:** Turing Machines (single- and multi-tape), State-Transition Design
- **Software Engineering:** Testing, Debugging, Documentation, Version Control (Git, Git Subtrees)
- **System Design:** Microservices, Distributed Systems, Load Balancing, Caching, Docker
- **Interactive Media:** Game Design, Narrative Design, Digital Exhibitions

---

## 📚 Reference Materials

📁 `CS Documentation/`

Contains reference materials used throughout coursework:

- **JAVA OOP 101.txt** — Java object-oriented programming reference
- **Assembly References/**
  - **opcodes.pdf** — RISC-V instruction set reference and opcode formats

---

## 📌 Notes

- Most project folders include their **own README** with implementation-specific details.
- Former standalone repositories are merged in with `git subtree`, so their full commit history lives here.
- This repository is intended for **academic, learning, and portfolio** purposes.
- Code reflects iterative learning and increasing complexity over time.

---

## 📫 Contact

If you'd like to discuss any of these projects, feel free to reach out via GitHub or LinkedIn.
