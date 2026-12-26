import { describe, expect, it } from "vitest";
import { combineQuestionBanks } from "./combine";
import {
  crossCategoryDuplicateExamples,
  malformedQuestionPackFixture,
  nativeExamples,
  personalUnicodeExample,
  unsupportedVersionQuestionPackFixture,
} from "./fixtures/synthetic";
import { parseQuestionPackJson, validateQuestionPack } from "./pack";
import type { QuestionPackV1 } from "./model";

describe("native and personal question-bank combination", () => {
  it("combines validated records without merging or mutating either source", () => {
    const result = combineQuestionBanks(nativeExamples, [personalUnicodeExample]);
    expect(result.nativeQuestions).toEqual(nativeExamples);
    expect(result.personalQuestions).toEqual([personalUnicodeExample]);
    expect(result.questions).toHaveLength(nativeExamples.length + 1);
    expect(nativeExamples[0].id).toBe("native:sci-easy");
  });

  it("preserves native records when personal content duplicates a native ID or same-bank prompt", () => {
    const personalWithReusedId = {
      ...personalUnicodeExample,
      id: nativeExamples[0].id,
      subcategoryId: nativeExamples[0].subcategoryId,
      prompt: "An independent personal prompt?",
    };
    const personalWithDuplicatePrompt = {
      ...personalUnicodeExample,
      prompt: nativeExamples[0].prompt,
      subcategoryId: nativeExamples[0].subcategoryId,
    };
    const result = combineQuestionBanks(nativeExamples, [personalWithReusedId, personalWithDuplicatePrompt]);
    expect(result.nativeQuestions).toEqual(nativeExamples);
    expect(result.personalQuestions).toHaveLength(0);
    expect(result.questions).toEqual(nativeExamples);
    expect(result.issues.some(({ issue }) => issue.code === "WRONG_BANK_ORIGIN")).toBe(true);
    expect(result.issues.some(({ issue }) => issue.code === "DUPLICATE_PROMPT")).toBe(true);
  });

  it("reports exact cross-category prompts separately and keeps them available for review", () => {
    const result = combineQuestionBanks([crossCategoryDuplicateExamples[0]], [crossCategoryDuplicateExamples[1]]);
    expect(result.questions).toHaveLength(2);
    expect(result.crossCategoryDuplicates).toHaveLength(1);
  });
});

describe("question-pack contract", () => {
  it("parses valid JSON and validates a minimal versioned pack", () => {
    expect(parseQuestionPackJson(JSON.stringify(validQuestionPackFixture())).validJson).toBe(true);
    expect(parseQuestionPackJson("{").validJson).toBe(false);
    const result = validateQuestionPack(validQuestionPackFixture());
    expect(result.validPackEnvelope).toBe(true);
    expect(result.summary).toEqual({ accepted: 1, duplicate: 0, invalid: 0 });
    expect(result.acceptedQuestions[0].id).toMatch(/^personal:/u);
  });

  it("rejects unsupported versions and malformed records without exposing question text in the summary", () => {
    const unsupported = validateQuestionPack(unsupportedVersionQuestionPackFixture);
    expect(unsupported.validPackEnvelope).toBe(false);
    expect(unsupported.issues[0].code).toBe("UNSUPPORTED_PACK_VERSION");

    const malformed = validateQuestionPack(malformedQuestionPackFixture);
    expect(malformed.summary).toEqual({ accepted: 0, duplicate: 0, invalid: 1 });
    expect(JSON.stringify(malformed.summary)).not.toContain(personalUnicodeExample.prompt);
  });

  it("rejects imported IDs already present in personal or native data and same-bank duplicate prompts", () => {
    const existing = personalUnicodeExample;
    const duplicateIdPack: QuestionPackV1 = {
      ...validQuestionPackFixture(),
      questions: [{ ...existing, prompt: "Different text but same imported identifier?" }],
    };
    const byId = validateQuestionPack(duplicateIdPack, nativeExamples, [existing]);
    expect(byId.summary.accepted).toBe(0);
    expect(byId.summary.duplicate).toBe(1);

    const nativePromptPack: QuestionPackV1 = {
      format: "mind-olympiad-question-pack",
      schemaVersion: 1,
      subcategoryIds: ["sci-general"],
      questions: [{
        ...existing,
        id: "personal:duplicate-native-prompt",
        subcategoryId: "sci-general",
        prompt: nativeExamples[0].prompt,
      }],
    };
    const byPrompt = validateQuestionPack(nativePromptPack, nativeExamples);
    expect(byPrompt.summary.accepted).toBe(0);
    expect(byPrompt.summary.duplicate).toBe(1);
  });

  it("rejects category mismatches and unsupported fields at the pack boundary", () => {
    const mismatch = validateQuestionPack({
      ...validQuestionPackFixture(),
      subcategoryIds: ["gk-trivia"],
    });
    expect(mismatch.summary).toEqual({ accepted: 0, duplicate: 0, invalid: 1 });
    expect(mismatch.issues.some(({ code }) => code === "PACK_CATEGORY_MISMATCH")).toBe(true);

    const unknownField = validateQuestionPack({ ...validQuestionPackFixture(), owner: "unexpected" });
    expect(unknownField.validPackEnvelope).toBe(false);
    expect(unknownField.summary.accepted).toBe(0);
  });

  it("accepts cross-category exact prompts but reports them for review", () => {
    const pack: QuestionPackV1 = {
      format: "mind-olympiad-question-pack",
      schemaVersion: 1,
      subcategoryIds: ["sci-general", "gk-trivia"],
      questions: [
        { ...personalUnicodeExample, id: "personal:cross-pack-a", subcategoryId: "sci-general", prompt: "A shared exact prompt?" },
        { ...personalUnicodeExample, id: "personal:cross-pack-b", subcategoryId: "gk-trivia", prompt: " a shared exact prompt? " },
      ],
    };
    const result = validateQuestionPack(pack);
    expect(result.summary).toEqual({ accepted: 2, duplicate: 0, invalid: 0 });
    expect(result.crossCategoryDuplicateCount).toBe(1);
  });
});

function validQuestionPackFixture(): QuestionPackV1 {
  return {
    format: "mind-olympiad-question-pack",
    schemaVersion: 1,
    subcategoryIds: ["sci-physics"],
    questions: [personalUnicodeExample],
  };
}
