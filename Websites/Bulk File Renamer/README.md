# 📁 Bulk File Renamer

Rename a whole folder of files at once. You see every new name before anything changes, and nothing leaves your computer.

**[Use it in your browser →](https://archive-mountain.netlify.app/Websites/Bulk%20File%20Renamer/file-renamer/index.html)**

![A folder of photos with their new names beside the old ones](Screenshot.png)

## Features

- **Two ways in**: open a folder to rename the real files (Chrome and Edge), or choose files and download renamed copies in a ZIP. You can also drop a folder or files on the page.
- **Four kinds of change**: one name with numbers, text added before or after, find and replace, or capital letters. Keep the result and add another change on top.
- **One file at a time too**: click any new name to type your own.
- **Your order**: sort by name or date, drag files, or type a position. Big Pictures helps with photos.
- **Problems first**: two files with the same name, or a name Windows refuses, are marked before you can rename.
- **Undo**: `Ctrl+Z` for the list, and Undo Rename for the real files.
- **Safe renaming**: it never replaces an existing file. If a rename fails, the files get their old names back, and any that can't are listed.
- **Dates**: copies keep their dates or get today's. Windows marks a ZIP from the internet and resets the modified dates when extracting it, so unblock it first (right-click, **Properties**, **Unblock**). Files renamed in their folder keep their created date.

Files inside subfolders are left alone when you open a folder. To get renamed copies of those too, use Copy A Folder With Its Subfolders.

On the keyboard, the arrow keys, `Home` and `End` walk the list, `Space` ticks a file, and `Shift` with an arrow ticks along the way.

## Run it

Needs [Node.js](https://nodejs.org/) 22.18 or newer.

```bash
npm install
npm run dev
```

`npm test` checks the naming and the renaming, `npm run lint` runs Oxlint and `npm run build` writes the page to `file-renamer/`.

## How it's made

React, TypeScript, Vite and JSZip.

- `src/naming.ts` works out new names and finds problems
- `src/renameInPlace.ts` renames real files and undoes a failed attempt
- `src/App.tsx` and `src/components/` draw the page
