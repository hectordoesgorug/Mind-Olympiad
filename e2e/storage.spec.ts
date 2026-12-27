import { expect, test } from "@playwright/test";
import { installStorageTestModule } from "./persistence-helpers";
import { makeCoverageFixture, makeSyntheticQuestion } from "@/lib/questions/fixtures/synthetic";
import { abandonSession, advanceSession, selectOrdinaryQuestions, startSession, submitAnswer } from "@/lib/game";
import type { StoredSession } from "@/lib/persistence/model";
import nativePilot from "@/data/question-packs/native/general-science-pilot.v1.json";

const at = "2026-12-27T03:00:00.000Z";
const pool = makeCoverageFixture("native", 10);
function fixture(id: string): StoredSession {
  const selected = selectOrdinaryQuestions(pool, "sci-general", "standard", [], () => 0.5);
  if (!selected.ok) throw new Error(selected.error);
  const started = startSession(id, "sci-general", "standard", selected.questions, [], at);
  if (!started.ok) throw new Error(started.error);
  return { id, session: started.value, suggestionVisible: false };
}

test("real IndexedDB module initializes idempotently and atomically preserves sessions, profiles and encounters", async ({ page }) => {
  await page.goto("/about");
  await installStorageTestModule(page);
  const name = `m7-test-${crypto.randomUUID()}`;
  const initial = fixture("game-storage-test");
  const result = await page.evaluate(async ({ name, initial, at }) => {
    const api = window.__storageTest;
    const empty = await api.readStorage(name);
    const reopened = await api.readStorage(name);
    const profile = await api.saveProfile(0, "  Local Player  ", at, name);
    await api.saveGame(profile.metadata.revision, initial, undefined, name);
    const saved = await api.readStorage(name);
    return { empty, reopened, saved };
  }, { name, initial, at });
  expect(result.empty.sessions).toEqual([]);
  expect(result.empty).toEqual(result.reopened);
  expect(result.saved.profile?.displayName).toBe("Local Player");
  expect(result.saved.sessions).toEqual([initial]);
  expect(result.saved.encounters).toEqual([]);
  const first = initial.session.questions[0];
  const answered = submitAnswer(initial.session, [], first.question.id, 0, { kind: "choice", displayedChoiceIndex: first.choiceOrder!.indexOf(first.question.correctChoiceIndex) }, at);
  if (!answered.ok) throw new Error(answered.error);
  const update: StoredSession = { id: initial.id, session: answered.value.session, suggestionVisible: false };
  const encounter = answered.value.history[0];
  const revision = result.saved.metadata.revision;
  const interrupted = await page.evaluate(async ({ name, update, encounter, revision }) => {
    const api = window.__storageTest;
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) { if (this.name === "sessions") this.transaction.abort(); return original.apply(this, args); };
    let rejected = false;
    try { await api.saveGame(revision, update, encounter, name); } catch { rejected = true; }
    finally { IDBObjectStore.prototype.put = original; }
    return { rejected, saved: await api.readStorage(name) };
  }, { name, update, encounter, revision });
  expect(interrupted.rejected).toBe(true);
  expect(interrupted.saved).toEqual(result.saved);
  const committed = await page.evaluate(async ({ name, update, encounter, revision }) => {
    const api = window.__storageTest;
    const outcomes = await Promise.allSettled([api.saveGame(revision, update, encounter, name), api.saveGame(revision, update, encounter, name)]);
    return { outcomes: outcomes.map((outcome) => outcome.status), saved: await api.readStorage(name) };
  }, { name, update, encounter, revision });
  expect(committed.outcomes.sort()).toEqual(["fulfilled", "rejected"]);
  expect(committed.saved.sessions).toEqual([update]);
  expect(committed.saved.encounters).toEqual([encounter]);
  const abandoned = abandonSession(update.session, at);
  if (!abandoned.ok) throw new Error(abandoned.error);
  const second = fixture("game-storage-second");
  const stored = await page.evaluate(async ({ name, abandoned, second, revision }) => {
    const api = window.__storageTest;
    const meta = await api.saveGame(revision, abandoned, undefined, name);
    await api.saveGame(meta.revision, second, undefined, name);
    return api.readStorage(name);
  }, { name, abandoned: { id: initial.id, session: abandoned.value, suggestionVisible: false }, second, revision: committed.saved.metadata.revision });
  expect(stored.sessions.find((record) => record.id === initial.id)?.session.status).toBe("abandoned");
  expect(stored.metadata.currentSessionId).toBe(second.id);
  expect(stored.encounters).toEqual([encounter]);
  expect(stored.profile).toEqual(result.saved.profile);
  // Complete the second fixture using each existing domain transition and the actual storage API.
  let session = second.session;
  let history = stored.encounters;
  let rev = stored.metadata.revision;
  for (let index = 0; index < 30; index++) {
    const q = session.questions[index];
    const answer = submitAnswer(session, history, q.question.id, index, { kind: "choice", displayedChoiceIndex: q.choiceOrder!.indexOf(q.question.correctChoiceIndex) }, at);
    if (!answer.ok) throw new Error(answer.error);
    history = answer.value.history;
    const changed = history.find((item) => item.questionId === q.question.id)!;
    rev = await page.evaluate(async ({ name, rev, session, changed }) => (await window.__storageTest.saveGame(rev, { id: session.id, session, suggestionVisible: false }, changed, name)).revision, { name, rev, session: answer.value.session, changed });
    const next = advanceSession(answer.value.session, at);
    if (!next.ok) throw new Error(next.error);
    session = next.value;
    rev = await page.evaluate(async ({ name, rev, session }) => (await window.__storageTest.saveGame(rev, { id: session.id, session, suggestionVisible: false }, undefined, name)).revision, { name, rev, session });
  }
  const final = await page.evaluate(async (name) => window.__storageTest.readStorage(name), name);
  expect(final.sessions.find((record) => record.id === second.id)?.session).toMatchObject({ status: "completed", phase: "results", earnedPoints: 600 });
  expect(final.sessions.find((record) => record.id === initial.id)?.session.status).toBe("abandoned");
});

test("personal records are validated and collisions never replace native or personal data", async ({ page }) => {
  await page.goto("/about");
  await installStorageTestModule(page);
  const name = `m7-test-${crypto.randomUUID()}`;
  const personal = makeSyntheticQuestion("personal", "storage-example", "sci-general", "easy");
  const native = makeSyntheticQuestion("native", "storage-example", "sci-general", "easy");
  const invalid = { ...personal, id: "personal:invalid", choices: ["one"] };
  const nativeCollision = { ...personal, id: "personal:native-collision", prompt: nativePilot.questions[0].prompt };
  const result = await page.evaluate(async ({ name, personal, native, invalid, nativeCollision }) => {
    const api = window.__storageTest;
    const meta = await api.addPersonalQuestions(0, [personal], name);
    const rejected = [];
    for (const records of [[personal], [native], [invalid], [nativeCollision]]) {
      try { await api.addPersonalQuestions(meta.revision, records, name); rejected.push(false); } catch { rejected.push(true); }
    }
    return { rejected, snapshot: await api.readStorage(name) };
  }, { name, personal, native, invalid, nativeCollision });
  expect(result.rejected).toEqual([true, true, true, true]);
  expect(result.snapshot.personalQuestions).toEqual([personal]);
  expect(result.snapshot.metadata.revision).toBe(1);
});

test("corpus upgrades preserve excluded personal data while enforcing transactional admission and resets", async ({ page }) => {
  await page.goto("/about");
  const name = `m9-test-${crypto.randomUUID()}`;
  const personal = makeSyntheticQuestion("personal", "previous-release", "sci-physics", "easy");
  const earlier = makeSyntheticQuestion("native", "earlier-release", "sci-physics", "medium");
  const expanded = makeSyntheticQuestion("native", "expanded-release", "sci-physics", "hard", { prompt: personal.prompt.toUpperCase() });
  const pack = { format: "mind-olympiad-question-pack", schemaVersion: 1, subcategoryIds: ["sci-physics"] };
  await installStorageTestModule(page, [{ ...pack, questions: [earlier] }]);
  const original = await page.evaluate(async ({ name, personal, at }) => {
    const api = window.__storageTest;
    const profile = await api.saveProfile(0, "Upgrade Test", at, name);
    await api.addPersonalQuestions(profile.metadata.revision, [personal], name);
    return api.readStorage(name);
  }, { name, personal, at });
  await installStorageTestModule(page, [{ ...pack, questions: [earlier, expanded] }]);
  const unrelated = makeSyntheticQuestion("personal", "new-unrelated", "sci-physics", "easy");
  const outcomes = await page.evaluate(async ({ name, personal, unrelated, original }) => {
    const api = window.__storageTest;
    const loaded = await api.readStorage(name);
    const revision = loaded.metadata.revision;
    const rejected: boolean[] = [];
    for (const candidates of [[{ ...personal, prompt: "A changed prompt with the old identifier?" }], [{ ...personal, id: "personal:duplicate-native" }], [{ ...unrelated, choices: [] }], [unrelated, unrelated]]) {
      try { await api.addPersonalQuestions(revision, candidates, name); rejected.push(false); } catch { rejected.push(true); }
    }
    const beforeWrite = await api.readStorage(name);
    const interruptedPut = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) { if (this.name === "personal-questions") this.transaction.abort(); return interruptedPut.apply(this, args); };
    let interrupted = false;
    try { await api.addPersonalQuestions(revision, [unrelated], name); } catch { interrupted = true; }
    finally { IDBObjectStore.prototype.add = interruptedPut; }
    const afterAbort = await api.readStorage(name);
    const next = await api.addPersonalQuestions(revision, [unrelated], name);
    let stale = false;
    try { await api.addPersonalQuestions(original.metadata.revision, [{ ...unrelated, id: "personal:stale", prompt: "An unrelated stale write?" }], name); } catch { stale = true; }
    const added = await api.readStorage(name);
    const progress = await api.resetData(next.revision, "progress", name);
    const personalReset = await api.resetData(progress.metadata.revision, "personal", name);
    // A malformed stored record must still block loading; insert only into this isolated test database.
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("personal-questions", "readwrite");
        tx.objectStore("personal-questions").add({ ...personal, choices: [] });
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
    let invalidStored = false;
    try { await api.readStorage(name); } catch (error) { invalidStored = error instanceof api.StorageError && error.code === "inconsistent"; }
    return { loaded, rejected, beforeWrite, interrupted, afterAbort, stale, added, progress, personalReset, invalidStored };
  }, { name, personal, unrelated, original });
  expect(outcomes.loaded).toEqual(original);
  expect(outcomes.rejected).toEqual([true, true, true, true]);
  expect(outcomes.beforeWrite).toEqual(original);
  expect(outcomes.interrupted).toBe(true);
  expect(outcomes.afterAbort).toEqual(original);
  expect(outcomes.stale).toBe(true);
  expect(outcomes.added.personalQuestions).toEqual(expect.arrayContaining([personal, unrelated]));
  expect(outcomes.added.personalQuestions).toHaveLength(2);
  expect(outcomes.progress.personalQuestions).toEqual(outcomes.added.personalQuestions);
  expect(outcomes.personalReset.personalQuestions).toEqual([]);
  expect(outcomes.personalReset.profile).toEqual(original.profile);
  expect(outcomes.invalidStored).toBe(true);
});
