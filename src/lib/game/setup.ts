import { getCategoryById, getOrdinaryQuestionBanks, getSubjectTournamentBanks, isOrdinaryQuestionBankId } from "@/lib/catalog";
import type { QuestionDifficulty } from "@/lib/questions/model";
import { gameModeDefinitions, progressiveDifficultyOrder, type GameMode } from "./model";

export interface SelectionBucket {
  readonly difficulty: QuestionDifficulty;
  readonly bankIds: readonly string[];
  readonly required: number;
  readonly group: string;
}

export interface GameSetup {
  readonly categoryId: string;
  readonly requestedMode: GameMode;
  readonly mode: GameMode;
  readonly customBankIds: readonly string[];
  readonly buckets: readonly SelectionBucket[];
}

export const scienceGroup = ["science", "mathematics", "technology"] as const;
export const humanitiesGroup = ["history", "philosophy-society", "language-literature", "arts-culture"] as const;

export function resolveGameSetup(categoryId: string, requestedMode: GameMode, customBankIds: readonly string[] = []): GameSetup | null {
  if (!Object.hasOwn(gameModeDefinitions, requestedMode)) return null;
  const category = getCategoryById(categoryId);
  if (!category || category.type === "main") return null;
  if (categoryId === "grand-custom") {
    if (customBankIds.length < 2 || customBankIds.length > 4 || new Set(customBankIds).size !== customBankIds.length || !customBankIds.every(isOrdinaryQuestionBankId)) return null;
  } else if (customBankIds.length) return null;

  const allBanks = getOrdinaryQuestionBanks();
  const bankIds = category.type === "ordinary-bank" ? [categoryId]
    : category.type === "subject-tournament" ? getSubjectTournamentBanks(categoryId).map((bank) => bank.id)
    : categoryId === "grand-custom" ? [...customBankIds] : allBanks.map((bank) => bank.id);
  const buckets: SelectionBucket[] = [];
  if (categoryId === "grand-expert") {
    buckets.push({ difficulty: "hard", bankIds, required: 30, group: "" });
  } else if (categoryId === "grand-svsh") {
    for (const difficulty of progressiveDifficultyOrder) {
      for (const [group, mains] of [["Science", scienceGroup], ["Humanities", humanitiesGroup]] as const) {
        buckets.push({ difficulty, bankIds: allBanks.filter((bank) => mains.some((main) => bank.parentId === main)).map((bank) => bank.id), required: 5, group });
      }
    }
  } else {
    for (const difficulty of progressiveDifficultyOrder) buckets.push({ difficulty, bankIds, required: 10, group: "" });
  }
  return { categoryId, requestedMode, mode: categoryId === "grand-lightning" ? "time-crunch" : requestedMode, customBankIds: [...customBankIds], buckets };
}

export function questionDuration(categoryId: string, mode: GameMode, difficulty: QuestionDifficulty): number | undefined {
  return categoryId === "grand-lightning" ? { easy: 7, medium: 10, hard: 13 }[difficulty]
    : gameModeDefinitions[mode].durationSecondsByDifficulty[difficulty];
}

export function gameCategoryLabel(categoryId: string): string {
  const category = getCategoryById(categoryId);
  if (category?.type === "subject-tournament") return `${getCategoryById(category.parentId ?? "")?.name ?? "Subject"} Tournament`;
  return category?.name ?? "Game";
}
