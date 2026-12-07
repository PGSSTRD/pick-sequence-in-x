export function resolveLaunchLanguage(search: string): string {
  return new URLSearchParams(search).get("cr_lang") || "english";
}
