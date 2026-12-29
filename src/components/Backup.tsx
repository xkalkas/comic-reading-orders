import { useRef } from "react";
import { parseProgress } from "../lib/store";
import type { Progress } from "../lib/types";

interface Props {
  progress: Progress;
  onImport: (progress: Progress) => void;
  onError: (text: string) => void;
}

export function Backup({ progress, onImport, onError }: Props) {
  const file = useRef<HTMLInputElement>(null);

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(progress, null, 2)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `marvel-progress-${new Date().toLocaleDateString("sv")}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="backup">
      <p>Your progress is saved in this browser only. Download a copy now and then, or to move to another browser.</p>
      <div className="actions">
        <button onClick={download}>Download backup</button>
        <button onClick={() => file.current?.click()}>Restore backup</button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={async (event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (!chosen) {
              return;
            }
            try {
              onImport(parseProgress(await chosen.text()));
            } catch {
              onError("That file isn't a reading progress backup.");
            }
          }}
        />
      </div>
    </section>
  );
}
