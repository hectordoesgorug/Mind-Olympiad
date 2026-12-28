import { describe, expect, it } from "vitest";
import { abandonSession, advanceSession, selectOrdinaryQuestions, startSession, submitAnswer, type GameSession } from "@/lib/game";
import { makeCoverageFixture, makeSyntheticQuestion } from "@/lib/questions/fixtures/synthetic";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { createBackup, validateBackup } from "./backup";
import { emptyMetadata, savedSetup, type StorageSnapshot } from "./model";
import { readJsonFile } from "./files";

const at = "2026-12-27T03:00:00.000Z";
const native = loadNativeQuestionBank().questions;
const personal = makeCoverageFixture("personal", 10).filter((q) => q.subcategoryId === "sci-physics");
function started(id: string) {
  const selection = selectOrdinaryQuestions(personal, "sci-physics", "standard", [], () => 0.5);
  if (!selection.ok) throw new Error(selection.error);
  const result = startSession(id, "sci-physics", "standard", selection.questions, [], at);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function complete(session: GameSession) {
  for (let index = 0; index < 30; index++) {
    const current = session.questions[index];
    const answered = submitAnswer(session, [], current.question.id, index, { kind: "choice", displayedChoiceIndex: current.choiceOrder!.indexOf(current.question.correctChoiceIndex) }, at);
    if (!answered.ok) throw new Error(answered.error);
    session = answered.value.session;
    if (index < 29) { const next = advanceSession(session, at); if (!next.ok) throw new Error(next.error); session = next.value; }
  }
  return session;
}

const current = complete(started("game-final-feedback"));
const abandoned = Array.from({ length: 54 }, (_, i) => {
  const outcome = abandonSession(started(`game-history-${i}`), at);
  if (!outcome.ok) throw new Error(outcome.error);
  return { id: outcome.value.id, session: outcome.value, suggestionVisible: false };
});
const snapshot: StorageSnapshot = { metadata: { id: "app", revision: 432, currentSessionId: current.id, lastSetup: savedSetup(current) }, profile: { id: "player", displayName: "Test Player", createdAt: at, updatedAt: at }, sessions: [{ id: current.id, session: current, suggestionVisible: false }, ...abandoned], encounters: [{ questionId: current.questions[0].question.id, encounterCount: 2, lastEncounterAt: at }], personalQuestions: personal };
const backup = createBackup(snapshot, "dark", at);

describe("backup version 1", () => {
  it("restores every historical snapshot including a completed final feedback stage and omits revision", () => {
    expect(backup.sessions).toHaveLength(55);
    expect(backup).not.toHaveProperty("revision");
    expect(backup).not.toHaveProperty("nativeQuestions");
    const result = validateBackup(JSON.parse(JSON.stringify(backup)));
    expect(result.valid).toBe(true);
    if (result.valid) expect(result.snapshot).toEqual({ ...snapshot, metadata: { ...snapshot.metadata, revision: 0 } });
  });

  it("permits historical personal snapshots after a bank reset", () => {
    expect(validateBackup({ ...backup, personalQuestions: [] }).valid).toBe(true);
  });

  it("rejects invalid envelopes, references, duplicate keys, answers and permutations", () => {
    const record = backup.sessions[0];
    for (const input of [
      { ...backup, schemaVersion: 2 }, { ...backup, unsupported: "field" }, { ...backup, appearance: "other" }, { ...backup, exportedAt: "invalid" },
      { ...backup, profile: { ...backup.profile, displayName: " " } }, { ...backup, currentSessionId: "game-missing" }, { ...backup, lastSetup: null },
      { ...backup, sessions: [record, record] }, { ...backup, encounters: [...backup.encounters, ...backup.encounters] },
      { ...backup, personalQuestions: [...personal, personal[0]] }, { ...backup, personalQuestions: [{ ...personal[0], id: "native:wrong-origin" }] },
      { ...backup, personalQuestions: [...personal, { ...personal[0], id: "personal:duplicate-prompt" }] },
      { ...backup, sessions: [{ ...record, session: { ...record.session, earnedPoints: 123 } }] },
      { ...backup, sessions: [{ ...record, session: { ...record.session, questions: [{ ...record.session.questions[0], choiceOrder: [0, 0, 1, 2] }, ...record.session.questions.slice(1)] } }] },
      { ...backup, sessions: [{ ...record, session: { ...record.session, answers: [{ ...record.session.answers[0], typedAnswer: "bad" }, ...record.session.answers.slice(1)] } }] },
    ]) expect(validateBackup(input).valid).toBe(false);
  });

  it("retains a valid personal record whose prompt later exists in the native corpus", () => {
    const collision = makeSyntheticQuestion("personal", "collision", native[0].subcategoryId, "easy", { prompt: native[0].prompt });
    const restored = validateBackup({ ...backup, personalQuestions: [...personal, collision] });
    expect(restored.valid).toBe(true);
    if (restored.valid) expect(restored.snapshot.personalQuestions).toEqual([...personal, collision]);
  });

  it("represents an empty backup with valid default metadata", () => {
    const empty = { metadata: emptyMetadata, profile: null, sessions: [], encounters: [], personalQuestions: [] };
    expect(validateBackup(createBackup(empty, "system", at)).valid).toBe(true);
  });

  it("rejects oversized, malformed and non-UTF-8 files without truncating", async () => {
    await expect(readJsonFile(new File(['{"value":1}'], "large.json"), 5)).rejects.toThrow("limit");
    await expect(readJsonFile(new File(["{"], "malformed.json"), 1024)).rejects.toThrow("valid JSON");
    await expect(readJsonFile(new File([Uint8Array.from([0xff])], "encoding.json"), 1024)).rejects.toThrow("UTF-8");
    await expect(readJsonFile(new File(['{"value":1}'], "valid.json"), 1024)).resolves.toEqual({ value: 1 });
  });
});
