import canonicalContent from "../../content/lang/english/pick_sequence.json";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { parseContentText } from "../content/parser";
import type { TonePlayer } from "../media/audio";
import { Game } from "./Game";

const content = parseContentText(JSON.stringify(canonicalContent));
const rewardImages = new Map([
  ["dip", "./assets/images/dip.svg"],
  ["cab", "./assets/images/cab.svg"],
  ["flag", "./assets/images/flag_green.svg"],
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
  fireEvent.click(screen.getByRole("button", { name: /play the letter sequence/i }));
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
    expect(document.querySelector(".reward-opening")).not.toBeInTheDocument();
    expect(document.querySelector(".machine-lights")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /play the letter sequence/i })).toBeEnabled();
    expect(screen.queryByAltText(/dip/i)).not.toBeInTheDocument();
    expect(screen.queryByText("dip")).not.toBeInTheDocument();
  });

  it("demonstrates then accepts the canonical sequence and reveals the reward", async () => {
    render(<Game content={content} rewardImages={rewardImages} tonePlayer={tonePlayer()} />);
    await demonstrate();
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
    expect(screen.getByAltText("You spelled dip")).toHaveAttribute("src", "./assets/images/dip.svg");
    expect(document.querySelector(".reward-stage")).toHaveClass("reward-stage");
    await act(() => vi.advanceTimersByTimeAsync(1200));
    expect(screen.getByText("Trial 2 of 3")).toBeInTheDocument();
  });

  it("resets after an incorrect active square without revealing the answer", async () => {
    render(<Game content={content} rewardImages={rewardImages} tonePlayer={tonePlayer()} />);
    await demonstrate();
    fireEvent.click(screen.getByRole("button", { name: "Letter d, row 1, column 1" }));
    await act(() => vi.advanceTimersByTimeAsync(300));
    fireEvent.click(screen.getByRole("button", { name: "Letter l, row 2, column 1" }));
    expect(screen.getByText("Not that square. Start the sequence again.")).toBeInTheDocument();
    expect(screen.queryByText("×")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Letter d, row 1, column 1" })).not.toHaveClass("is-correct");
    await act(() => vi.advanceTimersByTimeAsync(450));
    fireEvent.click(screen.getByRole("button", { name: "Letter d, row 1, column 1" }));
    expect(screen.getByText("Correct — keep going.")).toBeInTheDocument();
    expect(screen.queryByText("dip")).not.toBeInTheDocument();
  });
});
