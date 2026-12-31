import { describe, expect, it } from "vitest";
import type { AnswerRecord } from "./model";
import { currentStreak, streakMessages } from "./streak";

function record(questionIndex: number, outcome = "correct"): AnswerRecord {
  return {
    questionIndex, questionId: String(questionIndex), answeredAt: "2026-12-31T00:00:00Z",
    correct: outcome === "correct", timedOut: outcome === "timeout", pointsAwarded: outcome === "correct" ? 10 : 0,
  };
}

describe("committed answer streaks", () => {
  it("counts consecutive answers and celebrates only exact thresholds", () => {
    const answers: AnswerRecord[] = [];
    const messages = [];
    expect(currentStreak(answers)).toBe(0);
    for (let i = 1; i <= 30; i++) {
      answers.push(record(i - 1));
      const streak = currentStreak(answers);
      expect(streak).toBe(i);
      if (streakMessages[streak]) messages.push([streak, streakMessages[streak]]);
    }
    expect(messages).toEqual([
      [3, "On a roll!"], [5, "Excellent streak!"], [10, "Outstanding!"], [15, "Phenomenal!"],
      [20, "Extraordinary!"], [25, "Olympian brilliance!"], [30, "Perfect game!"],
    ]);
  });

  it.each(["wrong", "timeout"])("resets on %s and recovers from a saved snapshot", (outcome) => {
    const answers = [record(0), record(1), record(2, outcome)];
    expect(currentStreak(answers)).toBe(0);
    answers.push(record(3), record(4));
    expect(currentStreak(answers)).toBe(2);
    expect(currentStreak(JSON.parse(JSON.stringify(answers)))).toBe(2);
  });
});
