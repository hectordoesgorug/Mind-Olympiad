import { evaluateAnswer, gameModeDefinitions, pointsByDifficulty, questionDuration, resolveGameSetup, startSession, type GameMode, type GameSession, type QuestionEncounter, type SessionQuestion } from "@/lib/game";
import { validateQuestionRecord, type QuestionRecord } from "@/lib/questions";

export interface SavedSetup {
  readonly categoryId: string;
  readonly requestedMode: GameMode;
  readonly customBankIds: readonly string[];
}

export interface PlayerProfile {
  readonly id: "player";
  readonly displayName: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface StoredSession {
  readonly id: string;
  readonly session: GameSession;
  readonly suggestionVisible: boolean;
}

export interface AppMetadata {
  readonly id: "app";
  readonly revision: number;
  readonly currentSessionId: string | null;
  readonly lastSetup: SavedSetup | null;
}

export interface StorageSnapshot {
  readonly metadata: AppMetadata;
  readonly profile: PlayerProfile | null;
  readonly sessions: readonly StoredSession[];
  readonly encounters: readonly QuestionEncounter[];
  readonly personalQuestions: readonly QuestionRecord[];
}

export const emptyMetadata: AppMetadata = { id: "app", revision: 0, currentSessionId: null, lastSetup: null };
export const displayNameLimit = 40;

export function normalizeDisplayName(value: string): string | null {
  const trimmed = value.trim();
  return [...trimmed].length <= displayNameLimit ? trimmed || "Champion" : null;
}

export function validSessionId(value: unknown): value is string {
  return typeof value === "string" && /^game-[a-zA-Z0-9-]{1,100}$/.test(value);
}

export function sessionHref(route: "play" | "result", id: string): string { return `/${route}?session=${encodeURIComponent(id)}`; }

export function resumable(session: GameSession): boolean {
  return session.status === "in-progress" || (session.status === "completed" && session.phase === "feedback");
}

export function savedSetup(session: GameSession): SavedSetup {
  return { categoryId: session.categoryId, requestedMode: session.requestedMode, customBankIds: [...session.customBankIds] };
}

function timestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
}

export function validProfile(value: unknown): value is PlayerProfile {
  const p = value as PlayerProfile | null;
  return !!p && p.id === "player" && typeof p.displayName === "string" && normalizeDisplayName(p.displayName) === p.displayName && timestamp(p.createdAt) && timestamp(p.updatedAt);
}

export function validEncounter(value: unknown): value is QuestionEncounter {
  const e = value as QuestionEncounter | null;
  return !!e && typeof e.questionId === "string" && /^(native|personal):[a-zA-Z0-9._-]+$/.test(e.questionId) && Number.isSafeInteger(e.encounterCount) && e.encounterCount > 0 && timestamp(e.lastEncounterAt);
}

export function validMetadata(value: unknown): value is AppMetadata {
  const m = value as AppMetadata | null;
  if (!m || m.id !== "app" || !Number.isSafeInteger(m.revision) || m.revision < 0 || !(m.currentSessionId === null || validSessionId(m.currentSessionId))) return false;
  const setup = m.lastSetup;
  return setup === null || (!!setup && typeof setup.categoryId === "string" && Array.isArray(setup.customBankIds) && !!resolveGameSetup(setup.categoryId, setup.requestedMode, setup.customBankIds));
}

function sameIds(a: readonly string[], b: readonly string[]) {
  return a.length === b.length && new Set(a).size === a.length && a.every((id) => b.includes(id));
}

/** Validate saved snapshots independently of the current question banks. */
export function validStoredSession(value: unknown): value is StoredSession {
  try {
    const record = value as StoredSession;
    const s = record.session;
    if (!validSessionId(record.id) || record.id !== s.id || typeof record.suggestionVisible !== "boolean" || !timestamp(s.createdAt) || !timestamp(s.updatedAt)) return false;
    if (!Array.isArray(s.customBankIds) || !Array.isArray(s.questions) || !Array.isArray(s.answers)) return false;
    if (!s.questions.every(({ question }) => ["native", "personal"].includes(question.origin) && Array.isArray(question.acceptedAliases) && validateQuestionRecord({ ...question, provenance: { authorship: { kind: "unknown" }, generation: { method: "none" }, factualReview: { status: "unreviewed" } }, createdAt: s.createdAt }, question.origin).valid)) return false;
    const base = startSession(s.id, s.categoryId, s.requestedMode, s.questions, [], s.createdAt, s.customBankIds);
    if (!base.ok || base.value.mode !== s.mode || base.value.maximumPossiblePoints !== s.maximumPossiblePoints) return false;
    if (!Number.isInteger(s.currentQuestionIndex) || s.currentQuestionIndex < 0 || s.currentQuestionIndex >= s.questions.length) return false;
    const index = s.currentQuestionIndex;
    if (s.status === "in-progress") {
      if (s.phase === "question" ? s.answers.length !== index : s.phase !== "feedback" || s.answers.length !== index + 1 || index === 29) return false;
    } else if (s.status === "completed") {
      if (index !== 29 || s.answers.length !== 30 || !["feedback", "results"].includes(s.phase)) return false;
    } else if (s.status === "abandoned") {
      if (s.phase !== "abandoned" || ![index, index + 1].includes(s.answers.length) || s.answers.length === 30) return false;
    } else return false;
    const duration = s.phase === "question" ? questionDuration(s.categoryId, s.mode, s.questions[index].question.difficulty) : undefined;
    if (duration === undefined ? s.currentDeadlineAt !== null : !timestamp(s.currentDeadlineAt) || Date.parse(s.currentDeadlineAt) !== Date.parse(s.updatedAt) + duration * 1000) return false;
    let score = 0;
    for (const [i, answer] of s.answers.entries()) {
      const q: SessionQuestion = s.questions[i];
      if (!q || answer.questionIndex !== i || answer.questionId !== q.question.id || !timestamp(answer.answeredAt) || typeof answer.correct !== "boolean" || typeof answer.timedOut !== "boolean") return false;
      if (answer.timedOut) {
        if (s.mode !== "time-crunch" || answer.correct || answer.displayedChoiceIndex !== undefined || answer.typedAnswer !== undefined) return false;
      } else {
        const evaluated = evaluateAnswer(q, typeof answer.typedAnswer === "string" ? { kind: "typed", text: answer.typedAnswer } : { kind: "choice", displayedChoiceIndex: answer.displayedChoiceIndex ?? -1 }, gameModeDefinitions[s.mode].answerFormat);
        if (!evaluated.ok || evaluated.correct !== answer.correct) return false;
      }
      const points = answer.correct ? pointsByDifficulty[q.question.difficulty] : 0;
      if (answer.pointsAwarded !== points) return false;
      score += points;
    }
    const repeats = s.repeatTracking;
    const selectedIds = s.questions.map(({ question }) => question.id);
    if (!Array.isArray(repeats.previouslyEncounteredQuestionIds) || !Array.isArray(repeats.repeatedQuestionIds) || !Array.isArray(repeats.responsibleSubcategoryIds)) return false;
    if (!sameIds(repeats.previouslyEncounteredQuestionIds, selectedIds.filter((id) => repeats.previouslyEncounteredQuestionIds.includes(id)))) return false;
    const repeatedAnswers = s.answers.filter((answer) => repeats.previouslyEncounteredQuestionIds.includes(answer.questionId));
    const banks = [...new Set(repeatedAnswers.map((answer) => s.questions[answer.questionIndex].question.subcategoryId))];
    if (!sameIds(repeats.repeatedQuestionIds, repeatedAnswers.map((answer) => answer.questionId)) || repeats.repeatCount !== repeatedAnswers.length || !sameIds(repeats.responsibleSubcategoryIds, banks)) return false;
    if (repeats.repeatCount < 5 ? repeats.suggestionStatus !== "not-available" : !["available", "presented", "dismissed"].includes(repeats.suggestionStatus)) return false;
    if (record.suggestionVisible && (repeats.suggestionStatus !== "presented" || !["feedback", "results"].includes(s.phase))) return false;
    return score === s.earnedPoints;
  } catch { return false; }
}

export function latestHistory(records: readonly StoredSession[]): StoredSession[] {
  return [...records].sort((a, b) => b.session.updatedAt.localeCompare(a.session.updatedAt) || b.id.localeCompare(a.id)).slice(0, 50);
}
