import { useMemo, useState } from "react";
import { Backup } from "./components/Backup";
import { NextUp } from "./components/NextUp";
import { Shelf } from "./components/Shelf";
import { StepRow } from "./components/StepRow";
import { books, inLevel, phases, steps, TIERS } from "./lib/catalog";
import { issueLabel } from "./lib/format";
import type { ProgressStore } from "./lib/store";
import type { Step } from "./lib/types";
import { useProgress } from "./lib/useProgress";

export function App({ store }: { store: ProgressStore }) {
  const { progress, error, notice, setNotice, commit, update, setRead } = useProgress(store);
  const [bookId, setBookId] = useState<string | null>(null);
  const book = books.find((book) => book.id === bookId);
  const inBook = useMemo(() => new Set(book?.contents), [book]);

  if (error) {
    return <p className="message">{error}</p>;
  }
  if (!progress) {
    return null;
  }

  const { read, owned, skipped, settings } = progress;
  const isDone = (step: Step) => step.issues.every((issueId) => read[issueId]);
  const isSkipped = (step: Step) => skipped.includes(step.id);
  const active = steps.filter((step) => inLevel(step.tier, settings.level) && !isSkipped(step));
  const wanted = new Set(active.flatMap((step) => step.issues));
  const readCount = [...wanted].filter((issueId) => read[issueId]).length;
  const toBuy = books.filter((book) => book.shelf === "core" && !owned.includes(book.id)).length;
  const next = active.find((step) => !isDone(step));

  // One book shows all its chapters, whatever the level.
  const visible = (step: Step) =>
    (book ? step.issues.some((issueId) => inBook.has(issueId)) : inLevel(step.tier, settings.level)) &&
    !(settings.hideFinished && (isDone(step) || isSkipped(step)));

  const setSettings = (change: Partial<typeof settings>) =>
    update((latest) => ({ settings: { ...latest.settings, ...change } }));

  const showStep = (id: string) => {
    setBookId(null);
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "center" }));
  };

  return (
    <>
      <header>
        <div className="wrap top">
          <h1>Marvel reading order</h1>
          <p>
            {readCount} of {wanted.size} issues read, {toBuy} {toBuy === 1 ? "book" : "books"} to buy
          </p>
        </div>
        <Shelf
          books={books.filter((book) => book.shelf === "core" || settings.level !== "essential" || owned.includes(book.id))}
          owned={owned}
          read={read}
          selected={bookId}
          onSelect={(id) => setBookId(id === bookId ? null : id)}
        />
      </header>

      <main className="wrap">
        <NextUp
          step={next}
          read={read}
          owned={owned}
          onRead={(id) => setRead([id], true, `${issueLabel(id)} read`)}
          onShow={showStep}
        />

        <div className="toolbar">
          <div className="levels" role="group" aria-label="How much to show">
            {TIERS.map((tier) => (
              <button
                key={tier.id}
                aria-pressed={!book && settings.level === tier.id}
                onClick={() => {
                  setBookId(null);
                  setSettings({ level: tier.id });
                }}
              >
                {tier.label}
              </button>
            ))}
          </div>
          <button
            aria-pressed={settings.hideFinished}
            onClick={() => setSettings({ hideFinished: !settings.hideFinished })}
          >
            Hide finished
          </button>
        </div>

        {book ? (
          <div className="bookbar">
            <div>
              <h2>{book.title}</h2>
              <p>
                {book.contents.length} issues, all shown below in reading order.
                {book.shelf === "optional" && " An alternative to reading these digitally."}
                {book.backMatter.length > 0 && ` Also inside: ${book.backMatter.join("; ")}.`}
              </p>
            </div>
            <div className="actions">
              <button
                onClick={() =>
                  update((latest) => ({
                    owned: latest.owned.includes(book.id)
                      ? latest.owned.filter((ownedId) => ownedId !== book.id)
                      : [...latest.owned, book.id],
                  }))
                }
              >
                {owned.includes(book.id) ? "I don't own this" : "I own this"}
              </button>
              <button onClick={() => setBookId(null)}>Show all books</button>
            </div>
          </div>
        ) : (
          <p className="hint">Tap a spine to see everything inside that book. Dashed spines are ones you don't own.</p>
        )}

        {phases.map((phase) => {
          const shown = phase.steps.filter(visible);
          if (!shown.length) {
            return null;
          }
          const counted = phase.steps.filter((step) => (book ? shown.includes(step) : active.includes(step)));
          return (
            <section key={phase.id}>
              <div className="phase">
                <h2>{phase.title}</h2>
                <span>
                  {phase.years} · {counted.filter(isDone).length} of {counted.length} steps
                </span>
              </div>
              <ol>
                {shown.map((step) => (
                  <StepRow
                    key={step.id}
                    step={step}
                    read={read}
                    owned={owned}
                    skipped={isSkipped(step)}
                    isNext={step === next}
                    onRead={setRead}
                    onSkip={() =>
                      update(
                        (latest) => ({
                          skipped: isSkipped(step)
                            ? latest.skipped.filter((stepId) => stepId !== step.id)
                            : [...latest.skipped, step.id],
                        }),
                        isSkipped(step) ? undefined : `${step.title} skipped`,
                      )
                    }
                  />
                ))}
              </ol>
            </section>
          );
        })}
        <Backup progress={progress} onImport={(imported) => commit(imported, "Progress restored")} onError={(text) => setNotice({ text })} />
      </main>

      <footer>
        <div className="wrap">
          <h2>Then you're ready for</h2>
          <p>
            Avengers vs. X-Men #0–12, Thor: God of Thunder by Jason Aaron (you own both omnibuses), and Avengers by
            Jonathan Hickman on the way to Secret Wars (2015).
          </p>
        </div>
      </footer>

      <div role="status">
        {notice && (
          <div className="toast">
            <span>{notice.text}</span>
            {notice.undo && <button onClick={notice.undo}>Undo</button>}
          </div>
        )}
      </div>
    </>
  );
}
