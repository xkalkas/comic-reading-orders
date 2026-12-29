export type Tier = "essential" | "extra" | "deep";

export interface Step {
  id: string;
  title: string;
  tier: Tier;
  event?: boolean;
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
export interface Book {
  id: string;
  spine: string;
  title: string;
  color: string;
  height: number;
  /** "optional" books are alternatives to reading digitally. */
  shelf: "core" | "optional";
  contents: string[];
  backMatter: string[];
}
export interface IssueInfo {
  title?: string;
  released?: string;
}
/** Everything the user has saved. Reading is stored per issue, never per step. */
export interface Progress {
  version: 1;
  /** Issue id to the ISO time it was marked read. */
  read: Record<string, string>;
  owned: string[];
  skipped: string[];
  settings: { level: Tier; hideFinished: boolean };
}
