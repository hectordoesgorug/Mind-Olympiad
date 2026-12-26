import type { QuestionDifficulty } from "@/lib/questions/model";

export const pointsByDifficulty: Readonly<Record<QuestionDifficulty, number>> = { easy: 10, medium: 20, hard: 30 };

export function maximumScore(difficulties: readonly QuestionDifficulty[]): number {
  return difficulties.reduce((total, difficulty) => total + pointsByDifficulty[difficulty], 0);
}

export type ResultClassification = { readonly ok: true; readonly masteryPercent: number; readonly greeting: string } | { readonly ok: false; readonly error: "INVALID_SCORE" | "INVALID_MAXIMUM" };

export function classifyResult(earnedPoints: number, possiblePoints: number): ResultClassification {
  if (!Number.isFinite(possiblePoints) || possiblePoints <= 0) return { ok: false, error: "INVALID_MAXIMUM" };
  if (!Number.isFinite(earnedPoints) || earnedPoints < 0 || earnedPoints > possiblePoints) return { ok: false, error: "INVALID_SCORE" };
  const ratio = earnedPoints / possiblePoints;
  const greeting = ratio >= 0.9 ? "Olympian!" : ratio >= 0.7 ? "Well done!" : ratio >= 0.5 ? "Good work!" : ratio >= 0.25 ? "Keep going!" : "Better luck next time!";
  return { ok: true, masteryPercent: Math.round(ratio * 100), greeting };
}
