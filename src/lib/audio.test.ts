import { expect, it } from "vitest";
import { audioDefaults, parseAudio } from "./audio";

it("uses on at half volume when audio settings are missing or malformed", () => {
  expect(audioDefaults).toEqual({ enabled: true, volume: 50 });
  for (const raw of [null, "", "{}", "null", "not json", ...[-1, 101, 1.5, "50", null].map((volume) => JSON.stringify({ enabled: false, volume }))]) {
    expect(parseAudio(raw)).toEqual(audioDefaults);
  }
  expect(parseAudio(JSON.stringify({ enabled: 1, volume: 70 }))).toEqual(audioDefaults);
});

it.each([0, 1, 50, 100])("retains the chosen volume %i when off", (volume) => {
  const value = { enabled: false, volume };
  expect(parseAudio(JSON.stringify(value))).toEqual(value);
});
