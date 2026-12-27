"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { combineQuestionBanks } from "@/lib/questions/combine";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { abandonSession, advanceSession, processTimeout, selectGameQuestions, setExpansionSuggestion, startSession, submitAnswer } from "@/lib/game";
import type { AnswerFeedback, GameMode, GameSession, QuestionEncounter, SubmittedAnswer } from "@/lib/game";

export interface GameState {
  readonly session: GameSession | null;
  readonly feedback: AnswerFeedback | null;
  readonly encounterHistory: readonly QuestionEncounter[];
  readonly lastSetup: { readonly categoryId: string; readonly requestedMode: GameMode; readonly customBankIds: readonly string[] } | null;
  readonly suggestionVisible: boolean;
}

interface GameContextValue {
  readonly state: GameState;
  startGame(categoryId: string, mode: GameMode, customBankIds: readonly string[]): string | null;
  submit(questionId: string, questionIndex: number, answer: SubmittedAnswer): boolean;
  timeout(sessionId: string, questionId: string): void;
  advance(): boolean;
  abandon(): boolean;
  dismissSuggestion(): void;
  enterResults(): boolean;
}

const GameContext = createContext<GameContextValue | null>(null);
const nativeBank = loadNativeQuestionBank();
const pool = combineQuestionBanks(nativeBank.questions, []);

function now(): string {
  return new Date().toISOString();
}

function sessionId(): string {
  return `game-${Date.now().toString(36)}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
}

function presentAvailableSuggestion(session: GameSession): Pick<GameState, "session" | "suggestionVisible"> {
  if (session.repeatTracking.suggestionStatus !== "available") {
    return { session, suggestionVisible: false };
  }
  const presented = setExpansionSuggestion(session, "presented", session.updatedAt);
  return { session: presented.ok ? presented.value : session, suggestionVisible: presented.ok };
}

export function GameProvider({ children }: { readonly children: ReactNode }) {
  const [state, setState] = useState<GameState>({ session: null, feedback: null, encounterHistory: [], lastSetup: null, suggestionVisible: false });
  const stateRef = useRef(state);
  const update = (next: GameState) => { stateRef.current = next; setState(next); };

  function commitOutcome(current: GameState, outcome: { session: GameSession; feedback: AnswerFeedback; history: readonly QuestionEncounter[] }) {
    update({
      ...current,
      ...presentAvailableSuggestion(outcome.session),
      feedback: outcome.feedback,
      encounterHistory: outcome.history,
    });
  }

  const value: GameContextValue = {
    state,
    startGame(categoryId, mode, customBankIds) {
      const current = stateRef.current;
      if (current.session?.status === "in-progress") return "unfinished-session";
      const selected = selectGameQuestions(pool.questions, categoryId, mode, customBankIds, current.encounterHistory);
      if (!selected.ok) return selected.error;
      const started = startSession(sessionId(), categoryId, mode, selected.questions, current.encounterHistory, now(), customBankIds);
      if (!started.ok) return started.error;
      update({ ...current, session: started.value, feedback: null, lastSetup: { categoryId, requestedMode: mode, customBankIds: [...customBankIds] }, suggestionVisible: false });
      return null;
    },
    submit(questionId, questionIndex, answer) {
      const current = stateRef.current;
      if (!current.session) return false;
      const result = submitAnswer(current.session, current.encounterHistory, questionId, questionIndex, answer, now());
      if (!result.ok) return false;
      commitOutcome(current, result.value);
      return true;
    },
    timeout(sessionIdValue, questionId) {
      const current = stateRef.current;
      if (!current.session || current.session.id !== sessionIdValue || current.session.questions[current.session.currentQuestionIndex]?.question.id !== questionId || current.session.phase !== "question") return;
      const result = processTimeout(current.session, current.encounterHistory, now());
      if (result.ok) commitOutcome(current, result.value);
    },
    advance() {
      const current = stateRef.current;
      if (!current.session) return false;
      const result = advanceSession(current.session, now());
      if (!result.ok) return false;
      update({ ...current, session: result.value, feedback: null, suggestionVisible: false });
      return true;
    },
    abandon() {
      const current = stateRef.current;
      if (!current.session || current.session.status !== "in-progress") return false;
      const result = abandonSession(current.session, now());
      if (!result.ok) return false;
      update({ ...current, session: null, feedback: null, lastSetup: { categoryId: result.value.categoryId, requestedMode: result.value.requestedMode, customBankIds: result.value.customBankIds }, suggestionVisible: false });
      return true;
    },
    dismissSuggestion() {
      const current = stateRef.current;
      if (!current.session) return;
      const result = setExpansionSuggestion(current.session, "dismissed", now());
      if (result.ok) update({ ...current, session: result.value, suggestionVisible: false });
    },
    enterResults() {
      const current = stateRef.current;
      if (!current.session || current.session.status !== "completed" || current.session.phase !== "feedback") return false;
      const result = advanceSession(current.session, now());
      if (!result.ok) return false;
      update({ ...current, ...presentAvailableSuggestion(result.value), feedback: null });
      return true;
    },
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error("useGame must be used inside GameProvider");
  return value;
}
