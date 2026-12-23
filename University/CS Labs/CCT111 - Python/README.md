# CCT111: First Python Programs

Three small programs from my first Python course at the University of Toronto Mississauga (Winter 2022). Run them from inside this folder.

| File | What it does |
| --- | --- |
| [Hangman.py](Hangman.py) | Hangman in the terminal, with ten chances to guess the word |
| [Avocado Frenzy.py](Avocado%20Frenzy.py) | Four charts of avocado sales and prices in the United States, 2015 to 2018 |
| [Richter Conversion.py](Richter%20Conversion.py) | Turns an earthquake's Richter value into joules and tons of TNT |

```bash
uv run Hangman.py
uv run --with pandas --with matplotlib "Avocado Frenzy.py"
uv run "Richter Conversion.py"
```

The avocado data comes from the Hass Avocado Board, by way of [Kaggle](https://www.kaggle.com/datasets/neuromusic/avocado-prices). The essay that goes with it is on [Inside The Mountain](https://archive-mountain.netlify.app/inside/#papers).
