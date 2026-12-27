import type { QuestionRecord, ValidationIssue } from "./model";
import { normalizedPromptFingerprint, validateQuestionCollection } from "./validation";

export interface CombinedQuestionPool {
  readonly nativeQuestions: readonly QuestionRecord[];
  readonly personalQuestions: readonly QuestionRecord[];
  readonly excludedPersonalQuestions: readonly QuestionRecord[];
  readonly questions: readonly QuestionRecord[];
  readonly issues: readonly { readonly origin: "native" | "personal"; readonly issue: ValidationIssue }[];
  readonly crossCategoryDuplicates: readonly {
    readonly nativeQuestionId: string;
    readonly personalQuestionId: string;
  }[];
}

/** Combines valid records and keeps native records when a personal record collides. */
export function combineQuestionBanks(nativeInput: unknown, personalInput: unknown): CombinedQuestionPool {
  const native = validateQuestionCollection(nativeInput, "native");
  const personal = validateQuestionCollection(personalInput, "personal");
  const issues: Array<{ origin: "native" | "personal"; issue: ValidationIssue }> = [
    ...native.issues.map((issue) => ({ origin: "native" as const, issue })),
    ...personal.issues.map((issue) => ({ origin: "personal" as const, issue })),
  ];

  const nativeById = new Map(native.validQuestions.map((question) => [question.id, question]));
  const nativeByBankPrompt = new Map(
    native.validQuestions.map((question) => [
      `${question.subcategoryId}\u0000${normalizedPromptFingerprint(question.prompt)}`,
      question,
    ]),
  );
  const keptPersonal: QuestionRecord[] = [];
  const excludedPersonal: QuestionRecord[] = [];
  const crossCategoryDuplicates: Array<{
    nativeQuestionId: string;
    personalQuestionId: string;
  }> = [];

  for (const question of personal.validQuestions) {
    const sameId = nativeById.get(question.id);
    if (sameId) {
      issues.push({
        origin: "personal",
        issue: { path: "id", code: "DUPLICATE_ID", message: "Personal question ID collides with a native question; native data was preserved." },
      });
      continue;
    }

    const fingerprint = normalizedPromptFingerprint(question.prompt);
    const sameBank = nativeByBankPrompt.get(`${question.subcategoryId}\u0000${fingerprint}`);
    if (sameBank) {
      excludedPersonal.push(question);
      issues.push({
        origin: "personal",
        issue: { path: "prompt", code: "DUPLICATE_PROMPT", message: "Personal prompt duplicates a native prompt in the same bank; native data was preserved." },
      });
      continue;
    }

    const crossCategoryMatches = native.validQuestions.filter(
      (nativeQuestion) =>
        nativeQuestion.subcategoryId !== question.subcategoryId &&
        normalizedPromptFingerprint(nativeQuestion.prompt) === fingerprint,
    );
    for (const crossCategoryMatch of crossCategoryMatches) {
      crossCategoryDuplicates.push({
        nativeQuestionId: crossCategoryMatch.id,
        personalQuestionId: question.id,
      });
    }
    keptPersonal.push(question);
  }

  return {
    nativeQuestions: native.validQuestions,
    personalQuestions: keptPersonal,
    excludedPersonalQuestions: excludedPersonal,
    questions: [...native.validQuestions, ...keptPersonal],
    issues,
    crossCategoryDuplicates,
  };
}
