# 🎨 Type And Colour Studio

Drop a pin on a map of moods and see matching fonts and colours on a website, a poster and an app.

**[Open the studio →](https://archive-mountain.netlify.app/Websites/Type%20And%20Colour%20Studio/index.html)**

![The mood map beside a sample website in pink, purple and yellow](Screenshot.png)

## Features

- **Mood map**: twelve moods from calm to loud and from classic to modern. Anywhere between two moods blends their colours.
- **Always readable**: text and main colours are adjusted until they pass the WCAG AA contrast level (4.5 to 1) on every background they sit on.
- **36 font pairs**: three for each mood, all from Google Fonts.
- **Your words**: type your own headline to see it in the fonts.
- **Keep one, change the other**: hold on to the fonts while you try colours, or the other way round.
- **Take it with you**: Copy CSS gives the colours and fonts as variables, a click on a colour copies its code, and the page's address holds the whole look.
- **Saved looks**: up to twelve, kept in your browser. `Ctrl+Z` undoes a change.

## Run It

There is nothing to install or build. Serve this folder with any static server. `node --test` checks every part of the map for readable colours, in light and dark.

## How It's Made

Plain JavaScript and CSS, with no libraries.

- `moods.js`: the twelve moods, their colours and their fonts
- `palette.js`: blends the colours and makes them readable
- `sample.js` and `sample.css`: the three samples
- `app.js`: the map, the buttons and saving
