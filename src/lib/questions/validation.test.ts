import { describe, expect, it } from "vitest";
import { duplicateIdExamples, duplicatePromptExamples, makeSyntheticQuestion, malformedQuestionExamples, nativeExamples, personalUnicodeExample } from "./fixtures/synthetic";
import { normalizedPromptFingerprint, validateQuestionCollection, validateQuestionRecord } from "./validation";

describe("question record validation", () => {
  it("accepts native and personal records with separate provenance and review status", () => {
    expect(validateQuestionRecord(nativeExamples[0], "native").valid).toBe(true);
    const imported = validateQuestionRecord(personalUnicodeExample, "personal");
    expect(imported.valid).toBe(true);
    if (imported.valid) {
      expect(imported.question.provenance.authorship.kind).toBe("ai");
      expect(imported.question.provenance.factualReview.status).toBe("unreviewed");
    }
  });

  it("rejects malformed required fields, category references, choices, answers, and provenance", () => {
    for (const record of malformedQuestionExamples) {
      expect(validateQuestionRecord(record).valid).toBe(false);
    }
    expect(validateQuestionRecord(null).valid).toBe(false);
    expect(validateQuestionRecord({ ...nativeExamples[0], id: "personal:wrong-origin" }, "native").valid).toBe(false);
    expect(validateQuestionRecord({ ...nativeExamples[0], prompt: "tiny" }).valid).toBe(false);
    expect(validateQuestionRecord({ ...nativeExamples[0], choices: ["same", "same", "C", "D"] }).valid).toBe(false);
    expect(validateQuestionRecord({ ...personalUnicodeExample, acceptedAliases: ["v^2", " V^2 "] }).valid).toBe(false);
    expect(validateQuestionRecord({ ...nativeExamples[0], extra: true }).valid).toBe(false);
  });

  it("normalizes prompt whitespace and case while preserving Unicode and math symbols", () => {
    expect(normalizedPromptFingerprint("  WHAT   is x²? ")).toBe("what is x²?");
    expect(normalizedPromptFingerprint("x²")).not.toBe(normalizedPromptFingerprint("x^2"));
    const result = validateQuestionRecord(personalUnicodeExample, "personal");
    expect(result.valid && result.question.choices[0]).toBe("v²");
  });

  it("enforces prompt, choice, alias, explanation, and canonical timestamp limits", () => {
    expect(validateQuestionRecord({ ...nativeExamples[0], prompt: "Q".repeat(501) }).valid).toBe(false);
    expect(validateQuestionRecord({ ...nativeExamples[0], choices: ["A".repeat(201), "B", "C", "D"] }).valid).toBe(false);
    expect(validateQuestionRecord({ ...personalUnicodeExample, acceptedAliases: Array(7).fill("alias") }).valid).toBe(false);
    expect(validateQuestionRecord({ ...nativeExamples[0], explanation: "E".repeat(501) }).valid).toBe(false);
    expect(validateQuestionRecord({ ...nativeExamples[0], createdAt: "2026-12-26" }).valid).toBe(false);
  });

  it("rejects repeated IDs and same-bank prompt duplicates, while reporting cross-bank matches", () => {
    const sameId = [
      ...duplicateIdExamples,
    ];
    expect(validateQuestionCollection(sameId, "native").issues.some(({ code }) => code === "DUPLICATE_ID")).toBe(true);

    const sameBankResult = validateQuestionCollection(duplicatePromptExamples, "native");
    expect(sameBankResult.validQuestions).toHaveLength(0);
    expect(sameBankResult.duplicateCount).toBeGreaterThan(0);

    const crossBank = [
      makeSyntheticQuestion("native", "cross-one", "sci-general", "easy", { prompt: "What is the capital of France?" }),
      makeSyntheticQuestion("native", "cross-two", "gk-trivia", "medium", { prompt: " what is the capital of france? " }),
    ];
    const crossBankResult = validateQuestionCollection(crossBank, "native");
    expect(crossBankResult.validQuestions).toHaveLength(2);
    expect(crossBankResult.crossCategoryDuplicates).toHaveLength(1);
    expect(crossBankResult.issues.some(({ code }) => code === "CROSS_CATEGORY_PROMPT")).toBe(true);
  });
});
