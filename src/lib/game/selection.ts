import { isOrdinaryQuestionBankId } from "@/lib/catalog";
import type { QuestionDifficulty, QuestionRecord } from "@/lib/questions/model";
import { normalizedPromptFingerprint } from "@/lib/questions/validation";
import { gameModeDefinitions, progressiveDifficultyOrder, type ChoiceIndex, type GameMode, type QuestionEncounter, type SessionQuestion } from "./model";
import { resolveGameSetup, type SelectionBucket } from "./setup";

export interface BucketCoverage extends SelectionBucket { readonly available: number }
export type SelectionResult =
  | { readonly ok: true; readonly questions: readonly SessionQuestion[]; readonly buckets: readonly BucketCoverage[]; readonly mode: GameMode }
  | { readonly ok: false; readonly error: "INVALID_BANK" | "INVALID_SETUP" | "INSUFFICIENT_COVERAGE" | "INVALID_RANDOM_SOURCE"; readonly coverage?: Readonly<Record<QuestionDifficulty, number>>; readonly buckets?: readonly BucketCoverage[] };

function shuffled<T>(items: readonly T[], random: () => number): T[] | null {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    let value: number;
    try { value = random(); } catch { return null; }
    if (!Number.isFinite(value) || value < 0 || value >= 1) return null;
    const j = Math.floor(value * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function compareEncounters(a: QuestionEncounter | undefined, b: QuestionEncounter | undefined): number {
  if (!a || a.encounterCount <= 0) return b && b.encounterCount > 0 ? -1 : 0;
  if (!b || b.encounterCount <= 0) return 1;
  return a.encounterCount - b.encounterCount || a.lastEncounterAt.localeCompare(b.lastEncounterAt);
}

function ranked(bucket: readonly QuestionRecord[], history: ReadonlyMap<string, QuestionEncounter>, random: () => number): QuestionRecord[] | null {
  const compare = (a: QuestionRecord, b: QuestionRecord) => compareEncounters(history.get(a.id), history.get(b.id));
  const ordered = [...bucket].sort(compare);
  const result: QuestionRecord[] = [];
  for (let start = 0; start < ordered.length;) {
    let end = start + 1;
    while (end < ordered.length && compare(ordered[start], ordered[end]) === 0) end++;
    const group = shuffled(ordered.slice(start, end), random);
    if (!group) return null;
    result.push(...group);
    start = end;
  }
  return result;
}

/** Fill quota slots in ranked order, reassigning a conflicting prompt only when necessary. */
function allocate(slots: readonly (readonly QuestionRecord[])[]): QuestionRecord[] | null {
  const assigned: QuestionRecord[] = [];
  const owner = new Map<string, number>();
  const key = (question: QuestionRecord) => normalizedPromptFingerprint(question.prompt);
  function place(index: number, visited: Set<string>): boolean {
    const candidates = slots[index];
    for (const question of candidates) {
      const prompt = key(question);
      if (visited.has(prompt) || owner.has(prompt)) continue;
      owner.set(prompt, index);
      assigned[index] = question;
      return true;
    }
    for (const question of candidates) {
      const prompt = key(question);
      if (visited.has(prompt)) continue;
      visited.add(prompt);
      const previous = owner.get(prompt);
      if (previous !== undefined && place(previous, visited)) {
        owner.set(prompt, index);
        assigned[index] = question;
        return true;
      }
    }
    return false;
  }
  for (let index = 0; index < slots.length; index++) if (!place(index, new Set())) return null;
  return assigned;
}

export function selectGameQuestions(
  pool: readonly QuestionRecord[], categoryId: string, mode: GameMode,
  customBankIds: readonly string[] = [], history: readonly QuestionEncounter[] = [], random: () => number = Math.random,
): SelectionResult {
  const setup = resolveGameSetup(categoryId, mode, customBankIds);
  if (!setup) return { ok: false, error: "INVALID_SETUP" };
  // The combined boundary supplies unique IDs. Also handle repeated input IDs safely.
  const uniquePool = [...new Map(pool.map((question) => [question.id, question])).values()];
  const candidates = setup.buckets.map((bucket) => uniquePool.filter((question) => question.difficulty === bucket.difficulty && bucket.bankIds.includes(question.subcategoryId)));
  const buckets = setup.buckets.map((bucket, index) => ({ ...bucket, available: new Set(candidates[index].map((question) => normalizedPromptFingerprint(question.prompt))).size }));
  function insufficient() {
    const coverage = Object.fromEntries(progressiveDifficultyOrder.map((difficulty) => [difficulty, new Set(candidates.flat().filter((question) => question.difficulty === difficulty).map((question) => normalizedPromptFingerprint(question.prompt))).size])) as Record<QuestionDifficulty, number>;
    return { ok: false, error: "INSUFFICIENT_COVERAGE", coverage, buckets } as const;
  }
  if (buckets.some((bucket) => bucket.available < bucket.required)) return insufficient();

  const prior = new Map(history.map((item) => [item.questionId, item]));
  const slots: QuestionRecord[][] = [];
  for (let index = 0; index < buckets.length; index++) {
    const ordered = ranked(candidates[index], prior, random);
    if (!ordered) return { ok: false, error: "INVALID_RANDOM_SOURCE" };
    for (let count = 0; count < buckets[index].required; count++) slots.push(ordered);
  }
  let selected = allocate(slots);
  if (!selected) return insufficient();
  if (gameModeDefinitions[setup.mode].order === "shuffled") {
    selected = shuffled(selected, random);
    if (!selected) return { ok: false, error: "INVALID_RANDOM_SOURCE" };
  } else if (categoryId === "grand-svsh") {
    const mixed: QuestionRecord[] = [];
    for (const difficulty of progressiveDifficultyOrder) {
      const block = shuffled(selected.filter((question) => question.difficulty === difficulty), random);
      if (!block) return { ok: false, error: "INVALID_RANDOM_SOURCE" };
      mixed.push(...block);
    }
    selected = mixed;
  }

  const questions: SessionQuestion[] = [];
  for (const item of selected) {
    const question = { id: item.id, origin: item.origin, subcategoryId: item.subcategoryId, difficulty: item.difficulty,
      prompt: item.prompt, choices: [...item.choices] as QuestionRecord["choices"], correctChoiceIndex: item.correctChoiceIndex as ChoiceIndex,
      canonicalAnswer: item.canonicalAnswer, acceptedAliases: [...(item.acceptedAliases ?? [])] };
    if (gameModeDefinitions[setup.mode].answerFormat === "typed") {
      questions.push({ question, choiceOrder: null });
    } else {
      const order = shuffled([0, 1, 2, 3] as const, random);
      if (!order) return { ok: false, error: "INVALID_RANDOM_SOURCE" };
      questions.push({ question, choiceOrder: order as unknown as SessionQuestion["choiceOrder"] });
    }
  }
  return { ok: true, questions, buckets, mode: setup.mode };
}

export function selectOrdinaryQuestions(pool: readonly QuestionRecord[], categoryId: string, mode: GameMode, history: readonly QuestionEncounter[] = [], random: () => number = Math.random): SelectionResult {
  if (!isOrdinaryQuestionBankId(categoryId)) return { ok: false, error: "INVALID_BANK" };
  return selectGameQuestions(pool, categoryId, mode, [], history, random);
}

export type { QuestionDifficulty };
