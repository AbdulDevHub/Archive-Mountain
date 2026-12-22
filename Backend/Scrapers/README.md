# Web Scrapers With Puppeteer

Three small data collectors. Each folder has its own `package.json`.

| Project | What it collects | Run it |
| --- | --- | --- |
| [Bookstore](./Bookstore) | Titles, prices and pictures from [books.toscrape.com](https://books.toscrape.com/), a site made for practice | `yarn && yarn dev` |
| [Blogs](./Blogs) | The newest posts from [joshwcomeau.com](https://www.joshwcomeau.com/), [swizec.com](https://swizec.com/blog/) and [overreacted.io](https://overreacted.io/) | `yarn && yarn start` |
| [Dental Payer Lists](./Dental%20Payer%20Lists) | The insurers that Dentrix and DentalXChange support, with a command-line tool to compare them | `yarn && yarn start` |

To add a blog, add one line to [`Blogs/sites.js`](./Blogs/sites.js).

## Screenshots

| Bookstore | Dental payer list |
| --- | --- |
| <img src="Bookstore/Screenshot.png" alt="The practice bookstore" width="400"> | <img src="Dental Payer Lists/screenshots/dentrix-payer-list.png" alt="Dentrix's payer search" width="400"> |
