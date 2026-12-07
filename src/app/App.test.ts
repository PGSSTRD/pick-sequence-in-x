import { resolveLaunchLanguage } from "./launch";

describe("launch language", () => {
  it("defaults to English when cr_lang is absent", () => {
    expect(resolveLaunchLanguage("")).toBe("english");
  });

  it("defaults to English when cr_lang is empty", () => {
    expect(resolveLaunchLanguage("?cr_lang=")).toBe("english");
  });

  it("uses an explicit supported or unsupported value unchanged for validation", () => {
    expect(resolveLaunchLanguage("?cr_lang=english")).toBe("english");
    expect(resolveLaunchLanguage("?cr_lang=invalid")).toBe("invalid");
  });
});
