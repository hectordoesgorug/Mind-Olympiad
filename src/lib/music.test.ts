import { expect, it } from "vitest";
import { makeCoverageFixture } from "@/lib/questions/fixtures/synthetic";
import { selectGameQuestions, startSession, type GameMode } from "@/lib/game";
import { musicDefaults, musicTrackForSession, parseMusic } from "./music";

const pool = makeCoverageFixture("personal", 10);

function session(category: string, mode: GameMode, custom: string[] = []) {
  const selected = selectGameQuestions(pool, category, mode, custom, [], () => 0.5);
  if (!selected.ok) throw new Error(selected.error);
  const started = startSession("game-music", category, mode, selected.questions, [], "2027-01-01T00:00:00.000Z", custom);
  if (!started.ok) throw new Error(started.error);
  return started.value;
}

it.each([null, "", "{", "{}", '{"enabled":false,"volume":101}', '{"enabled":true,"volume":5.5}'])("uses music defaults on invalid preference %s", value => {
  expect(parseMusic(value)).toEqual(musicDefaults);
});

it.each([0, 20, 100])("keeps independent enabled preference and volume %i", volume => {
  expect(parseMusic(JSON.stringify({ enabled: false, volume }))).toEqual({ enabled: false, volume });
});

it.each([
  ["sci-general", "standard", []], ["sci-tournament", "no-choice", []],
  ["grand-lightning", "standard", []], ["grand-custom", "time-crunch", ["sci-general", "sci-biology"]],
] as const)("uses actual progressive snapshot stages for %s", (category, mode, custom) => {
  const game = session(category, mode, [...custom]);
  for (const [index, difficulty] of [[0, "easy"], [9, "easy"], [10, "medium"], [20, "hard"]] as const) {
    expect(musicTrackForSession({ ...game, currentQuestionIndex: index, phase: "feedback" })).toBe(difficulty);
  }
});

it("keeps One Piece on Medium, prioritizes Expert Mix Hard, and returns terminal games to Lobby", () => {
  const shuffled = session("sci-general", "one-piece");
  const expert = session("grand-expert", "one-piece");
  for (const index of [0, 10, 29]) {
    expect(musicTrackForSession({ ...shuffled, currentQuestionIndex: index })).toBe("medium");
    expect(musicTrackForSession({ ...expert, currentQuestionIndex: index })).toBe("hard");
  }
  expect(musicTrackForSession(null)).toBe("lobby");
  expect(musicTrackForSession({ ...expert, status: "completed", phase: "feedback" })).toBe("lobby");
  expect(musicTrackForSession({ ...expert, status: "abandoned" })).toBe("lobby");
});
