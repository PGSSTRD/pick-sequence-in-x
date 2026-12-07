import canonicalContent from "../../content/lang/english/pick_sequence.json";
import { ContentValidationError, parseContent, parseContentText } from "./parser";

function canonicalRaw(): unknown {
  return structuredClone(canonicalContent);
}

describe("content parser", () => {
  it("normalizes the exact supplied canonical file", () => {
    const content = parseContent(canonicalRaw());
    expect(content.trials.map((trial) => ({
      key: `${trial.levelId}/${trial.id}`,
      word: trial.targetWord,
      sequence: trial.targetSequence,
    }))).toEqual([
      { key: "001/001", word: "dip", sequence: [1, 2, 5] },
      { key: "001/002", word: "cab", sequence: [1, 8, 5] },
      { key: "002/003", word: "flag", sequence: [3, 7, 8, 5] },
      { key: "003/004", word: "bat", sequence: [2, 6, 9] },
      { key: "004/005", word: "can", sequence: [4, 1, 7] },
      { key: "005/006", word: "cap", sequence: [8, 3, 5] },
      { key: "006/007", word: "cat", sequence: [2, 9, 4] },
      { key: "007/008", word: "man", sequence: [6, 1, 8] },
      { key: "008/009", word: "map", sequence: [3, 7, 2] },
      { key: "009/010", word: "mat", sequence: [9, 4, 1] },
      { key: "010/011", word: "pan", sequence: [5, 2, 9] },
    ]);
    expect(content.fingerprint).toMatch(/^[0-9a-f]{8}$/);
  });

  it("preserves inactive squares and duplicate foil letters", () => {
    const content = parseContent(canonicalRaw());
    expect(content.trials[0].squares.every((square) => square.active)).toBe(true);
    expect(content.trials[0].squares.map((square) => square.letter)).toEqual([
      "d", "i", "f", "l", "p", "g", "h", "b", "n",
    ]);
    expect(content.trials[1].squares.filter((square) => square.letter === "m")).toHaveLength(2);
  });

  it("rejects malformed JSON with a stable diagnostic", () => {
    expect(() => parseContentText("[")).toThrowError(ContentValidationError);
    try {
      parseContentText("[");
    } catch (error) {
      expect(error).toBeInstanceOf(ContentValidationError);
      expect((error as ContentValidationError).diagnostics[0].code).toBe("INVALID_JSON");
    }
  });

  it("rejects sequence and spelling corruption", () => {
    const raw = structuredClone(canonicalRaw()) as Array<Record<string, unknown>>;
    raw[0].target_sequence = ["1", "8", "5"];
    expect(() => parseContent(raw)).toThrowError(ContentValidationError);
    try {
      parseContent(raw);
    } catch (error) {
      expect((error as ContentValidationError).diagnostics.map((item) => item.code)).toEqual(
        expect.arrayContaining(["SEQUENCE_SPELLING_MISMATCH"]),
      );
    }
  });

  it("rejects invalid boolean strings and unsupported target words", () => {
    const raw = structuredClone(canonicalRaw()) as Array<{
      target_word: string;
      board_squares_for_trial: { active_squares: unknown[] };
    }>;
    raw[0].target_word = "DIP";
    raw[0].board_squares_for_trial.active_squares[0] = "TRUE";
    try {
      parseContent(raw);
      throw new Error("Expected validation to fail.");
    } catch (error) {
      expect((error as ContentValidationError).diagnostics.map((item) => item.code)).toEqual(
        expect.arrayContaining(["INVALID_TARGET_WORD", "INVALID_ACTIVE_TOKEN"]),
      );
    }
  });

  it("rejects duplicate trial keys and non-nine boards", () => {
    const raw = structuredClone(canonicalRaw()) as Array<{
      trial_id: string;
      level_id: string;
      board_squares_for_trial: { obj_ids: string[] };
    }>;
    raw[1].trial_id = raw[0].trial_id;
    raw[1].level_id = raw[0].level_id;
    raw[1].board_squares_for_trial.obj_ids.pop();
    try {
      parseContent(raw);
      throw new Error("Expected validation to fail.");
    } catch (error) {
      expect((error as ContentValidationError).diagnostics.map((item) => item.code)).toEqual(
        expect.arrayContaining(["DUPLICATE_TRIAL_KEY", "INVALID_LETTER_LENGTH"]),
      );
    }
  });
});
