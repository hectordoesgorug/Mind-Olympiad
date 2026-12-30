import { describe, expect, it } from "vitest";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { makeCoverageFixture, makeSyntheticQuestion } from "@/lib/questions/fixtures/synthetic";
import { advanceSession, classifyResult, evaluateAnswer, gameModeDefinitions, getQuestionPresentation, maximumScore, normalizeTypedAnswer, processTimeout, selectOrdinaryQuestions, setExpansionSuggestion, startSession, submitAnswer } from "@/lib/game";
import type { QuestionEncounter, SessionQuestion } from "@/lib/game";

const at = "2026-12-27T00:00:00.000Z";
const coverage = makeCoverageFixture("native", 10);
const fixedRandom = () => 0.31;

describe("ordinary selection", () => {
  describe.each(["sci-general", "sci-biology", "sci-chemistry", "sci-physics", "hist-ancient", "hist-medieval", "hist-modern", "hist-ph-asian", "phi-logic", "phi-ethics", "phi-socio", "phi-psych", "gk-trivia", "gk-geo", "gk-arts-lit", "gk-pop", "math-arith", "math-geo", "math-stats", "math-problem", "tech-computing", "tech-internet", "tech-engineering", "tech-space", "lang-english", "lang-worldlit", "lang-myth", "lang-rhetoric", "art-visual", "art-music", "art-film", "art-food", "sport-global", "sport-olympics", "sport-board", "sport-esports"])("%s", (bankId) => {
    it.each(["standard", "time-crunch", "one-piece", "no-choice"] as const)("exhausts the bank in five complete %s games before repeating", (mode) => {
      const pool = loadNativeQuestionBank().questions;
      let history: readonly QuestionEncounter[] = [];
      for (let game = 1; game <= 6; game++) {
        const selection = selectOrdinaryQuestions(pool, bankId, mode, history, fixedRandom);
        if (!selection.ok) throw new Error(selection.error);
        expect(selection.questions).toHaveLength(30);
        for (const difficulty of ["easy", "medium", "hard"]) {
          expect(selection.questions.filter(({ question }) => question.difficulty === difficulty)).toHaveLength(10);
        }
        const started = startSession("game-" + game, bankId, mode, selection.questions, history, at);
        if (!started.ok) throw new Error(started.error);
        let session = started.value;
        for (const [index, { question, choiceOrder }] of selection.questions.entries()) {
          expect(question).toMatchObject({ origin: "native", subcategoryId: bankId });
          expect(history.some((entry) => entry.questionId === question.id)).toBe(game === 6);
          const answer = submitAnswer(session, history, question.id, index, choiceOrder
            ? { kind: "choice", displayedChoiceIndex: choiceOrder.indexOf(question.correctChoiceIndex) }
            : { kind: "typed", text: question.canonicalAnswer }, at);
          if (!answer.ok) throw new Error(answer.error);
          history = answer.value.history;
          expect(answer.value.session.repeatTracking.suggestionStatus).toBe(game === 6 && index >= 4 ? "available" : "not-available");
          const next = advanceSession(answer.value.session, at);
          if (!next.ok) throw new Error(next.error);
          session = next.value;
        }
        expect(session.status).toBe("completed");
        expect(session.repeatTracking.repeatCount).toBe(game === 6 ? 30 : 0);
        expect(new Set(history.map((entry) => entry.questionId)).size).toBe(Math.min(game * 30, 150));
      }
    });
  });

  it("selects 10 of each difficulty, preserves progressive order, and snapshots shuffled choices", () => {
    const result = selectOrdinaryQuestions(coverage, "sci-general", "standard", [], fixedRandom);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.questions).toHaveLength(30);
    expect(result.questions.slice(0, 10).every((item) => item.question.difficulty === "easy")).toBe(true);
    expect(result.questions.slice(10, 20).every((item) => item.question.difficulty === "medium")).toBe(true);
    expect(result.questions.slice(20).every((item) => item.question.difficulty === "hard")).toBe(true);
    expect(new Set(result.questions.map((item) => item.question.id)).size).toBe(30);
    expect(result.questions[0].choiceOrder).toHaveLength(4);
    expect(result.questions[0].choiceOrder?.indexOf(result.questions[0].question.correctChoiceIndex)).toBeGreaterThanOrEqual(0);
  });

  it("uses unseen, least seen, oldest, then randomized ties; supports personal questions", () => {
    const base = coverage.filter((item) => item.subcategoryId === "sci-general" && item.difficulty === "easy");
    const personal = makeSyntheticQuestion("personal", "new", "sci-general", "easy");
    const history: QuestionEncounter[] = base.slice(0, 2).map((q, i) => ({ questionId: q.id, encounterCount: i ? 2 : 3, lastEncounterAt: `2026-12-2${i + 1}T00:00:00.000Z` }));
    const result = selectOrdinaryQuestions([...base, personal, ...coverage.filter((x) => x.subcategoryId === "sci-general" && x.difficulty !== "easy")], "sci-general", "standard", history, fixedRandom);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.questions.slice(0, 10).some((q) => q.question.id === personal.id)).toBe(true);
    expect(result.questions.slice(0, 10).some((q) => q.question.id === base[1].id)).toBe(true);
  });

  it("rejects invalid and insufficient banks, and shuffles One Piece", () => {
    expect(selectOrdinaryQuestions(coverage, "grand-all", "standard")).toMatchObject({ ok: false, error: "INVALID_BANK" });
    expect(selectOrdinaryQuestions([], "sci-general", "standard")).toMatchObject({ ok: false, error: "INSUFFICIENT_COVERAGE", coverage: { easy: 0, medium: 0, hard: 0 } });
    const result = selectOrdinaryQuestions(coverage, "sci-general", "one-piece", [], fixedRandom);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.questions.some((q, i) => i > 0 && q.question.difficulty < result.questions[i - 1].question.difficulty)).toBe(true);
  });
});

describe("answers and scoring", () => {
  it("normalizes conservatively and preserves Unicode signs and punctuation", () => {
    expect(normalizeTypedAnswer("  CAFÉ\t  V²  ")).toBe("café v²");
    expect(normalizeTypedAnswer("−5")).not.toBe(normalizeTypedAnswer("5"));
    expect(normalizeTypedAnswer("v²")).not.toBe(normalizeTypedAnswer("v^2"));
  });

  it("grades typed answers and aliases, rejects empty input, and maps displayed choices", () => {
    const source = makeSyntheticQuestion("personal", "math", "math-arith", "easy", { canonicalAnswer: "−5", acceptedAliases: ["negative five"], correctChoiceIndex: 2 });
    const q: SessionQuestion = { question: { id: source.id, origin: source.origin, subcategoryId: source.subcategoryId, difficulty: source.difficulty, prompt: source.prompt, choices: source.choices, correctChoiceIndex: 2, canonicalAnswer: source.canonicalAnswer, acceptedAliases: source.acceptedAliases ?? [] }, choiceOrder: [1, 2, 0, 3] };
    expect(evaluateAnswer(q, { kind: "typed", text: " −5 " }, "typed")).toMatchObject({ ok: true, correct: true });
    expect(evaluateAnswer(q, { kind: "typed", text: "negative five" }, "typed")).toMatchObject({ ok: true, correct: true });
    expect(evaluateAnswer(q, { kind: "typed", text: "   " }, "typed")).toMatchObject({ ok: false, error: "EMPTY_TYPED_ANSWER" });
    expect(evaluateAnswer(q, { kind: "choice", displayedChoiceIndex: 1 }, "multiple-choice")).toMatchObject({ ok: true, correct: true });
    expect(evaluateAnswer(q, { kind: "choice", displayedChoiceIndex: 4 }, "multiple-choice")).toMatchObject({ ok: false });
  });

  it("uses weighted score, rounding, and unrounded greeting thresholds", () => {
    const fullDifficulties = [...Array.from({ length: 10 }, () => "easy" as const), ...Array.from({ length: 10 }, () => "medium" as const), ...Array.from({ length: 10 }, () => "hard" as const)];
    expect(maximumScore(fullDifficulties)).toBe(600);
    expect(classifyResult(540, 600)).toMatchObject({ masteryPercent: 90, greeting: "Olympian!" });
    expect(classifyResult(539, 600)).toMatchObject({ ok: true, greeting: "Well done!" });
    expect(classifyResult(420, 600)).toMatchObject({ ok: true, greeting: "Well done!" });
    expect(classifyResult(419, 600)).toMatchObject({ ok: true, greeting: "Good work!" });
    expect(classifyResult(300, 600)).toMatchObject({ ok: true, greeting: "Good work!" });
    expect(classifyResult(299, 600)).toMatchObject({ ok: true, greeting: "Keep going!" });
    expect(classifyResult(150, 600)).toMatchObject({ ok: true, greeting: "Keep going!" });
    expect(classifyResult(149, 600)).toMatchObject({ ok: true, greeting: "Better luck next time!" });
    expect(classifyResult(0, 0)).toMatchObject({ ok: false, error: "INVALID_MAXIMUM" });
  });
});

describe("session transitions, timing, and repeats", () => {
  function started(mode: "standard" | "time-crunch" | "no-choice" = "standard", history: readonly QuestionEncounter[] = []) {
    const selection = selectOrdinaryQuestions(coverage, "sci-general", mode, [], fixedRandom);
    if (selection.ok === false) throw new Error("selection failed");
    const result = startSession("session-1", "sci-general", mode, selection.questions, history, at);
    if (result.ok === false) throw new Error("session failed");
    return result.value;
  }

  it("keeps the question hidden from presentation, records once, advances manually, and serializes", () => {
    let session = started();
    const presented = getQuestionPresentation(session);
    expect(presented.ok).toBe(true);
    if (presented.ok) expect(presented.value).not.toHaveProperty("canonicalAnswer");
    const first = session.questions[0];
    const displayedCorrect = first.choiceOrder!.indexOf(first.question.correctChoiceIndex);
    const result = submitAnswer(session, [], first.question.id, 0, { kind: "choice", displayedChoiceIndex: displayedCorrect }, at);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.session.earnedPoints).toBe(10);
    expect(result.value.history[0].encounterCount).toBe(1);
    expect(submitAnswer(result.value.session, result.value.history, first.question.id, 0, { kind: "choice", displayedChoiceIndex: displayedCorrect }, at).ok).toBe(false);
    const advanced = advanceSession(result.value.session, at);
    expect(advanced.ok).toBe(true);
    if (advanced.ok) session = advanced.value;
    expect(JSON.parse(JSON.stringify(session))).toEqual(session);
  });

  it("assigns difficulty deadlines and times out at the exact deadline idempotently", () => {
    expect(gameModeDefinitions["time-crunch"].durationSecondsByDifficulty).toEqual({ easy: 10, medium: 15, hard: 20 });
    expect(started("standard").currentDeadlineAt).toBeNull();
    expect(started("no-choice").questions[0].choiceOrder).toBeNull();
    const session = started("time-crunch");
    expect(session.currentDeadlineAt).toBe("2026-12-27T00:00:10.000Z");
    const first = session.questions[0];
    const timeout = processTimeout(session, [], session.currentDeadlineAt!);
    expect(timeout.ok).toBe(true);
    if (!timeout.ok) return;
    expect(timeout.value.feedback).toMatchObject({ timedOut: true, pointsAwarded: 0 });
    expect(timeout.value.history[0].encounterCount).toBe(1);
    const duplicate = processTimeout(timeout.value.session, timeout.value.history, session.currentDeadlineAt!);
    expect(duplicate.ok).toBe(true);
    if (duplicate.ok) expect(duplicate.value.history[0].encounterCount).toBe(1);
    const advanced = advanceSession(timeout.value.session, "2026-12-27T00:00:11.000Z");
    expect(advanced.ok && advanced.value.currentDeadlineAt).toBe("2026-12-27T00:00:21.000Z");
    const justBefore = "2026-12-27T00:00:09.999Z";
    expect(processTimeout(session, [], justBefore)).toEqual({ ok: false, error: "DEADLINE_NOT_REACHED" });
    const answer = { kind: "choice", displayedChoiceIndex: first.choiceOrder!.indexOf(first.question.correctChoiceIndex) } as const;
    const early = submitAnswer(session, [], first.question.id, 0, answer, justBefore);
    expect(early.ok && early.value.feedback).toMatchObject({ correct: true, timedOut: false });
    for (const time of [session.currentDeadlineAt!, "2026-12-27T00:00:10.001Z"]) {
      const late = submitAnswer(session, [], first.question.id, 0, answer, time);
      expect(late.ok && late.value.feedback).toMatchObject({ correct: false, timedOut: true, pointsAwarded: 0 });
      expect(submitAnswer(timeout.value.session, timeout.value.history, first.question.id, 0, answer, time).ok).toBe(false);
    }
  });

  it("counts prior-session repeats once, exposes one safe suggestion, and permits dismissal", () => {
    const prior = coverage.filter((q) => q.subcategoryId === "sci-general" && q.difficulty === "easy").slice(0, 5).map((q) => ({ questionId: q.id, encounterCount: 1, lastEncounterAt: at }));
    const selection = selectOrdinaryQuestions(coverage, "sci-general", "standard", prior, fixedRandom);
    expect(selection.ok).toBe(true);
    if (!selection.ok) return;
    const sessionResult = startSession("repeat-session", "sci-general", "standard", selection.questions, prior, at);
    if (!sessionResult.ok) return;
    let session = sessionResult.value;
    let history = [...prior];
    for (let i = 0; i < 10; i++) {
      const q = session.questions[i];
      const result = submitAnswer(session, history, q.question.id, i, { kind: "choice", displayedChoiceIndex: 0 }, at);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      session = result.value.session; history = [...result.value.history];
      if (i < 9) { const next = advanceSession(session, at); if (next.ok) session = next.value; }
    }
    expect(session.repeatTracking.repeatCount).toBe(5);
    expect(session.repeatTracking.suggestionStatus).toBe("available");
    const dismissed = setExpansionSuggestion(session, "dismissed", at);
    expect(dismissed.ok && dismissed.value.repeatTracking.suggestionStatus).toBe("dismissed");
  });

  it("allows a presented suggestion to be dismissed and prevents presenting it again", () => {
    const prior = coverage.filter((q) => q.subcategoryId === "sci-general" && q.difficulty === "easy").slice(0, 5).map((q) => ({ questionId: q.id, encounterCount: 1, lastEncounterAt: at }));
    const selection = selectOrdinaryQuestions(coverage, "sci-general", "standard", prior, fixedRandom);
    if (!selection.ok) throw new Error("selection failed");
    const startedSession = startSession("presented-suggestion", "sci-general", "standard", selection.questions, prior, at);
    if (!startedSession.ok) throw new Error("session failed");
    const session = startedSession.value;
    let completedQuestion = session;
    let history: readonly QuestionEncounter[] = prior;
    for (let index = 0; index < 10; index += 1) {
      const item = completedQuestion.questions[index];
      const answer = submitAnswer(completedQuestion, history, item.question.id, index, { kind: "choice", displayedChoiceIndex: 0 }, at);
      if (!answer.ok) throw new Error("answer failed");
      completedQuestion = answer.value.session;
      history = answer.value.history;
      if (completedQuestion.repeatTracking.suggestionStatus === "available") break;
      const next = advanceSession(completedQuestion, at);
      if (!next.ok) throw new Error("advance failed");
      completedQuestion = next.value;
    }
    expect(completedQuestion.repeatTracking.suggestionStatus).toBe("available");
    const presented = setExpansionSuggestion(completedQuestion, "presented", at);
    expect(presented.ok && presented.value.repeatTracking.suggestionStatus).toBe("presented");
    if (!presented.ok) return;
    expect(setExpansionSuggestion(presented.value, "presented", at)).toMatchObject({ ok: false, error: "SUGGESTION_NOT_AVAILABLE" });
    const dismissed = setExpansionSuggestion(presented.value, "dismissed", at);
    expect(dismissed.ok && dismissed.value.repeatTracking.suggestionStatus).toBe("dismissed");
  });
});
