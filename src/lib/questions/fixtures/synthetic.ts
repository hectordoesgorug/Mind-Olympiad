import { getOrdinaryQuestionBanks } from "@/lib/catalog";
import type { QuestionBankOrigin, QuestionDifficulty, QuestionPackV1, QuestionRecord } from "../model";

const fixtureTimestamp = "2026-12-26T00:00:00.000Z";

export function makeSyntheticQuestion(
  origin: QuestionBankOrigin,
  id: string,
  subcategoryId: string,
  difficulty: QuestionDifficulty,
  overrides: Partial<QuestionRecord> = {},
): QuestionRecord {
  const choices = ["Answer A", "Answer B", "Answer C", "Answer D"] as const;
  return {
    origin,
    id: `${origin}:${id}`,
    subcategoryId,
    difficulty,
    prompt: `Synthetic ${subcategoryId} ${difficulty} question ${id}?`,
    choices,
    correctChoiceIndex: 0,
    canonicalAnswer: choices[0],
    provenance: {
      authorship: { kind: "human", attribution: "synthetic test fixture" },
      generation: { method: "none" },
      factualReview: { status: "unreviewed" },
    },
    createdAt: fixtureTimestamp,
    ...overrides,
  };
}

export const nativeExamples: readonly QuestionRecord[] = [
  makeSyntheticQuestion("native", "sci-easy", "sci-general", "easy"),
  makeSyntheticQuestion("native", "sci-medium", "sci-general", "medium"),
  makeSyntheticQuestion("native", "sci-hard", "sci-general", "hard"),
  makeSyntheticQuestion("native", "math-easy", "math-arith", "easy"),
];

export const personalUnicodeExample: QuestionRecord = makeSyntheticQuestion(
  "personal",
  "physics-symbols",
  "sci-physics",
  "medium",
  {
    prompt: "Which notation represents squared velocity, v²?",
    choices: ["v²", "v + 2", "2v", "v/2"],
    canonicalAnswer: "v²",
    acceptedAliases: ["v^2"],
    provenance: {
      authorship: { kind: "ai" },
      generation: { method: "external-ai", source: "synthetic provider label", generatedAt: fixtureTimestamp },
      factualReview: { status: "unreviewed" },
    },
  },
);

export const duplicatePromptExamples: readonly QuestionRecord[] = [
  makeSyntheticQuestion("native", "duplicate-a", "sci-general", "easy", { prompt: "Which planet is nearest the Sun?" }),
  makeSyntheticQuestion("native", "duplicate-b", "sci-general", "hard", { prompt: "  WHICH planet is nearest the Sun?  " }),
];

export const duplicateIdExamples: readonly QuestionRecord[] = [
  makeSyntheticQuestion("native", "same-stable-id", "sci-general", "easy"),
  makeSyntheticQuestion("native", "same-stable-id", "sci-physics", "medium"),
];

export const crossCategoryDuplicateExamples: readonly QuestionRecord[] = [
  makeSyntheticQuestion("native", "cross-a", "sci-general", "easy", { prompt: "What is the capital of France?" }),
  makeSyntheticQuestion("personal", "cross-b", "gk-trivia", "medium", { prompt: " what is the capital of france? " }),
];

export const malformedQuestionExamples: readonly unknown[] = [
  { ...nativeExamples[0], choices: ["Only", "three", "choices"] },
  { ...nativeExamples[0], choices: ["", "B", "C", "D"] },
  { ...nativeExamples[1], correctChoiceIndex: 4 },
  { ...nativeExamples[2], subcategoryId: "grand-all" },
  { ...nativeExamples[0], difficulty: "expert" },
  { ...nativeExamples[1], canonicalAnswer: "not an option" },
  { ...nativeExamples[2], provenance: { authorship: { kind: "ai" }, generation: { method: "external-ai" }, factualReview: { status: "fact-checked" } } },
  { ...nativeExamples[0], provenance: undefined },
  { ...nativeExamples[1], createdAt: "not-a-date" },
];

export function makeCoverageFixture(origin: QuestionBankOrigin, perBucket: number): readonly QuestionRecord[] {
  return getOrdinaryQuestionBanks().flatMap((bank) =>
    (["easy", "medium", "hard"] as const).flatMap((difficulty) =>
      Array.from({ length: perBucket }, (_, index) =>
        makeSyntheticQuestion(origin, `coverage-${bank.id}-${difficulty}-${index + 1}`, bank.id, difficulty),
      ),
    ),
  );
}

export const minimumReadyNativeFixture = makeCoverageFixture("native", 10);
export const targetReadyNativeFixture = makeCoverageFixture("native", 50);
export const emptyQuestionFixture: readonly QuestionRecord[] = [];
export const partialNativeFixture = nativeExamples;

export const validQuestionPackFixture: QuestionPackV1 = {
  format: "mind-olympiad-question-pack",
  schemaVersion: 1,
  subcategoryIds: ["sci-physics", "gk-trivia"],
  questions: [personalUnicodeExample],
};

export const malformedQuestionPackFixture = {
  format: "mind-olympiad-question-pack",
  schemaVersion: 1,
  subcategoryIds: ["grand-all"],
  questions: [{ ...personalUnicodeExample, id: "native:wrong-origin" }],
};

export const unsupportedVersionQuestionPackFixture = {
  ...validQuestionPackFixture,
  schemaVersion: 2,
};
