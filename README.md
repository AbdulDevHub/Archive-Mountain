# Xianxia Ascension: A 3D Cultivation Habit Tracker

## Project Overview

Ascension turns daily habits into a cultivation journey from Xianxia fantasy. You define your own habits (reading, training, studying…) and each one you check off earns **qi**. When enough qi gathers, you **break through** to the next of six realms, and a lightning tribulation lifts the camera up into a new 3D world: from a dusky mortal valley, through a blossom gorge, a misty lake palace, stone pillars above a sea of clouds, floating islands, and finally a black-and-gold cosmic summit.

Realms you have passed stay below you to revisit; realms above stay hidden in cloud until you earn them. Missing days slowly drains qi, but you never fall back a realm, so it pushes without punishing. Everything is stored privately in your browser, with a backup file you can export and restore.

The whole world is built in code (procedural geometry and painterly shaders) with React Three Fiber, so it loads fast and every element can react to your progress.

## Run it

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173. Add `?debug` to the URL to add test qi and watch a breakthrough.

## Tests

```sh
pnpm test
```
