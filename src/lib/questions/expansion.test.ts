import { describe, expect, it } from "vitest";
import { getOrdinaryQuestionBanks } from "@/lib/catalog";
import { generationPrompt, expansionHref, personalQuestionPack } from "./expansion";
import { makeSyntheticQuestion } from "./fixtures/synthetic";
import { loadNativeQuestionBank } from "./native-bank";
import { validateQuestionPack } from "./pack";

describe("guided expansion and personal packs", () => {
  it("generates a repository-contract prompt for every ordinary bank only", () => {
    for (const bank of getOrdinaryQuestionBanks()) {
      const prompt = generationPrompt(bank.id, "hard", 12);
      expect(prompt).toMatch(/^Mind Olympiad is a single-player trivia game/);
      expect(prompt).toContain(`subcategoryIds: ["${bank.id}"]`);
      expect(prompt).toContain("exactly 12 English-language");
      expect(prompt).toContain('difficulty: "hard"');
      expect(prompt).toContain('"status": "unreviewed"');
      expect(prompt).toContain("Do not display questions, choices, answers or explanations");
      expect(prompt).toContain('schemaVersion: 1');
      expect(prompt).not.toContain(loadNativeQuestionBank().questions[0].prompt);
    }
    expect(() => generationPrompt("grand-all", "easy", 12)).toThrow();
    expect(() => generationPrompt("sci-general", "easy", 0)).toThrow();
    expect(() => generationPrompt("sci-general", "easy", 101)).toThrow();
    expect(expansionHref(["sci-general", "grand-all", "sci-biology", "sci-general"])).toBe("/expand?bank=sci-general&bank=sci-biology");
  });

  it("round trips personal records with provenance and separates duplicate, invalid and cross-bank counts", () => {
    const native = loadNativeQuestionBank().questions;
    const accepted = makeSyntheticQuestion("personal", "new", "sci-general", "easy");
    const cross = makeSyntheticQuestion("personal", "cross", "sci-biology", "easy", { prompt: native[0].prompt });
    const duplicate = makeSyntheticQuestion("personal", "dupe", native[0].subcategoryId, "hard", { prompt: `  ${native[0].prompt.toUpperCase()}  ` });
    const invalid = { ...accepted, id: "personal:invalid", provenance: { ...accepted.provenance, authorship: { kind: { toString: 0 } } } };
    const input = { ...personalQuestionPack([accepted, cross, duplicate]), questions: [accepted, cross, duplicate, invalid] };
    const result = validateQuestionPack(input, native);
    expect(result.summary).toEqual({ accepted: 2, duplicate: 1, invalid: 1 });
    expect(result.crossCategoryDuplicateCount).toBe(1);
    const exported = personalQuestionPack(result.acceptedQuestions);
    expect(validateQuestionPack(JSON.parse(JSON.stringify(exported)), native).acceptedQuestions).toEqual([accepted, cross]);
    expect(validateQuestionPack(exported, native, result.acceptedQuestions).summary).toEqual({ accepted: 0, duplicate: 2, invalid: 0 });
    expect(JSON.stringify(result.summary)).not.toContain(accepted.prompt);
  });

  it("does not double count a record with an undeclared bank and duplicate ID", () => {
    const one = makeSyntheticQuestion("personal", "same-id", "sci-general", "easy");
    const two = makeSyntheticQuestion("personal", "same-id", "sci-biology", "easy");
    const result = validateQuestionPack({ ...personalQuestionPack([one]), questions: [one, two] });
    expect(result.summary).toEqual({ accepted: 0, duplicate: 1, invalid: 1 });
  });
});
