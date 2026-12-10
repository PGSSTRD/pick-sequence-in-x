import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Content } from "../content/types";
import { trialKey } from "../content/types";
import {
  createGameState,
  currentTrial,
  reduceGame,
  type GameState,
} from "../game/progression";
import { clearProgress, loadProgress, saveProgress } from "../game/persistence";
import { shuffledTrial } from "../game/shuffle";
import type { TonePlayer } from "../media/audio";
import { playLocalAudio, type LocalAudioHandle } from "../media/localAudio";
import {
  sequenceReplayed,
  sessionCompleted,
  sessionStarted,
  trialCompleted,
  trialRetried,
  trialStarted,
} from "../reporting/events";
import { Board } from "./Board";
import { Machine } from "./Machine";

interface GameProps {
  content: Content;
  rewardImages: Map<string, string>;
  tonePlayer: TonePlayer;
}

const DEMONSTRATION_HIGHLIGHT_MS = 600;
const DEMONSTRATION_GAP_MS = 180;
const CORRECT_FEEDBACK_MS = 300;
const INCORRECT_FEEDBACK_MS = 450;
const POST_REWARD_HOLD_MS = 1000;
const CLOSE_SOUND_GRADIENT_END_LEAD_MS = 800;
const DRAWER_GRADIENT_BEFORE_END_MS = 800;
const REWARD_REVEAL_DELAY_MS = 120;

function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, milliseconds));
}

function statusCopy(state: GameState, total: number, audioUnavailable: boolean): string {
  switch (state.status) {
    case "ready":
      return "Pull the lever to watch the sequence.";
    case "demonstrating":
      return "Watch the squares in order.";
    case "awaiting-input":
      return `Touch the squares in the same order. Letter ${state.learnerIndex + 1} of ${total}.`;
    case "correct-feedback":
      return "Correct — keep going.";
    case "incorrect-feedback":
      return "Not that square. Start the sequence again.";
    case "reward":
      return "Great! The sequence is complete.";
    case "complete":
      return audioUnavailable
        ? "You completed all the activities! Audio was unavailable."
        : "You completed all the activities!";
  }
}

export function Game({ content, rewardImages, tonePlayer }: GameProps) {
  const restored = useMemo(() => loadProgress(content), [content]);
  const [randomEnabled, setRandomEnabled] = useState(restored?.randomEnabled ?? false);
  const [randomSeed, setRandomSeed] = useState<number | null>(restored?.randomSeed ?? null);
  const [randomizedTrialKeys, setRandomizedTrialKeys] = useState<string[]>(
    restored?.randomizedTrialKeys ?? [],
  );
  const [runtimeContent, setRuntimeContent] = useState<Content>(() => {
    if (restored?.randomSeed == null || !restored.randomizedTrialKeys?.length) return content;
    const trials = content.trials.map((trial) =>
      restored.randomizedTrialKeys?.includes(trialKey(trial))
        ? shuffledTrial(trial, restored.randomSeed!)
        : trial,
    );
    return { ...content, trials };
  });
  const [state, dispatch] = useReducer(
    (value: GameState, action: Parameters<typeof reduceGame>[1]) =>
      reduceGame(value, action, runtimeContent),
    restored,
    (saved) => createGameState(runtimeContent, saved?.completedTrialKeys ?? []),
  );
  const [audioUnavailable, setAudioUnavailable] = useState(tonePlayer.unavailable);
  const [drawerGradient, setDrawerGradient] = useState(false);
  const [rewardVisible, setRewardVisible] = useState(false);
  const [runtimeError, setRuntimeError] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rewardImageRef = useRef<HTMLImageElement>(null);
  const drawerAudioRef = useRef<LocalAudioHandle | null>(null);
  const sessionEventRef = useRef(false);
  const completionEventRef = useRef(false);
  const activeTrialEventRef = useRef<string | null>(null);
  const cancellationRef = useRef(0);
  const trial = currentTrial(state, runtimeContent);
  const totalTrials = runtimeContent.trials.length;
  const rewardUrl = rewardImages.get(trial.targetWord) ?? "";

  useEffect(() => {
    if (sessionEventRef.current) return;
    sessionEventRef.current = true;
    sessionStarted();
  }, []);

  useEffect(() => {
    if (state.status === "complete") return;
    const key = trialKey(trial);
    if (activeTrialEventRef.current === key) return;
    activeTrialEventRef.current = key;
    trialStarted(trial);
  }, [state.status, trial]);

  useEffect(() => {
    if (state.status !== "demonstrating") return;
    const token = ++cancellationRef.current;
    tonePlayer.stopAll();
    void (async () => {
      try {
        for (const square of trial.targetSequence) {
          if (token !== cancellationRef.current) return;
          dispatch({ type: "highlight", square });
          await tonePlayer.playPositive();
          await sleep(DEMONSTRATION_HIGHLIGHT_MS);
          if (token !== cancellationRef.current) return;
          dispatch({ type: "highlight", square: 0 });
          await sleep(DEMONSTRATION_GAP_MS);
        }
        if (token !== cancellationRef.current) return;
        dispatch({ type: "demonstration-complete", at: Date.now() });
        if (state.replayCount > 0) sequenceReplayed(trial, state.replayCount);
      } catch (error) {
        console.warn("Sequence audio unavailable.", error);
        setAudioUnavailable(true);
        if (token !== cancellationRef.current) return;
        dispatch({ type: "demonstration-complete", at: Date.now() });
      }
    })();
    return () => {
      cancellationRef.current += 1;
      tonePlayer.stopAll();
    };
  }, [state.demonstrationRun, state.replayCount, state.status, tonePlayer, trial]);

  useEffect(() => {
    if (state.status !== "correct-feedback") return;
    const timer = window.setTimeout(() => dispatch({ type: "correct-feedback-complete" }), CORRECT_FEEDBACK_MS);
    return () => window.clearTimeout(timer);
  }, [state.status]);

  useEffect(() => {
    if (state.status !== "incorrect-feedback") return;
    const timer = window.setTimeout(() => dispatch({ type: "incorrect-feedback-complete" }), INCORRECT_FEEDBACK_MS);
    return () => window.clearTimeout(timer);
  }, [state.status]);

  const rewardedTrialRef = useRef<string | null>(null);
  const rewardExitedRef = useRef(false);
  const gradientRemovalRef = useRef<number | null>(null);
  const advanceRewardRef = useRef<number | null>(null);
  const drawerOpenTimersRef = useRef<number[]>([]);
  const finishRewardFlight = useCallback(() => {
    if (rewardExitedRef.current) return;
    rewardExitedRef.current = true;
    drawerAudioRef.current?.stop();
    const finishClose = () => {
      flushSync(() => setDrawerGradient(false));
      gradientRemovalRef.current = null;
      advanceRewardRef.current = window.setTimeout(() => {
        dispatch({ type: "reward-complete", at: Date.now() });
        advanceRewardRef.current = null;
      }, POST_REWARD_HOLD_MS);
    };
    void playLocalAudio("./assets/audios/drawer-close.mp3")
      .then((handle) => {
        drawerAudioRef.current = handle;
        const gradientDelay = Math.max(
          0,
          handle.durationSeconds * 1000 - CLOSE_SOUND_GRADIENT_END_LEAD_MS,
        );
        gradientRemovalRef.current = window.setTimeout(finishClose, gradientDelay);
      })
      .catch((error) => {
        console.warn("Drawer-close audio unavailable.", error);
        finishClose();
      });
  }, []);

  useEffect(() => {
    if (state.status !== "reward") return;
    const key = trialKey(trial);
    if (rewardedTrialRef.current !== key) {
      rewardExitedRef.current = false;
      setDrawerGradient(false);
      setRewardVisible(false);
      drawerAudioRef.current?.stop();
      void playLocalAudio("./assets/audios/drawer-open.mp3")
        .then((handle) => {
          drawerAudioRef.current = handle;
          const gradientDelay = Math.max(
            0,
            handle.durationSeconds * 1000 - DRAWER_GRADIENT_BEFORE_END_MS,
          );
          drawerOpenTimersRef.current.push(
            window.setTimeout(() => setDrawerGradient(true), gradientDelay),
            window.setTimeout(
              () => setRewardVisible(true),
              gradientDelay + REWARD_REVEAL_DELAY_MS,
            ),
          );
        })
        .catch((error) => {
          console.warn("Drawer-open audio unavailable.", error);
          setDrawerGradient(true);
          setRewardVisible(true);
        });
      rewardedTrialRef.current = key;
      saveProgress(
        content,
        state.completedTrialKeys,
        state.currentTrialIndex === runtimeContent.trials.length - 1,
        { seed: randomSeed, enabled: randomEnabled, trialKeys: randomizedTrialKeys },
      );
      trialCompleted(trial, state);
      void tonePlayer.playCompletion().catch((error) => {
        console.warn("Completion audio unavailable.", error);
        setAudioUnavailable(true);
      });
    }
    const image = rewardImageRef.current;
    if (!image) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      finishRewardFlight();
      return;
    }
    let frame = 0;
    const checkExit = () => {
      const bounds = image.getBoundingClientRect();
      if (bounds.height > 0 && bounds.bottom <= 0) {
        finishRewardFlight();
        return;
      }
      frame = window.requestAnimationFrame(checkExit);
    };
    frame = window.requestAnimationFrame(checkExit);
    return () => window.cancelAnimationFrame(frame);
  }, [
    content,
    finishRewardFlight,
    randomEnabled,
    randomSeed,
    randomizedTrialKeys,
    rewardVisible,
    runtimeContent,
    state,
    tonePlayer,
    trial,
  ]);

  useEffect(() => () => {
    drawerOpenTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    drawerOpenTimersRef.current = [];
    drawerAudioRef.current?.stop();
    drawerAudioRef.current = null;
    if (gradientRemovalRef.current !== null) {
      window.clearTimeout(gradientRemovalRef.current);
      gradientRemovalRef.current = null;
    }
    if (advanceRewardRef.current !== null) {
      window.clearTimeout(advanceRewardRef.current);
      advanceRewardRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (state.status !== "complete") return;
    saveProgress(content, state.completedTrialKeys, true, {
      seed: randomSeed,
      enabled: randomEnabled,
      trialKeys: randomizedTrialKeys,
    });
    if (!completionEventRef.current) {
      completionEventRef.current = true;
      sessionCompleted(state, totalTrials);
    }
    headingRef.current?.focus();
  }, [content, randomEnabled, randomSeed, randomizedTrialKeys, state, totalTrials]);

  const prepareRandomTrial = (index: number, seed: number) => {
    if (index < 0 || index >= content.trials.length) return;
    const nextTrial = content.trials[index];
    const key = trialKey(nextTrial);
    if (randomizedTrialKeys.includes(key)) return;
    const randomized = shuffledTrial(nextTrial, seed);
    setRuntimeContent((current) => ({
      ...current,
      trials: current.trials.map((entry, currentIndex) =>
        currentIndex === index ? randomized : entry,
      ),
    }));
    setRandomizedTrialKeys((current) => [...current, key]);
  };

  const prepareRandomNext = (seed: number) =>
    prepareRandomTrial(state.currentTrialIndex + 1, seed);

  useEffect(() => {
    saveProgress(content, state.completedTrialKeys, state.status === "complete", {
      seed: randomSeed,
      enabled: randomEnabled,
      trialKeys: randomizedTrialKeys,
    });
  }, [
    content,
    randomEnabled,
    randomSeed,
    randomizedTrialKeys,
    state.completedTrialKeys,
    state.status,
  ]);

  useEffect(() => {
    if (state.status === "ready" && state.currentTrialIndex > 0) headingRef.current?.focus();
  }, [state.currentTrialIndex, state.status]);

  useEffect(() => () => tonePlayer.stopAll(), [tonePlayer]);

  if (runtimeError) {
    return (
      <main className="state-screen error-screen">
        <h1 tabIndex={-1}>The game stopped unexpectedly.</h1>
        <button type="button" className="primary-button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </main>
    );
  }

  if (state.status === "complete") {
    return (
      <main className="state-screen completion-screen">
        <div className="completion-spark" aria-hidden="true">✦</div>
        <h1 ref={headingRef} tabIndex={-1}>You completed all the activities!</h1>
        <p>{statusCopy(state, totalTrials, audioUnavailable)}</p>
        <button
          type="button"
          className="primary-button"
          onClick={() => {
            clearProgress();
            cancellationRef.current += 1;
            tonePlayer.stopAll();
            rewardedTrialRef.current = null;
            rewardExitedRef.current = false;
            completionEventRef.current = false;
            activeTrialEventRef.current = null;
            const seed = randomEnabled
              ? Math.floor(Math.random() * 0x1_0000_0000)
              : null;
            const firstTrial = content.trials[0];
            const randomizedKeys = randomEnabled ? [trialKey(firstTrial)] : [];
            setRandomSeed(seed);
            setRuntimeContent(
              randomEnabled
                ? {
                    ...content,
                    trials: [shuffledTrial(firstTrial, seed!), ...content.trials.slice(1)],
                  }
                : content,
            );
            setRandomizedTrialKeys(randomizedKeys);
            dispatch({ type: "restart", at: Date.now() });
            sessionStarted();
          }}
        >
          Start again
        </button>
      </main>
    );
  }

  const pullLever = () => {
    dispatch({ type: "start-demonstration", at: Date.now() });
  };

  const selectSquare = (square: number) => {
    if (state.status !== "awaiting-input") return;
    const expectedIndex = trial.targetSequence[state.learnerIndex];
    if (square === expectedIndex) {
      if (
        randomEnabled &&
        randomSeed != null &&
        state.learnerIndex + 1 === trial.targetSequence.length
      ) {
        prepareRandomNext(randomSeed);
      }
      void tonePlayer.playPositive().catch((error) => {
        console.warn("Square audio unavailable.", error);
        setAudioUnavailable(true);
      });
    } else {
      void tonePlayer.playNegative().catch((error) => {
        console.warn("Negative audio unavailable.", error);
        setAudioUnavailable(true);
      });
      trialRetried(trial, state, square, state.learnerIndex + 1);
    }
    try {
      dispatch({ type: "select-square", square });
    } catch (error) {
      console.error("Game state invariant failed.", error);
      setRuntimeError(true);
    }
  };

  return (
    <main className="game-shell">
      <header className="game-header">
        <p className="eyebrow">Level {Number(trial.levelId)}</p>
        <h1 ref={headingRef} tabIndex={-1}>Pick Sequence in X</h1>
        <label className="random-toggle">
          <input
            type="checkbox"
            checked={randomEnabled}
            disabled={state.status !== "ready"}
            onChange={(event) => {
              const enabled = event.currentTarget.checked;
              setRandomEnabled(enabled);
              if (enabled) {
                const seed = randomSeed ?? Math.floor(Math.random() * 0x1_0000_0000);
                if (randomSeed == null) setRandomSeed(seed);
                if (state.status === "ready") prepareRandomTrial(state.currentTrialIndex, seed);
                else prepareRandomNext(seed);
              } else {
                setRandomSeed(null);
                setRandomizedTrialKeys([]);
                setRuntimeContent(content);
              }
            }}
          />
          <span aria-hidden="true" />
          Random
        </label>
        <p>Trial {state.currentTrialIndex + 1} of {totalTrials}</p>
      </header>

      <Machine
        rewarding={drawerGradient}
        pulling={state.status === "demonstrating"}
        displayText={statusCopy(state, trial.targetWord.length, audioUnavailable)}
        leverDisabled={state.status === "reward"}
        onPullLever={pullLever}
        reward={
          state.status === "reward" && rewardVisible ? (
            <figure
              className="reward-picture"
              onAnimationEnd={finishRewardFlight}
            >
              <img
                ref={rewardImageRef}
                src={rewardUrl}
                alt={`You spelled ${trial.targetWord}`}
              />
              <figcaption>{trial.targetWord}</figcaption>
            </figure>
          ) : null
        }
        board={
          <Board
            status={state.status}
            trial={trial}
            highlightedSquare={state.highlightedSquare}
            selectedSquare={state.lastSelectedSquare}
            acceptedSquares={trial.targetSequence.slice(0, state.learnerIndex)}
            onSelect={selectSquare}
          />
        }
      />
    </main>
  );
}
