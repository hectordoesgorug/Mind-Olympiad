"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { installAudio } from "@/lib/audio";
import { installMusic, setMusicTrack } from "@/lib/music";
import { usePathname } from "next/navigation";
import { requestNativeBank } from "@/lib/questions/native-loader";
import type { NativeQuestionBank } from "@/lib/questions/native-bank";
import { combineQuestionBanks, type QuestionRecord } from "@/lib/questions";
import { abandonSession, advanceSession, processTimeout, restoreFeedback, selectGameQuestions, setExpansionSuggestion, startSession, submitAnswer } from "@/lib/game";
import type { GameMode, GameSession, QuestionEncounter, SubmittedAnswer } from "@/lib/game";
import { changeHistory, type HistoryAction, addPersonalQuestions, readStorage, resetData, restoreBackup, saveGame, saveProfile, StorageError, type ResetScope } from "@/lib/persistence/database";
import type { BackupV1 } from "@/lib/persistence/backup";
import { emptyMetadata, normalizeDisplayName, resumable, type StorageSnapshot, type StoredSession } from "@/lib/persistence/model";

type StartResult = { ok: true; id: string } | { ok: false; error: string };
interface GameContextValue {
  readonly state: { readonly session: GameSession | null; readonly feedback: ReturnType<typeof restoreFeedback>; readonly suggestionVisible: boolean; readonly lastSetup: StorageSnapshot["metadata"]["lastSetup"] };
  readonly snapshot: StorageSnapshot;
  readonly status: "loading" | "ready" | "error";
  readonly pending: boolean;
  readonly error: string | null;
  readonly ready: boolean;
  readonly nativeBank: NativeQuestionBank | null | undefined;
  readonly questions: readonly QuestionRecord[];
  refresh(): Promise<void>;
  startGame(categoryId: string, mode: GameMode, customBankIds: readonly string[]): Promise<StartResult>;
  submit(sessionId: string, questionId: string, questionIndex: number, answer: SubmittedAnswer): Promise<boolean>;
  timeout(sessionId: string, questionId: string): Promise<boolean>;
  advance(sessionId: string, questionIndex: number): Promise<boolean>;
  abandon(sessionId: string): Promise<boolean>;
  dismissSuggestion(sessionId: string): Promise<boolean>;
  takeCelebration(session: GameSession): boolean;
  updateHistory(id: string, action: HistoryAction, revision: number): Promise<boolean>;
  enterResults(sessionId: string, celebrate?: boolean): Promise<boolean>;
  updateProfile(name: string): Promise<boolean>;
  importQuestions(records: readonly QuestionRecord[], expectedRevision: number): Promise<boolean>;
  exportSnapshot(): Promise<StorageSnapshot | null>;
  restoreData(backup: BackupV1, expectedRevision: number): Promise<boolean>;
  resetSavedData(scope: ResetScope, expectedRevision: number): Promise<boolean>;
}

const GameContext = createContext<GameContextValue | null>(null);
const emptySnapshot: StorageSnapshot = { metadata: emptyMetadata, profile: null, sessions: [], encounters: [], personalQuestions: [] };

function now(): string { return new Date().toISOString(); }
function sessionId(): string { return `game-${Date.now().toString(36)}-${globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`; }
function currentRecord(snapshot: StorageSnapshot): StoredSession | undefined { return snapshot.sessions.find((record) => record.id === snapshot.metadata.currentSessionId); }

function feedbackRecord(session: GameSession): StoredSession {
  const presented = session.repeatTracking.suggestionStatus === "available" ? setExpansionSuggestion(session, "presented", session.updatedAt) : null;
  return { id: session.id, session: presented?.ok ? presented.value : session, suggestionVisible: !!presented?.ok };
}

function updatedSnapshot(snapshot: StorageSnapshot, metadata: StorageSnapshot["metadata"], record: StoredSession, encounter?: QuestionEncounter): StorageSnapshot {
  return { ...snapshot, metadata, sessions: [...snapshot.sessions.filter((item) => item.id !== record.id), record], encounters: encounter ? [...snapshot.encounters.filter((item) => item.questionId !== encounter.questionId), encounter] : snapshot.encounters };
}

function messageFor(error: unknown): string { return error instanceof StorageError ? error.message : "Saved storage could not be accessed. Refresh saved state and try again."; }

async function recoverExpired(snapshot: StorageSnapshot): Promise<StorageSnapshot> {
  const session = currentRecord(snapshot)?.session;
  const at = now();
  if (session?.phase !== "question" || !session.currentDeadlineAt || Date.parse(at) < Date.parse(session.currentDeadlineAt)) return snapshot;
  const outcome = processTimeout(session, snapshot.encounters, at);
  if (!outcome.ok) return snapshot;
  const record = feedbackRecord(outcome.value.session);
  const encounter = outcome.value.history.find((item) => item.questionId === outcome.value.feedback.questionId)!;
  const metadata = await saveGame(snapshot.metadata.revision, record, encounter);
  return updatedSnapshot(snapshot, metadata, record, encounter);
}

export function GameProvider({ children }: { readonly children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<StorageSnapshot>(emptySnapshot);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const snapshotRef = useRef(snapshot);
  const readyRef = useRef(false);
  const busyRef = useRef(false);

  // Only the exact in-memory record from the final commit can start a ceremony.
  const celebration = useRef<GameSession | null>(null);
  const takeCelebration = useCallback((session: GameSession) => {
    const fresh = celebration.current === session;
    celebration.current = null;
    return fresh;
  }, []);
  useEffect(installAudio, []);
  useEffect(installMusic, []);
  const path = usePathname();
  useEffect(() => {
    if (path !== "/result") celebration.current = null;
    if (path !== "/play") setMusicTrack("lobby");
  }, [path]);
  const [nativeBank, setNativeBank] = useState<NativeQuestionBank | null>();
  useEffect(() => {
    if (nativeBank !== undefined || !(path === "/settings" || path.startsWith("/categories/"))) return;
    let active = true;
    requestNativeBank().then(
      (bank) => { if (active) setNativeBank(bank); },
      () => { if (active) setNativeBank(null); },
    );
    return () => { active = false; };
  }, [path, nativeBank]);

  const questions = useMemo(() => !nativeBank ? [] : snapshot.personalQuestions.length
    ? combineQuestionBanks(nativeBank.questions, snapshot.personalQuestions).questions
    : nativeBank.questions, [nativeBank, snapshot.personalQuestions]);

  const publish = useCallback((next: StorageSnapshot) => { snapshotRef.current = next; setSnapshot(next); }, []);
  const fail = useCallback((cause: unknown) => { readyRef.current = false; setStatus("error"); setError(messageFor(cause)); }, []);

  const refresh = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setPending(true);
    try {
      const loaded = await recoverExpired(await readStorage());
      publish(loaded);
      readyRef.current = true;
      setStatus("ready");
      setError(null);
    } catch (cause) { fail(cause); }
    finally { busyRef.current = false; setPending(false); }
  }, [fail, publish]);

  useEffect(() => {
    // Deferring the initial read also keeps the static shell available during hydration.
    void Promise.resolve().then(refresh);
    const reconcile = () => { if (document.visibilityState === "visible" && readyRef.current && !busyRef.current) void refresh(); };
    window.addEventListener("focus", reconcile);
    document.addEventListener("visibilitychange", reconcile);
    return () => { window.removeEventListener("focus", reconcile); document.removeEventListener("visibilitychange", reconcile); };
  }, [refresh]);

  function canWrite() { return readyRef.current && !busyRef.current; }

  async function changeData(expectedRevision: number, work: (previous: StorageSnapshot) => Promise<StorageSnapshot>, recover = false): Promise<boolean> {
    if (!canWrite()) return false;
    const previous = snapshotRef.current;
    if (previous.metadata.revision !== expectedRevision) {
      fail(new StorageError("conflict", "Saved data changed since confirmation. Refresh saved state and review the operation again."));
      return false;
    }
    busyRef.current = true;
    setPending(true);
    try {
      const committed = await work(previous);
      publish(committed);
      if (recover) {
        // Restoration has already committed. A separate timeout failure must not be reported as a failed restore.
        try { publish(await recoverExpired(committed)); } catch (cause) { fail(cause); }
      }
      return true;
    } catch (cause) { fail(cause); return false; }
    finally { busyRef.current = false; setPending(false); }
  }

  async function commit(record: StoredSession, encounter?: QuestionEncounter): Promise<boolean> {
    if (!canWrite()) return false;
    const previous = snapshotRef.current;
    busyRef.current = true;
    setPending(true);
    try {
      const metadata = await saveGame(previous.metadata.revision, record, encounter);
      publish(updatedSnapshot(previous, metadata, record, encounter));
      return true;
    } catch (cause) { fail(cause); return false; }
    finally { busyRef.current = false; setPending(false); }
  }

  function commitOutcome(outcome: { session: GameSession; feedback: NonNullable<ReturnType<typeof restoreFeedback>>; history: readonly QuestionEncounter[] }) {
    const encounter = outcome.history.find((item) => item.questionId === outcome.feedback.questionId)!;
    return commit(feedbackRecord(outcome.session), encounter);
  }

  const record = currentRecord(snapshot);
  const state = { session: record?.session ?? null, feedback: record ? restoreFeedback(record.session) : null, suggestionVisible: record?.suggestionVisible ?? false, lastSetup: snapshot.metadata.lastSetup };
  const active = (id: string) => { const current = currentRecord(snapshotRef.current); return current?.id === id ? current : undefined; };

  const context: GameContextValue = {
    state, snapshot, status, pending, error, ready: status === "ready" && !pending, nativeBank, questions, refresh,
    async startGame(categoryId, mode, customBankIds) {
      if (!nativeBank) return { ok: false, error: "native" };
      if (!canWrite()) return { ok: false, error: "storage" };
      const current = snapshotRef.current;
      const old = currentRecord(current);
      if (old && resumable(old.session)) return { ok: false, error: "unfinished-session" };
      const selected = selectGameQuestions(questions, categoryId, mode, customBankIds, current.encounters);
      if (!selected.ok) return { ok: false, error: selected.error };
      const started = startSession(sessionId(), categoryId, mode, selected.questions, current.encounters, now(), customBankIds);
      if (!started.ok) return { ok: false, error: started.error };
      const saved = await commit({ id: started.value.id, session: started.value, suggestionVisible: false });
      return saved ? { ok: true, id: started.value.id } : { ok: false, error: "storage" };
    },
    async submit(id, questionId, questionIndex, answer) {
      const current = active(id);
      if (!current || !canWrite()) return false;
      const result = submitAnswer(current.session, snapshotRef.current.encounters, questionId, questionIndex, answer, now());
      return result.ok && await commitOutcome(result.value);
    },
    async timeout(id, questionId) {
      const current = active(id)?.session;
      if (!current || !canWrite() || current.phase !== "question" || current.questions[current.currentQuestionIndex]?.question.id !== questionId) return false;
      const result = processTimeout(current, snapshotRef.current.encounters, now());
      return result.ok && await commitOutcome(result.value);
    },
    async advance(id, questionIndex) {
      const current = active(id)?.session;
      if (!current || !canWrite() || current.currentQuestionIndex !== questionIndex || current.status !== "in-progress") return false;
      const result = advanceSession(current, now());
      return result.ok && await commit({ id, session: result.value, suggestionVisible: false });
    },
    async abandon(id) {
      const current = active(id)?.session;
      if (!current || !canWrite()) return false;
      const result = abandonSession(current, now());
      return result.ok && await commit({ id, session: result.value, suggestionVisible: false });
    },
    async dismissSuggestion(id) {
      const current = snapshotRef.current.sessions.find((item) => item.id === id);
      if (!current?.suggestionVisible || !canWrite()) return false;
      const result = setExpansionSuggestion(current.session, "dismissed", now());
      return result.ok && await commit({ id, session: result.value, suggestionVisible: false });
    },
    takeCelebration,
    updateHistory(id, action, revision) {
      return changeData(revision, () => changeHistory(revision, id, action));
    },
    async enterResults(id, celebrate = true) {
      const current = active(id)?.session;
      if (!current || !canWrite() || current.status !== "completed" || current.phase !== "feedback") return false;
      const result = advanceSession(current, now());
      if (!result.ok) return false;
      const record = feedbackRecord(result.value);
      if (!await commit(record)) return false;
      celebration.current = celebrate ? record.session : null;
      return true;
    },
    async updateProfile(name) {
      if (!canWrite() || normalizeDisplayName(name) === null) return false;
      const previous = snapshotRef.current;
      busyRef.current = true;
      setPending(true);
      try {
        const result = await saveProfile(previous.metadata.revision, name, now());
        publish({ ...previous, ...result });
        return true;
      } catch (cause) { fail(cause); return false; }
      finally { busyRef.current = false; setPending(false); }
    },
    importQuestions(records, expectedRevision) {
      if (!nativeBank) return Promise.resolve(false);
      return changeData(expectedRevision, async (previous) => {
        const metadata = await addPersonalQuestions(expectedRevision, records);
        return { ...previous, metadata, personalQuestions: [...previous.personalQuestions, ...records] };
      });
    },
    async exportSnapshot() {
      if (!canWrite()) return null;
      busyRef.current = true;
      setPending(true);
      try { return await readStorage(); } catch (cause) { fail(cause); return null; }
      finally { busyRef.current = false; setPending(false); }
    },
    restoreData(backup, expectedRevision) {
      return changeData(expectedRevision, () => restoreBackup(expectedRevision, backup), true);
    },
    resetSavedData(scope, expectedRevision) {
      return changeData(expectedRevision, () => resetData(expectedRevision, scope));
    },
  };

  return <GameContext.Provider value={context}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const value = useContext(GameContext);
  if (!value) throw new Error("useGame must be used inside GameProvider");
  return value;
}
