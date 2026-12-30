import esportsPack from "@/data/question-packs/native/esports-video-games.v1.json";
import boardCardPack from "@/data/question-packs/native/board-card-games.v1.json";
import olympicsPack from "@/data/question-packs/native/olympics.v1.json";
import globalSportsPack from "@/data/question-packs/native/global-sports.v1.json";
import foodPack from "@/data/question-packs/native/food-traditions.v1.json";
import filmPack from "@/data/question-packs/native/film-theater.v1.json";
import musicPack from "@/data/question-packs/native/music.v1.json";
import visualPack from "@/data/question-packs/native/visual-arts.v1.json";
import rhetoricPack from "@/data/question-packs/native/rhetoric-writing.v1.json";
import mythologyPack from "@/data/question-packs/native/mythology.v1.json";
import literaturePack from "@/data/question-packs/native/world-literature.v1.json";
import englishPack from "@/data/question-packs/native/english-usage.v1.json";
import spacePack from "@/data/question-packs/native/space-emerging-tech.v1.json";
import engineeringPack from "@/data/question-packs/native/engineering.v1.json";
import internetPack from "@/data/question-packs/native/internet-cybersecurity.v1.json";
import computingPack from "@/data/question-packs/native/computing.v1.json";
import problemPack from "@/data/question-packs/native/problem-solving.v1.json";
import statisticsPack from "@/data/question-packs/native/statistics-probability.v1.json";
import geometryMathPack from "@/data/question-packs/native/geometry.v1.json";
import arithmeticPack from "@/data/question-packs/native/arithmetic-algebra.v1.json";
import popPack from "@/data/question-packs/native/pop-culture-media.v1.json";
import artsLitPack from "@/data/question-packs/native/arts-literature.v1.json";
import geographyPack from "@/data/question-packs/native/geography-places.v1.json";
import triviaPack from "@/data/question-packs/native/world-trivia.v1.json";
import psychologyPack from "@/data/question-packs/native/psychology-culture.v1.json";
import sociologyPack from "@/data/question-packs/native/sociology-anthropology.v1.json";
import ethicsPack from "@/data/question-packs/native/ethics-political-philosophy.v1.json";
import logicPack from "@/data/question-packs/native/logic-critical-thinking.v1.json";
import { describe, expect, it } from "vitest";
import nativePack from "@/data/question-packs/native/general-science-pilot.v1.json";
import biologyPack from "@/data/question-packs/native/biology-pilot.v1.json";
import ancientPack from "@/data/question-packs/native/ancient-prehistory-pilot.v1.json";
import chemistryPack from "@/data/question-packs/native/chemistry.v1.json";
import physicsPack from "@/data/question-packs/native/physics.v1.json";
import medievalPack from "@/data/question-packs/native/medieval-early-modern.v1.json";
import modernPack from "@/data/question-packs/native/modern-world.v1.json";
import philippineAsianPack from "@/data/question-packs/native/philippine-asian-history.v1.json";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { requestNativeBank } from "./native-loader";
import { validateNativeQuestionPack, validateQuestionCollection } from "@/lib/questions";
import { selectGameQuestions } from "@/lib/game";

describe("native question corpus", () => {
  it("shares the same pending and validated native bank across consumers", async () => {
    const first = requestNativeBank();
    expect(requestNativeBank()).toBe(first);
    expect(await first).toBe(loadNativeQuestionBank());
    expect(requestNativeBank()).toBe(first);
  });

  it("reuses only the default corpus and checks supplied packs on every call", () => {
    expect(loadNativeQuestionBank()).toBe(loadNativeQuestionBank());
    const pack = structuredClone(nativePack);
    expect(loadNativeQuestionBank([pack]).questions).toHaveLength(150);
    pack.questions[0].prompt = "";
    expect(loadNativeQuestionBank([pack]).questions).toHaveLength(0);
  });

  it.each([["sci-general", nativePack], ["sci-biology", biologyPack], ["sci-chemistry", chemistryPack], ["sci-physics", physicsPack], ["hist-ancient", ancientPack], ["hist-medieval", medievalPack], ["hist-modern", modernPack], ["hist-ph-asian", philippineAsianPack], ["phi-logic", logicPack], ["phi-ethics", ethicsPack], ["phi-socio", sociologyPack], ["phi-psych", psychologyPack], ["gk-trivia", triviaPack], ["gk-geo", geographyPack], ["gk-arts-lit", artsLitPack], ["gk-pop", popPack], ["math-arith", arithmeticPack], ["math-geo", geometryMathPack], ["math-stats", statisticsPack], ["math-problem", problemPack], ["tech-computing", computingPack], ["tech-internet", internetPack], ["tech-engineering", engineeringPack], ["tech-space", spacePack], ["lang-english", englishPack], ["lang-worldlit", literaturePack], ["lang-myth", mythologyPack], ["lang-rhetoric", rhetoricPack], ["art-visual", visualPack], ["art-music", musicPack], ["art-film", filmPack], ["art-food", foodPack], ["sport-global", globalSportsPack], ["sport-olympics", olympicsPack], ["sport-board", boardCardPack], ["sport-esports", esportsPack]] as const)("contains 150 valid, unique %s records balanced 50 per difficulty", (bankId, pack) => {
    const validation = validateNativeQuestionPack(pack);
    expect(validation.validPackEnvelope).toBe(true);
    expect(validation.issues).toEqual([]);
    expect(validation.questions).toHaveLength(150);
    expect(validateQuestionCollection(validation.questions, "native").validQuestions).toHaveLength(150);
    expect(new Set(validation.questions.map(({ id }) => id)).size).toBe(150);
    expect(new Set(validation.questions.map(({ prompt }) => prompt.normalize("NFC").toLocaleLowerCase("en-US").trim().replace(/\s+/gu, " "))).size).toBe(150);
    expect(validation.questions.every(({ id, subcategoryId, origin }) => id.startsWith("native:") && subcategoryId === bankId && origin === "native")).toBe(true);
    expect(validation.questions.every(({ choices, correctChoiceIndex, canonicalAnswer, acceptedAliases, provenance }) =>
      choices.length === 4 && new Set(choices.map((choice) => choice.toLocaleLowerCase("en-US").trim())).size === 4 &&
      choices[correctChoiceIndex] === canonicalAnswer && (acceptedAliases?.length ?? 0) > 0 && provenance.factualReview.status === "editorially-reviewed" &&
      provenance.generation.method === "other" && provenance.generation.source === (bankId === "gk-pop" ? "OpenAI ChatGPT original authoring" : "OpenAI Codex original authoring"),
    )).toBe(true);
    expect(Object.fromEntries(["easy", "medium", "hard"].map((difficulty) => [difficulty, validation.questions.filter((q) => q.difficulty === difficulty).length]))).toEqual({ easy: 50, medium: 50, hard: 50 });
  });

  it("loads valid data and exposes only banks with the engine's required coverage", () => {
    const bank = loadNativeQuestionBank();
    expect(bank.issues).toEqual([]);
    expect(bank.questions).toHaveLength(5400);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("sci-"))).toHaveLength(600);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("hist-"))).toHaveLength(600);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("phi-"))).toHaveLength(600);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("gk-"))).toHaveLength(600);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("math-"))).toHaveLength(600);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("tech-"))).toHaveLength(600);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("lang-"))).toHaveLength(600);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("art-"))).toHaveLength(600);
    expect(bank.questions.filter((question) => question.subcategoryId.startsWith("sport-"))).toHaveLength(600);
    expect(bank.playableBankIds).toEqual(["sci-general", "sci-biology", "sci-chemistry", "sci-physics", "hist-ancient", "hist-medieval", "hist-modern", "hist-ph-asian", "phi-logic", "phi-ethics", "phi-socio", "phi-psych", "gk-trivia", "gk-geo", "gk-arts-lit", "gk-pop", "math-arith", "math-geo", "math-stats", "math-problem", "tech-computing", "tech-internet", "tech-engineering", "tech-space", "lang-english", "lang-worldlit", "lang-myth", "lang-rhetoric", "art-visual", "art-music", "art-film", "art-food", "sport-global", "sport-olympics", "sport-board", "sport-esports"]);
    expect(bank.coverage.native.countsByDifficulty).toEqual({ easy: 1800, medium: 1800, hard: 1800 });
    expect(new Set(bank.questions.map((question) => question.id)).size).toBe(5400);
    expect(new Set(bank.questions.map((question) => question.prompt.normalize("NFC").toLowerCase().trim().replace(/\s+/gu, " "))).size).toBe(5400);
    expect(bank.coverage.native.deficientNativeTargetBuckets).toHaveLength(0);
    expect(bank.coverage.native.deficientNativeTargetBuckets.some((bucket) => ["sci-general", "sci-biology", "sci-chemistry", "sci-physics", "hist-ancient", "hist-medieval", "hist-modern", "hist-ph-asian", "phi-logic", "phi-ethics", "phi-socio", "phi-psych", "gk-trivia", "gk-geo", "gk-arts-lit", "gk-pop", "math-arith", "math-geo", "math-stats", "math-problem", "tech-computing", "tech-internet", "tech-engineering", "tech-space", "lang-english", "lang-worldlit", "lang-myth", "lang-rhetoric", "art-visual", "art-music", "art-film", "art-food", "sport-global", "sport-olympics", "sport-board", "sport-esports"].includes(bucket.subcategoryId))).toBe(false);
    for (const pack of [nativePack, biologyPack, ancientPack, chemistryPack, physicsPack, medievalPack, modernPack, philippineAsianPack, logicPack, ethicsPack, sociologyPack, psychologyPack, triviaPack, geographyPack, artsLitPack, popPack, arithmeticPack, geometryMathPack, statisticsPack, problemPack, computingPack, internetPack, engineeringPack, spacePack, englishPack, literaturePack, mythologyPack, rhetoricPack, visualPack, musicPack, filmPack, foodPack, globalSportsPack, olympicsPack, boardCardPack, esportsPack]) {
      const validated = validateNativeQuestionPack(pack);
      expect(validated.issues).toEqual([]);
      const perDifficulty = 50;
      expect(validated.questions).toHaveLength(perDifficulty * 3);
      expect(bank.coverage.native.countsBySubcategory[pack.subcategoryIds[0]]).toEqual({ easy: perDifficulty, medium: perDifficulty, hard: perDifficulty });
      expect(validated.questions.every((question) => question.origin === "native" && question.id.startsWith("native:") && question.choices[question.correctChoiceIndex] === question.canonicalAnswer && question.provenance.factualReview.status === "editorially-reviewed" && question.provenance.authorship.attribution === (pack === popPack ? "OpenAI ChatGPT" : "OpenAI Codex") && question.explanation?.includes("https://"))).toBe(true);
    }
  });

  it.each([
    ["sci-tournament", ["sci-general", "sci-biology", "sci-chemistry", "sci-physics"]],
    ["hist-tournament", ["hist-ancient", "hist-medieval", "hist-modern", "hist-ph-asian"]],
    ["phi-tournament", ["phi-logic", "phi-ethics", "phi-socio", "phi-psych"]],
    ["gk-tournament", ["gk-trivia", "gk-geo", "gk-arts-lit", "gk-pop"]],
    ["math-tournament", ["math-arith", "math-geo", "math-stats", "math-problem"]],
    ["tech-tournament", ["tech-computing", "tech-internet", "tech-engineering", "tech-space"]],
    ["lang-tournament", ["lang-english", "lang-worldlit", "lang-myth", "lang-rhetoric"]],
    ["art-tournament", ["art-visual", "art-music", "art-film", "art-food"]],
    ["sport-tournament", ["sport-global", "sport-olympics", "sport-board", "sport-esports"]],
  ] as const)("can select an entire %s from any of its four sibling banks", (tournament, siblings) => {
    const bank = loadNativeQuestionBank();
    for (const ordinary of siblings) {
      const history = bank.questions.filter((q) => q.subcategoryId !== ordinary).map((q) => ({ questionId: q.id, encounterCount: 1, lastEncounterAt: "2026-12-27T01:00:00.000Z" }));
      const result = selectGameQuestions(bank.questions, tournament, "standard", [], history, () => 0.5);
      expect(result.ok).toBe(true);
      if (!result.ok) throw new Error(result.error);
      expect(result.buckets.map((bucket) => bucket.available)).toEqual([200, 200, 200]);
      expect(result.questions).toHaveLength(30);
      expect(result.questions.every(({ question }) => question.subcategoryId === ordinary && question.origin === "native")).toBe(true);
    }
  });

  it("rejects cross-pack ID collisions without dropping cross-category prompt diagnostics", () => {
    const colliding = { ...biologyPack, questions: [{ ...biologyPack.questions[0], id: nativePack.questions[0].id }] };
    expect(loadNativeQuestionBank([nativePack, colliding]).questions).toHaveLength(0);
    const repeatedPrompt = { ...biologyPack, questions: [{ ...biologyPack.questions[0], prompt: nativePack.questions[0].prompt }] };
    const bank = loadNativeQuestionBank([nativePack, repeatedPrompt]);
    expect(bank.questions).toHaveLength(151);
    expect(bank.issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "CROSS_CATEGORY_PROMPT" })]));
  });

  it("fails safely for malformed envelopes, categories, and records", () => {
    expect(validateNativeQuestionPack(null)).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, schemaVersion: 2 })).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, subcategoryIds: ["sci-tournament"] })).toMatchObject({ validPackEnvelope: false, questions: [] });
    expect(validateNativeQuestionPack({ ...nativePack, questions: [{ ...nativePack.questions[0], subcategoryId: "sci-biology" }] })).toMatchObject({ validPackEnvelope: true, questions: [] });
  });
});
