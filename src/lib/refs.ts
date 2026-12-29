/**
 * Issue references look like "Thor Vol 3 #1-12,600-603".
 * An issue id is one issue: "Thor Vol 3 #600". Names follow marvel.fandom.com,
 * so an id maps directly to a wiki page and stays unique across relaunches.
 */
export function expandRef(ref: string): string[] {
  const at = ref.lastIndexOf(" #");
  if (at < 0) {
    throw new Error(`Not an issue reference: ${ref}`);
  }
  const series = ref.slice(0, at);
  return ref
    .slice(at + 2)
    .split(",")
    .flatMap((part) => {
      const range = part.match(/^(\d+)-(\d+)$/);
      if (!range) {
        return [`${series} #${part}`];
      }
      const [from, to] = [Number(range[1]), Number(range[2])];
      return Array.from({ length: to - from + 1 }, (_, index) => `${series} #${from + index}`);
    });
}

export const seriesOf = (id: string) => id.slice(0, id.lastIndexOf(" #"));
export const numberOf = (id: string) => id.slice(id.lastIndexOf(" #") + 2);
export const seriesName = (series: string) => series.replace(/ Vol \d+$/, "");
export const wikiUrl = (id: string) =>
  "https://marvel.fandom.com/wiki/" +
  encodeURIComponent(`${seriesOf(id)} ${numberOf(id)}`.replace(/ /g, "_"));
