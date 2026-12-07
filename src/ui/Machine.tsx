import type { ReactNode } from "react";

interface MachineProps {
  reward: ReactNode;
  board: ReactNode;
  lever: ReactNode;
}

export function Machine({ reward, board, lever }: MachineProps) {
  return (
    <section className="machine" aria-label="Letter sequence machine">
      <div className="reward-opening" aria-hidden="true" />
      <div className="reward-stage">{reward}</div>
      <div className="machine-display">
        <div className="machine-lights" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        {board}
      </div>
      <div className="machine-base">
        <span className="machine-badge" aria-hidden="true">ABC</span>
        {lever}
      </div>
    </section>
  );
}
