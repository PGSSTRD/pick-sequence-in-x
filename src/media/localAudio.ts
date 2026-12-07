export interface LocalAudioHandle {
  stop: () => void;
  ended: Promise<void>;
  durationSeconds: number;
}

export function playLocalAudio(url: string): Promise<LocalAudioHandle> {
  const audio = new Audio(url);
  audio.preload = "auto";
  audio.volume = 1;

  const stop = () => {
    audio.pause();
    audio.currentTime = 0;
  };
  const ended = new Promise<void>((resolve) => {
    audio.addEventListener("ended", () => resolve(), { once: true });
    audio.addEventListener("error", () => resolve(), { once: true });
  });

  return audio.play().then(
    () => ({
      stop,
      ended,
      durationSeconds: Number.isFinite(audio.duration) ? audio.duration : 1.828,
    }),
    (error) => {
      stop();
      throw error;
    },
  );
}
