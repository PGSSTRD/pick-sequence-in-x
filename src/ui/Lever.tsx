interface LeverProps {
  disabled: boolean;
  replay: boolean;
  onPull: () => void;
}

export function Lever({ disabled, replay, onPull }: LeverProps) {
  return (
    <button
      type="button"
      className="lever"
      disabled={disabled}
      onClick={onPull}
      aria-label={replay ? "Play the letter sequence again" : "Play the letter sequence"}
    >
      <span className="lever-track" aria-hidden="true">
        <span className="lever-handle" />
      </span>
      <span>{replay ? "Play again" : "Play sequence"}</span>
    </button>
  );
}
