import type { GameState } from "../game/progression";
import type { Trial } from "../content/types";

type Collection = "user_sessions_data";
type EventOptions = Record<string, "add" | "replace">;

declare global {
  interface Window {
    ReactNativeWebView?: {
      postMessage(message: string): void;
    };
  }
}

const configuredSubAppId = import.meta.env.VITE_SUB_APP_ID?.trim();
const subAppId = configuredSubAppId || "pick-sequence-in-x-preview";
const crUserId = typeof window === "undefined"
  ? ""
  : new URLSearchParams(window.location.search).get("cr_user_id") ?? "";

function uuidv4(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (value) => value.toString(16).padStart(2, "0"));
  return `${hex.slice(0, 4).join("")}-${hex[4]}${hex[5]}-${hex[6]}${hex[7]}-${hex[8]}${hex[9]}-${hex.slice(10).join("")}`;
}

export function emitEvent(
  collection: Collection,
  data: Record<string, unknown>,
  options: EventOptions = {},
): void {
  try {
    const payload = {
      payload_id: uuidv4(),
      cr_user_id: crUserId,
      sub_app_id: subAppId,
      payload_version: 1 as const,
      collection,
      timestamp: new Date().toISOString(),
      data,
      options,
    };
    const message = JSON.stringify({ type: "cr_event", payload });
    if (message.length >= 64 * 1024) throw new Error("Curious Reader event exceeds 64 KB.");
    if (typeof window.ReactNativeWebView?.postMessage !== "function") return;
    window.ReactNativeWebView.postMessage(message);
  } catch (error) {
    console.warn("Curious Reader event was not emitted.", error);
  }
}

export function sessionStarted(language = "english"): void {
  emitEvent("user_sessions_data", { type: "session_started", lang: language });
}

export function trialStarted(trial: Trial): void {
  emitEvent("user_sessions_data", {
    type: "trial_started",
    lang: "english",
    level_id: trial.levelId,
    trial_id: trial.id,
    target_length: trial.targetWord.length,
  });
}

export function sequenceReplayed(trial: Trial, replayCount: number): void {
  emitEvent("user_sessions_data", {
    type: "sequence_replayed",
    lang: "english",
    level_id: trial.levelId,
    trial_id: trial.id,
    replay_count: replayCount,
  });
}

export function trialRetried(
  trial: Trial,
  state: GameState,
  selectedPosition: number,
  expectedSequencePosition: number,
): void {
  emitEvent("user_sessions_data", {
    type: "trial_retried",
    lang: "english",
    level_id: trial.levelId,
    trial_id: trial.id,
    attempt: state.attemptNumber,
    selected_position: selectedPosition,
    expected_sequence_position: expectedSequencePosition,
  });
}

export function trialCompleted(trial: Trial, state: GameState): void {
  emitEvent("user_sessions_data", {
    type: "trial_completed",
    lang: "english",
    level_id: trial.levelId,
    trial_id: trial.id,
    score: 1,
    max_score: 1,
    attempts: state.attemptNumber,
    replay_count: state.replayCount,
    duration_seconds: Math.max(0, Math.round((Date.now() - state.trialStartedAt) / 1000)),
  });
}

export function sessionCompleted(state: GameState, trialCount: number): void {
  emitEvent("user_sessions_data", {
    type: "session_completed",
    lang: "english",
    trial_count: trialCount,
    duration_seconds: Math.max(0, Math.round((Date.now() - state.sessionStartedAt) / 1000)),
  });
}
