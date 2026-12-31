import { advanceSession, processTimeout, selectGameQuestions, startSession, submitAnswer, type QuestionEncounter } from "@/lib/game";
import { createBackup } from "@/lib/persistence/backup";
import { emptyMetadata, savedSetup } from "@/lib/persistence/model";
import { makeCoverageFixture } from "@/lib/questions/fixtures/synthetic";

const bank = "sport-global";
const pool = makeCoverageFixture("personal", 10).filter((q) => q.subcategoryId === bank);

export function finalFeedback(correct: number, repeats = false) {
  let at = "2026-12-31T00:00:00.000Z";
  let history: readonly QuestionEncounter[] = repeats
    ? pool.map(({ id }) => ({ questionId: id, encounterCount: 1, lastEncounterAt: at })) : [];
  const selected = selectGameQuestions(pool, bank, "time-crunch", [], history, () => 0.5);
  if (!selected.ok) throw new Error(selected.error);
  const start = startSession("game-award", bank, "time-crunch", selected.questions, history, at);
  if (!start.ok) throw new Error(start.error);
  let session = start.value;
  for (let i = 0; i < 30; i++) {
    const { question, choiceOrder } = session.questions[i];
    const choice = choiceOrder!.indexOf(question.correctChoiceIndex);
    if (i === correct) at = session.currentDeadlineAt!;
    const outcome = i === correct ? processTimeout(session, history, at)
      : submitAnswer(session, history, question.id, i, { kind: "choice", displayedChoiceIndex: i < correct ? choice : (choice + 1) % 4 }, at);
    if (!outcome.ok) throw new Error(outcome.error);
    history = outcome.value.history;
    session = outcome.value.session;
    if (i === 29) break;
    const next = advanceSession(session, at);
    if (!next.ok) throw new Error(next.error);
    session = next.value;
  }
  return createBackup({
    metadata: { ...emptyMetadata, currentSessionId: session.id, lastSetup: savedSetup(session) },
    sessions: [{ id: session.id, session, suggestionVisible: false }], encounters: history, personalQuestions: pool, profile: null,
  }, "system", at);
}
