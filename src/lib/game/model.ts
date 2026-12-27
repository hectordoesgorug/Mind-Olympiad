import type { QuestionDifficulty, QuestionRecord } from "@/lib/questions/model";

export const ORDINARY_QUESTIONS_PER_DIFFICULTY = 10;
export const REPEAT_SUGGESTION_THRESHOLD = 5;

export type GameMode = "standard" | "time-crunch" | "one-piece" | "no-choice";
export type AnswerFormat = "multiple-choice" | "typed";
export type ChoiceIndex = 0 | 1 | 2 | 3;
export type ChoicePermutation = readonly [ChoiceIndex, ChoiceIndex, ChoiceIndex, ChoiceIndex];

export interface GameModeDefinition {
  readonly id: GameMode;
  readonly label: string;
  readonly order: "progressive" | "shuffled";
  readonly answerFormat: AnswerFormat;
  readonly durationSecondsByDifficulty: Readonly<Partial<Record<QuestionDifficulty, number>>>;
}

const progressiveDifficulties: readonly QuestionDifficulty[] = ["easy", "medium", "hard"];

export const gameModeDefinitions: Readonly<Record<GameMode, GameModeDefinition>> = {
  standard: {
    id: "standard",
    label: "Standard",
    order: "progressive",
    answerFormat: "multiple-choice",
    durationSecondsByDifficulty: {},
  },
  "time-crunch": {
    id: "time-crunch",
    label: "Time Crunch",
    order: "progressive",
    answerFormat: "multiple-choice",
    durationSecondsByDifficulty: { easy: 10, medium: 15, hard: 20 },
  },
  "one-piece": {
    id: "one-piece",
    label: "One Piece",
    order: "shuffled",
    answerFormat: "multiple-choice",
    durationSecondsByDifficulty: {},
  },
  "no-choice": {
    id: "no-choice",
    label: "No Choice",
    order: "progressive",
    answerFormat: "typed",
    durationSecondsByDifficulty: {},
  },
};

export const progressiveDifficultyOrder = progressiveDifficulties;

export interface QuestionSnapshot {
  readonly id: string;
  readonly origin: QuestionRecord["origin"];
  readonly subcategoryId: string;
  readonly difficulty: QuestionDifficulty;
  readonly prompt: string;
  readonly choices: QuestionRecord["choices"];
  readonly correctChoiceIndex: ChoiceIndex;
  readonly canonicalAnswer: string;
  readonly acceptedAliases: readonly string[];
}

export interface SessionQuestion {
  readonly question: QuestionSnapshot;
  /** Display-index to original-choice-index mapping. Null for No Choice. */
  readonly choiceOrder: ChoicePermutation | null;
}

export interface QuestionEncounter {
  readonly questionId: string;
  readonly encounterCount: number;
  readonly lastEncounterAt: string;
}

export type SessionStatus = "in-progress" | "completed" | "abandoned";
export type SessionPhase = "question" | "feedback" | "results" | "abandoned";
export type ExpansionSuggestionStatus = "not-available" | "available" | "presented" | "dismissed";

export interface RepeatTrackingState {
  /** Selected IDs that already had an encounter when this session was created. */
  readonly previouslyEncounteredQuestionIds: readonly string[];
  readonly repeatedQuestionIds: readonly string[];
  readonly repeatCount: number;
  readonly responsibleSubcategoryIds: readonly string[];
  readonly suggestionStatus: ExpansionSuggestionStatus;
}

export interface AnswerRecord {
  readonly questionId: string;
  readonly questionIndex: number;
  readonly answeredAt: string;
  readonly correct: boolean;
  readonly pointsAwarded: number;
  readonly timedOut: boolean;
  readonly displayedChoiceIndex?: ChoiceIndex;
  readonly typedAnswer?: string;
}

export interface GameSession {
  readonly id: string;
  readonly categoryId: string;
  readonly requestedMode: GameMode;
  /** Effective mode used by every gameplay transition. */
  readonly mode: GameMode;
  readonly customBankIds: readonly string[];
  readonly questions: readonly SessionQuestion[];
  readonly currentQuestionIndex: number;
  readonly earnedPoints: number;
  readonly maximumPossiblePoints: number;
  readonly answers: readonly AnswerRecord[];
  readonly status: SessionStatus;
  readonly phase: SessionPhase;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Absolute UTC deadline for the active timed question, otherwise null. */
  readonly currentDeadlineAt: string | null;
  readonly repeatTracking: RepeatTrackingState;
}

export type SubmittedAnswer =
  | { readonly kind: "choice"; readonly displayedChoiceIndex: number }
  | { readonly kind: "typed"; readonly text: string };

export interface QuestionPresentation {
  readonly questionId: string;
  readonly questionNumber: number;
  readonly totalQuestions: number;
  readonly difficulty: QuestionDifficulty;
  readonly prompt: string;
  readonly answerFormat: AnswerFormat;
  readonly displayedChoices?: readonly [string, string, string, string];
  readonly deadlineAt: string | null;
}

export interface AnswerFeedback {
  readonly questionId: string;
  readonly questionNumber: number;
  readonly correct: boolean;
  readonly timedOut: boolean;
  readonly pointsAwarded: number;
  readonly canonicalAnswer: string;
  readonly correctDisplayedChoiceIndex?: ChoiceIndex;
  readonly submittedDisplayedChoiceIndex?: ChoiceIndex;
  readonly typedAnswer?: string;
}
