import { isOrdinaryQuestionBankId } from "@/lib/catalog";
import type { QuestionRecord, ValidationIssue } from "./model";
import { validateQuestionCollection } from "./validation";

export interface NativeQuestionPackValidation {
  readonly validPackEnvelope: boolean;
  readonly questions: readonly QuestionRecord[];
  readonly issues: readonly ValidationIssue[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Validates trusted, version-controlled native pack structure without changing personal-pack rules. */
export function validateNativeQuestionPack(input: unknown): NativeQuestionPackValidation {
  if (!isObject(input)) {
    return { validPackEnvelope: false, questions: [], issues: [{ path: "$", code: "INVALID_PACK", message: "Native question pack must be an object." }] };
  }
  const allowedKeys = new Set(["format", "schemaVersion", "subcategoryIds", "questions"]);
  if (Object.keys(input).some((key) => !allowedKeys.has(key))) {
    return { validPackEnvelope: false, questions: [], issues: [{ path: "$", code: "INVALID_PACK", message: "Native question pack contains an unsupported field." }] };
  }
  if (input.format !== "mind-olympiad-question-pack") {
    return { validPackEnvelope: false, questions: [], issues: [{ path: "format", code: "INVALID_PACK", message: "Native question pack format is not recognized." }] };
  }
  if (input.schemaVersion !== 1) {
    return { validPackEnvelope: false, questions: [], issues: [{ path: "schemaVersion", code: "UNSUPPORTED_PACK_VERSION", message: "Native question pack schema version is not supported." }] };
  }
  if (!Array.isArray(input.subcategoryIds) || input.subcategoryIds.length === 0 || input.subcategoryIds.some((id) => !isOrdinaryQuestionBankId(id)) || new Set(input.subcategoryIds).size !== input.subcategoryIds.length) {
    return { validPackEnvelope: false, questions: [], issues: [{ path: "subcategoryIds", code: "INVALID_PACK", message: "Native pack must list unique ordinary question banks." }] };
  }
  if (!Array.isArray(input.questions)) {
    return { validPackEnvelope: false, questions: [], issues: [{ path: "questions", code: "INVALID_PACK", message: "Native pack questions must be an array." }] };
  }

  const declared = new Set(input.subcategoryIds as string[]);
  const collection = validateQuestionCollection(input.questions, "native");
  const issues: ValidationIssue[] = collection.issues.map(({ index, ...issue }) => ({ ...issue, path: `questions[${index}].${issue.path}` }));
  input.questions.forEach((record: unknown, index: number) => {
    if (isObject(record) && typeof record.subcategoryId === "string" && !declared.has(record.subcategoryId)) {
      issues.push({ path: `questions[${index}].subcategoryId`, code: "PACK_CATEGORY_MISMATCH", message: "Question bank must be listed in the native pack envelope." });
    }
  });
  return {
    validPackEnvelope: true,
    questions: collection.validQuestions.filter((question) => declared.has(question.subcategoryId)),
    issues,
  };
}
