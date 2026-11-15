# Xianxia Ascension: A 3D Cultivation Typing Trainer

![Typing lesson 1 over the Mortal Valley: the glass text card and finger-coloured keyboard float above the 3D dusk valley](docs/screenshot.png)

## Project Overview

Ascension teaches touch typing the way TypingClub does, one small group of keys at a time, but wraps it in a Xianxia cultivation journey. Every lesson is short: type the text, get scored on speed (words per minute) and accuracy, and earn up to five stars. Three stars open the next lesson.

The course has six realms, and each realm is a set of keys: the home row, the top row, the bottom row, capitals and punctuation, the number row, and finally symbols. At the end of every realm waits a **Tribulation**, a test with a minimum speed and accuracy. Pass it and lightning strikes your meditating cultivator, and the camera rises through the clouds into the next 3D realm: from a dusky mortal valley to a blossom gorge, a misty lake palace with lotus lamps and sailing boats, stone pillars rising from a sea of clouds where a jade dragon circles, floating islands tethered by gold chains, and a black-and-gold summit where an eclipse lays a road of light across a dark lake. Pass the sixth and final Tribulation and you **ascend**: the sky over the summit turns gold, a pillar of light falls on your cultivator and lifts them toward the eclipse, and a closing card sums up your journey (days practised, keys typed, best speed, perfect lessons).

While you type, the world reacts: each correct key sends a spark of qi into your character, and every slip makes its aura flicker red. The app also records how you do on every key and letter pair. The **meridian map** shows this as a heat-coloured keyboard, and **Meditation** writes fresh practice text built from your weakest keys, so practice goes where you actually need it.

Later lessons use short original story passages (sect rules, cultivation manuals, a gatekeeper's notes), so the climb tells a small story. Everything is stored privately in your browser, with a backup file you can export and restore. The 3D world is built entirely in code with React Three Fiber.

## Run it

```sh
pnpm install
pnpm dev
```

Open http://localhost:5173 and start lesson 1. Add `?debug` to the URL for test buttons (pass a lesson, pass a Tribulation, jump to the ending, replay a breakthrough or the ascension).

## Tests

```sh
pnpm test
```
