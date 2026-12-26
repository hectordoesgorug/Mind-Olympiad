import { isOrdinaryQuestionBankId } from "@/lib/catalog";
import type { QuestionDifficulty, QuestionRecord } from "@/lib/questions/model";
import { gameModeDefinitions, ORDINARY_QUESTIONS_PER_DIFFICULTY, progressiveDifficultyOrder, type ChoiceIndex, type GameMode, type QuestionEncounter, type SessionQuestion } from "./model";

export type SelectionResult =
  | { readonly ok: true; readonly questions: readonly SessionQuestion[] }
  | { readonly ok: false; readonly error: "INVALID_BANK" | "INSUFFICIENT_COVERAGE" | "INVALID_RANDOM_SOURCE"; readonly coverage?: Readonly<Record<QuestionDifficulty, number>> };

function shuffled<T>(items: readonly T[], random: () => number): T[] | null {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) return null;
    const j = Math.floor(value * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function selectOrdinaryQuestions(
  pool: readonly QuestionRecord[], categoryId: string, mode: GameMode,
  history: readonly QuestionEncounter[] = [], random: () => number = Math.random,
): SelectionResult {
  if (!isOrdinaryQuestionBankId(categoryId)) return { ok: false, error: "INVALID_BANK" };
  const coverage = Object.fromEntries(progressiveDifficultyOrder.map((difficulty) => [difficulty,
    pool.filter((item) => item.subcategoryId === categoryId && item.difficulty === difficulty).length,
  ])) as Record<QuestionDifficulty, number>;
  if (progressiveDifficultyOrder.some((difficulty) => coverage[difficulty] < ORDINARY_QUESTIONS_PER_DIFFICULTY)) {
    return { ok: false, error: "INSUFFICIENT_COVERAGE", coverage };
  }
  const prior = new Map(history.map((item) => [item.questionId, item]));
  const selected: QuestionRecord[] = [];
  for (const difficulty of progressiveDifficultyOrder) {
    const bucket = pool.filter((item) => item.subcategoryId === categoryId && item.difficulty === difficulty);
    const ordered = [...bucket].sort((a, b) => {
      const ah = prior.get(a.id); const bh = prior.get(b.id);
      if (!ah && bh) return -1;
      if (ah && !bh) return 1;
      if (ah && bh && ah.encounterCount !== bh.encounterCount) return ah.encounterCount - bh.encounterCount;
      if (ah && bh && ah.lastEncounterAt !== bh.lastEncounterAt) return ah.lastEncounterAt.localeCompare(bh.lastEncounterAt);
      return 0;
    });
    // Randomize ties after history priorities, then take exactly the quota.
    const randomized: QuestionRecord[] = [];
    for (let start = 0; start < ordered.length;) {
      const a = prior.get(ordered[start].id);
      let end = start + 1;
      while (end < ordered.length) {
        const b = prior.get(ordered[end].id);
        const tied = (!a && !b) || (!!a && !!b && a.encounterCount === b.encounterCount && a.lastEncounterAt === b.lastEncounterAt);
        if (!tied) break;
        end++;
      }
      const group = shuffled(ordered.slice(start, end), random);
      if (!group) return { ok: false, error: "INVALID_RANDOM_SOURCE" };
      randomized.push(...group); start = end;
    }
    if (randomized.length < ORDINARY_QUESTIONS_PER_DIFFICULTY) return { ok: false, error: "INSUFFICIENT_COVERAGE", coverage };
    selected.push(...randomized.slice(0, ORDINARY_QUESTIONS_PER_DIFFICULTY));
  }
  if (new Set(selected.map((item) => item.id)).size !== 30) return { ok: false, error: "INSUFFICIENT_COVERAGE", coverage };
  const prepared: SessionQuestion[] = selected.map((item) => {
    const question = {
      id: item.id, origin: item.origin, subcategoryId: item.subcategoryId, difficulty: item.difficulty,
      prompt: item.prompt, choices: [...item.choices] as QuestionRecord["choices"], correctChoiceIndex: item.correctChoiceIndex as ChoiceIndex,
      canonicalAnswer: item.canonicalAnswer, acceptedAliases: [...(item.acceptedAliases ?? [])],
    };
    if (gameModeDefinitions[mode].answerFormat === "typed") return { question, choiceOrder: null };
    const order = shuffled([0, 1, 2, 3] as const, random);
    // Random source validation already occurred in shuffle.
    return { question, choiceOrder: order as SessionQuestion["choiceOrder"] };
  });
  if (gameModeDefinitions[mode].order === "shuffled") {
    const order = shuffled(prepared, random);
    if (!order) return { ok: false, error: "INVALID_RANDOM_SOURCE" };
    return { ok: true, questions: order };
  }
  return { ok: true, questions: prepared };
}

export type { QuestionDifficulty };
