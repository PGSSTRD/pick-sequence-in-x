import type { Content } from "../content/types";
import { trialKey } from "../content/types";

export const STORAGE_KEY = "pick-sequence-in-x:v1:english";

export interface SavedProgress {
  schemaVersion: 1;
  contentFingerprint: string;
  language: "english";
  completedTrialKeys: string[];
  currentTrialKey: string | null;
  completed: boolean;
  randomSeed?: number | null;
  randomEnabled?: boolean;
  randomizedTrialKeys?: string[];
  savedAt: string;
}

export function initialProgress(): Omit<SavedProgress, "contentFingerprint"> {
  return {
    schemaVersion: 1,
    language: "english",
    completedTrialKeys: [],
    currentTrialKey: null,
    completed: false,
    savedAt: new Date(0).toISOString(),
  };
}

export function loadProgress(content: Content): SavedProgress | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value: unknown = JSON.parse(raw);
    if (!isValidSave(value, content)) return null;
    return value;
  } catch {
    return null;
  }
}

export function saveProgress(
  content: Content,
  completedTrialKeys: readonly string[],
  completed: boolean,
  randomState: {
    seed: number | null;
    enabled: boolean;
    trialKeys: readonly string[];
  } = { seed: null, enabled: false, trialKeys: [] },
): void {
  const nextKey = content.sourceOrder[completedTrialKeys.length] ?? null;
  const value: SavedProgress = {
    schemaVersion: 1,
    contentFingerprint: content.fingerprint,
    language: "english",
    completedTrialKeys: [...completedTrialKeys],
    currentTrialKey: completed ? null : nextKey,
    completed,
    randomSeed: randomState.seed,
    randomEnabled: randomState.enabled,
    randomizedTrialKeys: [...randomState.trialKeys],
    savedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Persistence denial leaves gameplay available in memory.
  }
}

export function clearProgress(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Clearing denial does not prevent an in-memory restart.
  }
}

function isValidSave(value: unknown, content: Content): value is SavedProgress {
  if (typeof value !== "object" || value === null) return false;
  const save = value as Partial<SavedProgress>;
  if (
    save.schemaVersion !== 1 ||
    save.contentFingerprint !== content.fingerprint ||
    save.language !== "english" ||
    !Array.isArray(save.completedTrialKeys) ||
    save.completedTrialKeys.some((key) => typeof key !== "string") ||
    typeof save.completed !== "boolean" ||
    (save.randomSeed !== undefined &&
      save.randomSeed !== null &&
      (!Number.isInteger(save.randomSeed) || save.randomSeed < 0)) ||
    (save.randomEnabled !== undefined && typeof save.randomEnabled !== "boolean") ||
    (save.randomizedTrialKeys !== undefined &&
      (!Array.isArray(save.randomizedTrialKeys) ||
        save.randomizedTrialKeys.some(
          (key) => typeof key !== "string" || !content.sourceOrder.includes(key),
        ))) ||
    typeof save.savedAt !== "string"
  ) {
    return false;
  }
  const expectedPrefix = content.sourceOrder.slice(0, save.completedTrialKeys.length);
  if (
    !arraysEqual(expectedPrefix, save.completedTrialKeys) ||
    save.completedTrialKeys.length > content.trials.length
  ) {
    return false;
  }
  const expectedCurrent = content.sourceOrder[save.completedTrialKeys.length] ?? null;
  if (save.completed !== (save.completedTrialKeys.length === content.trials.length)) return false;
  if (save.completed ? save.currentTrialKey !== null : save.currentTrialKey !== expectedCurrent) {
    return false;
  }
  return expectedCurrent === null || content.trials.some((trial) => trialKey(trial) === expectedCurrent);
}

function arraysEqual(left: readonly string[], right: readonly string[]): boolean {
  return left.length === right.length && left.every((value, index) => value === right[index]);
}
