import type { ReactNode } from "react";

interface MachineProps {
  reward: ReactNode;
  rewarding: boolean;
  board: ReactNode;
  lever: ReactNode;
}

export function Machine({ reward, rewarding, board, lever }: MachineProps) {
  return (
    <section
      className={`machine${rewarding ? " is-rewarding" : ""}`}
      aria-label="Letter sequence machine"
    >
      <div className="machine-display">
        <div className="reward-stage">{reward}</div>
        <div className="board-area">
          {board}
          <div className="lever-housing" aria-hidden="true">
            <div className="lever-extension">
              <div className="lever-stem">
                <div className="lever-ball" />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="machine-base">
        <span className="machine-badge" aria-hidden="true">ABC</span>
        {lever}
      </div>
    </section>
  );
}
