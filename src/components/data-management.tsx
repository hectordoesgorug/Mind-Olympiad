"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Database } from "lucide-react";
import { audioDefaults, setAudio } from "@/lib/audio";
import { setAdvancement } from "./advancement-settings";
import { createBackup, validateBackup, type AppearancePreference, type BackupV1 } from "@/lib/persistence/backup";
import { backupFileLimit, downloadJson, readJsonFile } from "@/lib/persistence/files";
import type { ResetScope } from "@/lib/persistence/database";
import { useGame } from "./game-provider";
import { useThemePreference } from "./theme-provider";

const resetOptions: Readonly<Record<ResetScope, { title: string; description: string }>> = {
  progress: { title: "Reset Progress", description: "Remove encounter history, in-progress sessions and the current session and setup. Completed results (including final feedback) and abandoned games, profile, appearance and personal questions are preserved." },
  personal: { title: "Reset Personal Bank", description: "Remove all personal questions. Native questions, all saved game snapshots and history, encounters, profile and appearance are preserved." },
  all: { title: "Reset All Data", description: "Remove the profile, all sessions and history, encounter history, personal questions, current session and last setup. Return to Champion, System appearance, automatic advancement and sound effects on at 50%. Bundled native questions and unrelated browser storage are preserved." },
};

type Confirmation = { kind: "restore"; backup: BackupV1; revision: number } | { kind: "reset"; scope: ResetScope; revision: number };

function ConfirmationDialog({ title, children, pending, close }: { readonly title: string; readonly children: ReactNode; readonly pending: boolean; readonly close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => { const dialog = ref.current!; dialog.showModal(); return () => { dialog.close(); }; }, []);
  return <dialog ref={ref} className="confirmation-dialog data-dialog" aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); if (!pending) close(); }}><h2 id={titleId}>{title}</h2>{children}</dialog>;
}

export function DataManagement() {
  const { snapshot, ready, pending, exportSnapshot, restoreData, resetSavedData } = useGame();
  const { preference, setPreference } = useThemePreference();
  const [reading, setReading] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [appearanceFailure, setAppearanceFailure] = useState<{ preference: AppearancePreference; success: string } | null>(null);

  async function exportBackup() {
    const saved = await exportSnapshot();
    if (!saved) { setMessage({ text: "Backup could not read saved data.", error: true }); return; }
    const at = new Date().toISOString();
    try { downloadJson(createBackup(saved, preference, at), `mind-olympiad-backup-${at.slice(0, 10)}.json`, backupFileLimit); setMessage({ text: "Backup export prepared.", error: false }); }
    catch (error) { setMessage({ text: error instanceof Error ? error.message : "Backup export failed.", error: true }); }
  }

  async function inspect(file: File) {
    setReading(true); setMessage(null);
    try {
      const result = validateBackup(await readJsonFile(file, backupFileLimit));
      if (!result.valid) { setMessage({ text: result.error, error: true }); return; }
      setConfirmation({ kind: "restore", backup: result.backup, revision: snapshot.metadata.revision });
    } catch (error) { setMessage({ text: error instanceof Error ? error.message : "Backup could not be reviewed.", error: true }); }
    finally { setReading(false); }
  }

  function finishAppearance(target: AppearancePreference, success: string) {
    if (setPreference(target)) { setAppearanceFailure(null); setMessage({ text: success, error: false }); }
    else { setAppearanceFailure({ preference: target, success }); setMessage(null); }
  }

  async function confirm() {
    if (!confirmation) return;
    const operation = confirmation;
    const ok = operation.kind === "restore" ? await restoreData(operation.backup, operation.revision) : await resetSavedData(operation.scope, operation.revision);
    setConfirmation(null);
    if (!ok) { setMessage({ text: "The operation was not completed. Refresh saved state and review the operation again.", error: true }); return; }
    if (operation.kind === "restore") finishAppearance(operation.backup.appearance, "Backup restored. Player data and appearance were saved.");
    else if (operation.scope === "all") {
      const saved = setAdvancement("automatic");
      const audioSaved = setAudio(audioDefaults);
      const temporary = [!saved && "Gameplay", !audioSaved && "Audio"].filter(Boolean).join(" and ");
      finishAppearance("system", temporary
        ? "Player data reset. Some defaults apply until reload. Retry saving in " + temporary + "."
        : "All player data reset and System appearance saved.");
    } else setMessage({ text: operation.scope === "progress" ? "Progress reset." : "Personal bank reset.", error: false });
  }

  const beginReset = (scope: ResetScope) => { setMessage(null); setConfirmation({ kind: "reset", scope, revision: snapshot.metadata.revision }); };
  const title = confirmation?.kind === "restore" ? "Restore Backup" : confirmation ? resetOptions[confirmation.scope].title : "";

  return <section className="settings-panel data-panel" id="data-management" aria-labelledby="data-title">
    <div className="settings-panel-heading"><span className="settings-icon"><Database aria-hidden="true" size={22} /></span><span><h2 id="data-title">Data Management</h2><p>Save or replace local player data.</p></span></div>
    <h3>Backup and recovery</h3><p className="settings-footnote">Backups include player profile, appearance, personal questions, encounters and all saved games. Advancement and audio settings stay unchanged on restore. Files contain readable questions and answers. Keep them private.</p>
    <div className="data-actions"><button type="button" className="primary-button" disabled={!ready || reading} onClick={() => void exportBackup()}>Export Backup</button></div>
    <div className="data-form"><label htmlFor="backup-file">Restore Backup</label><input id="backup-file" type="file" accept=".json,application/json" disabled={!ready || reading} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void inspect(file); }} /><small>Compatible version-1 backup JSON, up to 128 MiB.</small></div>
    {reading && <p role="status">Validating backup…</p>}
    <div className="reset-section"><h3>Reset data</h3>{(Object.keys(resetOptions) as ResetScope[]).map((scope) => <div className="reset-row" key={scope} id={scope === "personal" ? "personal-reset" : undefined}><div><h4>{resetOptions[scope].title}</h4><p>{resetOptions[scope].description}</p></div><button type="button" className="danger-button" disabled={!ready || reading} onClick={() => beginReset(scope)}>{resetOptions[scope].title}</button></div>)}</div>
    {message && <p role={message.error ? "alert" : "status"} className={message.error ? "form-error" : "data-success"}>{message.text}</p>}
    {appearanceFailure && <section className="data-review" role="alert"><p>Player data was successfully saved, but the appearance preference could not be persisted. The database change has been retained.</p><button type="button" className="secondary-button" disabled={pending} onClick={() => finishAppearance(appearanceFailure.preference, appearanceFailure.success)}>Retry Appearance</button></section>}
    {confirmation && <ConfirmationDialog title={title} pending={pending} close={() => setConfirmation(null)}>
      {confirmation.kind === "restore" ? <><p>Restoration replaces your existing local player data. You may export your current backup first.</p><dl className="data-counts compact"><div><dt>Profiles</dt><dd>{confirmation.backup.profile ? 1 : 0}</dd></div><div><dt>Sessions</dt><dd>{confirmation.backup.sessions.length}</dd></div><div><dt>Encounters</dt><dd>{confirmation.backup.encounters.length}</dd></div><div><dt>Personal questions</dt><dd>{confirmation.backup.personalQuestions.length}</dd></div></dl><p>Appearance will be restored separately after the database transaction.</p><button type="button" className="secondary-button" disabled={!ready} onClick={() => void exportBackup()}>Export Current Backup</button>{message && <p role={message.error ? "alert" : "status"}>{message.text}</p>}</> : <p>{resetOptions[confirmation.scope].description} This action cannot be undone without a compatible backup.</p>}
      <div className="dialog-actions"><button type="button" className="secondary-button" autoFocus disabled={pending} onClick={() => setConfirmation(null)}>Cancel</button><button type="button" className="danger-button" disabled={!ready} onClick={() => void confirm()}>{confirmation.kind === "restore" ? "Confirm Restore" : `Confirm ${title}`}</button></div>
    </ConfirmationDialog>}
  </section>;
}
