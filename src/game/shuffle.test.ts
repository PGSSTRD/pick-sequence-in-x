import canonicalContent from "../../content/lang/english/pick_sequence.json";
import { parseContentText } from "../content/parser";
import { shuffledTrial } from "./shuffle";

const content = parseContentText(JSON.stringify(canonicalContent));

describe("trial shuffling", () => {
  it("is deterministic and preserves the exact letter multiset", () => {
    const source = content.trials[1];
    const first = shuffledTrial(source, 1234);
    const second = shuffledTrial(source, 1234);
    expect(first).toEqual(second);
    expect(first.squares.map((square) => square.letter).sort()).toEqual(
      source.squares.map((square) => square.letter).sort(),
    );
  });

  it("recomputes the target sequence after moving target letters", () => {
    const trial = shuffledTrial(content.trials[3], 9876);
    expect(
      trial.targetSequence.map((position) => trial.squares[position - 1].letter).join(""),
    ).toBe(trial.targetWord);
    expect(trial.targetSequence).toHaveLength(trial.targetWord.length);
  });
});
