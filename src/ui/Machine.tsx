import type { ReactNode } from "react";

interface MachineProps {
  reward: ReactNode;
  board: ReactNode;
  lever: ReactNode;
}

export function Machine({ reward, board, lever }: MachineProps) {
  return (
    <section className="machine" aria-label="Letter sequence machine">
      <div className="reward-stage">{reward}</div>
      <div className="machine-display">
        {board}
      </div>
      <div className="machine-base">
        <span className="machine-badge" aria-hidden="true">ABC</span>
        {lever}
      </div>
    </section>
  );
}
