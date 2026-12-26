import { describe, expect, it } from "vitest";
import { appInfo } from "./app-info";

describe("application identity", () => {
  it("provides the approved name, wordmark, and subtitle", () => {
    expect(appInfo).toEqual({
      name: "Mind Olympiad",
      wordmark: "OLYMPIAD",
      subtitle: "Trivia Championship",
    });
  });
});

