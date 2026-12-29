import { useState } from "react";
import { alternativesFor, issues, placesFor } from "../lib/catalog";
import { issueLabel, summarize } from "../lib/format";
import { wikiUrl } from "../lib/refs";
import type { Step } from "../lib/types";

interface Props {
  step: Step;
  read: Record<string, string>;
  owned: string[];
  skipped: boolean;
  isNext: boolean;
  onRead: (ids: string[], read: boolean, notice?: string) => void;
  onSkip: () => void;
}

export function StepRow({ step, read, owned, skipped, isNext, onRead, onSkip }: Props) {
  const [open, setOpen] = useState(false);
  const count = step.issues.filter((issueId) => read[issueId]).length;
  const done = count === step.issues.length;
  const places = placesFor(step.issues, owned);
  const alternatives = alternativesFor(places);
  const range = summarize(step.issues, step.title);
  const firstUnread = step.issues.findIndex((issueId) => !read[issueId]);
  const listId = `issues-${step.id}`;

  const placeOf = (id: string) => {
    const place = places.find((candidate) => candidate.issues.includes(id))!;
    return place.kind === "digital" ? "Digital" : place.book!.spine;
  };

  const placeText = places
    .map((place) => {
      const name = place.kind === "digital" ? "Digital" : place.kind === "buy" ? `To buy: ${place.book!.spine}` : place.book!.spine;
      return places.length > 1 ? `${name} (${place.issues.length})` : name;
    })
    .join(" + ");

  return (
    <li
      id={step.id}
      className={[step.event && "event", (done || skipped) && "finished", isNext && "now"].filter(Boolean).join(" ")}
    >
      <label className="tick">
        <input
          type="checkbox"
          checked={done}
          ref={(element) => {
            if (element) {
              element.indeterminate = count > 0 && !done;
            }
          }}
          aria-label={`${step.title}, ${range}`}
          onChange={() => onRead(step.issues, !done, `${step.title} ${done ? "cleared" : "finished"}`)}
        />
      </label>
      <div className="text">
        <strong>{step.title}</strong> {range}
        {step.tier !== "essential" && <span className={`tier ${step.tier}`}>{step.tier === "extra" ? "Extra" : "Deep cut"}</span>}
        <p>
          <span className="place">{skipped ? "Skipped" : placeText}</span> {step.note}
          {alternatives.length > 0 && ` Also collected in: ${alternatives.map((book) => book.title).join(", ")}.`}
        </p>
      </div>
      <div className="actions">
        {step.tier !== "essential" && <button onClick={onSkip}>{skipped ? "Unskip" : "Skip"}</button>}
        <button aria-expanded={open} aria-controls={listId} onClick={() => setOpen(!open)}>
          {count && !done ? `${count} of ${step.issues.length}` : `${step.issues.length} ${step.issues.length === 1 ? "issue" : "issues"}`}
        </button>
      </div>
      {open && (
        <ul id={listId} className="issues">
          {step.issues.map((id, index) => (
            <li key={id}>
              <label>
                <input type="checkbox" checked={!!read[id]} onChange={() => onRead([id], !read[id])} />
                <span>
                  {issueLabel(id)}
                  <small>
                    {[issues[id]?.title, places.length > 1 && placeOf(id)].filter(Boolean).join(" · ")}
                  </small>
                </span>
              </label>
              {index > firstUnread && firstUnread >= 0 && !read[id] && (
                <button onClick={() => onRead(step.issues.slice(0, index + 1), true, `Read up to ${issueLabel(id)}`)}>
                  Read to here
                </button>
              )}
              <a href={wikiUrl(id)} target="_blank" rel="noreferrer" aria-label={`${issueLabel(id)} on the Marvel wiki`}>
                {issues[id]?.released?.slice(0, 4) ?? "Wiki"}
              </a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
