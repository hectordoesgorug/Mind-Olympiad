import { describe, expect, it } from "vitest";
import { categoryRegistry, getSubjectTournamentBanks, getCategoryById } from "@/lib/catalog";
import { makeCoverageFixture, makeSyntheticQuestion } from "@/lib/questions/fixtures/synthetic";
import { normalizedPromptFingerprint } from "@/lib/questions/validation";
import { advanceSession, gameModeDefinitions, processTimeout, resolveGameSetup, selectGameQuestions, startSession, submitAnswer, type GameMode, type QuestionEncounter } from "@/lib/game";

const pool = makeCoverageFixture("native", 12);
const random = () => 0.35;
const at = "2026-12-27T00:00:00.000Z";
const modes = Object.keys(gameModeDefinitions) as GameMode[];
const difficulties = ["easy", "medium", "hard"] as const;
const customs = ["sci-general", "hist-ancient", "math-arith", "tech-computing"];

function select(categoryId: string, mode: GameMode = "standard", ids: readonly string[] = [], history: readonly QuestionEncounter[] = []) {
  const result = selectGameQuestions(pool, categoryId, mode, ids, history, random);
  if (!result.ok) throw new Error(result.error);
  expect(new Set(result.questions.map(({ question }) => question.id)).size).toBe(30);
  expect(new Set(result.questions.map(({ question }) => normalizedPromptFingerprint(question.prompt))).size).toBe(30);
  return result;
}

describe("tournament allocation", () => {
  it.each(categoryRegistry.filter((category) => category.type === "subject-tournament").map((category) => category.id))("selects only sibling banks for %s", (id) => {
    const result = select(id);
    const eligible = getSubjectTournamentBanks(id).map((bank) => bank.id);
    expect(result.questions.every(({ question }) => eligible.includes(question.subcategoryId))).toBe(true);
    for (const difficulty of difficulties) expect(result.questions.filter(({ question }) => question.difficulty === difficulty)).toHaveLength(10);
    const session = startSession("subject", id, "standard", result.questions, [], at);
    expect(session).toMatchObject({ ok: true, value: { maximumPossiblePoints: 600, categoryId: id } });
  });

  it("All Categories uses all 36 banks as eligible sources and includes personal questions with encounter priority", () => {
    expect(resolveGameSetup("grand-all", "standard")?.buckets[0].bankIds).toHaveLength(36);
    const personal = makeSyntheticQuestion("personal", "fresh", "sci-general", "easy");
    const history = pool.map((q) => ({ questionId: q.id, encounterCount: 1, lastEncounterAt: at }));
    const selected = selectGameQuestions([...pool, personal], "grand-all", "standard", [], history, random);
    expect(selected.ok && selected.questions.some(({ question }) => question.id === personal.id)).toBe(true);
    expect(selectGameQuestions([], "grand-all", "standard")).toMatchObject({ ok: false, error: "INSUFFICIENT_COVERAGE" });
  });

  it.each(modes)("Science vs Humanities uses exact 5/5 buckets under %s", (mode) => {
    const result = select("grand-svsh", mode);
    const science = ["science", "mathematics", "technology"];
    const humanities = ["history", "philosophy-society", "language-literature", "arts-culture"];
    for (const difficulty of difficulties) {
      const mains = result.questions.filter(({ question }) => question.difficulty === difficulty).map(({ question }) => getCategoryById(question.subcategoryId)?.parentId);
      expect(mains.filter((main) => science.includes(main ?? ""))).toHaveLength(5);
      expect(mains.filter((main) => humanities.includes(main ?? ""))).toHaveLength(5);
    }
    expect(startSession("svsh", "grand-svsh", mode, result.questions, [], at).ok).toBe(true);
  });

  it("reports missing group difficulty and rejects unrelated banks during session creation", () => {
    const scienceOnly = pool.filter((q) => q.subcategoryId.startsWith("sci-"));
    const result = selectGameQuestions(scienceOnly, "grand-svsh", "standard");
    expect(result).toMatchObject({ ok: false, error: "INSUFFICIENT_COVERAGE", buckets: expect.arrayContaining([expect.objectContaining({ group: "Humanities", difficulty: "easy", available: 0 })]) });
    expect(startSession("invalid", "hist-tournament", "standard", select("sci-tournament").questions, [], at).ok).toBe(false);
  });

  it("Lightning forces Time Crunch and keeps absolute 7/10/13-second deadlines", () => {
    const result = select("grand-lightning", "no-choice");
    expect(result.mode).toBe("time-crunch");
    const started = startSession("lightning", "grand-lightning", "no-choice", result.questions, [], at);
    if (!started.ok) throw new Error(started.error);
    let session = started.value;
    expect(session).toMatchObject({ requestedMode: "no-choice", mode: "time-crunch", maximumPossiblePoints: 600 });
    let history: readonly QuestionEncounter[] = [];
    for (let index = 0; index < 30; index++) {
      const question = session.questions[index].question;
      expect(Date.parse(session.currentDeadlineAt!) - Date.parse(session.updatedAt)).toBe({ easy: 7000, medium: 10000, hard: 13000 }[question.difficulty]);
      const timeout = processTimeout(session, history, session.currentDeadlineAt!);
      if (!timeout.ok) throw new Error(timeout.error);
      history = timeout.value.history;
      const next = advanceSession(timeout.value.session, timeout.value.session.updatedAt);
      if (!next.ok) throw new Error(next.error);
      session = next.value;
    }
    expect(session.phase).toBe("results");
    expect(session.earnedPoints).toBe(0);
  });

  it.each(modes)("Expert Mix selects 30 hard questions for 900 points under %s", (mode) => {
    const result = select("grand-expert", mode);
    expect(result.questions.every(({ question }) => question.difficulty === "hard")).toBe(true);
    const started = startSession("expert", "grand-expert", mode, result.questions, [], at);
    if (!started.ok) throw new Error(started.error);
    expect(started.value.maximumPossiblePoints).toBe(900);
    expect(started.value.currentDeadlineAt).toBe(mode === "time-crunch" ? "2026-12-27T00:00:20.000Z" : null);
    expect(JSON.parse(JSON.stringify(started.value))).toEqual(started.value);
  });

  it.each([2, 3, 4])("Custom Mix respects %i distinct selected banks", (count) => {
    const ids = customs.slice(0, count);
    const selected = select("grand-custom", "one-piece", ids);
    expect(selected.questions.every(({ question }) => ids.includes(question.subcategoryId))).toBe(true);
    const started = startSession("custom", "grand-custom", "one-piece", selected.questions, [], at, ids);
    expect(started).toMatchObject({ ok: true, value: { customBankIds: ids, maximumPossiblePoints: 600 } });
  });

  it("rejects invalid Custom Mix, insufficient distinct coverage and malformed mode", () => {
    for (const ids of [[], [customs[0]], [customs[0], customs[0]], [customs[0], "grand-all"], [...customs, "sci-biology"]]) expect(selectGameQuestions(pool, "grand-custom", "standard", ids).ok).toBe(false);
    expect(selectGameQuestions(pool.filter((q) => q.difficulty !== "hard"), "grand-custom", "standard", customs).ok).toBe(false);
    expect(selectGameQuestions(pool.filter((q) => q.subcategoryId === "sci-general"), "grand-expert", "standard").ok).toBe(false);
    expect(selectGameQuestions(pool, "grand-all", "invalid" as GameMode).ok).toBe(false);
  });

  it("selects alternative prompts across quotas and rejects when no distinct allocation exists", () => {
    const original = pool.filter((q) => q.subcategoryId === "sci-general").slice(0, 36);
    const fixed = original.map((q, i) => i === 12 ? { ...q, prompt: original[0].prompt } : q);
    // Medium has ten candidates, including a prompt that the earlier Easy quota initially takes.
    const solvable = fixed.filter((_, i) => i < 12 || i % 12 < 10);
    const before = JSON.stringify(fixed);
    const keepOrder = () => 0.999;
    const result = selectGameQuestions(solvable, "grand-all", "standard", [], [], keepOrder);
    if (!result.ok) throw new Error(result.error);
    expect(new Set(result.questions.map(({ question }) => normalizedPromptFingerprint(question.prompt))).size).toBe(30);
    expect(result.questions.some(({ question }) => question.id === original[12].id)).toBe(true);
    expect(result.questions.some(({ question }) => question.id === original[0].id)).toBe(false);
    expect(JSON.stringify(fixed)).toBe(before);
    const constrained = fixed.filter((_, i) => i % 12 < 10);
    expect(selectGameQuestions(constrained, "grand-all", "standard", [], [], keepOrder)).toMatchObject({ ok: false, error: "INSUFFICIENT_COVERAGE" });
  });

  it("rejects random failures even during answer permutation", () => {
    const exact = pool.filter((q) => q.subcategoryId === "sci-general").filter((_, i) => i % 12 < 10);
    let calls = 0;
    expect(selectGameQuestions(exact, "sci-general", "standard", [], [], () => ++calls <= 27 ? 0.5 : NaN)).toMatchObject({ ok: false, error: "INVALID_RANDOM_SOURCE" });
    expect(selectGameQuestions(exact, "sci-general", "standard", [], [], () => { throw new Error("random"); })).toMatchObject({ ok: false, error: "INVALID_RANDOM_SOURCE" });
  });

  it("shares ordinary encounter history with tournaments and counts repeats from the true bank", () => {
    const ordinary = select("sci-general");
    const prior = ordinary.questions.map(({ question }) => ({ questionId: question.id, encounterCount: 1, lastEncounterAt: at }));
    const narrow = pool.filter((q) => q.subcategoryId === "sci-general");
    const selected = selectGameQuestions(narrow, "sci-tournament", "standard", [], prior, random);
    if (!selected.ok) throw new Error(selected.error);
    const started = startSession("repeat", "sci-tournament", "standard", selected.questions, prior, at);
    if (!started.ok) throw new Error(started.error);
    let session = started.value;
    let history: readonly QuestionEncounter[] = prior;
    for (let i = 0; i < 10; i++) {
      const q = session.questions[i];
      const answered = submitAnswer(session, history, q.question.id, i, { kind: "choice", displayedChoiceIndex: q.choiceOrder!.indexOf(q.question.correctChoiceIndex) }, at);
      if (!answered.ok) throw new Error(answered.error);
      history = answered.value.history;
      session = answered.value.session;
      if (i < 9) { const next = advanceSession(session, at); if (!next.ok) throw new Error(next.error); session = next.value; }
    }
    expect(session.repeatTracking).toMatchObject({ repeatCount: 8, responsibleSubcategoryIds: ["sci-general"], suggestionStatus: "available" });
    expect(session.earnedPoints).toBe(100);
  });
});
