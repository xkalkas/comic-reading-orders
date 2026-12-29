import booksJson from "../data/books.json";
import issuesJson from "../data/issues.json";
import phasesJson from "../data/phases.json";
import { expandRef } from "./refs";
import type { Book, IssueInfo, Phase, Step, Tier } from "./types";

export const TIERS: { id: Tier; label: string }[] = [
  { id: "essential", label: "Essentials" },
  { id: "extra", label: "Add extras" },
  { id: "deep", label: "Everything" },
];
const rank: Record<Tier, number> = { essential: 0, extra: 1, deep: 2 };
export const inLevel = (tier: Tier, level: Tier) => rank[tier] <= rank[level];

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

export interface Place {
  kind: "owned" | "buy" | "digital";
  book?: Book;
  issues: string[];
}

/** Works out where to read a step: books on the shelf first, then books to buy, then digital. */
export function placesFor(issueIds: string[], owned: string[]): Place[] {
  const left = new Set(issueIds);
  const places: Place[] = [];
  const candidates = [...new Set(issueIds.flatMap(booksWith))].filter(
    (book) => owned.includes(book.id) || book.shelf === "core",
  );
  for (const kind of ["owned", "buy"] as const) {
    const pool = candidates.filter((book) => owned.includes(book.id) === (kind === "owned"));
    for (;;) {
      const best = pool
        .map((book) => ({ book, issues: book.contents.filter((issueId) => left.has(issueId)) }))
        .sort((a, b) => b.issues.length - a.issues.length)[0];
      if (!best?.issues.length) {
        break;
      }
      best.issues.forEach((issueId) => left.delete(issueId));
      places.push({ kind, ...best });
    }
  }
  if (left.size) {
    places.push({ kind: "digital", issues: issueIds.filter((issueId) => left.has(issueId)) });
  }
  return places;
}

/** Optional books that would cover issues otherwise read digitally. */
export function alternativesFor(places: Place[]): Book[] {
  const digital = places.find((place) => place.kind === "digital")?.issues ?? [];
  return [...new Set(digital.flatMap(booksWith))].filter((book) => book.shelf === "optional");
}
