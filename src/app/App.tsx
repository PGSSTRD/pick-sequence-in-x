import { useEffect, useState } from "react";
import { diagnosticFromError, loadContent } from "../content/loader";
import type { Content, ContentDiagnostic } from "../content/types";
import { BrowserTonePlayer, type TonePlayer } from "../media/audio";
import { resolveRewardImages } from "../media/resolver";
import { Game } from "../ui/Game";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; content: Content; rewardImages: Map<string, string> }
  | { status: "error"; diagnostics: readonly ContentDiagnostic[] };

export function App() {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [tonePlayer] = useState<TonePlayer>(() => new BrowserTonePlayer());

  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams(window.location.search);
    const language = query.get("cr_lang") ?? (window.location.protocol === "file:" ? "" : "english");

    void (async () => {
      try {
        const content = await loadContent(language);
        const rewardImages = await resolveRewardImages(
          [...new Set(content.trials.map((trial) => trial.targetWord))],
        );
        if (!cancelled) setLoadState({ status: "ready", content, rewardImages });
      } catch (error) {
        console.error("Content failed to load.", error);
        if (!cancelled) setLoadState({ status: "error", diagnostics: diagnosticFromError(error) });
      }
    })();

    return () => {
      cancelled = true;
      tonePlayer.stopAll();
    };
  }, [tonePlayer]);

  if (loadState.status === "loading") {
    return (
      <main className="state-screen" aria-busy="true">
        <div className="loading-mark" aria-hidden="true" />
        <h1>Loading game…</h1>
      </main>
    );
  }

  if (loadState.status === "error") {
    return (
      <main className="state-screen error-screen">
        <h1 tabIndex={-1}>The game content could not be loaded.</h1>
        <p role="alert">Please ask an adult to check the installed English game content.</p>
        {import.meta.env.DEV && (
          <details>
            <summary>Content diagnostics</summary>
            <ul>
              {loadState.diagnostics.map((diagnostic, index) => (
                <li key={`${diagnostic.code}-${index}`}>
                  <strong>{diagnostic.code}</strong>
                  {diagnostic.location ? ` at ${diagnostic.location}` : ""}: {diagnostic.message}
                </li>
              ))}
            </ul>
          </details>
        )}
        <button type="button" className="primary-button" onClick={() => window.location.reload()}>
          Reload
        </button>
      </main>
    );
  }

  return (
    <Game
      content={loadState.content}
      rewardImages={loadState.rewardImages}
      tonePlayer={tonePlayer}
    />
  );
}
