import { describe, expect, it } from "vitest";
import nativePack from "@/data/question-packs/native/general-science-pilot.v1.json";
import biologyPack from "@/data/question-packs/native/biology-pilot.v1.json";
import ancientPack from "@/data/question-packs/native/ancient-prehistory-pilot.v1.json";
import { loadNativeQuestionBank, validateNativeQuestionPack, validateQuestionCollection } from "@/lib/questions";

describe("native pilot corpus", () => {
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
    expect(bank.questions).toHaveLength(108);
    expect(bank.playableBankIds).toEqual(["sci-general", "sci-biology", "hist-ancient"]);
    expect(new Set(bank.questions.map((question) => question.id)).size).toBe(108);
    expect(new Set(bank.questions.map((question) => question.prompt.normalize("NFC").toLowerCase().trim().replace(/\s+/gu, " "))).size).toBe(108);
    for (const pack of [nativePack, biologyPack, ancientPack]) {
      const validated = validateNativeQuestionPack(pack);
      expect(validated.issues).toEqual([]);
      expect(validated.questions).toHaveLength(36);
      expect(bank.coverage.native.countsBySubcategory[pack.subcategoryIds[0]]).toEqual({ easy: 12, medium: 12, hard: 12 });
      expect(validated.questions.every((question) => question.origin === "native" && question.id.startsWith("native:") && question.choices[question.correctChoiceIndex] === question.canonicalAnswer && question.provenance.factualReview.status === "editorially-reviewed" && question.provenance.authorship.attribution === "OpenAI Codex" && question.explanation?.includes("https://"))).toBe(true);
    }
  });

  it("rejects cross-pack ID collisions without dropping cross-category prompt diagnostics", () => {
    const colliding = { ...biologyPack, questions: [{ ...biologyPack.questions[0], id: nativePack.questions[0].id }] };
    expect(loadNativeQuestionBank([nativePack, colliding]).questions).toHaveLength(0);
    const repeatedPrompt = { ...biologyPack, questions: [{ ...biologyPack.questions[0], prompt: nativePack.questions[0].prompt }] };
    const bank = loadNativeQuestionBank([nativePack, repeatedPrompt]);
    expect(bank.questions).toHaveLength(37);
    expect(bank.issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "CROSS_CATEGORY_PROMPT" })]));
  });

  it("fails safely for malformed envelopes, categories, and records", () => {
    expect(validateNativeQuestionPack(null)).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, schemaVersion: 2 })).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, subcategoryIds: ["sci-tournament"] })).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, questions: [{ ...nativePack.questions[0], subcategoryId: "sci-biology" }] })).toMatchObject({ validPackEnvelope: true, questions: [] });
  });
});
