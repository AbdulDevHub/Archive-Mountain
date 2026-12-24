# The Interview

<img height="400" src="./Screenshots/Home.png">
<img height="400" src="./Screenshots/Main.png">

**[Play it in your browser →](https://archive-mountain.netlify.app/University/The-Twine-Interview/index.html)** It has voices. The [original Twine game](https://archive-mountain.netlify.app/University/The-Twine-Interview/The%20Interview.html) is still there too.

## Overview

A story about bias in hiring. You answer the same job interview as three candidates without knowing who they are. At the end you open their folders and see how the same answers were scored differently for each of them.

## Features

- **A room that reacts**: the light, the sky and the plant follow the interviewers' mood, and their notes fill up as you answer.
- **You are in the room**: start in the hallway, walk in when the door opens, step around your chair and sit down. Every interview ends back outside, with the door shut.
- **Voices**: every line appears as it is spoken. Skip ahead with the space bar, or turn the voices off.
- **Walk out**: leave any interview early.
- **The reveal**: three folders, then a chart of the points each candidate could earn and had to beat.

## Technologies Used

- Twine for the original story
- Plain JavaScript, SVG and CSS for the room (`tools/make-story.mjs` turns the Twine file into `story.js`, and `camera.js` moves your eyes)
- `tools/clean-voices.py` for clearer copies of the recordings: `Scene Recordings/` holds the originals, `Voices/` what the game plays

## Setup

To play this game locally, follow these steps:

1. Clone the repository
2. Navigate to the project directory
3. Start any local web server there and open `index.html` (or open `The Interview.html` directly for the original)
4. Run the tests with `node --test`

## Contributing

While this is a personal project, I'm open to collaboration. If you have suggestions for improvements, please open an issue.

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

<br>
