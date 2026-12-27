import { combineQuestionBanks, loadNativeQuestionBank, type QuestionRecord } from "@/lib/questions";
import { setExpansionSuggestion, type QuestionEncounter } from "@/lib/game";
import { emptyMetadata, normalizeDisplayName, resumable, savedSetup, validEncounter, validMetadata, validProfile, validStoredSession, type AppMetadata, type PlayerProfile, type StorageSnapshot, type StoredSession } from "./model";

export const DATABASE_NAME = "mind-olympiad";
export const DATABASE_VERSION = 1;
export const stores = { profile: "profile", sessions: "sessions", encounters: "question-encounters", personal: "personal-questions", metadata: "app-metadata" } as const;

export class StorageError extends Error {
  constructor(readonly code: "unavailable" | "blocked" | "inconsistent" | "conflict" | "write-failed", message: string) { super(message); this.name = "StorageError"; }
}

function inconsistent(): never { throw new StorageError("inconsistent", "Saved data is unrecognized or inconsistent. Your existing data has been preserved."); }
function conflict(): never { throw new StorageError("conflict", "Saved data changed in another tab. Refresh saved state before continuing."); }

function openDatabase(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let abandoned = false;
    let request: IDBOpenDBRequest;
    try { request = indexedDB.open(name, DATABASE_VERSION); }
    catch { reject(new StorageError("unavailable", "Browser storage is unavailable. Enable IndexedDB and retry.")); return; }
    request.onupgradeneeded = (event) => {
      if (abandoned) { request.transaction?.abort(); return; }
      if (event.oldVersion === 0) {
        const db = request.result;
        db.createObjectStore(stores.profile, { keyPath: "id" });
        db.createObjectStore(stores.sessions, { keyPath: "id" }).createIndex("updatedAt", "session.updatedAt");
        db.createObjectStore(stores.encounters, { keyPath: "questionId" });
        db.createObjectStore(stores.personal, { keyPath: "id" });
        db.createObjectStore(stores.metadata, { keyPath: "id" });
      }
    };
    request.onblocked = () => { abandoned = true; reject(new StorageError("blocked", "Browser storage is blocked by another tab. Close the other tab and retry.")); };
    request.onerror = () => reject(new StorageError(request.error?.name === "VersionError" ? "inconsistent" : "unavailable", "Saved storage could not be opened. Existing data has been preserved."));
    request.onsuccess = () => {
      const db = request.result;
      if (abandoned) { db.close(); return; }
      if (Object.values(stores).some((store) => !db.objectStoreNames.contains(store))) { db.close(); reject(new StorageError("inconsistent", "Saved storage has an unexpected schema.")); return; }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

function value<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function transaction<T>(name: string, storeNames: string[], mode: IDBTransactionMode, work: (tx: IDBTransaction) => Promise<T>): Promise<T> {
  const db = await openDatabase(name);
  try {
    const tx = db.transaction(storeNames, mode);
    const completed = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"));
    });
    // An aborted request can reject before the caller reaches the completion await.
    void completed.catch(() => {});
    try {
      const result = await work(tx);
      await completed;
      return result;
    } catch (error) {
      try { tx.abort(); } catch { /* Transaction already ended. */ }
      await completed.catch(() => {});
      throw error;
    }
  } catch (error) {
    if (error instanceof StorageError) throw error;
    throw new StorageError(mode === "readwrite" ? "write-failed" : "unavailable", mode === "readwrite" ? "The save failed. Refresh saved state and try again." : "Saved data could not be loaded. Please retry.");
  } finally { db.close(); }
}

function validatedPersonal(input: unknown[]): QuestionRecord[] {
  const combined = combineQuestionBanks(loadNativeQuestionBank().questions, input);
  if (combined.personalQuestions.length !== input.length) inconsistent();
  return [...combined.personalQuestions];
}

export async function readStorage(name = DATABASE_NAME): Promise<StorageSnapshot> {
  return transaction(name, Object.values(stores), "readonly", async (tx) => {
    const [metadataRows, profiles, sessions, encounters, personal] = await Promise.all([stores.metadata, stores.profile, stores.sessions, stores.encounters, stores.personal].map((store) => value(tx.objectStore(store).getAll())));
    if (metadataRows.length > 1 || profiles.length > 1 || (metadataRows.length === 0 && (profiles.length || sessions.length || encounters.length || personal.length))) inconsistent();
    const metadata: unknown = metadataRows[0] ?? emptyMetadata;
    if (!validMetadata(metadata) || !sessions.every(validStoredSession) || !encounters.every(validEncounter) || !profiles.every(validProfile)) inconsistent();
    const unfinished = sessions.filter((record) => resumable(record.session));
    if (unfinished.length > 1 || (unfinished.length && unfinished[0].id !== metadata.currentSessionId)) inconsistent();
    if (metadata.currentSessionId !== null && !sessions.some((record) => record.id === metadata.currentSessionId && record.session.status !== "abandoned")) inconsistent();
    return { metadata, profile: profiles[0] ?? null, sessions, encounters, personalQuestions: validatedPersonal(personal) };
  });
}

async function checkedMetadata(tx: IDBTransaction, expectedRevision: number): Promise<AppMetadata> {
  const record: unknown = await value(tx.objectStore(stores.metadata).get("app")) ?? emptyMetadata;
  if (!validMetadata(record)) inconsistent();
  if (record.revision !== expectedRevision) conflict();
  return record;
}

/** Update the active session, metadata, and only the changed encounter in one commit. */
export async function saveGame(expectedRevision: number, record: StoredSession, encounter?: QuestionEncounter, name = DATABASE_NAME): Promise<AppMetadata> {
  if (!validStoredSession(record) || (encounter && !validEncounter(encounter))) inconsistent();
  return transaction(name, [stores.sessions, stores.encounters, stores.metadata], "readwrite", async (tx) => {
    const metadata = await checkedMetadata(tx, expectedRevision);
    const sessions = tx.objectStore(stores.sessions);
    const existing: unknown = await value(sessions.get(record.id));
    if (existing === undefined) {
      if (record.session.status !== "in-progress" || record.session.phase !== "question" || record.session.answers.length || encounter) inconsistent();
      if (metadata.currentSessionId) {
        const current: unknown = await value(sessions.get(metadata.currentSessionId));
        if (!validStoredSession(current)) inconsistent();
        if (resumable(current.session)) conflict();
      }
      await value(sessions.add(record));
    } else {
      if (!validStoredSession(existing)) inconsistent();
      const previous = existing.session;
      const next = record.session;
      if (previous.phase === "results" && existing.suggestionVisible && !record.suggestionVisible && !encounter) {
        const dismissal = setExpansionSuggestion(previous, "dismissed", next.updatedAt);
        if (!dismissal.ok || JSON.stringify(dismissal.value) !== JSON.stringify(next)) inconsistent();
        await value(sessions.put(record));
        const nextMetadata = { ...metadata, revision: metadata.revision + 1 };
        await value(tx.objectStore(stores.metadata).put(nextMetadata));
        return nextMetadata;
      }
      if (metadata.currentSessionId !== record.id || !resumable(existing.session)) conflict();
      if (JSON.stringify(previous.questions) !== JSON.stringify(next.questions) || JSON.stringify(savedSetup(previous)) !== JSON.stringify(savedSetup(next)) || JSON.stringify(previous.answers) !== JSON.stringify(next.answers.slice(0, previous.answers.length))) inconsistent();
      const added = next.answers.length - previous.answers.length;
      if (added === 1 && encounter) {
        const answer = next.answers.at(-1)!;
        const encounters = tx.objectStore(stores.encounters);
        const prior: unknown = await value(encounters.get(answer.questionId));
        if (prior !== undefined && !validEncounter(prior)) inconsistent();
        if (encounter.questionId !== answer.questionId || encounter.lastEncounterAt !== answer.answeredAt || encounter.encounterCount !== (prior?.encounterCount ?? 0) + 1) conflict();
        await value(encounters.put(encounter));
      } else if (added !== 0 || encounter) inconsistent();
      await value(sessions.put(record));
    }
    const nextMetadata: AppMetadata = { ...metadata, revision: metadata.revision + 1, currentSessionId: record.session.status === "abandoned" ? null : record.id, lastSetup: savedSetup(record.session) };
    await value(tx.objectStore(stores.metadata).put(nextMetadata));
    return nextMetadata;
  });
}

export async function saveProfile(expectedRevision: number, displayName: string, at: string, name = DATABASE_NAME): Promise<{ profile: PlayerProfile; metadata: AppMetadata }> {
  const normalized = normalizeDisplayName(displayName);
  if (normalized === null) throw new StorageError("write-failed", "Display name must contain at most 40 characters.");
  return transaction(name, [stores.profile, stores.metadata], "readwrite", async (tx) => {
    const metadata = await checkedMetadata(tx, expectedRevision);
    const profileStore = tx.objectStore(stores.profile);
    const prior: unknown = await value(profileStore.get("player"));
    if (prior !== undefined && !validProfile(prior)) inconsistent();
    const profile: PlayerProfile = { id: "player", displayName: normalized, createdAt: prior?.createdAt ?? at, updatedAt: at };
    if (!validProfile(profile)) inconsistent();
    const nextMetadata = { ...metadata, revision: metadata.revision + 1 };
    await value(profileStore.put(profile));
    await value(tx.objectStore(stores.metadata).put(nextMetadata));
    return { profile, metadata: nextMetadata };
  });
}

/** Add validated personal-origin records without replacing any existing record. */
export async function addPersonalQuestions(expectedRevision: number, records: readonly unknown[], name = DATABASE_NAME): Promise<AppMetadata> {
  return transaction(name, [stores.personal, stores.metadata], "readwrite", async (tx) => {
    const metadata = await checkedMetadata(tx, expectedRevision);
    const personal = tx.objectStore(stores.personal);
    const existing = validatedPersonal(await value(personal.getAll()));
    const combined = validatedPersonal([...existing, ...records]);
    for (const record of combined.slice(existing.length)) await value(personal.add(record));
    const nextMetadata = { ...metadata, revision: metadata.revision + 1 };
    await value(tx.objectStore(stores.metadata).put(nextMetadata));
    return nextMetadata;
  });
}
