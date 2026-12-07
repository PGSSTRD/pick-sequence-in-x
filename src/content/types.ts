export interface Square {
  index: number;
  row: number;
  column: number;
  active: boolean;
  letter: string | null;
}

export interface Trial {
  id: string;
  levelId: string;
  targetWord: string;
  squares: readonly Square[];
  targetSequence: readonly number[];
}

export interface Content {
  language: "english";
  trials: readonly Trial[];
  sourceOrder: readonly string[];
  fingerprint: string;
}

export interface ContentDiagnostic {
  code: string;
  message: string;
  location?: string;
}

export function trialKey(trial: Trial): string {
  return `${trial.levelId}/${trial.id}`;
}
