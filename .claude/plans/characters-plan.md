# Characters and the Event Era

## Goal

Replace the omnibus shelf with character buttons. Clicking one shows that character's reading order. The order covers one era, the **Event Era**, from the first Sentry series to Secret Wars (2015). More eras come later, and an issue read in one counts in all of them.

## Decisions (made with the user, 2026-12-29)

1. **Buttons combine.** Each is an on/off toggle. Thor and Captain America together show both, merged. None selected shows everyone.
2. **Fourteen buttons:** Avengers, Thor, Loki, Captain America, Iron Man, Hulk, Spider-Man, Fantastic Four, X-Men, Sentry, Daredevil, Guardians of the Galaxy, Jessica Jones, Young Avengers. Daredevil and Guardians get theirs once their books are in (parts 2 and 3).
3. **Events are trimmed to the selection:** the event's main series plus the selected characters' own chapters, in the event's order. With nothing selected, the whole event shows.
4. **Omnibuses are only named.** No shelf, no owned or to-buy. The saved list of owned books stays in the data, unused, so nothing is lost and old backups still load.
5. **Order:** a book's own order decides within that book. Between books: release dates first, then published guides (Comic Book Herald, Comic Book Reading Orders).
6. **Opening order, as the user gave it:** The Sentry and its one-shots, Alias, Marvels, Marvels: Eye of the Camera, Fantastic Four by Waid. Then New X-Men, Spider-Man and the rest as now, into Disassembled.
7. **One master order, filtered.** Characters are tags on it, not fourteen separate lists. That makes merging possible, keeps each issue in one step, and lets a later era reuse the same issue ids.
8. **The three levels stay** (Essentials, Add extras, Everything) and combine with the character buttons.

## Data

- **`src/data/characters.json`** (new): `id`, `label`, `color`, and `series`, the series that are the character's own. `series` is only used to trim events.
- **`phases.json`:** each step gets `characters: [ids]`. Steps that weave several characters' series around a main series also get `mainSeries` (such as `Civil War Vol 1`), and are the only ones trimmed. All other steps show whole.
- **`books.json`:** new books are added. `color` and `height` go, since only the shelf used them. `spine` stays as the short name shown in steps, and `shelf` stays only to prefer a main book over an alternative. A new `later` field lists chapters that fall after Secret Wars, such as Mighty Thor Vol 2 in Thor by Aaron.
- **Ids:** no existing issue, step or book id changes. Steps may move or get a new title.

## Saved data

`settings` gains `characters: string[]`, default `[]`. `parseProgress` (`src/lib/store.ts`) fills it in when missing and drops unknown ids, so existing progress and old backups keep working. `version` went to 2 in part 2, to move ticks for Extremis off the wrong series. The key and port don't change.

## Code

| File | Change |
| --- | --- |
| `src/components/Characters.tsx` | New, replaces `Shelf.tsx`. Toggle buttons with name and percent read, `aria-pressed`, and a "Show everyone" button when any is on. |
| `src/lib/catalog.ts` | Load characters. Add `issuesShown(step, selected)`, which does the trimming. `placesFor` drops the owned and buy kinds. |
| `src/App.tsx` | Filter by character instead of book. Counts, "Read next" and progress follow the selection. Footer says what follows Secret Wars. |
| `src/components/StepRow.tsx`, `NextUp.tsx` | Work on the shown issues only, so ticking a trimmed event marks only what is on screen. Name the omnibus, or say "Digital". |
| `src/lib/types.ts`, `store.ts`, `styles.css` | Follow from the above. |
| `tests/data.test.ts` | Every step has a known character; every `mainSeries` occurs in its step; every book chapter is in a step or in `later`; trimming works; old saved data loads. |
| `README.md`, `CLAUDE.md` | New scope, the new fields, and removal of the shelf rules. |

## Content to add

Contents come from the wiki's omnibus pages, checked against the publisher where they look wrong. Counts are issues not yet in the app; books overlap.

**From Avengers vs. X-Men to Secret Wars**

| Book | New |
| --- | --- |
| Avengers vs. X-Men | 61 |
| Avengers by Hickman 1 and 2 | 93 |
| Secret Wars by Hickman | 10 beyond the two above |
| Uncanny Avengers | 27 |
| Thor by Aaron 1, up to Thors | 38 |
| Loki: God of Stories, up to Agent of Asgard | about 25 |
| Captain America: Return of the Winter Soldier; by Remender | 77 |
| Superior Spider-Man; the Spider-Verse half of Spider-Verse/Spider-Geddon | about 65 |
| Fantastic Four by Fraction | 34 |
| Uncanny X-Men by Gillen; Wolverine & the X-Men; All-New X-Men and Uncanny X-Men by Bendis | about 150 |
| Daredevil by Waid 1 and 2 | 64 |
| Hawkeye; Young Avengers by Gillen; Guardians by Bendis | about 85 |

**Gaps before that**

| Book | New |
| --- | --- |
| Marvels and Marvels: Eye of the Camera | 11 |
| Daredevil by Bendis 1 and 2, by Brubaker 1 and 2 | 100 |
| Spider-Man: Brand New Day 2 and 3, Big Time | about 150 |
| World War Hulk; Hulk by Loeb & McGuinness | 62 |
| House of M | 32 |
| Fantastic Four by Millar & Hitch, the rest | 11 |

No omnibus was found for these, so they follow other sources: Age of Ultron, Original Sin, Avengers & X-Men: AXIS, and Iron Man after Extremis (Fraction, Gillen, Superior Iron Man).

That roughly doubles the app, from 1,255 issues to about 2,300. Tiers keep it readable: `essential` is for the events, the main runs and what Hickman's story needs. Tie-ins and side series are `extra` or `deep`.

**Watch for**
- `Iron Man Vol 5` on the wiki is the 2020 series, so the volume number of Gillen's 2012 run must be looked up. Check every new series this way: a wrong volume still passes the "issue exists" test.
- Some wiki entries are malformed (`Uncanny Avengers ##8AU`, `Fear Itself ##7.1`).
- Dates in `issues.json` catch a wrong volume. Flag any new issue dated outside 2000 to early 2016, except Marvels (1993–94).

## Order of work

Each part leaves the app working and is one commit.

1. **Buttons (done):** tag the current 128 steps, build the character view, remove the shelf, apply the new opening order and add Marvels.
2. **Avengers vs. X-Men to Secret Wars (done).**
3. **The earlier gaps (done).**

## Out of scope

- An era switcher. Nothing is built for it now; progress is already stored per issue, which is all that later eras need.
- Anything after Secret Wars.
- Renaming the save key.

## Verify

- `npm run data:refresh` finds every issue; `npm test` and `npm run build` pass.
- Progress saved by the current version loads with the same read issues, skipped steps and level.
- In the browser, at desktop and phone width, light and dark: one character, two together, none; a trimmed Civil War for Captain America; ticking a trimmed event marks only the shown issues; undo; levels with characters.
