import { useCallback, useEffect, useRef, useState } from "react";
import type { ProgressStore } from "./store";
import type { Progress } from "./types";

export interface Notice {
  text: string;
  undo?: () => void;
}

export function useProgress(store: ProgressStore) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const current = useRef<Progress | null>(null);

  const show = useCallback((latest: Progress) => {
    current.current = latest;
    setProgress(latest);
  }, []);

  useEffect(() => {
    store.load().then(show, () =>
      setError("Your saved progress couldn't be read. It hasn't been changed. Check this browser's site data for this page."),
    );
    return store.subscribe(show);
  }, [store, show]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const commit = useCallback(
    (next: Progress, text?: string) => {
      const before = current.current;
      if (!before) {
        return;
      }
      show(next);
      if (text) {
        setNotice({ text, undo: () => commit(before) });
      } else {
        setNotice(null);
      }
      store.save(next).catch(() => {
        show(before);
        setNotice({ text: "That didn't save. This browser may be blocking storage, or it's full." });
      });
    },
    [store, show],
  );

  const update = useCallback(
    (change: (latest: Progress) => Partial<Progress>, text?: string) => {
      const latest = current.current;
      if (latest) {
        commit({ ...latest, ...change(latest) }, text);
      }
    },
    [commit],
  );

  const setRead = useCallback(
    (ids: string[], read: boolean, text?: string) =>
      update((latest) => {
        const next = { ...latest.read };
        const now = new Date().toISOString();
        for (const id of ids) {
          if (read) {
            next[id] ??= now;
          } else {
            delete next[id];
          }
        }
        return { read: next };
      }, text),
    [update],
  );

  return { progress, error, notice, setNotice, commit, update, setRead };
}
