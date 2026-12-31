import { describe, expect, it } from "vitest";
import { classifyResult, resultStats } from "./scoring";
import type { SessionQuestion } from "./model";

describe.each([600, 900])("results out of %i", (maximum) => {
  it.each([
    [25, "subdued", "laurel"],
    [50, "laurel", "bronze"],
    [70, "bronze", "silver"],
    [90, "silver", "trophy"],
  ] as const)("uses the exact ratio around %i percent", (percent, below, award) => {
    const boundary = maximum * percent / 100;
    expect(classifyResult(boundary - 1, maximum)).toMatchObject({ award: below, masteryPercent: percent });
    expect(classifyResult(boundary, maximum)).toMatchObject({ award });
    expect(classifyResult(boundary + 1, maximum)).toMatchObject({ award });
  });

  it("requires 30 committed correct answers and full points", () => {
    const answers = Array.from({ length: 30 }, (_, questionIndex) => ({
      questionIndex, questionId: String(questionIndex), answeredAt: "2026-12-31T00:00:00.000Z",
      correct: true, timedOut: false, pointsAwarded: maximum === 900 ? 30 : 10 * (1 + Math.floor(questionIndex / 10)),
    }));
    const session = { answers, questions: Array<SessionQuestion>(30), earnedPoints: maximum, maximumPossiblePoints: maximum };
    expect(resultStats(session).perfect).toBe(true);
    expect(resultStats({ ...session, earnedPoints: maximum - 10 }).perfect).toBe(false);
    expect(resultStats({ ...session, answers: answers.slice(1) }).perfect).toBe(false);
    answers[10].correct = false;
    expect(resultStats(session).perfect).toBe(false);
    expect(classifyResult(0, maximum)).toMatchObject({ award: "subdued", masteryPercent: 0 });
  });
});

it("derives accuracy, misses, timeouts and longest run from restored outcomes", () => {
  const answers = Array.from({ length: 30 }, (_, i) => ({ correct: i < 10 || i === 29, timedOut: i === 12 }));
  const saved = JSON.stringify({ answers, questions: Array(30), earnedPoints: 130, maximumPossiblePoints: 600 });
  expect(resultStats(JSON.parse(saved))).toEqual({
    correct: 11, total: 30, accuracy: 37, incorrect: 18, timeouts: 1, bestStreak: 10, perfect: false,
  });
  expect(classifyResult(130, 600)).toMatchObject({ masteryPercent: 22 });
});
