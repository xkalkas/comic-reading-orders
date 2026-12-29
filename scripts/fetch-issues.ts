/**
 * Rebuilds src/data/issues.json: story title and release date of every issue
 * named in phases.json and books.json, from marvel.fandom.com.
 * Run with: npm run data:refresh
 */
import { execFile } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { expandRef, numberOf, seriesOf } from "../src/lib/refs";

const run = promisify(execFile);
const read = (file: string) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : []);
const refs: string[] = [
  ...read("src/data/phases.json").flatMap((phase: any) => phase.steps.flatMap((step: any) => step.issues)),
  ...read("src/data/books.json").flatMap((book: any) => book.contents),
];
const ids = [...new Set(refs.flatMap(expandRef))].sort();
const page = (id: string) => `${seriesOf(id)} ${numberOf(id)}`;

const clean = (text = "") =>
  text
    .replace(/<ref[\s\S]*?(<\/ref>|\/>)|<!--[\s\S]*?-->|<[^>]+>/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\{\{[^{}]*\}\}|'{2,}/g, "")
    .trim()
    .replace(/["“”]/g, "")
    .replace(/\s+/g, " ");

async function fetchBatch(batch: string[]) {
  const { stdout } = await run(
    "curl",
    ["-s", "-m", "40", "https://marvel.fandom.com/api.php", "--data-urlencode", "format=json",
     "-d", "action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&formatversion=2",
     "-d", "titles=" + encodeURIComponent(batch.map(page).join("|"))],
    { maxBuffer: 1e8 },
  );
  const query = JSON.parse(stdout).query;
  const moved = new Map<string, string>(
    [...(query.normalized ?? []), ...(query.redirects ?? [])].map((move: any) => [move.from, move.to]),
  );
  const pages = new Map<string, any>(query.pages.map((entry: any) => [entry.title, entry]));
  return batch.map((id) => {
    let title = page(id);
    while (moved.has(title)) {
      title = moved.get(title)!;
    }
    const text: string | undefined = pages.get(title)?.revisions?.[0]?.slots?.main?.content;
    if (!text) {
      return { id, missing: true as const };
    }
    const field = (name: string) => clean(text.match(new RegExp(`\\|\\s*${name}\\s*=[ \\t]*(.*)`))?.[1]);
    const date = new Date(field("ReleaseDate") + " UTC");
    return {
      id,
      title: field("StoryTitle1") || undefined,
      released: isNaN(+date) ? undefined : date.toISOString().slice(0, 10),
    };
  });
}

const batches: string[][] = [];
for (let i = 0; i < ids.length; i += 25) {
  batches.push(ids.slice(i, i + 25));
}
const found: Awaited<ReturnType<typeof fetchBatch>> = [];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let batch; (batch = batches.shift()); ) {
      found.push(...(await fetchBatch(batch)));
    }
  }),
);
const missing = found.filter((issue) => "missing" in issue).map((issue) => issue.id).sort();
const out = Object.fromEntries(
  found
    .filter((issue) => !("missing" in issue))
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .map(({ id, ...rest }) => [id, rest]),
);
writeFileSync(
  "src/data/issues.json",
  "{\n" + Object.entries(out).map(([id, info]) => `${JSON.stringify(id)}:${JSON.stringify(info)}`).join(",\n") + "\n}\n",
);
console.log(`${Object.keys(out).length} of ${ids.length} issues found.`);
if (missing.length) {
  console.log("Not on the wiki:\n  " + missing.join("\n  "));
}
