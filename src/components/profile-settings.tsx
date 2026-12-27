"use client";

import { useState } from "react";
import { UserRound } from "lucide-react";
import { useGame } from "@/components/game-provider";
import { StorageNotice } from "@/components/storage-notice";
import { displayNameLimit, normalizeDisplayName } from "@/lib/persistence/model";
import { loadNativeQuestionBank } from "@/lib/questions";

const nativeCount = loadNativeQuestionBank().questions.length;

export function ProfileSettings() {
  const { snapshot, status, ready, updateProfile } = useGame();
  const savedName = snapshot.profile?.displayName ?? "Champion";
  const [draft, setDraft] = useState<{ basedOn: string; value: string } | null>(null);
  const [message, setMessage] = useState("");
  const name = draft?.basedOn === savedName ? draft.value : savedName;

  async function save() {
    const normalized = normalizeDisplayName(name);
    if (normalized === null) { setMessage("Use 40 characters or fewer."); return; }
    if (await updateProfile(normalized)) { setDraft(null); setMessage("Profile saved."); }
  }

  return <section className="settings-panel profile-panel" aria-labelledby="profile-title">
    <div className="settings-panel-heading"><span className="settings-icon"><UserRound aria-hidden="true" size={22} /></span><span><h2 id="profile-title">Player profile</h2><p>Choose how the main menu greets you.</p></span></div>
    <StorageNotice />
    {status !== "loading" && <form className="profile-form" onSubmit={(event) => { event.preventDefault(); void save(); }}>
      <label htmlFor="display-name">Display name</label>
      <input id="display-name" value={status === "error" && !snapshot.profile ? "" : name} disabled={!ready} onChange={(event) => { setDraft({ basedOn: savedName, value: event.target.value }); setMessage(""); }} aria-describedby="display-name-help" autoComplete="off" />
      <small id="display-name-help">Up to {displayNameLimit} characters. Leave blank to use Champion.</small>
      <button className="primary-button" type="submit" disabled={!ready}>Save profile</button>
      {message && <p role={message === "Profile saved." ? "status" : "alert"} className={message === "Profile saved." ? "settings-footnote" : "form-error"}>{message}</p>}
    </form>}
    {status === "ready" && <p className="settings-footnote">Native questions: {nativeCount} · Personal questions: {snapshot.personalQuestions.length}</p>}
    <p className="settings-footnote">Your profile and games stay in this browser. Browser data deletion or eviction can remove them.</p>
  </section>;
}
