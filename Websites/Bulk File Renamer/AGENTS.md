# Bulk File Renamer

React, TypeScript and Vite. The owner uses this on real files, so safety comes before anything else.

Verify: npm test && npx tsc -b && npm run lint

- `src/renameInPlace.ts` is the only code that changes files. It must never overwrite one, and it must undo every step when something fails. Keep its tests passing, and add one for any new case.
- `src/naming.ts` works out the new names and finds problems. It touches no files.
- `src/App.tsx` holds the list, the undo steps and saving. New names are always shown before anything happens; Rename and Download stay off while a name has a problem.
- Only ticked files are renamed or downloaded.
- To try renaming without real files, replace `showDirectoryPicker` with a folder from `navigator.storage.getDirectory()`; its files can be renamed the same way.
- The build goes to `file-renamer/` (gitignored). Netlify builds it through the repo's `build.sh`.
