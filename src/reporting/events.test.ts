import { emitEvent } from "./events";

describe("reporting", () => {
  it("uses the exact bridge envelope and a unique UUID", () => {
    const messages: string[] = [];
    window.ReactNativeWebView = { postMessage: (message) => messages.push(message) };
    emitEvent("user_sessions_data", { type: "session_started", lang: "english" });
    emitEvent("user_sessions_data", { type: "session_started", lang: "english" });
    const first = JSON.parse(messages[0]);
    const second = JSON.parse(messages[1]);
    expect(first.type).toBe("cr_event");
    expect(Object.keys(first.payload).sort()).toEqual([
      "collection",
      "cr_user_id",
      "data",
      "options",
      "payload_id",
      "payload_version",
      "sub_app_id",
      "timestamp",
    ]);
    expect(first.payload.payload_version).toBe(1);
    expect(first.payload.collection).toBe("user_sessions_data");
    expect(first.payload.payload_id).not.toBe(second.payload.payload_id);
    expect(first.payload.payload_id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });

  it("silently no-ops outside the container and isolates bridge exceptions", () => {
    delete window.ReactNativeWebView;
    expect(() => emitEvent("user_sessions_data", { type: "session_started", lang: "english" })).not.toThrow();
    window.ReactNativeWebView = { postMessage: () => { throw new Error("bridge"); } };
    expect(() => emitEvent("user_sessions_data", { type: "session_started", lang: "english" })).not.toThrow();
  });
});
