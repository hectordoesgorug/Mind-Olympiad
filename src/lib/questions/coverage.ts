import { getOrdinaryQuestionBanks } from "@/lib/catalog";
import { questionDifficulties, type QuestionBankOrigin, type QuestionDifficulty, type QuestionRecord } from "./model";
import { combineValidatedCollections } from "./combine";
import { validateQuestionCollection, type QuestionCollectionValidation } from "./validation";

export const MINIMUM_QUESTIONS_PER_BUCKET = 10;
export const NATIVE_TARGET_QUESTIONS_PER_BUCKET = 12;
export const NATIVE_TARGET_COUNTS = {
  easy: 432,
  medium: 432,
  hard: 432,
  total: 1296,
} as const;

export interface CoverageBucket {
  readonly subcategoryId: string;
  readonly difficulty: QuestionDifficulty;
  readonly count: number;
}

export interface QuestionCoverageSet {
  readonly origin: QuestionBankOrigin | "combined";
  readonly totalValidQuestions: number;
  readonly countsByDifficulty: Readonly<Record<QuestionDifficulty, number>>;
  readonly countsBySubcategory: Readonly<Record<string, Readonly<Record<QuestionDifficulty, number>>>>;
  readonly deficientMinimumBuckets: readonly CoverageBucket[];
  readonly deficientNativeTargetBuckets: readonly CoverageBucket[];
  readonly readyForTenQuestionMinimum: boolean;
  readonly readyForTwelveQuestionNativeTarget: boolean;
}

export interface QuestionCoverageReport {
  readonly native: QuestionCoverageSet;
  readonly personal: QuestionCoverageSet;
  readonly playablePersonal: QuestionCoverageSet;
  readonly excludedPersonalCount: number;
  readonly combined: QuestionCoverageSet;
  readonly issues: readonly { readonly origin: "native" | "personal"; readonly code: string; readonly path: string }[];
}

export function summarizeCoverage(
  origin: QuestionCoverageSet["origin"],
  questions: readonly QuestionRecord[],
): QuestionCoverageSet {
  const countsBySubcategory: Record<string, Record<QuestionDifficulty, number>> = {};
  for (const bank of getOrdinaryQuestionBanks()) {
    countsBySubcategory[bank.id] = { easy: 0, medium: 0, hard: 0 };
  }
  for (const question of questions) {
    const bucket = countsBySubcategory[question.subcategoryId];
    if (bucket) bucket[question.difficulty] += 1;
  }

  const countsByDifficulty: Record<QuestionDifficulty, number> = { easy: 0, medium: 0, hard: 0 };
  for (const counts of Object.values(countsBySubcategory)) {
    for (const difficulty of questionDifficulties) countsByDifficulty[difficulty] += counts[difficulty];
  }

  const buckets = Object.entries(countsBySubcategory).flatMap(([subcategoryId, counts]) =>
    questionDifficulties.map((difficulty) => ({ subcategoryId, difficulty, count: counts[difficulty] })),
  );
  const deficientMinimumBuckets = buckets.filter((bucket) => bucket.count < MINIMUM_QUESTIONS_PER_BUCKET);
  const deficientNativeTargetBuckets = buckets.filter((bucket) => bucket.count < NATIVE_TARGET_QUESTIONS_PER_BUCKET);
  return {
    origin,
    totalValidQuestions: questions.length,
    countsByDifficulty,
    countsBySubcategory,
    deficientMinimumBuckets,
    deficientNativeTargetBuckets,
    readyForTenQuestionMinimum: deficientMinimumBuckets.length === 0,
    readyForTwelveQuestionNativeTarget: deficientNativeTargetBuckets.length === 0,
  };
}

export function calculateQuestionCoverage(
  nativeInput: unknown,
  personalInput: unknown,
): QuestionCoverageReport {
  return coverageForValidatedNative(validateQuestionCollection(nativeInput, "native"), personalInput);
}

export function coverageForValidatedNative(native: QuestionCollectionValidation, personalInput: unknown): QuestionCoverageReport {
  const personal = validateQuestionCollection(personalInput, "personal");
  const combined = combineValidatedCollections(native, personal);
  return {
    native: summarizeCoverage("native", native.validQuestions),
    personal: summarizeCoverage("personal", personal.validQuestions),
    playablePersonal: summarizeCoverage("personal", combined.personalQuestions),
    excludedPersonalCount: combined.excludedPersonalQuestions.length,
    combined: summarizeCoverage("combined", combined.questions),
    issues: [
      ...native.issues.map(({ code, path }) => ({ origin: "native" as const, code, path })),
      ...personal.issues.map(({ code, path }) => ({ origin: "personal" as const, code, path })),
      ...combined.issues
        .filter(({ issue }) => issue.code === "DUPLICATE_ID" || issue.code === "DUPLICATE_PROMPT")
        .map(({ origin, issue }) => ({ origin, code: issue.code, path: issue.path })),
    ],
  };
}
