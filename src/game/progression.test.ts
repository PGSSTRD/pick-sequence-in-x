import canonicalContent from "../../content/lang/english/pick_sequence.json";
import { parseContentText } from "../content/parser";
import { createGameState, currentTrial, reduceGame } from "./progression";

const content = parseContentText(JSON.stringify(canonicalContent));

describe("progression", () => {
  it("follows file order and exact target positions", () => {
    let state = createGameState(content, [], 1000);
    expect(currentTrial(state, content).targetWord).toBe("dip");
    for (const [index, sequence] of [
      [1, 2, 5],
      [1, 8, 5],
      [3, 7, 8, 5],
      [2, 6, 9],
      [4, 1, 7],
      [8, 3, 5],
      [2, 9, 4],
      [6, 1, 8],
      [3, 7, 2],
      [9, 4, 1],
      [5, 2, 9],
    ].entries()) {
      state = reduceGame(state, { type: "start-demonstration", at: 1100 }, content);
      state = reduceGame(state, { type: "demonstration-complete", at: 3500 }, content);
      for (const square of sequence) {
        state = reduceGame(state, { type: "select-square", square }, content);
        if (state.status === "correct-feedback") {
          state = reduceGame(state, { type: "correct-feedback-complete" }, content);
        }
      }
      expect(state.status).toBe("reward");
      state = reduceGame(state, { type: "reward-complete", at: 5000 }, content);
      if (index < content.trials.length - 1) {
        expect(currentTrial(state, content).targetWord).toBe(content.trials[index + 1].targetWord);
      }
    }
    expect(state.status).toBe("complete");
  });

  it("resets the learner sequence after an incorrect active square", () => {
    let state = createGameState(content, [], 0);
    state = reduceGame(state, { type: "start-demonstration", at: 0 }, content);
    state = reduceGame(state, { type: "demonstration-complete", at: 0 }, content);
    state = reduceGame(state, { type: "select-square", square: 1 }, content);
    state = reduceGame(state, { type: "correct-feedback-complete" }, content);
    state = reduceGame(state, { type: "select-square", square: 4 }, content);
    expect(state.status).toBe("incorrect-feedback");
    expect(state.learnerIndex).toBe(0);
    expect(state.attemptNumber).toBe(2);
  });

  it("compares positions rather than duplicate letters", () => {
    let state = createGameState(content, ["001/001"], 0);
    state = reduceGame(state, { type: "start-demonstration", at: 0 }, content);
    state = reduceGame(state, { type: "demonstration-complete", at: 0 }, content);
    state = reduceGame(state, { type: "select-square", square: 3 }, content);
    expect(state.status).toBe("incorrect-feedback");
    expect(currentTrial(state, content).targetWord).toBe("cab");
  });

  it("cancels/restarts demonstrations using a generation token", () => {
    let state = createGameState(content);
    state = reduceGame(state, { type: "start-demonstration", at: 1 }, content);
    expect(state.replayCount).toBe(0);
    const firstRun = state.demonstrationRun;
    state = reduceGame(state, { type: "start-demonstration", at: 2 }, content);
    expect(state.demonstrationRun).toBe(firstRun + 1);
    expect(state.replayCount).toBe(1);
  });

  it("locks duplicate selections during feedback", () => {
    let state = createGameState(content);
    state = reduceGame(state, { type: "start-demonstration", at: 0 }, content);
    state = reduceGame(state, { type: "demonstration-complete", at: 0 }, content);
    state = reduceGame(state, { type: "select-square", square: 1 }, content);
    const locked = state;
    state = reduceGame(state, { type: "select-square", square: 2 }, content);
    expect(state).toBe(locked);
  });

  it("restarts only through the explicit action", () => {
    const completed = createGameState(content, content.sourceOrder);
    expect(completed.status).toBe("complete");
    const restarted = reduceGame(completed, { type: "restart", at: 100 }, content);
    expect(restarted.status).toBe("ready");
    expect(currentTrial(restarted, content).targetWord).toBe("dip");
  });
});
