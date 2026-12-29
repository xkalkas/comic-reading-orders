import { describe, expect, it } from "vitest";
import { books, characters, issues, issuesShown, placesFor, steps, stepsFor } from "../src/lib/catalog";
import { summarize } from "../src/lib/format";
import { expandRef, seriesOf } from "../src/lib/refs";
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
  it("keeps chapters of a later era out of the steps", () => {
    const covered = new Set(steps.flatMap((step) => step.issues));
    expect(books.flatMap((book) => (book.later ?? []).flatMap(expandRef)).filter((issueId) => covered.has(issueId))).toEqual([]);
  });
  it("knows every issue from the wiki", () => {
    const all = [...steps.flatMap((step) => step.issues), ...books.flatMap((book) => book.contents)];
    expect(all.filter((issueId) => !issues[issueId])).toEqual([]);
  });
});

describe("characters", () => {
  const stepOf = (id: string, selected: string[]) => stepsFor(steps, selected).find((step) => step.id === id);

  it("tags every step with known characters, and uses every character", () => {
    const known = characters.map((character) => character.id);
    expect(steps.filter((step) => !step.characters.length).map((step) => step.id)).toEqual([]);
    expect([...new Set(steps.flatMap((step) => step.characters))].sort()).toEqual([...known].sort());
  });
  it("shows every chapter of a trimmed event to at least one of its characters", () => {
    for (const step of steps.filter((step) => step.mainSeries)) {
      expect(step.issues.map(seriesOf), step.id).toContain(step.mainSeries);
      expect(issuesShown(step, step.characters), step.id).toEqual(step.issues);
    }
  });
  it("shows everything when nobody is selected", () => {
    expect(stepsFor(steps, [])).toEqual(steps);
  });
  it("trims Civil War to the main series and the character's own chapters", () => {
    expect(new Set(stepOf("cw", ["captain-america"])!.issues.map(seriesOf))).toEqual(
      new Set(["Civil War Vol 1", "Captain America Vol 5", "Civil War: The Confession Vol 1"]),
    );
    expect(stepOf("cw", ["thor"])).toBeUndefined();
  });
  it("merges characters in the order of the full list", () => {
    const merged = stepOf("cw", ["captain-america", "spider-man"])!.issues;
    const everything = steps.find((step) => step.id === "cw")!.issues;
    expect(merged).toEqual(everything.filter((issueId) => !issueId.startsWith("New Avengers")));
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
  it("names core books first, then optional ones, then digital", () => {
    const secretInvasion = steps.find((step) => step.id === "si")!.issues;
    const places = placesFor(secretInvasion);
    expect(places.map((place) => place.book?.id ?? "digital")).toEqual(["na2", "si"]);
    expect(places.flatMap((place) => place.issues).sort()).toEqual([...secretInvasion].sort());
    expect(placesFor(["Marvels Vol 1 #1"])).toEqual([{ issues: ["Marvels Vol 1 #1"] }]);
  });
});

describe("saved progress", () => {
  it("round-trips and starts from known issues and books", () => {
    const progress = starterProgress();
    expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
    expect(Object.keys(progress.read).filter((issueId) => !issues[issueId])).toEqual([]);
    expect(progress.owned.filter((id) => !books.some((book) => book.id === id))).toEqual([]);
  });
  it("loads progress saved before characters existed", () => {
    const progress = starterProgress();
    const { characters: _characters, ...oldSettings } = progress.settings;
    const old = { ...progress, version: 1, skipped: ["mighty3"], settings: { ...oldSettings, level: "deep" } };
    expect(parseProgress(JSON.stringify(old))).toEqual({ ...old, version: 2, settings: { ...old.settings, characters: [] } });
  });
  it("moves old Extremis ticks to the right series, once", () => {
    const load = (version: number, id: string) =>
      Object.keys(parseProgress(JSON.stringify({ ...starterProgress(), version, read: { [id]: "2026-01-01" } })).read);
    expect(load(1, "Iron Man Vol 4 #6")).toEqual(["Invincible Iron Man Vol 1 #6"]);
    expect(load(2, "Iron Man Vol 4 #6")).toEqual(["Iron Man Vol 4 #6"]);
  });
  it("drops characters it doesn't know", () => {
    const progress = starterProgress();
    const saved = { ...progress, settings: { ...progress.settings, characters: ["thor", "nobody"] } };
    expect(parseProgress(JSON.stringify(saved)).settings.characters).toEqual(["thor"]);
  });
  it("rejects other files", () => {
    expect(() => parseProgress("{}")).toThrow();
    expect(() => parseProgress('{"version":1,"read":[],"owned":"x","skipped":[]}')).toThrow();
  });
});
