# Comic reading orders

Personal checklists for reading comics in order. The first one, and the only one so far, is Marvel's Event Era. It starts with The Sentry (2000) and will run to Secret Wars (2015). So far it reaches the doorstep of Avengers vs. X-Men (2012). Pick one or more characters to see only their reading order. It runs locally and saves in the browser.

## Run it

```
npm install
npm run dev
```

It opens at http://localhost:5173. Progress is stored for that exact address, so keep the port.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app |
| `npm test` | Check the reading data and helpers |
| `npm run build` | Type-check and build to `dist` |
| `npm run data:refresh` | Fetch issue titles and dates again from marvel.fandom.com (needs `curl`) |

## Where things are

- `src/data/phases.json`: the reading order. Each step has a tier: `essential`, `extra` or `deep`, and the characters it belongs to.
- `src/data/characters.json`: the character buttons, and which series count as their own inside an event.
- `src/data/books.json`: what each omnibus contains.
- `src/data/issues.json`: generated story titles and release dates. Don't edit by hand.
- `src/data/starter.json`: what counts as read the first time the app opens.
- `src/lib/store.ts`: saving. The app only uses the `ProgressStore` interface.

Issues are written as `Thor Vol 3 #1-12,600-603`, using the wiki's series names. After adding any, run `npm run data:refresh` and then `npm test`, which fails if an issue doesn't exist or a book has a chapter missing from the order.

## If this moves to Flutter and Supabase

The JSON files are plain data and can be used as they are. Progress is stored per issue, so it maps onto three small tables: read issues (issue id, read time), owned books and skipped steps. Backups downloaded from the app use the same shape. To keep this web app and only change the saving, write a second `ProgressStore`.
