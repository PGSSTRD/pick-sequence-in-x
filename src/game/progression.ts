import type { Content, Trial } from "../content/types";
import { trialKey } from "../content/types";

export type GameStatus =
  | "ready"
  | "demonstrating"
  | "awaiting-input"
  | "correct-feedback"
  | "incorrect-feedback"
  | "reward"
  | "complete";

export interface GameState {
  status: GameStatus;
  currentTrialIndex: number;
  learnerIndex: number;
  attemptNumber: number;
  replayCount: number;
  demonstrationRun: number;
  highlightedSquare: number | null;
  completedTrialKeys: string[];
  lastSelectedSquare: number | null;
  trialStartedAt: number;
  sessionStartedAt: number;
}

export type GameAction =
  | { type: "start-demonstration"; at: number }
  | { type: "highlight"; square: number }
  | { type: "demonstration-complete"; at: number }
  | { type: "select-square"; square: number }
  | { type: "correct-feedback-complete" }
  | { type: "incorrect-feedback-complete" }
  | { type: "reward-complete"; at: number }
  | { type: "restart"; at: number };

export function createGameState(
  content: Content,
  completedTrialKeys: readonly string[] = [],
  now = Date.now(),
): GameState {
  const currentTrialIndex = Math.min(completedTrialKeys.length, content.trials.length);
  const complete = currentTrialIndex >= content.trials.length;
  return {
    status: complete ? "complete" : "ready",
    currentTrialIndex: complete ? Math.max(0, content.trials.length - 1) : currentTrialIndex,
    learnerIndex: 0,
    attemptNumber: 1,
    replayCount: 0,
    demonstrationRun: 0,
    highlightedSquare: null,
    completedTrialKeys: [...completedTrialKeys],
    lastSelectedSquare: null,
    trialStartedAt: now,
    sessionStartedAt: now,
  };
}

export function currentTrial(state: GameState, content: Content): Trial {
  return content.trials[state.currentTrialIndex]!;
}

export function reduceGame(
  state: GameState,
  action: GameAction,
  content: Content,
): GameState {
  const trial = currentTrial(state, content);
  switch (action.type) {
    case "start-demonstration":
      if (state.status === "reward" || state.status === "complete") return state;
      return {
        ...state,
        status: "demonstrating",
        learnerIndex: 0,
        replayCount: state.replayCount + (state.status === "ready" ? 0 : 1),
        demonstrationRun: state.demonstrationRun + 1,
        highlightedSquare: null,
        lastSelectedSquare: null,
        trialStartedAt: state.status === "ready" ? action.at : state.trialStartedAt,
      };
    case "highlight":
      return state.status === "demonstrating"
        ? { ...state, highlightedSquare: action.square }
        : state;
    case "demonstration-complete":
      return state.status === "demonstrating"
        ? { ...state, status: "awaiting-input", highlightedSquare: null }
        : state;
    case "select-square": {
      if (state.status !== "awaiting-input") return state;
      const square = trial.squares[action.square - 1];
      if (!square?.active) return state;
      const expected = trial.targetSequence[state.learnerIndex];
      if (action.square === expected) {
        const finished = state.learnerIndex + 1 === trial.targetSequence.length;
        return {
          ...state,
          status: finished ? "reward" : "correct-feedback",
          learnerIndex: finished ? state.learnerIndex : state.learnerIndex + 1,
          highlightedSquare: finished ? null : action.square,
          lastSelectedSquare: action.square,
          completedTrialKeys: finished
            ? [...state.completedTrialKeys, trialKey(trial)]
            : state.completedTrialKeys,
        };
      }
      return {
        ...state,
        status: "incorrect-feedback",
        learnerIndex: 0,
        attemptNumber: state.attemptNumber + 1,
        highlightedSquare: null,
        lastSelectedSquare: action.square,
      };
    }
    case "correct-feedback-complete":
      return state.status === "correct-feedback"
        ? { ...state, status: "awaiting-input", highlightedSquare: null }
        : state;
    case "incorrect-feedback-complete":
      return state.status === "incorrect-feedback"
        ? { ...state, status: "awaiting-input", highlightedSquare: null }
        : state;
    case "reward-complete": {
      if (state.status !== "reward") return state;
      const nextIndex = state.currentTrialIndex + 1;
      if (nextIndex >= content.trials.length) {
        return { ...state, status: "complete", highlightedSquare: null, lastSelectedSquare: null };
      }
      return {
        ...state,
        status: "ready",
        currentTrialIndex: nextIndex,
        learnerIndex: 0,
        attemptNumber: 1,
        replayCount: 0,
        demonstrationRun: state.demonstrationRun + 1,
        highlightedSquare: null,
        lastSelectedSquare: null,
        trialStartedAt: action.at,
      };
    }
    case "restart":
      return createGameState(content, [], action.at);
  }
}
