import type { AnswerRecord } from "./model";

export function currentStreak(answers: readonly AnswerRecord[]): number {
  let count = 0;
  for (const answer of answers) {
    count = answer.correct && !answer.timedOut ? count + 1 : 0;
  }
  return count;
}

export const streakMessages: Readonly<Partial<Record<number, string>>> = {
  3: "On a roll!",
  5: "Excellent streak!",
  10: "Outstanding!",
  15: "Phenomenal!",
  20: "Extraordinary!",
  25: "Olympian brilliance!",
  30: "Perfect game!",
};
