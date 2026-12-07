import { ContentValidationError, parseContentText } from "./parser";
import type { Content, ContentDiagnostic } from "./types";

function loadText(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("GET", url, true);
    xhr.onload = () => {
      if (xhr.status === 0 || xhr.status === 200) resolve(xhr.responseText);
      else reject(new Error(`XHR ${xhr.status} for ${url}`));
    };
    xhr.onerror = () => reject(new Error(`XHR error for ${url}`));
    xhr.send();
  });
}

export async function loadContent(language: string): Promise<Content> {
  if (!/^[a-z][a-z-]*$/.test(language) || language !== "english") {
    throw new ContentValidationError([
      {
        code: "UNSUPPORTED_LANGUAGE",
        message: `Unsupported language "${language}". The MVP supports English only.`,
      },
    ]);
  }
  let text: string;
  try {
    text = await loadText(`./lang/${language}/pick_sequence.json`);
  } catch (error) {
    throw new ContentValidationError([
      {
        code: "CONTENT_LOAD_FAILED",
        message: error instanceof Error ? error.message : "The language content could not be loaded.",
      },
    ]);
  }
  return parseContentText(text);
}

export function diagnosticFromError(error: unknown): ContentDiagnostic[] {
  if (error instanceof ContentValidationError) return [...error.diagnostics];
  return [
    {
      code: "UNEXPECTED_CONTENT_ERROR",
      message: error instanceof Error ? error.message : "The content could not be loaded.",
    },
  ];
}
