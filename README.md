# 🏔️ Archive Mountain: Every Project I've Built, in One Repo

[<img src=".github/readme-header.webp" alt="Archive Mountain: a low-poly 3D island with four valleys of web projects" width="100%">](https://archive-mountain.netlify.app/)

[<picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/explore-the%20island.svg?variant=secondary&amp;split=true&amp;mode=dark&amp;logo=ri:LuGlobe"><img src="https://shieldcn.dev/badge/explore-the%20island.svg?variant=secondary&amp;split=true&amp;mode=light&amp;logo=ri:LuGlobe" alt="Live Site"></picture>](https://archive-mountain.netlify.app/)
<picture><source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/graphics-Three.js.svg?variant=secondary&amp;split=true&amp;mode=dark&amp;logo=threedotjs"><img src="https://shieldcn.dev/badge/graphics-Three.js.svg?variant=secondary&amp;split=true&amp;mode=light&amp;logo=threedotjs" alt="Graphics: Three.js"></picture>

---

## 🧭 Project Overview

This repo holds all of my projects in one place: web apps, browser tools, designs and effects, AI tools, mobile apps, automation scripts, backend experiments and university coursework. It used to be seven repos (Web Mountain, University Mountain, Automation Mountain, Mobile Mountain, Case-Cobra, Modern-AliExpress and the original Archive Mountain). They were merged with their full commit history, so every commit keeps its original author and date.

The front page is a **low-poly 3D island** built with TypeScript and Three.js. It follows your own time of day and season (in winter snow piles up on each valley's notice board, where a snowman throws snowballs when you click him), and every project has a small object on it that you can click. It shows only the projects worth opening in a browser, across four valleys:

| Valley | What's there |
| --- | --- |
| **Tools Valley** | Browser tools that do one job well: a bulk file renamer, a duplicate finder, a Gitmoji matcher, a file zipper that draws its Huffman tree, a Discord thread extractor, a links-to-bookmarks converter, QR codes and more |
| **Design Valley** | The Effects Playground (29 effects in one site), the Design Museum, the Type And Colour Studio, Pastel gradients and the Console Wars exhibit |
| **App Valley** | CareerFlow (a job application tracker, as a demo with sample data), Midnight Chronicles (a bookcase and page-turning reader that can read aloud), Many Hands (watch processor cores share the work, then try locks, memory and your graphics card), Anime Vault (a round wall of trending anime, this week's episodes and your own list) and a Pokédex |
| **Game Valley** | Chess against a neural network, a horror game running real RISC-V assembly, Boggle, UNO, War, a typing trainer, a story game about job interviews and a Flappy-style arcade game |

Projects that can't run on a web page aren't hidden either. A cave door on the island opens [**Inside The Mountain**](https://archive-mountain.netlify.app/inside/), a lantern-lit walk down through the rock with a picture and a link for each one: course projects, labs, AI demos, backends, experiments and apps you install. Papers and slides open there page by page.

The gallery reads its list from [`Gallery/projects.json`](./Gallery/projects.json), and Inside The Mountain from [`Gallery/inside.json`](./Gallery/inside.json). See [Gallery/README.md](./Gallery/README.md) for how the island is built.

---

## 🚀 Development

- Gallery: `cd Gallery && npm install && npm run dev`. The dev server also serves the rest of the repo, so gallery links work.
- Any single project: open its folder and follow its own README.
- Full deploy build: `bash build.sh`. It builds every gallery project in parallel, then copies only those into `_site/`, which is what Netlify publishes.

### Tech Stack

TypeScript, JavaScript, React, Next.js, Three.js, GSAP, Tailwind CSS, Node.js, Python, Kotlin, Java and RISC-V assembly, deployed on Netlify. Built with Claude Code.

---

## 📁 Project Structure

Folders are grouped by kind of project. Work that isn't deployed (practice projects, server-only code, desktop apps, coursework) lives here with its history, and most of it is shown on [Inside The Mountain](https://archive-mountain.netlify.app/inside/).

| Folder | Contents |
| --- | --- |
| [`Gallery/`](./Gallery) | The 3D island front page and its project list |
| [`Websites/`](./Websites) | Static sites, browser tools and games |
| [`Designs/`](./Designs) | The [Design Museum](./Designs/Design%20Museum) and the [design notes](./Designs/Inspiration) kept from retired landing pages and UI experiments |
| [`Effects/`](./Effects) | The [Effects Playground](./Effects/Playground) plus one self-contained folder per effect, ready to copy into another site |
| [`Web Apps/`](./Web%20Apps) | Framework apps: [CareerFlow](./Web%20Apps/CareerFlow) and [Anime Vault](./Web%20Apps/Anime%20Vault) |
| [`AI/`](./AI) | AI experiments (RAG, LangChain, an MCP server, a Vercel AI chat), plus [Chess Whisperer](./AI/Chess%20Whisperer), a team project that predicts human chess moves |
| [`Desktop Apps/`](./Desktop%20Apps) | Electron apps: an image resizer and a screen recorder |
| [`Chrome Extensions/`](./Chrome%20Extensions) | Gallery Bookmark Viewer and [Midnight Chronicles](./Chrome%20Extensions/Midnight%20Chronicles), plus links to the extensions that have their own repos |
| [`Backend/`](./Backend) | Hono and Redis projects, and Puppeteer scrapers |
| [`Experiments/`](./Experiments) | Tooling and workflow practice: Bun, BullMQ, OpenTelemetry, GitHub Actions, webhooks and more |
| [`Mobile/`](./Mobile) | Android (Kotlin, Jetpack Compose) codelabs and Recurrly, an Expo app |
| [`Automation/`](./Automation) | Python scripts, Tampermonkey userscripts and GitHub label automation |
| [`University/`](./University) | University of Toronto Mississauga coursework: games, data tools, labs and papers |
