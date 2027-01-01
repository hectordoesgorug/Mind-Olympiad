import { expect, it } from "vitest";
import { makeCoverageFixture } from "@/lib/questions/fixtures/synthetic";
import { validStoredSession } from "@/lib/persistence/model";
import { abandonSession, advanceSession, resumeAbandoned, selectGameQuestions, startSession, submitAnswer, type SessionResult } from "./index";
import { currentStreak } from "./streak";

const at = "2027-01-01T00:00:00.000Z";
const later = "2027-01-02T00:00:00.000Z";
const pool = makeCoverageFixture("native", 12);
function unwrap<T>(result: SessionResult<T>) {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

it.each([
  ["sci-general", "standard"], ["sci-general", "time-crunch"], ["sci-general", "one-piece"],
  ["sci-general", "no-choice"], ["grand-lightning", "no-choice"], ["grand-custom", "standard"],
] as const)("resumes each unanswered and answered position in %s / %s", (category, mode) => {
  const banks = category === "grand-custom" ? ["sci-general", "hist-ancient", "math-arith", "tech-computing"] : [];
  const selected = selectGameQuestions(pool, category, mode, banks, [], () => 0.35);
  if (!selected.ok) throw new Error(selected.error);
  const history = selected.questions.map(({ question }) => ({ questionId: question.id, lastEncounterAt: at, encounterCount: 1 }));
  let game = unwrap(startSession("game-original", category, mode, selected.questions, history, at, banks));
  expect(resumeAbandoned(game, later).ok).toBe(false);
  for (const [index, { question, choiceOrder }] of game.questions.entries()) {
    const old = unwrap(abandonSession(game, at));
    expect(resumeAbandoned(old, "bad").ok).toBe(false);
    expect(resumeAbandoned({ ...old, currentQuestionIndex: index + 1 }, later).ok).toBe(false);
    const restored = unwrap(resumeAbandoned(old, later));
    const seconds = category === "grand-lightning" ? { easy: 7, medium: 10, hard: 13 }[question.difficulty]
      : mode === "time-crunch" ? { easy: 10, medium: 15, hard: 20 }[question.difficulty] : 0;
    expect(restored).toEqual({ ...game, updatedAt: later, currentDeadlineAt: seconds ? new Date(Date.parse(later) + seconds * 1000).toISOString() : null });
    expect(validStoredSession({ id: restored.id, session: restored, suggestionVisible: false })).toBe(true);
    const answer = unwrap(submitAnswer(restored, history, question.id, index, choiceOrder
      ? { kind: "choice", displayedChoiceIndex: choiceOrder.indexOf(question.correctChoiceIndex) }
      : { kind: "typed", text: question.canonicalAnswer }, later));
    expect(currentStreak(answer.session.answers)).toBe(index + 1);
    if (index === 29) {
      expect(resumeAbandoned(answer.session, later).ok).toBe(false);
      expect(abandonSession(answer.session, later).ok).toBe(false);
      break;
    }
    const feedback = unwrap(resumeAbandoned(unwrap(abandonSession(answer.session, later)), later));
    expect(feedback).toEqual(answer.session);
    expect(validStoredSession({ id: feedback.id, session: feedback, suggestionVisible: false })).toBe(true);
    game = unwrap(advanceSession(feedback, later));
  }
});
