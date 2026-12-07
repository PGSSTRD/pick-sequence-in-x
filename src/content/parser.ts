import type { Content, ContentDiagnostic, Square, Trial } from "./types";

type UnknownRecord = Record<string, unknown>;

export class ContentValidationError extends Error {
  constructor(readonly diagnostics: readonly ContentDiagnostic[]) {
    super(`Content validation failed with ${diagnostics.length} error(s).`);
    this.name = "ContentValidationError";
  }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function idToken(value: unknown): string | null {
  return typeof value === "string" && /^[a-z0-9-]+$/.test(value) && value.trim() === value
    ? value
    : null;
}

function normalizeBoolean(value: unknown): boolean | null {
  if (value === true || value === "true") return true;
  if (value === false || value === "false") return false;
  return null;
}

function normalizeIndex(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value)) return value;
  if (typeof value === "string" && /^(?:[1-9]|[1-9]\d*)$/.test(value)) return Number(value);
  return null;
}

function stableFingerprint(value: unknown): string {
  const source = JSON.stringify(value);
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

export function parseContent(raw: unknown): Content {
  const diagnostics: ContentDiagnostic[] = [];
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new ContentValidationError([
      { code: "ROOT_NOT_ARRAY", message: "The language content root must be a non-empty array." },
    ]);
  }

  const seenKeys = new Set<string>();
  const trials: Trial[] = [];

  raw.forEach((candidate, trialIndex) => {
    const rootLocation = `trial[${trialIndex}]`;
    if (!isRecord(candidate)) {
      diagnostics.push({
        code: "TRIAL_NOT_OBJECT",
        message: "Each trial must be an object.",
        location: rootLocation,
      });
      return;
    }

    const trialId = idToken(candidate.trial_id);
    const levelId = idToken(candidate.level_id);
    if (!trialId) {
      diagnostics.push({
        code: "INVALID_TRIAL_ID",
        message: "trial_id must be a non-empty safe token.",
        location: `${rootLocation}.trial_id`,
      });
    }
    if (!levelId) {
      diagnostics.push({
        code: "INVALID_LEVEL_ID",
        message: "level_id must be a non-empty safe token.",
        location: `${rootLocation}.level_id`,
      });
    }

    const key = trialId && levelId ? `${levelId}/${trialId}` : null;
    if (key && seenKeys.has(key)) {
      diagnostics.push({
        code: "DUPLICATE_TRIAL_KEY",
        message: `Duplicate trial key "${key}".`,
        location: rootLocation,
      });
    }
    if (key) seenKeys.add(key);

    const targetWord =
      typeof candidate.target_word === "string" && /^[a-z]{3,4}$/.test(candidate.target_word)
        ? candidate.target_word
        : null;
    if (!targetWord) {
      diagnostics.push({
        code: "INVALID_TARGET_WORD",
        message: "target_word must contain exactly three or four lower-case English letters.",
        location: `${rootLocation}.target_word`,
      });
    }

    const board = candidate.board_squares_for_trial;
    if (!isRecord(board)) {
      diagnostics.push({
        code: "INVALID_BOARD",
        message: "board_squares_for_trial must be an object.",
        location: `${rootLocation}.board_squares_for_trial`,
      });
      return;
    }

    const rawActive = board.active_squares;
    const rawLetters = board.obj_ids;
    if (!Array.isArray(rawActive) || rawActive.length !== 9) {
      diagnostics.push({
        code: "INVALID_ACTIVE_LENGTH",
        message: "active_squares must contain exactly nine boolean values.",
        location: `${rootLocation}.board_squares_for_trial.active_squares`,
      });
    }
    if (!Array.isArray(rawLetters) || rawLetters.length !== 9) {
      diagnostics.push({
        code: "INVALID_LETTER_LENGTH",
        message: "obj_ids must contain exactly nine strings.",
        location: `${rootLocation}.board_squares_for_trial.obj_ids`,
      });
    }

    const active =
      Array.isArray(rawActive) && rawActive.length === 9
        ? rawActive.map(normalizeBoolean)
        : Array<boolean | null>(9).fill(null);
    const letters =
      Array.isArray(rawLetters) && rawLetters.length === 9
        ? rawLetters
        : Array<unknown>(9).fill(null);
    const squares: Square[] = [];

    for (let index = 0; index < 9; index += 1) {
      const isActive = active[index];
      const letter = letters[index];
      if (isActive === null) {
        diagnostics.push({
          code: "INVALID_ACTIVE_TOKEN",
          message: "Active flags must be booleans or the exact strings \"true\" and \"false\".",
          location: `${rootLocation}.board_squares_for_trial.active_squares[${index}]`,
        });
      }
      if (typeof letter !== "string") {
        diagnostics.push({
          code: "INVALID_LETTER",
          message: "Each obj_ids entry must be a string.",
          location: `${rootLocation}.board_squares_for_trial.obj_ids[${index}]`,
        });
      } else if (isActive === true && !/^[a-z]$/.test(letter)) {
        diagnostics.push({
          code: "INVALID_ACTIVE_LETTER",
          message: "An active square must contain one lower-case English letter.",
          location: `${rootLocation}.board_squares_for_trial.obj_ids[${index}]`,
        });
      } else if (isActive === false && letter !== "") {
        diagnostics.push({
          code: "INACTIVE_LETTER_PRESENT",
          message: "An inactive square must contain an empty string.",
          location: `${rootLocation}.board_squares_for_trial.obj_ids[${index}]`,
        });
      }
      squares.push({
        index: index + 1,
        row: Math.floor(index / 3),
        column: index % 3,
        active: isActive === true,
        letter: isActive === true && typeof letter === "string" ? letter : null,
      });
    }

    const rawSequence = candidate.target_sequence;
    const targetSequence: number[] = [];
    if (!Array.isArray(rawSequence)) {
      diagnostics.push({
        code: "INVALID_SEQUENCE",
        message: "target_sequence must be an array.",
        location: `${rootLocation}.target_sequence`,
      });
    } else {
      rawSequence.forEach((token, sequenceIndex) => {
        const position = normalizeIndex(token);
        if (position === null || position < 1 || position > 9) {
          diagnostics.push({
            code: "INVALID_SEQUENCE_INDEX",
            message: "Sequence positions must be integer values from 1 through 9.",
            location: `${rootLocation}.target_sequence[${sequenceIndex}]`,
          });
          return;
        }
        targetSequence.push(position);
        const selectedSquare = squares[position - 1];
        if (!selectedSquare?.active) {
          diagnostics.push({
            code: "INACTIVE_SEQUENCE_POSITION",
            message: `Sequence position ${position} is not an active square.`,
            location: `${rootLocation}.target_sequence[${sequenceIndex}]`,
          });
        }
      });
    }

    if (targetWord && targetSequence.length !== targetWord.length) {
      diagnostics.push({
        code: "SEQUENCE_LENGTH_MISMATCH",
        message: "Sequence length must match target word length.",
        location: `${rootLocation}.target_sequence`,
      });
    }
    if (targetWord && targetSequence.length === targetWord.length) {
      const spelled = targetSequence
        .map((position) => squares[position - 1]?.letter ?? "")
        .join("");
      if (spelled !== targetWord) {
        diagnostics.push({
          code: "SEQUENCE_SPELLING_MISMATCH",
          message: `Sequence letters spell "${spelled || "(invalid)"}", not "${targetWord}".`,
          location: `${rootLocation}.target_sequence`,
        });
      }
    }

    if (trialId && levelId && targetWord) {
      trials.push({
        id: trialId,
        levelId,
        targetWord,
        squares,
        targetSequence,
      });
    }
  });

  if (diagnostics.length > 0) throw new ContentValidationError(diagnostics);

  const normalized = trials.map((trial) => ({
    id: trial.id,
    levelId: trial.levelId,
    targetWord: trial.targetWord,
    squares: trial.squares,
    targetSequence: trial.targetSequence,
  }));

  return {
    language: "english",
    trials,
    sourceOrder: trials.map((trial) => `${trial.levelId}/${trial.id}`),
    fingerprint: stableFingerprint(normalized),
  };
}

export function parseContentText(text: string): Content {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new ContentValidationError([
      {
        code: "INVALID_JSON",
        message: error instanceof Error ? `JSON parse failed: ${error.message}` : "JSON parse failed.",
      },
    ]);
  }
  return parseContent(value);
}
