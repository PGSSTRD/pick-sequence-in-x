const IMAGE_SUFFIXES = ["svg", "png", "webp", "jpg", "jpeg"] as const;
const IMAGE_BASENAME_OVERRIDES: Readonly<Record<string, string>> = {
  flag: "flag_green",
};

export function rewardCandidates(word: string): string[] {
  if (!/^[a-z]{3,4}$/.test(word)) throw new Error(`Unsafe reward word: ${word}`);
  const basename = IMAGE_BASENAME_OVERRIDES[word] ?? word;
  return IMAGE_SUFFIXES.map((suffix) => `./assets/images/${basename}.${suffix}`);
}

export function preloadImage(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(url);
    image.onerror = () => reject(new Error(`Image failed to load: ${url}`));
    image.src = url;
  });
}

export async function resolveRewardImages(words: readonly string[]): Promise<Map<string, string>> {
  const resolved = new Map<string, string>();
  const settled = await Promise.allSettled(
    words.map(async (word) => {
      const candidates = rewardCandidates(word);
      for (const candidate of candidates) {
        try {
          await preloadImage(candidate);
          resolved.set(word, candidate);
          return;
        } catch {
          // Try the next approved format so a future content pack is not SVG-only.
        }
      }
      throw new Error(`No reward image was found for "${word}".`);
    }),
  );
  const failures = settled.filter(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );
  if (failures.length > 0) {
    throw new Error(
      failures
        .map((failure) => (failure.reason instanceof Error ? failure.reason.message : String(failure.reason)))
        .join("\n"),
    );
  }
  return resolved;
}
