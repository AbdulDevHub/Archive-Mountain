# 🗺️ Map Plotting Search: Who Calls Whom Across Toronto

<img src="./Screenshot.png" alt="A dark map of Toronto with glowing arcs for one person's calls, and a panel with people, months, call length and a monthly bill" width="100%">

A desktop window that draws three months of phone calls over a map of Toronto and lets you search through them. The people and calls are made up. Written in Python with Pygame.

---

## 🎮 Controls

| Input | Action |
| --- | --- |
| Click a person, a month or a neighbourhood | Show only their calls; click again to undo |
| Drag the two handles | Pick how long the calls lasted |
| `↑` `↓` | Previous or next person |
| `←` `→` | Previous or next month |
| `Esc` | Clear everything |

---

## ✨ Features

- **Readable when it's busy**: overlapping calls add up like light, so well-used routes glow instead of turning into a tangle.
- **Direction**: every line runs from orange (the caller) to blue (the receiver). With 80 calls or fewer, a dot travels along each one.
- **Filters that work together**: the numbers next to each name follow the other filters.
- **Monthly bills**: pick a person to see their plan, minutes and what they owe each month.

---

## 🚀 Setup

With [uv](https://docs.astral.sh/uv/), which fetches the packages by itself:

```bash
uv run app.py
```

Or with pip:

```bash
pip install pygame-ce numpy
python app.py
```

Run the tests:

```bash
uv run --with pygame-ce --with numpy python -m unittest discover -s tests
```

---

## ⚙️ How It Works

| File | What it does |
| --- | --- |
| `app.py` | The window: map, panel, mouse and keyboard |
| `phone.py` | People, plans, calls, filters and bills |
| `city.py` | Neighbourhood outlines, and which one a place is in |
| `tools/make_calls.py` | Invents the people and calls |
| `tools/make_map.py` | Shrinks the city's map file to the detail the window needs |

This is a from-scratch rewrite of an earlier course project.

---

## 🙏 Credits

Map: contains information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-license/) (dataset: [Neighbourhoods](https://open.toronto.ca/dataset/neighbourhoods/)). Font: Barlow (SIL Open Font License, see `fonts/`).
