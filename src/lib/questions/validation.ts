import { isOrdinaryQuestionBankId } from "@/lib/catalog";
import type {
  QuestionBankOrigin,
  QuestionRecord,
  ValidationIssue,
  ValidationIssueCode,
} from "./model";

const questionKeys = new Set([
  "id",
  "origin",
  "subcategoryId",
  "difficulty",
  "prompt",
  "choices",
  "correctChoiceIndex",
  "canonicalAnswer",
  "acceptedAliases",
  "explanation",
  "provenance",
  "createdAt",
]);
const provenanceKeys = new Set(["authorship", "generation", "factualReview"]);
const authorKeys = new Set(["kind", "attribution"]);
const generationKeys = new Set(["method", "source", "generatedAt"]);
const reviewKeys = new Set(["status", "reviewer", "reviewedAt"]);
const difficulties = new Set(["easy", "medium", "hard"]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function characterCount(value: string): number {
  return [...value].length;
}

function normalizeComparableText(value: string): string {
  const text = value.normalize("NFC").trim().replace(/\s+/gu, " ");
  // ASCII has identical casing in English and the default Unicode mapping.
  return /^[\p{ASCII}]*$/u.test(text) ? text.toLowerCase() : text.toLocaleLowerCase("en-US");
}

/** Stable exact-prompt key: NFC, case-folded, and whitespace-collapsed; punctuation and symbols remain. */
export function normalizedPromptFingerprint(prompt: string): string {
  return normalizeComparableText(prompt);
}

function validTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const parsed = new Date(value);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString() === value;
}

function addIssue(
  issues: ValidationIssue[],
  path: string,
  code: ValidationIssueCode,
  message: string,
): void {
  issues.push({ path, code, message });
}

function checkAllowedKeys(
  value: Record<string, unknown>,
  allowed: ReadonlySet<string>,
  path: string,
  issues: ValidationIssue[],
): void {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) addIssue(issues, path, "UNKNOWN_FIELD", "Object contains an unsupported field.");
  }
}

function validateProvenance(value: unknown, issues: ValidationIssue[]): boolean {
  const start = issues.length;
  if (!isObject(value)) {
    addIssue(issues, "provenance", "INVALID_PROVENANCE", "Provenance metadata must be an object.");
    return false;
  }
  checkAllowedKeys(value, provenanceKeys, "provenance", issues);
  const { authorship, generation, factualReview } = value;
  if (!isObject(authorship)) {
    addIssue(issues, "provenance.authorship", "INVALID_PROVENANCE", "Authorship metadata must be an object.");
  } else {
    checkAllowedKeys(authorship, authorKeys, "provenance.authorship", issues);
    if (typeof authorship.kind !== "string" || !["human", "ai", "mixed", "unknown"].includes(authorship.kind)) {
      addIssue(issues, "provenance.authorship.kind", "INVALID_PROVENANCE", "Authorship kind is not supported.");
    }
    if (authorship.attribution !== undefined && !validText(authorship.attribution, 1, 200)) {
      addIssue(issues, "provenance.authorship.attribution", "INVALID_PROVENANCE", "Attribution must be nonempty text of at most 200 characters.");
    }
  }

  if (!isObject(generation)) {
    addIssue(issues, "provenance.generation", "INVALID_PROVENANCE", "Generation metadata must be an object.");
  } else {
    checkAllowedKeys(generation, generationKeys, "provenance.generation", issues);
    if (typeof generation.method !== "string" || !["none", "external-ai", "other"].includes(generation.method)) {
      addIssue(issues, "provenance.generation.method", "INVALID_PROVENANCE", "Generation method is not supported.");
    }
    if (generation.method === "none" && (generation.source !== undefined || generation.generatedAt !== undefined)) {
      addIssue(issues, "provenance.generation", "INVALID_PROVENANCE", "Ungenerated questions cannot include generation details.");
    }
    if (generation.method !== "none" && generation.method !== undefined && !validText(generation.source, 1, 200)) {
      addIssue(issues, "provenance.generation.source", "INVALID_PROVENANCE", "Generated questions require a source label.");
    }
    if (generation.method !== "none" && generation.method !== undefined && !validTimestamp(generation.generatedAt)) {
      addIssue(issues, "provenance.generation.generatedAt", "INVALID_DATE", "Generated questions require a canonical UTC ISO timestamp.");
    }
  }

  if (!isObject(factualReview)) {
    addIssue(issues, "provenance.factualReview", "INVALID_PROVENANCE", "Factual review metadata must be an object.");
  } else {
    checkAllowedKeys(factualReview, reviewKeys, "provenance.factualReview", issues);
    if (typeof factualReview.status !== "string" || !["unreviewed", "editorially-reviewed", "fact-checked"].includes(factualReview.status)) {
      addIssue(issues, "provenance.factualReview.status", "INVALID_PROVENANCE", "Factual review status is not supported.");
    }
    if (factualReview.status === "unreviewed" && (factualReview.reviewer !== undefined || factualReview.reviewedAt !== undefined)) {
      addIssue(issues, "provenance.factualReview", "INVALID_PROVENANCE", "Unreviewed questions cannot include review details.");
    }
    if (factualReview.status !== "unreviewed" && factualReview.status !== undefined) {
      if (!validText(factualReview.reviewer, 1, 200)) {
        addIssue(issues, "provenance.factualReview.reviewer", "INVALID_PROVENANCE", "Reviewed questions require a reviewer label.");
      }
      if (!validTimestamp(factualReview.reviewedAt)) {
        addIssue(issues, "provenance.factualReview.reviewedAt", "INVALID_DATE", "Reviewed questions require a canonical UTC ISO timestamp.");
      }
    }
  }
  return issues.length === start;
}

function validText(value: unknown, minimum: number, maximum: number): value is string {
  return typeof value === "string" && characterCount(value.trim()) >= minimum && characterCount(value) <= maximum;
}

export type SingleQuestionValidation =
  | { readonly valid: true; readonly question: QuestionRecord }
  | { readonly valid: false; readonly issues: readonly ValidationIssue[] };

export function validateQuestionRecord(
  input: unknown,
  expectedOrigin?: QuestionBankOrigin,
): SingleQuestionValidation {
  const issues: ValidationIssue[] = [];
  if (!isObject(input)) {
    addIssue(issues, "$", "RECORD_NOT_OBJECT", "Question record must be an object.");
    return { valid: false, issues };
  }
  checkAllowedKeys(input, questionKeys, "$", issues);
  for (const field of ["id", "origin", "subcategoryId", "difficulty", "prompt", "choices", "correctChoiceIndex", "canonicalAnswer", "provenance", "createdAt"]) {
    if (!(field in input)) addIssue(issues, field, "REQUIRED_FIELD", "Required field is missing.");
  }

  const questionId = input.id;
  const idIsValid = typeof questionId === "string" && /^(native|personal):[a-z0-9][a-z0-9._-]{0,127}$/u.test(questionId);
  if (!idIsValid) {
    addIssue(issues, "id", "INVALID_ID", "ID must use the native: or personal: namespace and a stable lowercase identifier.");
  }
  if (input.origin !== "native" && input.origin !== "personal") {
    addIssue(issues, "origin", "WRONG_BANK_ORIGIN", "Question origin must be native or personal.");
  } else {
    if (expectedOrigin && input.origin !== expectedOrigin) {
      addIssue(issues, "origin", "WRONG_BANK_ORIGIN", `Question origin must be ${expectedOrigin}.`);
    }
    if (typeof questionId === "string" && idIsValid && !questionId.startsWith(`${input.origin}:`)) {
      addIssue(issues, "id", "WRONG_BANK_ORIGIN", "Question ID namespace must match its bank origin.");
    }
  }

  if (!isOrdinaryQuestionBankId(input.subcategoryId)) {
    addIssue(issues, "subcategoryId", "INVALID_CATEGORY", "Question must reference an ordinary question bank.");
  }
  if (typeof input.difficulty !== "string" || !difficulties.has(input.difficulty)) {
    addIssue(issues, "difficulty", "INVALID_DIFFICULTY", "Difficulty must be easy, medium, or hard.");
  }
  if (!validText(input.prompt, 5, 500)) {
    addIssue(issues, "prompt", "INVALID_TEXT", "Prompt must contain 5–500 characters.");
  }

  let choicesValid = false;
  if (!Array.isArray(input.choices) || input.choices.length !== 4) {
    addIssue(issues, "choices", "INVALID_CHOICES", "Exactly four choices are required.");
  } else {
    choicesValid = input.choices.every((choice) => validText(choice, 1, 200));
    if (!choicesValid) addIssue(issues, "choices", "INVALID_CHOICES", "Each choice must contain 1–200 nonempty characters.");
    const normalizedChoices = input.choices.filter((choice): choice is string => typeof choice === "string").map(normalizeComparableText);
    if (new Set(normalizedChoices).size !== normalizedChoices.length) {
      addIssue(issues, "choices", "DUPLICATE_CHOICE", "Choices must be distinct after Unicode and whitespace normalization.");
    }
  }

  const correctIndexValid = Number.isInteger(input.correctChoiceIndex) && Number(input.correctChoiceIndex) >= 0 && Number(input.correctChoiceIndex) <= 3;
  if (!correctIndexValid) addIssue(issues, "correctChoiceIndex", "INVALID_CORRECT_INDEX", "Correct choice index must be an integer from 0 to 3.");
  if (choicesValid && correctIndexValid && !validText(input.canonicalAnswer, 1, 200)) {
    addIssue(issues, "canonicalAnswer", "INVALID_TEXT", "Canonical answer must contain 1–200 nonempty characters.");
  } else if (choicesValid && correctIndexValid && Array.isArray(input.choices) && typeof input.canonicalAnswer === "string" && typeof input.choices[Number(input.correctChoiceIndex)] === "string" && normalizeComparableText(input.canonicalAnswer) !== normalizeComparableText(input.choices[Number(input.correctChoiceIndex)] as string)) {
    addIssue(issues, "canonicalAnswer", "ANSWER_MISMATCH", "Canonical answer must match the correct choice.");
  }

  if (input.acceptedAliases !== undefined) {
    if (!Array.isArray(input.acceptedAliases) || input.acceptedAliases.length > 6) {
      addIssue(issues, "acceptedAliases", "INVALID_ALIASES", "Accepted aliases must be an array of at most six entries.");
    } else {
      const aliases = input.acceptedAliases;
      const seenAliases = new Set<string>();
      aliases.forEach((alias, index) => {
        if (!validText(alias, 1, 200)) {
          addIssue(issues, `acceptedAliases[${index}]`, "INVALID_ALIASES", "Alias must contain 1–200 nonempty characters.");
          return;
        }
        const normalizedAlias = normalizeComparableText(alias);
        if (seenAliases.has(normalizedAlias)) addIssue(issues, `acceptedAliases[${index}]`, "DUPLICATE_ALIAS", "Accepted aliases must be distinct.");
        if (typeof input.canonicalAnswer === "string" && normalizedAlias === normalizeComparableText(input.canonicalAnswer)) {
          addIssue(issues, `acceptedAliases[${index}]`, "DUPLICATE_ALIAS", "An alias cannot repeat the canonical answer.");
        }
        if (Array.isArray(input.choices) && correctIndexValid && input.choices.some((choice, choiceIndex) => choiceIndex !== Number(input.correctChoiceIndex) && typeof choice === "string" && normalizedAlias === normalizeComparableText(choice))) {
          addIssue(issues, `acceptedAliases[${index}]`, "DUPLICATE_ALIAS", "An alias cannot match an incorrect choice.");
        }
        seenAliases.add(normalizedAlias);
      });
    }
  }

  if (input.explanation !== undefined && (typeof input.explanation !== "string" || characterCount(input.explanation) > 500)) {
    addIssue(issues, "explanation", "INVALID_TEXT", "Explanation must be plain text of at most 500 characters.");
  }
  validateProvenance(input.provenance, issues);
  if (!validTimestamp(input.createdAt)) addIssue(issues, "createdAt", "INVALID_DATE", "Creation date must be a canonical UTC ISO timestamp.");

  if (issues.length > 0) return { valid: false, issues };
  return { valid: true, question: input as unknown as QuestionRecord };
}

export interface QuestionCollectionValidation {
  readonly validQuestions: readonly QuestionRecord[];
  readonly issues: readonly (ValidationIssue & { readonly index: number })[];
  readonly crossCategoryDuplicates: readonly { readonly firstIndex: number; readonly duplicateIndex: number }[];
  readonly duplicateCount: number;
}

export function validateQuestionCollection(
  input: unknown,
  expectedOrigin: QuestionBankOrigin,
): QuestionCollectionValidation {
  if (!Array.isArray(input)) {
    return {
      validQuestions: [],
      issues: [{ index: 0, path: "$", code: "INVALID_PACK", message: "Question collection must be an array." }],
      crossCategoryDuplicates: [],
      duplicateCount: 0,
    };
  }

  return checkCollectionDuplicates(input.map((record) => validateQuestionRecord(record, expectedOrigin)));
}

/** Recheck IDs and prompts across packs whose individual records already passed validation. */
export function checkCollectionDuplicates(validated: readonly SingleQuestionValidation[]): QuestionCollectionValidation {
  const indexedIssues: Array<ValidationIssue & { index: number }> = [];
  const rejectedIndexes = new Set<number>();
  validated.forEach((result, index) => {
    if (!result.valid) {
      rejectedIndexes.add(index);
      result.issues.forEach((issue) => indexedIssues.push({ ...issue, index }));
    }
  });

  const idIndexes = new Map<string, number[]>();
  const sameBankPromptIndexes = new Map<string, number[]>();
  const allPromptIndexes = new Map<string, number[]>();
  function addIndex(map: Map<string, number[]>, key: string, index: number) {
    const indexes = map.get(key);
    if (indexes) indexes.push(index);
    else map.set(key, [index]);
  }
  validated.forEach((result, index) => {
    if (!result.valid) return;
    const question = result.question;
    addIndex(idIndexes, question.id, index);
    const fingerprint = normalizedPromptFingerprint(question.prompt);
    const promptKey = `${question.subcategoryId}\u0000${fingerprint}`;
    addIndex(sameBankPromptIndexes, promptKey, index);
    addIndex(allPromptIndexes, fingerprint, index);
  });

  const duplicateIndexes = new Set<number>();
  for (const indexes of idIndexes.values()) {
    if (indexes.length < 2) continue;
    for (const index of indexes) {
      duplicateIndexes.add(index);
      rejectedIndexes.add(index);
      indexedIssues.push({ index, path: "id", code: "DUPLICATE_ID", message: "Question ID is repeated in this collection." });
    }
  }
  for (const indexes of sameBankPromptIndexes.values()) {
    if (indexes.length < 2) continue;
    for (const index of indexes) {
      duplicateIndexes.add(index);
      rejectedIndexes.add(index);
      indexedIssues.push({ index, path: "prompt", code: "DUPLICATE_PROMPT", message: "Normalized prompt is repeated within this ordinary bank." });
    }
  }

  const crossCategoryDuplicates: Array<{ firstIndex: number; duplicateIndex: number }> = [];
  for (const indexes of allPromptIndexes.values()) {
    if (indexes.length < 2) continue;
    const firstByBank = new Map<string, number>();
    for (const duplicateIndex of indexes) {
      const later = validated[duplicateIndex];
      if (!later.valid) continue;
      const bank = later.question.subcategoryId;
      const firstIndex = [...firstByBank].find(([other]) => other !== bank)?.[1];
      if (firstIndex !== undefined) {
        crossCategoryDuplicates.push({ firstIndex, duplicateIndex });
        indexedIssues.push({ index: duplicateIndex, path: "prompt", code: "CROSS_CATEGORY_PROMPT", message: "Exact normalized prompt also appears in another ordinary bank; review this cross-category match." });
      }
      if (!firstByBank.has(bank)) firstByBank.set(bank, duplicateIndex);
    }
  }

  return {
    validQuestions: validated.flatMap((result, index) => result.valid && !rejectedIndexes.has(index) ? [result.question] : []),
    issues: indexedIssues,
    crossCategoryDuplicates,
    duplicateCount: duplicateIndexes.size,
  };
}
