import type { GameStatus } from "../game/progression";
import type { Square, Trial } from "../content/types";

interface BoardProps {
  status: GameStatus;
  trial: Trial;
  highlightedSquare: number | null;
  selectedSquare: number | null;
  onSelect: (square: number) => void;
}

function stateName(status: GameStatus, square: Square, highlighted: boolean, selected: boolean): string {
  if (highlighted && status === "demonstrating") return "sequence";
  if (selected && status === "correct-feedback") return "correct";
  if (selected && status === "incorrect-feedback") return "incorrect";
  if (highlighted && status === "correct-feedback") return "correct";
  return "";
}

export function Board({
  status,
  trial,
  highlightedSquare,
  selectedSquare,
  onSelect,
}: BoardProps) {
  const inputEnabled = status === "awaiting-input";
  return (
    <div className="board" role="group" aria-label="Three by three letter board">
      {trial.squares.map((square) => {
        const highlighted = highlightedSquare === square.index;
        const selected = selectedSquare === square.index;
        const state = stateName(status, square, highlighted, selected);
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
            <span aria-hidden="true">{square.letter ?? "·"}</span>
            {state === "correct" && <span className="state-mark" aria-hidden="true">✓</span>}
            {state === "incorrect" && <span className="state-mark" aria-hidden="true">×</span>}
          </button>
        );
      })}
    </div>
  );
}
