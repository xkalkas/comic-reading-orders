import booksJson from "../data/books.json";
import charactersJson from "../data/characters.json";
import issuesJson from "../data/issues.json";
import phasesJson from "../data/phases.json";
import { expandRef, seriesOf } from "./refs";
import type { Book, Character, IssueInfo, Phase, Step, Tier } from "./types";

export const TIERS: { id: Tier; label: string }[] = [
  { id: "essential", label: "Essentials" },
  { id: "extra", label: "Add extras" },
  { id: "deep", label: "Everything" },
];
const rank: Record<Tier, number> = { essential: 0, extra: 1, deep: 2 };
export const inLevel = (tier: Tier, level: Tier) => rank[tier] <= rank[level];

export const characters: Character[] = charactersJson;
export const issues = issuesJson as Record<string, IssueInfo>;
export const phases: Phase[] = phasesJson.map((phase) => ({
  ...phase,
  steps: phase.steps.map((step) => ({ ...step, issues: step.issues.flatMap(expandRef) }) as Step),
}));
export const steps = phases.flatMap((phase) => phase.steps);
export const books: Book[] = booksJson.map(
  (book) => ({ ...book, contents: book.contents.flatMap(expandRef) }) as Book,
);

const booksByIssue = new Map<string, Book[]>();
for (const book of books) {
  for (const id of book.contents) {
    booksByIssue.set(id, [...(booksByIssue.get(id) ?? []), book]);
  }
}
export const booksWith = (id: string) => booksByIssue.get(id) ?? [];

/** The part of a step that belongs to the selected characters. Events are trimmed to their main series and those characters' own. */
export function issuesShown(step: Step, selected: string[]): string[] {
  if (!selected.length) {
    return step.issues;
  }
  if (!step.characters.some((id) => selected.includes(id))) {
    return [];
  }
  if (!step.mainSeries) {
    return step.issues;
  }
  const own = characters.filter((character) => selected.includes(character.id)).flatMap((character) => character.series);
  return step.issues.filter((issueId) => [step.mainSeries, ...own].includes(seriesOf(issueId)));
}

/** Steps cut down to the selected characters, without the ones they don't appear in. */
export const stepsFor = (list: Step[], selected: string[]): Step[] =>
  list.map((step) => ({ ...step, issues: issuesShown(step, selected) })).filter((step) => step.issues.length > 0);

/** Counts each issue once, even when two steps share it. */
export function countRead(list: Step[], read: Record<string, string>) {
  const issueIds = [...new Set(list.flatMap((step) => step.issues))];
  return { total: issueIds.length, read: issueIds.filter((issueId) => read[issueId]).length };
}

export interface Place {
  /** Missing when no listed book collects these issues. */
  book?: Book;
  issues: string[];
}

/** Finds the fewest books that collect a step, core books first. What's left is read digitally. */
export function placesFor(issueIds: string[]): Place[] {
  const left = new Set(issueIds);
  const places: Place[] = [];
  const candidates = [...new Set(issueIds.flatMap(booksWith))];
  for (const shelf of ["core", "optional"] as const) {
    const pool = candidates.filter((book) => book.shelf === shelf);
    for (;;) {
      const best = pool
        .map((book) => ({ book, issues: book.contents.filter((issueId) => left.has(issueId)) }))
        .sort((a, b) => b.issues.length - a.issues.length)[0];
      if (!best?.issues.length) {
        break;
      }
      best.issues.forEach((issueId) => left.delete(issueId));
      places.push(best);
    }
  }
  if (left.size) {
    places.push({ issues: issueIds.filter((issueId) => left.has(issueId)) });
  }
  return places;
}
