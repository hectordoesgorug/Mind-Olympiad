import { describe, expect, it } from "vitest";
import nativePack from "@/data/question-packs/native/general-science-pilot.v1.json";
import { loadNativeQuestionBank, validateNativeQuestionPack, validateQuestionCollection } from "@/lib/questions";

describe("native General Science pilot", () => {
  it("contains exactly 36 valid, uniquely identified General Science records balanced 12 per difficulty", () => {
    const validation = validateNativeQuestionPack(nativePack);
    expect(validation.validPackEnvelope).toBe(true);
    expect(validation.issues).toEqual([]);
    expect(validation.questions).toHaveLength(36);
    expect(validateQuestionCollection(validation.questions, "native").validQuestions).toHaveLength(36);
    expect(new Set(validation.questions.map(({ id }) => id)).size).toBe(36);
    expect(new Set(validation.questions.map(({ prompt }) => prompt.normalize("NFC").toLocaleLowerCase("en-US").trim().replace(/\s+/gu, " "))).size).toBe(36);
    expect(validation.questions.every(({ id, subcategoryId, origin }) => id.startsWith("native:") && subcategoryId === "sci-general" && origin === "native")).toBe(true);
    expect(validation.questions.every(({ choices, correctChoiceIndex, canonicalAnswer, acceptedAliases, provenance }) =>
      choices.length === 4 && new Set(choices.map((choice) => choice.toLocaleLowerCase("en-US").trim())).size === 4 &&
      choices[correctChoiceIndex] === canonicalAnswer && (acceptedAliases?.length ?? 0) > 0 && provenance.factualReview.status === "editorially-reviewed" &&
      provenance.generation.method === "other" && provenance.generation.source === "OpenAI Codex original authoring",
    )).toBe(true);
    expect(Object.fromEntries(["easy", "medium", "hard"].map((difficulty) => [difficulty, validation.questions.filter((q) => q.difficulty === difficulty).length]))).toEqual({ easy: 12, medium: 12, hard: 12 });
  });

  it("loads valid data and exposes only banks with the engine's required coverage", () => {
    const bank = loadNativeQuestionBank();
    expect(bank.issues).toEqual([]);
    expect(bank.questions).toHaveLength(36);
    expect(bank.playableBankIds).toEqual(["sci-general"]);
    expect(bank.coverage.native.countsBySubcategory["sci-general"]).toEqual({ easy: 12, medium: 12, hard: 12 });
  });

  it("fails safely for malformed envelopes, categories, and records", () => {
    expect(validateNativeQuestionPack(null)).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, schemaVersion: 2 })).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, subcategoryIds: ["sci-tournament"] })).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, questions: [{ ...nativePack.questions[0], subcategoryId: "sci-biology" }] })).toMatchObject({ validPackEnvelope: true, questions: [] });
  });
});
