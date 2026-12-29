export type Tier = "essential" | "extra" | "deep";

export interface Step {
  id: string;
  title: string;
  tier: Tier;
  event?: boolean;
  /** Ids of the characters whose reading order includes this step. */
  characters: string[];
  /** Set on events that weave several characters' series together. Always shown; the rest is trimmed. */
  mainSeries?: string;
  note: string;
  /** Issue ids in reading order. */
  issues: string[];
}
export interface Phase {
  id: string;
  title: string;
  years: string;
  steps: Step[];
}
export interface Character {
  id: string;
  label: string;
  color: string;
  /** Series that count as this character's own chapters inside an event. */
  series: string[];
}
export interface Book {
  id: string;
  spine: string;
  title: string;
  /** "core" books are named first when an issue is in several. */
  shelf: "core" | "optional";
  contents: string[];
  backMatter: string[];
  /** Chapters that belong to a later era, so no step has them. */
  later?: string[];
}
export interface IssueInfo {
  title?: string;
  released?: string;
}
/** Everything the user has saved. Reading is stored per issue, never per step. */
export interface Progress {
  version: 2;
  /** Issue id to the ISO time it was marked read. */
  read: Record<string, string>;
  /** Not shown at the moment. Kept so saved lists and backups survive. */
  owned: string[];
  skipped: string[];
  /** No characters selected means everyone. */
  settings: { level: Tier; hideFinished: boolean; characters: string[] };
}
