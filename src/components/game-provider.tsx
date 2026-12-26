"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { combineQuestionBanks } from "@/lib/questions/combine";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { abandonSession, advanceSession, processTimeout, selectOrdinaryQuestions, setExpansionSuggestion, startSession, submitAnswer } from "@/lib/game";
import type { AnswerFeedback, GameMode, GameSession, QuestionEncounter, SubmittedAnswer } from "@/lib/game";

export interface GameState {
  readonly session: GameSession | null;
  readonly feedback: AnswerFeedback | null;
  readonly encounterHistory: readonly QuestionEncounter[];
  readonly lastSetup: { readonly categoryId: string; readonly mode: GameMode } | null;
  readonly suggestionVisible: boolean;
}

interface GameContextValue {
  readonly state: GameState;
  startGame(categoryId: string, mode: GameMode, replaceActive?: boolean): string | null;
  submit(questionId: string, questionIndex: number, answer: SubmittedAnswer): boolean;
  timeout(sessionId: string, questionId: string): void;
  advance(): boolean;
  abandon(): boolean;
  presentSuggestion(): void;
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

export function GameProvider({ children }: { readonly children: ReactNode }) {
  const [state, setState] = useState<GameState>({ session: null, feedback: null, encounterHistory: [], lastSetup: null, suggestionVisible: false });
  const stateRef = useRef(state);
  const update = (next: GameState) => { stateRef.current = next; setState(next); };

  const value: GameContextValue = {
    state,
    startGame(categoryId, mode, replaceActive = false) {
      const current = stateRef.current;
      if (current.session?.status === "in-progress" && !replaceActive) return "unfinished-session";
      const selected = selectOrdinaryQuestions(pool.questions, categoryId, mode, current.encounterHistory);
      if (!selected.ok) return selected.error;
      const started = startSession(sessionId(), categoryId, mode, selected.questions, current.encounterHistory, now());
      if (!started.ok) return started.error;
      update({ ...current, session: started.value, feedback: null, lastSetup: { categoryId, mode }, suggestionVisible: false });
      return null;
    },
    submit(questionId, questionIndex, answer) {
      const current = stateRef.current;
      if (!current.session) return false;
      const result = submitAnswer(current.session, current.encounterHistory, questionId, questionIndex, answer, now());
      if (!result.ok) return false;
      update({ ...current, session: result.value.session, feedback: result.value.feedback, encounterHistory: result.value.history, suggestionVisible: false });
      return true;
    },
    timeout(sessionIdValue, questionId) {
      const current = stateRef.current;
      if (!current.session || current.session.id !== sessionIdValue || current.session.questions[current.session.currentQuestionIndex]?.question.id !== questionId || current.session.phase !== "question") return;
      const result = processTimeout(current.session, current.encounterHistory, now());
      if (result.ok) update({ ...current, session: result.value.session, feedback: result.value.feedback, encounterHistory: result.value.history, suggestionVisible: false });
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
      update({ ...current, session: null, feedback: null, lastSetup: { categoryId: result.value.categoryId, mode: result.value.mode }, suggestionVisible: false });
      return true;
    },
    presentSuggestion() {
      const current = stateRef.current;
      if (!current.session || current.session.repeatTracking.suggestionStatus !== "available") return;
      const result = setExpansionSuggestion(current.session, "presented", now());
      if (result.ok) update({ ...current, session: result.value, suggestionVisible: true });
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
      update({ ...current, session: result.value, feedback: null, suggestionVisible: false });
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
