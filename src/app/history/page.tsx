"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { GameSession } from "@/lib/game";
import type { HistoryAction } from "@/lib/persistence/database";
import Link from "next/link";
import { Atom, BookOpen, Brain, Calculator, CirclePlay, Cpu, FlaskConical, Globe, History, Landmark, Palette, Sparkles, Trash2, Trophy, type LucideIcon } from "lucide-react";
import { getCategoryById } from "@/lib/catalog";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { StorageNotice } from "@/components/storage-notice";
import { gameCategoryLabel, gameModeDefinitions } from "@/lib/game";
import { latestHistory, resumable, sessionHref } from "@/lib/persistence/model";

const subjectIcons: Record<string, LucideIcon> = {
  science: FlaskConical, history: Landmark, "philosophy-society": Brain, "general-knowledge": Globe,
  mathematics: Calculator, technology: Cpu, "language-literature": BookOpen, "arts-culture": Palette, "sports-games": Trophy,
};

export default function HistoryPage() {
  const { status, snapshot, state, ready, pending, updateHistory, enterResults } = useGame();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [confirmation, setConfirmation] = useState<{
    session: GameSession; action: "delete" | "switch"; revision: number; final: boolean;
  } | null>(null);
  const [notice, setNotice] = useState("");
  const deleting = confirmation?.action === "delete";
  useEffect(() => {
    if (confirmation) dialog.current?.showModal();
  }, [confirmation]);

  useEffect(() => {
    if (status === "error" && !pending) document.querySelector<HTMLButtonElement>(".storage-notice button")?.focus();
  }, [status, pending]);

  async function apply(id: string, action: HistoryAction | "results", revision: number) {
    dialog.current?.close();
    setNotice("");
    const from = location.pathname + location.search;
    const saved = action === "results" ? await enterResults(id, false) : await updateHistory(id, action, revision);
    if (!saved || !heading.current || location.pathname + location.search !== from) return;
    if (action === "delete") {
      setNotice("Saved game deleted.");
      heading.current.focus();
    } else {
      router.push(sessionHref(action === "results" ? "result" : "play", id));
    }
  }

  function request(session: GameSession, action: "delete" | "resume") {
    const revision = snapshot.metadata.revision;
    if (action === "resume" && (!state.session || !resumable(state.session))) {
      void apply(session.id, action, revision);
      return;
    }
    setConfirmation({ session, action: action === "delete" ? action : "switch", revision, final: state.session?.status === "completed" });
  }

  const records = latestHistory(snapshot.sessions);
  return <AppShell title="History" backHref="/" backLabel="Main menu">
    <section className="page-intro" aria-labelledby="history-title"><p className="eyebrow">A record of your journey</p><h1 ref={heading} tabIndex={-1} id="history-title">Game history</h1><p>The latest 50 saved games, ordered by most recent update.</p></section>
    <StorageNotice />
    <span className="sr-only" role="status">{notice}</span>
    <dialog className="confirmation-dialog data-dialog" ref={dialog} aria-labelledby="history-confirm" aria-describedby="history-game history-effect" onClose={() => setConfirmation(null)}>
      {confirmation && <>
        <h2 id="history-confirm">{deleting ? "Delete saved game?" : "Switch games?"}</h2>
        <p id="history-game">{gameCategoryLabel(confirmation.session.categoryId)} &middot; {gameModeDefinitions[confirmation.session.mode].label} &middot; {new Date(confirmation.session.updatedAt).toLocaleString()} &middot; {confirmation.session.answers.length} of {confirmation.session.questions.length} answered</p>
        <p id="history-effect">{deleting ? "This will remove the saved game and its results from this browser. Only an earlier backup can restore them. Your question encounter history will be kept."
          : confirmation.final ? "This will close final feedback and keep your completed results, then resume the selected game."
          : "Your active game will be abandoned. You can resume it later from History."}</p>
        <div className="dialog-actions">
          <button type="button" className="secondary-button" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className={deleting ? "danger-button" : "primary-button"} disabled={!ready}
            onClick={() => void apply(confirmation.session.id, confirmation.action, confirmation.revision)}>{deleting ? "Delete Game" : "Switch and Resume"}</button>
        </div>
      </>}
    </dialog>
    {status === "ready" && (records.length === 0 ? <section className="empty-state" aria-labelledby="history-empty-title">
      <span className="empty-state-icon"><History aria-hidden="true" size={27} /></span><h2 id="history-empty-title">No saved games yet</h2><p>Start a game to build your history.</p><Link className="button-link" href="/categories">Choose a category</Link><Sparkles aria-hidden="true" className="empty-decoration" size={16} />
    </section> : <ul className="history-list" aria-label="Saved games">{records.map(({ session }) => {
      const label = session.status === "completed" ? "Completed" : session.status === "abandoned" ? "Abandoned" : "In progress";
      const subject = getCategoryById(session.categoryId)?.parentId;
      const Icon = session.categoryId === "sci-physics" ? Atom : subjectIcons[subject ?? ""] ?? Trophy;
      return <li className="history-card" key={session.id}>
        <div className="history-summary">
          <Icon aria-hidden="true" size={22} />
          <div>
            <h2>{gameCategoryLabel(session.categoryId)}</h2>
            <p>{gameModeDefinitions[session.mode].label} &middot; {session.status === "completed"
              ? `${session.earnedPoints} points` : `Question ${session.currentQuestionIndex + 1} of ${session.questions.length}`}</p>
            <span className={`history-status status-${session.status}`}>{label}</span>
            <time className="sr-only" dateTime={session.updatedAt}>{new Date(session.updatedAt).toLocaleString()}</time>
          </div>
        </div>
        <div className="history-actions">
          {resumable(session) && <Link className="secondary-button" href={sessionHref("play", session.id)}>
            <CirclePlay size={16} aria-hidden="true" />{session.status === "completed" ? "Resume final feedback" : "Resume"}
          </Link>}
          {session.status === "abandoned" && <button type="button" className="secondary-button" disabled={!ready} onClick={() => request(session, "resume")}>
            <CirclePlay size={16} aria-hidden="true" />Resume
          </button>}
          {session.status === "completed" && (session.phase === "results"
            ? <Link className="secondary-button" href={sessionHref("result", session.id)}>View Results</Link>
            : <button type="button" className="secondary-button" disabled={!ready} onClick={() => void apply(session.id, "results", snapshot.metadata.revision)}>View Results</button>)}
          <button type="button" className="danger-button" disabled={!ready} onClick={() => request(session, "delete")}>
            <Trash2 size={16} aria-hidden="true" />Delete
          </button>
        </div>
      </li>;
    })}</ul>)}
  </AppShell>;
}
