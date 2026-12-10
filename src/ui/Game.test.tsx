import canonicalContent from "../../content/lang/english/pick_sequence.json";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { parseContentText } from "../content/parser";
import { playLocalAudio } from "../media/localAudio";
import type { TonePlayer } from "../media/audio";
import { Game } from "./Game";

vi.mock("../media/localAudio", () => ({
  playLocalAudio: vi.fn(async () => ({
    stop: vi.fn(),
    ended: Promise.resolve(),
    durationSeconds: 1.828,
  })),
}));

const content = parseContentText(JSON.stringify(canonicalContent));
const rewardImages = new Map([
  ["dip", "./assets/images/dip.svg"],
  ["cab", "./assets/images/cab.svg"],
  ["flag", "./assets/images/flag.svg"],
]);

function tonePlayer(): TonePlayer {
  return {
    unavailable: false,
    playPositive: vi.fn(async () => {}),
    playNegative: vi.fn(async () => {}),
    playCompletion: vi.fn(async () => {}),
    stopAll: vi.fn(),
  };
}

async function demonstrate(): Promise<void> {
  fireEvent.click(screen.getByRole("button", { name: "Physical sequence lever" }));
  await act(() => vi.advanceTimersByTimeAsync(2600));
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("Game", () => {
  it("renders exactly nine board buttons and a lever without exposing the target", () => {
    render(<Game content={content} rewardImages={rewardImages} tonePlayer={tonePlayer()} />);
    expect(screen.getAllByRole("button").filter((button) => button.hasAttribute("data-square"))).toHaveLength(9);
    expect(document.querySelectorAll(".cell-face")).toHaveLength(9);
    expect(document.querySelector(".board")).toHaveClass("is-unplayed");
    expect(document.querySelector(".lever-housing")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Physical sequence lever" })).toBeEnabled();
    expect(document.querySelector(".lever-extension")).toBeInTheDocument();
    expect(document.querySelector(".lever-stem")).toBeInTheDocument();
    expect(document.querySelector(".lever-ball")).toBeInTheDocument();
    expect(document.querySelector(".lever-track")).not.toBeInTheDocument();
    expect(document.querySelector(".lever-handle")).not.toBeInTheDocument();
    expect(document.querySelector(".reward-opening")).not.toBeInTheDocument();
    expect(document.querySelector(".machine-lights")).not.toBeInTheDocument();
    expect(document.querySelector(".instruction-area")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Physical sequence lever" })).toBeEnabled();
    expect(document.querySelector(".machine-display-readout")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Random" })).not.toBeChecked();
    expect(document.querySelector(".machine-badge")).not.toBeInTheDocument();
    expect(screen.queryByAltText(/dip/i)).not.toBeInTheDocument();
    expect(screen.queryByText("dip")).not.toBeInTheDocument();
  });

  it("shuffles the current ready level when Random is enabled", () => {
    render(<Game content={content} rewardImages={rewardImages} tonePlayer={tonePlayer()} />);
    const initialLetters = [...document.querySelectorAll(".cell-letter")]
      .map((element) => element.textContent)
      .join("");
    vi.spyOn(Math, "random").mockReturnValue(0.314159);
    fireEvent.click(screen.getByRole("checkbox", { name: "Random" }));
    expect(screen.getByRole("checkbox", { name: "Random" })).toBeChecked();
    expect(
      [...document.querySelectorAll(".cell-letter")]
        .map((element) => element.textContent)
        .join(""),
    ).not.toBe(initialLetters);
    fireEvent.click(screen.getByRole("checkbox", { name: "Random" }));
    expect(
      [...document.querySelectorAll(".cell-letter")]
        .map((element) => element.textContent)
        .join(""),
    ).toBe(initialLetters);
  });

  it("demonstrates then accepts the canonical sequence and reveals the reward", async () => {
    render(<Game content={content} rewardImages={rewardImages} tonePlayer={tonePlayer()} />);
    fireEvent.click(screen.getByRole("button", { name: "Physical sequence lever" }));
    expect(screen.getByRole("checkbox", { name: "Random" })).toBeDisabled();
    expect(document.querySelector(".board-area")).toHaveClass("is-pulling");
    expect(document.querySelector(".board")).toHaveClass("is-unplayed");
    await act(() => vi.advanceTimersByTimeAsync(2600));
    expect(document.querySelector(".board")).not.toHaveClass("is-unplayed");
    fireEvent.click(screen.getByRole("button", { name: "Letter d, row 1, column 1" }));
    expect(screen.getByRole("button", { name: "Letter d, row 1, column 1" })).toHaveClass("is-correct");
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(screen.getByRole("button", { name: "Letter d, row 1, column 1" })).toHaveClass("is-correct");
    expect(screen.queryByText("✓")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Letter i, row 1, column 2" }));
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(screen.getByRole("button", { name: "Letter d, row 1, column 1" })).toHaveClass("is-correct");
    expect(screen.getByRole("button", { name: "Letter i, row 1, column 2" })).toHaveClass("is-correct");
    fireEvent.click(screen.getByRole("button", { name: "Letter p, row 2, column 2" }));
    expect(playLocalAudio).toHaveBeenCalledWith("./assets/audios/drawer-open.mp3");
    expect(document.querySelector(".machine")).not.toHaveClass("is-rewarding");
    expect(screen.queryByAltText("You spelled dip")).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1028));
    expect(document.querySelector(".machine")).toHaveClass("is-rewarding");
    expect(screen.queryByAltText("You spelled dip")).not.toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(120));
    expect(screen.getByAltText("You spelled dip")).toHaveAttribute("src", "./assets/images/dip.svg");
    expect(document.querySelector(".reward-stage")).toHaveClass("reward-stage");
    fireEvent.animationEnd(document.querySelector(".reward-picture")!);
    expect(document.querySelector(".machine")).toHaveClass("is-rewarding");
    await act(async () => {});
    await act(() => vi.advanceTimersByTimeAsync(1028));
    expect(document.querySelector(".machine")).not.toHaveClass("is-rewarding");
    expect(playLocalAudio).toHaveBeenCalledWith("./assets/audios/drawer-close.mp3");
    expect(screen.getByText("Trial 1 of 11")).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(999));
    expect(screen.getByText("Trial 1 of 11")).toBeInTheDocument();
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(screen.getByText("Trial 2 of 11")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "Random" })).toBeEnabled();
  });

  it("resets after an incorrect active square without revealing the answer", async () => {
    render(<Game content={content} rewardImages={rewardImages} tonePlayer={tonePlayer()} />);
    await demonstrate();
    fireEvent.click(screen.getByRole("button", { name: "Letter d, row 1, column 1" }));
    await act(() => vi.advanceTimersByTimeAsync(300));
    fireEvent.click(screen.getByRole("button", { name: "Letter l, row 2, column 1" }));
    expect(screen.getAllByText("Not that square. Start the sequence again.")).toHaveLength(1);
    expect(screen.queryByText("×")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Letter d, row 1, column 1" })).not.toHaveClass("is-correct");
    await act(() => vi.advanceTimersByTimeAsync(450));
    fireEvent.click(screen.getByRole("button", { name: "Letter d, row 1, column 1" }));
    expect(screen.getAllByText("Correct — keep going.")).toHaveLength(1);
    expect(screen.queryByText("dip")).not.toBeInTheDocument();
  });
});
