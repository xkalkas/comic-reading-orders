import type { Book } from "../lib/types";

interface Props {
  books: Book[];
  owned: string[];
  read: Record<string, string>;
  selected: string | null;
  onSelect: (id: string) => void;
}

export function Shelf({ books, owned, read, selected, onSelect }: Props) {
  return (
    <>
      <div className="wrap shelf" role="group" aria-label="Your omnibuses">
        {books.map((book) => {
          const count = book.contents.filter((issueId) => read[issueId]).length;
          const done = count === book.contents.length;
          const percent = done ? 100 : Math.min(99, Math.round((count / book.contents.length) * 100));
          const have = owned.includes(book.id);
          return (
            <button
              key={book.id}
              className={have ? "" : book.shelf === "core" ? "want" : "want optional"}
              style={{ height: book.height, background: have ? book.color : undefined }}
              aria-pressed={selected === book.id}
              aria-label={`${book.title}, ${percent}% read, ${have ? "owned" : book.shelf === "core" ? "to buy" : "optional"}`}
              onClick={() => onSelect(book.id)}
            >
              <b>{book.spine}</b>
              <i>{done ? "✓" : count ? `${percent}%` : ""}</i>
            </button>
          );
        })}
      </div>
      <div className="board" />
    </>
  );
}
