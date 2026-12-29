import type { CSSProperties } from "react";
import type { Character } from "../lib/types";

interface Props {
  characters: (Character & { percent: number })[];
  selected: string[];
  onToggle: (id: string) => void;
  onClear: () => void;
}

export function Characters({ characters, selected, onToggle, onClear }: Props) {
  return (
    <div className="wrap characters" role="group" aria-label="Characters">
      <button aria-pressed={!selected.length} onClick={onClear}>
        Everyone
      </button>
      {characters.map((character) => (
        <button
          key={character.id}
          style={{ "--color": character.color } as CSSProperties}
          aria-pressed={selected.includes(character.id)}
          onClick={() => onToggle(character.id)}
        >
          {character.label} <small>{character.percent}%</small>
        </button>
      ))}
    </div>
  );
}
