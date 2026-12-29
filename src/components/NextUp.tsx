import { issues, placesFor } from "../lib/catalog";
import { issueLabel } from "../lib/format";
import type { Step } from "../lib/types";

interface Props {
  step?: Step;
  read: Record<string, string>;
  onRead: (issueId: string) => void;
  onShow: (stepId: string) => void;
}

export function NextUp({ step, read, onRead, onShow }: Props) {
  if (!step) {
    return (
      <div className="next">
        <div>
          <h2>All caught up</h2>
          <p>Show more below, or pick other characters.</p>
        </div>
      </div>
    );
  }
  const left = step.issues.filter((issueId) => !read[issueId]);
  const id = left[0];
  // Work out the place from the whole step, so it doesn't jump between books.
  const place = placesFor(step.issues).find((place) => place.issues.includes(id))!;
  const where = place.book?.title ?? "Digital";
  return (
    <div className="next">
      <div>
        <h2>Read next: {issueLabel(id)}</h2>
        <p>
          {issues[id]?.title && <>“{issues[id].title}”. </>}
          {where}. {left.length} left in {step.title}.
        </p>
      </div>
      <div className="actions">
        <button className="main" onClick={() => onRead(id)}>
          Mark as read
        </button>
        <button onClick={() => onShow(step.id)}>Show in list</button>
      </div>
    </div>
  );
}
