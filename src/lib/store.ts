import characters from "../data/characters.json";
import starter from "../data/starter.json";
import { expandRef } from "./refs";
import type { Progress } from "./types";

/**
 * The only thing the app knows about saving. To move to Supabase later, write
 * another ProgressStore and swap it in main.tsx; nothing else changes.
 */
export interface ProgressStore {
  load(): Promise<Progress>;
  save(progress: Progress): Promise<void>;
  /** Reports changes made elsewhere, such as in another tab. Returns an unsubscribe function. */
  subscribe(onChange: (progress: Progress) => void): () => void;
}

const KEY = "marvel-reading-order";

export function starterProgress(now = new Date().toISOString()): Progress {
  return {
    version: 2,
    read: Object.fromEntries(starter.read.flatMap(expandRef).map((id) => [id, now])),
    owned: starter.owned,
    skipped: [],
    settings: { level: "essential", hideFinished: false, characters: [] },
  };
}

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

/** Version 1 listed Extremis as Iron Man Vol 4 #1-6, which is really the 2012 series. */
function moveExtremis(read: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(read).map(([id, time]) => [id.replace(/^Iron Man Vol 4 #([1-6])$/, "Invincible Iron Man Vol 1 #$1"), time]),
  );
}

/** Checks saved or imported data. Throws when it isn't a progress file. */
export function parseProgress(text: string): Progress {
  const data = JSON.parse(text);
  const readOk = data?.read && typeof data.read === "object" && isStringList(Object.values(data.read));
  if (![1, 2].includes(data?.version) || !readOk || !isStringList(data.owned) || !isStringList(data.skipped)) {
    throw new Error("This isn't a reading progress file.");
  }
  const level = ["essential", "extra", "deep"].includes(data.settings?.level) ? data.settings.level : "essential";
  // Missing in progress saved before characters existed.
  const selected = isStringList(data.settings?.characters) ? data.settings.characters : [];
  return {
    version: 2,
    read: data.version === 1 ? moveExtremis(data.read) : data.read,
    owned: data.owned,
    skipped: data.skipped,
    settings: {
      level,
      hideFinished: !!data.settings?.hideFinished,
      characters: characters.map((character) => character.id).filter((id) => selected.includes(id)),
    },
  };
}

export class LocalStore implements ProgressStore {
  async load() {
    const text = localStorage.getItem(KEY);
    return text ? parseProgress(text) : starterProgress();
  }
  async save(progress: Progress) {
    localStorage.setItem(KEY, JSON.stringify(progress));
  }
  subscribe(onChange: (progress: Progress) => void) {
    const listen = (event: StorageEvent) => {
      if (event.key === KEY && event.newValue) {
        onChange(parseProgress(event.newValue));
      }
    };
    addEventListener("storage", listen);
    return () => removeEventListener("storage", listen);
  }
}
