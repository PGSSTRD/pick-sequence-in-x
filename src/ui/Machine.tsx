import type { ReactNode } from "react";

interface MachineProps {
  reward: ReactNode;
  rewarding: boolean;
  pulling: boolean;
  board: ReactNode;
  displayText: string;
  leverDisabled: boolean;
  onPullLever: () => void;
}

export function Machine({
  reward,
  rewarding,
  pulling,
  board,
  displayText,
  leverDisabled,
  onPullLever,
}: MachineProps) {
  return (
    <div className="machine-assembly">
    <section
      className={`machine${rewarding ? " is-rewarding" : ""}`}
      aria-label="Letter sequence machine"
    >
      <div className="machine-display">
        <div className="reward-stage">{reward}</div>
        <div className="reward-mask" aria-hidden="true" />
        <div className={`board-area${pulling ? " is-pulling" : ""}`}>
          {board}
          <button
            type="button"
            className="lever-housing"
            disabled={leverDisabled}
            onClick={onPullLever}
            aria-label="Physical sequence lever"
          >
            <div className="lever-extension">
              <div className="lever-stem">
                <div className="lever-ball" />
              </div>
            </div>
          </button>
        </div>
      </div>
      <div className="machine-base">
        <div className="machine-display-readout" role="status">{displayText}</div>
      </div>
    </section>
    </div>
  );
}
