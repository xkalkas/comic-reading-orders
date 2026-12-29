import { numberOf, seriesName, seriesOf } from "./refs";

/** "Thor Vol 3 #600" to "Thor #600". */
export function issueLabel(id: string): string {
  const name = seriesName(seriesOf(id));
  // The wiki files this giveaway comic under its distributor.
  if (name === "AAFES") {
    return "New Avengers and the Fantastic Four #1";
  }
  return `${name} #${numberOf(id)}`;
}

/** Compact ranges for a step, such as "#1–12, #600–603". */
export function summarize(ids: string[], title = ""): string {
  const bySeries = new Map<string, string[]>();
  for (const id of ids) {
    bySeries.set(seriesOf(id), [...(bySeries.get(seriesOf(id)) ?? []), numberOf(id)]);
  }
  if (bySeries.size > 2) {
    return `${ids.length} issues across ${bySeries.size} titles`;
  }
  return [...bySeries]
    .map(([series, numbers]) => {
      const runs: { from: string; to: string }[] = [];
      for (const number of numbers) {
        const last = runs.at(-1);
        if (last && Number.isInteger(+number) && +number === Math.floor(+last.to) + 1) {
          last.to = number;
        } else if (last && Math.floor(+number) === +last.to) {
          last.to = number;
        } else {
          runs.push({ from: number, to: number });
        }
      }
      const text = runs.map((run) => (run.from === run.to ? `#${run.from}` : `#${run.from}–${run.to}`)).join(", ");
      return bySeries.size > 1 && seriesName(series) !== title ? `${seriesName(series)} ${text}` : text;
    })
    .join("; ");
}
