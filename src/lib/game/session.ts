import { gameModeDefinitions, REPEAT_SUGGESTION_THRESHOLD, type AnswerFeedback, type AnswerRecord, type GameMode, type GameSession, type QuestionEncounter, type QuestionPresentation, type SessionQuestion, type SubmittedAnswer } from "./model";
import { normalizedPromptFingerprint } from "@/lib/questions/validation";
import { questionDuration, resolveGameSetup } from "./setup";
import { evaluateAnswer } from "./answers";
import { maximumScore, pointsByDifficulty } from "./scoring";

export type SessionResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: string };

function validTimestamp(value: string): boolean {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString() === value;
}

function deadlineFor(question: SessionQuestion, categoryId: string, mode: GameMode, now: string): string | null {
  const seconds = questionDuration(categoryId, mode, question.question.difficulty);
  return seconds === undefined ? null : new Date(new Date(now).getTime() + seconds * 1000).toISOString();
}

export function startSession(
  id: string, categoryId: string, requestedMode: GameMode, questions: readonly SessionQuestion[], history: readonly QuestionEncounter[], now: string, customBankIds: readonly string[] = [],
): SessionResult<GameSession> {
  const setup = resolveGameSetup(categoryId, requestedMode, customBankIds);
  if (!id.trim() || !validTimestamp(now) || !setup) return { ok: false, error: "INVALID_SESSION_METADATA" };
  const mode = setup.mode;
  if (questions.length !== 30 || new Set(questions.map((item) => item.question.id)).size !== 30 || new Set(questions.map((item) => normalizedPromptFingerprint(item.question.prompt))).size !== 30) return { ok: false, error: "INVALID_QUESTION_SET" };
  if (setup.buckets.some((bucket) => questions.filter(({ question }) => question.difficulty === bucket.difficulty && bucket.bankIds.includes(question.subcategoryId)).length !== bucket.required)) return { ok: false, error: "INVALID_QUESTION_SET" };
  if (questions.some(({ choiceOrder }) => gameModeDefinitions[mode].answerFormat === "typed" ? choiceOrder !== null : !choiceOrder || choiceOrder.length !== 4 || new Set(choiceOrder).size !== 4 || choiceOrder.some((index) => ![0, 1, 2, 3].includes(index)))) return { ok: false, error: "INVALID_QUESTION_SET" };
  const difficultyOrder = { easy: 0, medium: 1, hard: 2 };
  if (gameModeDefinitions[mode].order === "progressive" && questions.some((item, index) => index > 0 && difficultyOrder[item.question.difficulty] < difficultyOrder[questions[index - 1].question.difficulty])) return { ok: false, error: "INVALID_QUESTION_SET" };
  const maximumPossiblePoints = maximumScore(questions.map((item) => item.question.difficulty));
  if (maximumPossiblePoints <= 0) return { ok: false, error: "INVALID_QUESTION_SET" };
  const priorIds = history.filter((item) => item.encounterCount > 0).map((item) => item.questionId);
  const priorSet = new Set(priorIds);
  return { ok: true, value: {
    id, categoryId, requestedMode, mode, customBankIds: [...setup.customBankIds], questions: questions.map((item) => ({
      question: { ...item.question, choices: [...item.question.choices] as SessionQuestion["question"]["choices"], acceptedAliases: [...item.question.acceptedAliases] },
      choiceOrder: item.choiceOrder ? [...item.choiceOrder] as SessionQuestion["choiceOrder"] : null,
    })), currentQuestionIndex: 0, earnedPoints: 0, maximumPossiblePoints,
    answers: [], status: "in-progress", phase: "question", createdAt: now, updatedAt: now,
    currentDeadlineAt: deadlineFor(questions[0], categoryId, mode, now),
    repeatTracking: { previouslyEncounteredQuestionIds: questions.map((item) => item.question.id).filter((qid) => priorSet.has(qid)), repeatedQuestionIds: [], repeatCount: 0, responsibleSubcategoryIds: [], suggestionStatus: "not-available" },
  } };
}

export function getQuestionPresentation(session: GameSession): SessionResult<QuestionPresentation> {
  if (session.status !== "in-progress" || session.phase !== "question") return { ok: false, error: "QUESTION_NOT_ACTIVE" };
  const current = session.questions[session.currentQuestionIndex];
  if (!current) return { ok: false, error: "QUESTION_NOT_FOUND" };
  const displayedChoices = current.choiceOrder ? current.choiceOrder.map((index) => current.question.choices[index]) as [string, string, string, string] : undefined;
  return { ok: true, value: {
    questionId: current.question.id, questionNumber: session.currentQuestionIndex + 1, totalQuestions: session.questions.length,
    difficulty: current.question.difficulty, prompt: current.question.prompt,
    answerFormat: gameModeDefinitions[session.mode].answerFormat,
    ...(displayedChoices ? { displayedChoices } : {}), deadlineAt: session.currentDeadlineAt,
  } };
}

function recordOutcome(session: GameSession, history: readonly QuestionEncounter[], at: string, answer: SubmittedAnswer | null): SessionResult<{ session: GameSession; history: readonly QuestionEncounter[]; feedback: AnswerFeedback }> {
  if (!validTimestamp(at)) return { ok: false, error: "INVALID_TIMESTAMP" };
  if (session.status !== "in-progress" || session.phase !== "question") return { ok: false, error: "QUESTION_NOT_ACTIVE" };
  const index = session.currentQuestionIndex;
  const selected = session.questions[index];
  if (!selected || session.answers.some((entry) => entry.questionIndex === index)) return { ok: false, error: "DUPLICATE_OR_STALE_ANSWER" };
  const timedOut = !!session.currentDeadlineAt && new Date(at).getTime() >= new Date(session.currentDeadlineAt).getTime();
  if (!timedOut && answer === null) return { ok: false, error: "DEADLINE_NOT_REACHED" };
  const evaluated = answer && !timedOut ? evaluateAnswer(selected, answer, gameModeDefinitions[session.mode].answerFormat) : null;
  if (evaluated && !evaluated.ok) return { ok: false, error: evaluated.error };
  const correct = evaluated?.ok ? evaluated.correct : false;
  const pointsAwarded = correct ? pointsByDifficulty[selected.question.difficulty] : 0;
  const baseRecord: AnswerRecord = { questionId: selected.question.id, questionIndex: index, answeredAt: at, correct, pointsAwarded, timedOut };
  const record: AnswerRecord = evaluated?.ok && evaluated.submittedChoiceIndex !== undefined
    ? { ...baseRecord, displayedChoiceIndex: evaluated.submittedChoiceIndex }
    : evaluated?.ok && evaluated.typedAnswer !== undefined ? { ...baseRecord, typedAnswer: evaluated.typedAnswer } : baseRecord;
  const existing = history.find((item) => item.questionId === selected.question.id);
  const nextHistory = [...history.filter((item) => item.questionId !== selected.question.id), {
    questionId: selected.question.id, encounterCount: (existing?.encounterCount ?? 0) + 1, lastEncounterAt: at,
  }].sort((a, b) => a.questionId.localeCompare(b.questionId));
  const repeatedBefore = session.repeatTracking.previouslyEncounteredQuestionIds.includes(selected.question.id);
  const repeated = repeatedBefore && !session.repeatTracking.repeatedQuestionIds.includes(selected.question.id);
  const repeatedQuestionIds = repeated ? [...session.repeatTracking.repeatedQuestionIds, selected.question.id] : session.repeatTracking.repeatedQuestionIds;
  const repeatCount = repeatedQuestionIds.length;
  const responsibleSubcategoryIds = repeated && !session.repeatTracking.responsibleSubcategoryIds.includes(selected.question.subcategoryId)
    ? [...session.repeatTracking.responsibleSubcategoryIds, selected.question.subcategoryId] : session.repeatTracking.responsibleSubcategoryIds;
  const suggestionStatus = session.repeatTracking.suggestionStatus === "not-available" && repeatCount >= REPEAT_SUGGESTION_THRESHOLD ? "available" : session.repeatTracking.suggestionStatus;
  const nextSession: GameSession = {
    ...session, answers: [...session.answers, record], earnedPoints: session.earnedPoints + pointsAwarded,
    status: index === session.questions.length - 1 ? "completed" : "in-progress", phase: "feedback", updatedAt: at, currentDeadlineAt: null,
    repeatTracking: { ...session.repeatTracking, repeatedQuestionIds, repeatCount, responsibleSubcategoryIds, suggestionStatus },
  };
  const feedback: AnswerFeedback = {
    questionId: selected.question.id, questionNumber: index + 1, correct, timedOut, pointsAwarded,
    canonicalAnswer: selected.question.canonicalAnswer,
    ...(selected.choiceOrder ? { correctDisplayedChoiceIndex: selected.choiceOrder.indexOf(selected.question.correctChoiceIndex) as 0 | 1 | 2 | 3 } : {}),
    ...(evaluated?.ok && evaluated.submittedChoiceIndex !== undefined ? { submittedDisplayedChoiceIndex: evaluated.submittedChoiceIndex } : {}),
    ...(evaluated?.ok && evaluated.typedAnswer !== undefined ? { typedAnswer: evaluated.typedAnswer } : {}),
  };
  return { ok: true, value: { session: nextSession, history: nextHistory, feedback } };
}

export function submitAnswer(session: GameSession, history: readonly QuestionEncounter[], questionId: string, questionIndex: number, answer: SubmittedAnswer, at: string): SessionResult<{ session: GameSession; history: readonly QuestionEncounter[]; feedback: AnswerFeedback }> {
  if (session.questions[session.currentQuestionIndex]?.question.id !== questionId || session.currentQuestionIndex !== questionIndex) return { ok: false, error: "STALE_SUBMISSION" };
  return recordOutcome(session, history, at, answer);
}

export function processTimeout(session: GameSession, history: readonly QuestionEncounter[], at: string): SessionResult<{ session: GameSession; history: readonly QuestionEncounter[]; feedback: AnswerFeedback }> {
  if (session.phase === "feedback" && session.answers.at(-1)?.timedOut) {
    return { ok: true, value: { session, history, feedback: feedbackFor(session, session.currentQuestionIndex) } };
  }
  return recordOutcome(session, history, at, null);
}

function feedbackFor(session: GameSession, index: number): AnswerFeedback {
  const record = session.answers.find((item) => item.questionIndex === index)!;
  const selected = session.questions[index];
  return { questionId: record.questionId, questionNumber: index + 1, correct: record.correct, timedOut: record.timedOut, pointsAwarded: record.pointsAwarded, canonicalAnswer: selected.question.canonicalAnswer,
    ...(selected.choiceOrder ? { correctDisplayedChoiceIndex: selected.choiceOrder.indexOf(selected.question.correctChoiceIndex) as 0 | 1 | 2 | 3 } : {}),
    ...(record.displayedChoiceIndex !== undefined ? { submittedDisplayedChoiceIndex: record.displayedChoiceIndex } : {}),
    ...(record.typedAnswer !== undefined ? { typedAnswer: record.typedAnswer } : {}) };
}

export function restoreFeedback(session: GameSession): AnswerFeedback | null {
  return session.phase === "feedback" && session.answers.some((answer) => answer.questionIndex === session.currentQuestionIndex)
    ? feedbackFor(session, session.currentQuestionIndex) : null;
}

export function advanceSession(session: GameSession, at: string): SessionResult<GameSession> {
  if (!validTimestamp(at)) return { ok: false, error: "INVALID_TIMESTAMP" };
  if (session.phase !== "feedback") return { ok: false, error: "FEEDBACK_NOT_READY" };
  if (session.status === "completed") return { ok: true, value: { ...session, phase: "results", updatedAt: at, currentDeadlineAt: null } };
  const nextIndex = session.currentQuestionIndex + 1;
  if (nextIndex >= session.questions.length) return { ok: false, error: "QUESTION_NOT_FOUND" };
  return { ok: true, value: { ...session, currentQuestionIndex: nextIndex, phase: "question", updatedAt: at, currentDeadlineAt: deadlineFor(session.questions[nextIndex], session.categoryId, session.mode, at) } };
}

export function abandonSession(session: GameSession, at: string): SessionResult<GameSession> {
  if (!validTimestamp(at)) return { ok: false, error: "INVALID_TIMESTAMP" };
  if (session.status !== "in-progress") return { ok: false, error: "SESSION_NOT_ACTIVE" };
  return { ok: true, value: { ...session, status: "abandoned", phase: "abandoned", currentDeadlineAt: null, updatedAt: at } };
}

export function resumeAbandoned(session: GameSession, at: string): SessionResult<GameSession> {
  if (!validTimestamp(at)) return { ok: false, error: "INVALID_TIMESTAMP" };
  const index = session.currentQuestionIndex;
  const question = session.questions[index];
  const count = session.answers.length;
  if (session.status !== "abandoned" || session.phase !== "abandoned" || !question ||
      count >= session.questions.length || (count !== index && count !== index + 1)) {
    return { ok: false, error: "SESSION_NOT_ABANDONED" };
  }
  const answered = count > index;
  return { ok: true, value: {
    ...session, status: "in-progress", updatedAt: at, phase: answered ? "feedback" : "question",
    currentDeadlineAt: answered ? null : deadlineFor(question, session.categoryId, session.mode, at),
  } };
}

export function setExpansionSuggestion(session: GameSession, action: "presented" | "dismissed", at: string): SessionResult<GameSession> {
  if (!validTimestamp(at)) return { ok: false, error: "INVALID_TIMESTAMP" };
  const statusAllowsAction = action === "presented"
    ? session.repeatTracking.suggestionStatus === "available"
    : ["available", "presented"].includes(session.repeatTracking.suggestionStatus);
  if (!(["feedback", "results"].includes(session.phase)) || !statusAllowsAction) return { ok: false, error: "SUGGESTION_NOT_AVAILABLE" };
  return { ok: true, value: { ...session, updatedAt: at, repeatTracking: { ...session.repeatTracking, suggestionStatus: action } } };
}
