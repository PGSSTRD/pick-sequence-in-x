import type { Trial } from "../content/types";

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  return () => {
    let value = (seed += 0x6d2b79f5);
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffledTrial(trial: Trial, seed: number): Trial {
  const random = mulberry32(hashString(`${seed}:${trial.levelId}/${trial.id}`));
  const activeLetters = trial.squares
    .filter((square) => square.active && square.letter)
    .map((square) => square.letter!);

  for (let index = activeLetters.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [activeLetters[index], activeLetters[other]] = [activeLetters[other], activeLetters[index]];
  }

  let activeIndex = 0;
  const squares = trial.squares.map((square) => {
    if (!square.active) return { ...square };
    return { ...square, letter: activeLetters[activeIndex++] };
  });

  const usedPositions = new Set<number>();
  const targetSequence = [...trial.targetWord].map((letter) => {
    const position = squares.find(
      (square) => square.active && square.letter === letter && !usedPositions.has(square.index),
    )?.index;
    if (!position) throw new Error(`Cannot place target letter "${letter}" for ${trial.targetWord}.`);
    usedPositions.add(position);
    return position;
  });

  return { ...trial, squares, targetSequence };
}
