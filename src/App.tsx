import { Backup } from "./components/Backup";
import { Characters } from "./components/Characters";
import { NextUp } from "./components/NextUp";
import { StepRow } from "./components/StepRow";
import { characters, countRead, inLevel, phases, steps, stepsFor, TIERS } from "./lib/catalog";
import { issueLabel } from "./lib/format";
import type { ProgressStore } from "./lib/store";
import type { Step } from "./lib/types";
import { useProgress } from "./lib/useProgress";

export function App({ store }: { store: ProgressStore }) {
  const { progress, error, notice, setNotice, commit, update, setRead } = useProgress(store);

  if (error) {
    return <p className="message">{error}</p>;
  }
  if (!progress) {
    return null;
  }

  const { read, skipped, settings } = progress;
  const { characters: selected } = settings;
  const isDone = (step: Step) => step.issues.every((issueId) => read[issueId]);
  const isSkipped = (step: Step) => skipped.includes(step.id);
  const isActive = (step: Step) => inLevel(step.tier, settings.level) && !isSkipped(step);

  const percentRead = (id: string) => {
    const count = countRead(stepsFor(steps, [id]).filter(isActive), read);
    // Rounded down, so 100% means finished.
    return count.total ? Math.floor((count.read / count.total) * 100) : 0;
  };

  const active = stepsFor(steps, selected).filter(isActive);
  const count = countRead(active, read);
  const next = active.find((step) => !isDone(step));
  const isVisible = (step: Step) =>
    inLevel(step.tier, settings.level) && !(settings.hideFinished && (isDone(step) || isSkipped(step)));

  const setSettings = (change: Partial<typeof settings>) =>
    update((latest) => ({ settings: { ...latest.settings, ...change } }));

  const toggleCharacter = (id: string) =>
    setSettings({ characters: selected.includes(id) ? selected.filter((other) => other !== id) : [...selected, id] });

  const showStep = (id: string) => document.getElementById(id)?.scrollIntoView({ block: "center" });

  return (
    <>
      <header>
        <div className="wrap top">
          <h1>Marvel reading order</h1>
          <p>
            {count.read} of {count.total} issues read
          </p>
        </div>
        <Characters
          characters={characters.map((character) => ({ ...character, percent: percentRead(character.id) }))}
          selected={selected}
          onToggle={toggleCharacter}
          onClear={() => setSettings({ characters: [] })}
        />
      </header>

      <main className="wrap">
        <NextUp
          step={next}
          read={read}
          onRead={(id) => setRead([id], true, `${issueLabel(id)} read`)}
          onShow={showStep}
        />

        <div className="toolbar">
          <div className="levels" role="group" aria-label="How much to show">
            {TIERS.map((tier) => (
              <button
                key={tier.id}
                aria-pressed={settings.level === tier.id}
                onClick={() => setSettings({ level: tier.id })}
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

        <p className="hint">
          {selected.length
            ? "Big events show their main series and these characters' own chapters."
            : "Pick one or more characters to see only their reading order."}
        </p>

        {phases.map((phase) => {
          const inPhase = stepsFor(phase.steps, selected);
          const shown = inPhase.filter(isVisible);
          if (!shown.length) {
            return null;
          }
          const counted = inPhase.filter(isActive);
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
                    skipped={isSkipped(step)}
                    isNext={step.id === next?.id}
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
          <h2>The end of the Event Era</h2>
          <p>
            Jason Aaron's story goes on in The Mighty Thor (2015), at the end of the same omnibus. Later eras will
            get their own reading order here, and what you've read will carry over.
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
