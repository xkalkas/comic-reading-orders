# Marvel reading order

A personal, local-only checklist for reading Marvel's Event Era, from The Sentry (2000) to Secret Wars (2015), by character. Omnibuses decide the order. Other eras will follow, and an issue read in one counts in all. Vite, React and TypeScript, no server. One user. A Flutter and Supabase version may come later, so the reading data stays plain JSON and saving stays behind one interface.

AI is a full part of this project. This file and `.claude/` are tracked in Git.

`README.md` covers running the app, the commands and where things are. Don't repeat it here.

## Hard constraints

- **Never lose saved progress.** It lives in `localStorage` under `marvel-reading-order`, for the address `http://localhost:5173`. Don't change the key or the port without a migration. Never clear or overwrite it in a browser the user reads with. Test in the built-in browser pane, and put back whatever was there.
- **Ids are saved data.** Progress stores issue ids (`Thor Vol 3 #600`), book ids and step ids. Renaming one silently drops what the user marked, so a rename needs a migration in `parseProgress` (`src/lib/store.ts`). Titles, notes and order are free to change.
- **Never invent comic facts.** Issue numbers, book contents and dates come from a source, not memory. See "Reading data".
- **No servers, accounts or databases** until the user asks for the Supabase step.
- **Git: commit, push, branch or open a PR only when asked.** Never force-push or rewrite pushed history.
- **This repo may be public.** No credentials, no personal details, and nothing from the user's work or university projects.

## Reading data

`phases.json` is the order, `characters.json` the buttons that filter it, `books.json` is what each book contains, `issues.json` is generated, `starter.json` seeds the first run.

- **Issue references** look like `Thor Vol 3 #1-12,600-603,620.1`. Series names and volume numbers are the ones on marvel.fandom.com, which are not always Marvel's own. A wrong volume still passes the tests, so compare `released` with the years you expect.
- **Tiers:** `essential` is the main path, `extra` is worth reading, `deep` is for completists. The user's priorities, highest first: Thor, Avengers, events, X-Men, Captain America, preparation for Hickman.
- **Sources:** the wiki API, then the publisher's listing. Where they disagree on a book's contents, the publisher wins. League of Comic Geeks and Comic Book Herald block automated reading; don't try to get around it.
- **There is one master order.** Characters are tags on its steps, never separate lists. A book's own order decides within that book; between books, release dates and then published guides.
- **Big events are trimmed.** A step with `mainSeries` shows that series plus the selected characters' own `series` from `characters.json`. Other steps show whole.
- **Order inside a woven event** follows release dates and story sense. Check it against `released` in `issues.json`.
- **Every chapter in a book must be in a step.** Sketchbooks, guidebooks and similar go in `backMatter`. Chapters set after Secret Wars go in `later`.
- **Each issue belongs to one step.** The only exceptions are Mighty Avengers #13 and #18, listed in the tests.
- **`shelf`:** when several books collect an issue, `core` ones are named before `optional` ones. The app doesn't show which books the user owns, but `owned` stays in saved progress.
- **Notes** are one or two short sentences: why to read it, or where it fits. Avoid spoilers beyond what is there now.
- Keep one step or book per line, so diffs stay readable.
- After any change to issues: `npm run data:refresh`, then `npm test`. Never edit `issues.json` by hand.

## Code

- **Saving goes through `ProgressStore`** (`src/lib/store.ts`). Components never touch `localStorage`.
- **Changes to progress go through `useProgress`**, which handles undo and failed saves.
- **Logic without React goes in `src/lib`**, so it can be tested and later ported. Components only display.
- **Anything read from storage or a file is checked** by `parseProgress` before use.
- `if` always uses braces.
- Names are whole words. No single letters, except `i` in a short loop and `a`/`b` in a sort.
- Name booleans for the positive case, and return early instead of nesting.
- `const` by default, never `var`. No `any` in `src`.
- Comment only what isn't obvious from the code.
- No new dependency without asking. Say what it saves.
- Colours are the variables at the top of `styles.css`. Both light and dark must work.
- Controls are real buttons, inputs and links, with a label and visible focus.

## How we work

- **A request is permission to do that thing, not more.** Mention other problems you notice; don't fix them unasked.
- **Read before claiming.** Say what the code does only after reading it, and cite `file:line`.
- **Look it up instead of asking** when the answer is in the repo or on the wiki.
- **Real trade-offs are the user's call.** Give the options with a recommendation.
- **No silent failures.** Bad data or a failed save tells the user what went wrong.
- **Keep it small.** No abstraction for a single use, and none for the Flutter version beyond what exists.

**Done means:** `npm test` and `npm run build` pass, and a visible change has been looked at in the browser, at desktop and phone width. Say plainly what wasn't checked.

To preview, use the `app` entry in `.claude/launch.json`. The port is fixed, so if 5173 is taken, the user's own server is running: open that address in the built-in pane instead of stopping it.

## Workflow

Small changes are made directly. Use the phases below for work that touches several files, changes saved data or reworks the reading order, or when the user asks for a plan.

| Phase | Who | Output |
| --- | --- | --- |
| 1. Plan | Main session with the user | `.claude/plans/<topic>-plan.md` |
| 2. Implement | `implementer` agent, when the user says so | Uncommitted changes and `<topic>-report.md` |
| 3. Check | Main session | The app run and tested |
| 4. Review | `reviewer` agent, when the user says so | `<topic>-review.md` (then `-2`, `-3`) |

- The plan is all the implementer gets. It holds the goal, each decision and why, the files to change, what is out of scope and how to verify. No open questions.
- Start agents only when the user asks. Give the implementer only the plan path, and the reviewer only the topic and what to review.
- Afterwards, give the user the file path and the key points.
- Once the work is committed, delete its plan, report and review unless the user wants to keep them. Move any lasting decision into this file.

## Commits

One change per commit. Short imperative title, then bullets if needed:

```
Add the Thor by Fraction omnibus

- Its chapters are now steps of their own
- Everything Burns is woven across both books
```

No AI attribution in commits or pull requests: no `Co-Authored-By` or "Generated with" lines. The user is the only author.

## Replies

Lead with the answer. Full sentences, no filler, no recap of visible work. Long write-ups go in `.claude/plans/`, with the conclusion in chat.
