import type { GameSession } from "./model";
import type { QuestionDifficulty } from "@/lib/questions/model";

export const pointsByDifficulty: Readonly<Record<QuestionDifficulty, number>> = { easy: 10, medium: 20, hard: 30 };

export function maximumScore(difficulties: readonly QuestionDifficulty[]): number {
  return difficulties.reduce((total, difficulty) => total + pointsByDifficulty[difficulty], 0);
}

export type Award = "trophy" | "silver" | "bronze" | "laurel" | "subdued";

export type ResultClassification = { readonly ok: true; readonly masteryPercent: number; readonly greeting: string; readonly award: Award } | { readonly ok: false; readonly error: "INVALID_SCORE" | "INVALID_MAXIMUM" };

export function classifyResult(earnedPoints: number, possiblePoints: number): ResultClassification {
  if (!Number.isFinite(possiblePoints) || possiblePoints <= 0) return { ok: false, error: "INVALID_MAXIMUM" };
  if (!Number.isFinite(earnedPoints) || earnedPoints < 0 || earnedPoints > possiblePoints) return { ok: false, error: "INVALID_SCORE" };
  const ratio = earnedPoints / possiblePoints;
  const [greeting, award] = ratio >= 0.9 ? ["Olympian!", "trophy"] as const
    : ratio >= 0.7 ? ["Well done!", "silver"] as const
    : ratio >= 0.5 ? ["Good work!", "bronze"] as const
    : ratio >= 0.25 ? ["Keep going!", "laurel"] as const
    : ["Better luck next time!", "subdued"] as const;
  return { ok: true, masteryPercent: Math.round(ratio * 100), greeting, award };
}

export function resultStats({ answers, questions, earnedPoints, maximumPossiblePoints }: Pick<GameSession, "answers" | "questions" | "earnedPoints" | "maximumPossiblePoints">) {
  let correct = 0, timeouts = 0, streak = 0, bestStreak = 0;
  for (const answer of answers) {
    if (answer.correct) {
      correct++;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      streak = 0;
      if (answer.timedOut) timeouts++;
    }
  }
  const total = questions.length;
  return {
    total, correct, timeouts, bestStreak,
    incorrect: answers.length - correct - timeouts,
    accuracy: Math.round(correct / total * 100),
    perfect: total === 30 && answers.length === total && correct === total && earnedPoints === maximumPossiblePoints,
  };
}
