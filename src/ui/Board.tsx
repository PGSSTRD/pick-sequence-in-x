import type { GameStatus } from "../game/progression";
import type { Trial } from "../content/types";

interface BoardProps {
  status: GameStatus;
  trial: Trial;
  highlightedSquare: number | null;
  selectedSquare: number | null;
  acceptedSquares: readonly number[];
  onSelect: (square: number) => void;
}

function stateName(
  status: GameStatus,
  highlighted: boolean,
  selected: boolean,
  accepted: boolean,
): string {
  if (highlighted && status === "demonstrating") return "sequence";
  if (accepted) return "correct";
  if (selected && status === "correct-feedback") return "correct";
  if (selected && status === "incorrect-feedback") return "incorrect";
  return "";
}

export function Board({
  status,
  trial,
  highlightedSquare,
  selectedSquare,
  acceptedSquares,
  onSelect,
}: BoardProps) {
  const inputEnabled = status === "awaiting-input";
  return (
    <div
      className={`board${status === "ready" || status === "demonstrating" ? " is-unplayed" : ""}`}
      role="group"
      aria-label="Three by three letter board"
    >
      {trial.squares.map((square) => {
        const highlighted = highlightedSquare === square.index;
        const selected = selectedSquare === square.index;
        const accepted = acceptedSquares.includes(square.index);
        const state = stateName(status, highlighted, selected, accepted);
        const name = square.active
          ? `Letter ${square.letter}, row ${square.row + 1}, column ${square.column + 1}`
          : `Inactive square, row ${square.row + 1}, column ${square.column + 1}`;
        return (
          <button
            type="button"
            className={`board-square${state ? ` is-${state}` : ""}${square.active ? "" : " is-inactive"}`}
            key={square.index}
            disabled={!square.active || !inputEnabled}
            aria-label={name}
            data-square={square.index}
            onClick={() => onSelect(square.index)}
          >
            <span className="cell-face">
              <span className="cell-letter" aria-hidden="true">{square.letter ?? "·"}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
