import { combineQuestionBanks, validateQuestionCollection, type QuestionRecord } from "@/lib/questions";
import { emptyMetadata, validSnapshot, type StorageSnapshot } from "./model";

export type AppearancePreference = "light" | "dark" | "system";
export function validAppearance(value: unknown): value is AppearancePreference {
  return value === "light" || value === "dark" || value === "system";
}

export interface BackupV1 {
  readonly format: "mind-olympiad-backup";
  readonly schemaVersion: 1;
  readonly exportedAt: string;
  readonly profile: StorageSnapshot["profile"];
  readonly appearance: AppearancePreference;
  readonly sessions: StorageSnapshot["sessions"];
  readonly encounters: StorageSnapshot["encounters"];
  readonly personalQuestions: StorageSnapshot["personalQuestions"];
  readonly currentSessionId: StorageSnapshot["metadata"]["currentSessionId"];
  readonly lastSetup: StorageSnapshot["metadata"]["lastSetup"];
}

export function createBackup(snapshot: StorageSnapshot, appearance: AppearancePreference, exportedAt: string): BackupV1 {
  return { format: "mind-olympiad-backup", schemaVersion: 1, exportedAt, appearance, profile: snapshot.profile, sessions: snapshot.sessions, encounters: snapshot.encounters, personalQuestions: snapshot.personalQuestions, currentSessionId: snapshot.metadata.currentSessionId, lastSetup: snapshot.metadata.lastSetup };
}

export type BackupValidation = { valid: true; backup: BackupV1; snapshot: StorageSnapshot } | { valid: false; error: string };

export function validateBackup(input: unknown, native: readonly QuestionRecord[]): BackupValidation {
  const fail = (error: string): BackupValidation => ({ valid: false, error });
  if (!input || typeof input !== "object" || Array.isArray(input)) return fail("Backup must be a JSON object.");
  const b = input as BackupV1;
  if (b.format !== "mind-olympiad-backup" || b.schemaVersion !== 1) return fail("Backup format or version is unsupported.");
  const keys = ["format", "schemaVersion", "exportedAt", "appearance", "profile", "sessions", "encounters", "personalQuestions", "currentSessionId", "lastSetup"];
  if (Object.keys(b).length !== keys.length || keys.some((key) => !Object.hasOwn(b, key))) return fail("Backup envelope has missing or unsupported fields.");
  if (typeof b.exportedAt !== "string" || !Number.isFinite(Date.parse(b.exportedAt)) || new Date(b.exportedAt).toISOString() !== b.exportedAt || !validAppearance(b.appearance)) return fail("Backup timestamp or appearance is invalid.");
  if (!Array.isArray(b.personalQuestions) || validateQuestionCollection(b.personalQuestions, "personal").validQuestions.length !== b.personalQuestions.length) return fail("Backup contains invalid or duplicate personal questions.");
  if (combineQuestionBanks(native, b.personalQuestions).personalQuestions.length !== b.personalQuestions.length) return fail("Backup personal questions conflict with the bundled native corpus. No records can be restored from this backup.");
  const snapshot = { metadata: { ...emptyMetadata, currentSessionId: b.currentSessionId, lastSetup: b.lastSetup }, profile: b.profile, sessions: b.sessions, encounters: b.encounters, personalQuestions: b.personalQuestions };
  if (!validSnapshot(snapshot)) return fail("Backup contains invalid or inconsistent saved player data.");
  return { valid: true, backup: b, snapshot };
}
