import { isOrdinaryQuestionBankId } from "@/lib/catalog";
import type { QuestionRecord, ValidationIssue } from "./model";
import { combineQuestionBanks } from "./combine";
import { normalizedPromptFingerprint, validateQuestionCollection } from "./validation";

export type QuestionPackJsonResult =
  | { readonly validJson: true; readonly value: unknown }
  | { readonly validJson: false; readonly issue: ValidationIssue };

export function parseQuestionPackJson(jsonText: string): QuestionPackJsonResult {
  try {
    return { validJson: true, value: JSON.parse(jsonText) as unknown };
  } catch {
    return {
      validJson: false,
      issue: { path: "$", code: "INVALID_PACK", message: "Question pack must contain valid JSON." },
    };
  }
}

export interface QuestionPackValidation {
  readonly validPackEnvelope: boolean;
  readonly acceptedQuestions: readonly QuestionRecord[];
  readonly issues: readonly ValidationIssue[];
  readonly crossCategoryDuplicateCount: number;
  readonly summary: {
    readonly accepted: number;
    readonly duplicate: number;
    readonly invalid: number;
  };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidEnvelope(issue: ValidationIssue): QuestionPackValidation {
  return {
    validPackEnvelope: false,
    acceptedQuestions: [],
    issues: [issue],
    crossCategoryDuplicateCount: 0,
    summary: { accepted: 0, duplicate: 0, invalid: 1 },
  };
}

/** Validates an untrusted version-1 pack and returns only new, valid personal questions. */
export function validateQuestionPack(
  input: unknown,
  existingNative: readonly QuestionRecord[] = [],
  existingPersonal: readonly QuestionRecord[] = [],
): QuestionPackValidation {
  if (!isObject(input)) {
    return invalidEnvelope({ path: "$", code: "INVALID_PACK", message: "Question pack must be an object." });
  }
  if (input.format !== "mind-olympiad-question-pack") {
    return invalidEnvelope({ path: "format", code: "INVALID_PACK", message: "Question pack format is not recognized." });
  }
  if (input.schemaVersion !== 1) {
    return invalidEnvelope({ path: "schemaVersion", code: "UNSUPPORTED_PACK_VERSION", message: "Question pack schema version is not supported." });
  }
  const allowedKeys = new Set(["format", "schemaVersion", "subcategoryIds", "questions"]);
  const envelopeIssues: ValidationIssue[] = Object.keys(input)
    .filter((key) => !allowedKeys.has(key))
    .map(() => ({ path: "$", code: "INVALID_PACK", message: "Question pack contains an unsupported field." }));
  if (envelopeIssues.length > 0) {
    return {
      validPackEnvelope: false,
      acceptedQuestions: [],
      issues: envelopeIssues,
      crossCategoryDuplicateCount: 0,
      summary: { accepted: 0, duplicate: 0, invalid: 1 },
    };
  }

  const declaredCategories = input.subcategoryIds;
  if (!Array.isArray(declaredCategories) || declaredCategories.length < 1 || declaredCategories.some((id) => !isOrdinaryQuestionBankId(id))) {
    return invalidEnvelope({ path: "subcategoryIds", code: "INVALID_PACK", message: "Pack must list one or more ordinary question banks." });
  }
  if (new Set(declaredCategories).size !== declaredCategories.length) {
    return invalidEnvelope({
      path: "subcategoryIds",
      code: "INVALID_PACK",
      message: "Pack question-bank identifiers must be unique.",
    });
  }
  const rawQuestions = input.questions;
  if (!Array.isArray(rawQuestions)) {
    return invalidEnvelope({ path: "questions", code: "INVALID_PACK", message: "Pack questions must be an array." });
  }

  const declared = new Set(declaredCategories as string[]);
  const collection = validateQuestionCollection(rawQuestions, "personal");
  const issues: ValidationIssue[] = [
    ...envelopeIssues,
    ...collection.issues.map(({ index, ...issue }) => ({ ...issue, path: `questions[${index}].${issue.path}` })),
  ];
  const invalidIndexes = new Set(
    collection.issues
      .filter(({ code }) => code !== "CROSS_CATEGORY_PROMPT")
      .map((issue) => issue.index),
  );
  const invalidRecordIndexes = new Set(collection.issues.filter(({ code }) => code !== "DUPLICATE_ID" && code !== "DUPLICATE_PROMPT" && code !== "CROSS_CATEGORY_PROMPT").map(({ index }) => index));
  rawQuestions.forEach((rawQuestion: unknown, index: number) => {
    if (!isObject(rawQuestion)) return;
    if (typeof rawQuestion.subcategoryId === "string" && !declared.has(rawQuestion.subcategoryId)) {
      invalidIndexes.add(index);
      invalidRecordIndexes.add(index);
      issues.push({
        path: `questions[${index}].subcategoryId`,
        code: "PACK_CATEGORY_MISMATCH",
        message: "Question bank must be listed in the pack envelope.",
      });
    }
  });

  const existingPool = combineQuestionBanks(existingNative, existingPersonal);
  // Excluded personal records still reserve their IDs and prompts for imports.
  const existingQuestions = [...existingPool.questions, ...existingPool.excludedPersonalQuestions];
  const existingIds = new Set(existingQuestions.map((question) => question.id));
  const existingSameBankPrompts = new Set(
    existingQuestions.map((question) => `${question.subcategoryId}\u0000${normalizedPromptFingerprint(question.prompt)}`),
  );
  const existingFingerprintsByBank = new Map<string, Set<string>>();
  for (const question of existingQuestions) {
    const fingerprint = normalizedPromptFingerprint(question.prompt);
    const group = existingFingerprintsByBank.get(question.subcategoryId) ?? new Set<string>();
    group.add(fingerprint);
    existingFingerprintsByBank.set(question.subcategoryId, group);
  }

  const acceptedQuestions: QuestionRecord[] = [];
  // Count each rejected record in one summary bucket, even if it has both errors and collisions.
  let duplicateCount = new Set(collection.issues.filter(({ index, code }) => !invalidRecordIndexes.has(index) && (code === "DUPLICATE_ID" || code === "DUPLICATE_PROMPT")).map(({ index }) => index)).size;
  const validRecords = new Set<unknown>(collection.validQuestions);
  let crossCategoryDuplicateCount = 0;
  const acceptedIds = new Set<string>();
  const acceptedPrompts = new Set<string>();
  for (let index = 0; index < rawQuestions.length; index += 1) {
    if (invalidIndexes.has(index)) continue;
    if (!validRecords.has(rawQuestions[index])) continue;
    const question = rawQuestions[index] as QuestionRecord;
    const bankPrompt = `${question.subcategoryId}\u0000${normalizedPromptFingerprint(question.prompt)}`;
    if (existingIds.has(question.id) || acceptedIds.has(question.id) || existingSameBankPrompts.has(bankPrompt) || acceptedPrompts.has(bankPrompt)) {
      duplicateCount += 1;
      issues.push({ path: `questions[${index}]`, code: existingIds.has(question.id) || acceptedIds.has(question.id) ? "DUPLICATE_ID" : "DUPLICATE_PROMPT", message: "Question duplicates an existing ID or prompt in the same ordinary bank." });
      continue;
    }

    const fingerprint = normalizedPromptFingerprint(question.prompt);
    const matchesOtherCategory = [...existingFingerprintsByBank.entries()].some(
      ([bankId, fingerprints]) => bankId !== question.subcategoryId && fingerprints.has(fingerprint),
    );
    if (matchesOtherCategory) crossCategoryDuplicateCount += 1;
    acceptedQuestions.push(question);
    acceptedIds.add(question.id);
    acceptedPrompts.add(bankPrompt);
    const bankFingerprints = existingFingerprintsByBank.get(question.subcategoryId) ?? new Set<string>();
    bankFingerprints.add(fingerprint);
    existingFingerprintsByBank.set(question.subcategoryId, bankFingerprints);
  }

  const invalidCount = invalidRecordIndexes.size;
  return {
    validPackEnvelope: true,
    acceptedQuestions,
    issues: [...existingPool.issues.map((entry) => entry.issue), ...issues],
    crossCategoryDuplicateCount,
    summary: { accepted: acceptedQuestions.length, duplicate: duplicateCount, invalid: invalidCount },
  };
}
