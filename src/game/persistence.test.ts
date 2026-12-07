import canonicalContent from "../../content/lang/english/pick_sequence.json";
import { parseContentText } from "../content/parser";
import { clearProgress, loadProgress, saveProgress, STORAGE_KEY } from "./persistence";

const content = parseContentText(JSON.stringify(canonicalContent));

beforeEach(() => {
  localStorage.clear();
});

describe("persistence", () => {
  it("restores a matching ordered prefix", () => {
    saveProgress(content, ["001/001"], false);
    expect(loadProgress(content)).toMatchObject({
      completedTrialKeys: ["001/001"],
      currentTrialKey: "001/002",
      completed: false,
    });
  });

  it("restores session completion", () => {
    saveProgress(content, content.sourceOrder, true);
    expect(loadProgress(content)).toMatchObject({
      completed: true,
      currentTrialKey: null,
    });
  });

  it("restores the randomization seed and prepared trial keys", () => {
    saveProgress(content, ["001/001"], false, {
      seed: 123456,
      enabled: true,
      trialKeys: ["001/002"],
    });
    expect(loadProgress(content)).toMatchObject({
      randomSeed: 123456,
      randomEnabled: true,
      randomizedTrialKeys: ["001/002"],
    });
  });

  it("discards corrupt or incompatible saves", () => {
    localStorage.setItem(STORAGE_KEY, "{broken");
    expect(loadProgress(content)).toBeNull();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 1,
      contentFingerprint: "bad",
      language: "english",
      completedTrialKeys: [],
      currentTrialKey: "001/001",
      completed: false,
      savedAt: new Date().toISOString(),
    }));
    expect(loadProgress(content)).toBeNull();
  });

  it("rejects out-of-order prefixes and unexpected completion", () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 1,
      contentFingerprint: content.fingerprint,
      language: "english",
      completedTrialKeys: ["001/002"],
      currentTrialKey: "002/003",
      completed: true,
      savedAt: new Date().toISOString(),
    }));
    expect(loadProgress(content)).toBeNull();
  });

  it("contains no user ID and tolerates storage denial", () => {
    saveProgress(content, [], false);
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain("cr_user_id");
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => saveProgress(content, ["001/001"], false)).not.toThrow();
    set.mockRestore();
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() => clearProgress()).not.toThrow();
  });
});
