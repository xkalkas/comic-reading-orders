import { describe, expect, it } from "vitest";
import { books, issues, placesFor, steps } from "../src/lib/catalog";
import { summarize } from "../src/lib/format";
import { expandRef } from "../src/lib/refs";
import { parseProgress, starterProgress } from "../src/lib/store";

const duplicates = (list: string[]) => list.filter((item, index) => list.indexOf(item) !== index);

describe("reading data", () => {
  it("has unique step and book ids", () => {
    expect(duplicates(steps.map((step) => step.id))).toEqual([]);
    expect(duplicates(books.map((book) => book.id))).toEqual([]);
  });
  it("lists no issue twice in a step or a book", () => {
    for (const step of steps) {
      expect(duplicates(step.issues), step.id).toEqual([]);
    }
    for (const book of books) {
      expect(duplicates(book.contents), book.id).toEqual([]);
    }
  });
  it("puts each issue in one step, apart from the Secret Warriors prologue", () => {
    const repeated = duplicates(steps.flatMap((step) => step.issues));
    expect(repeated.sort()).toEqual(["Mighty Avengers Vol 1 #13", "Mighty Avengers Vol 1 #18"]);
  });
  it("covers every issue inside every book", () => {
    const covered = new Set(steps.flatMap((step) => step.issues));
    for (const book of books) {
      expect(book.contents.filter((issueId) => !covered.has(issueId)), book.title).toEqual([]);
    }
  });
  it("knows every issue from the wiki", () => {
    const all = [...steps.flatMap((step) => step.issues), ...books.flatMap((book) => book.contents)];
    expect(all.filter((issueId) => !issues[issueId])).toEqual([]);
  });
});

describe("helpers", () => {
  it("expands references", () => {
    expect(expandRef("Thor Vol 3 #1-2,620.1")).toEqual(["Thor Vol 3 #1", "Thor Vol 3 #2", "Thor Vol 3 #620.1"]);
  });
  it("summarizes ranges, including point issues", () => {
    expect(summarize(expandRef("Uncanny X-Force Vol 1 #1-5,5.1,6-18"))).toBe("#1–18");
    expect(summarize(expandRef("Thor Vol 3 #1-12,600-603"))).toBe("#1–12, #600–603");
  });
  it("prefers books you own, then books to buy, then digital", () => {
    const siege = steps.find((step) => step.id === "siege")!.issues;
    const places = placesFor(siege, ["thor"]);
    expect(places.map((place) => place.book?.id ?? "digital")).toEqual(["thor", "na2", "digital"]);
    expect(places.flatMap((place) => place.issues).sort()).toEqual([...siege].sort());
  });
});

describe("saved progress", () => {
  it("round-trips and starts from known issues and books", () => {
    const progress = starterProgress();
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
    expect(Object.keys(progress.read).filter((issueId) => !issues[issueId])).toEqual([]);
    expect(progress.owned.filter((id) => !books.some((book) => book.id === id))).toEqual([]);
  });
  it("rejects other files", () => {
    expect(() => parseProgress("{}")).toThrow();
    expect(() => parseProgress('{"version":1,"read":[],"owned":"x","skipped":[]}')).toThrow();
  });
});
