"use client";

import Link from "next/link";
import { History, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { StorageNotice } from "@/components/storage-notice";
import { classifyResult, gameCategoryLabel, gameModeDefinitions } from "@/lib/game";
import { latestHistory, resumable, sessionHref } from "@/lib/persistence/model";

export default function HistoryPage() {
  const { status, snapshot } = useGame();
  const records = latestHistory(snapshot.sessions);
  return <AppShell title="History" backHref="/" backLabel="Main menu">
    <section className="page-intro" aria-labelledby="history-title"><p className="eyebrow">A record of your journey</p><h1 id="history-title">Game history</h1><p>The latest 50 saved games, ordered by most recent update.</p></section>
    <StorageNotice />
    {status === "ready" && (records.length === 0 ? <section className="empty-state" aria-labelledby="history-empty-title">
      <span className="empty-state-icon"><History aria-hidden="true" size={27} /></span><h2 id="history-empty-title">No saved games yet</h2><p>Start a game to build your history.</p><Link className="button-link" href="/categories">Choose a category</Link><Sparkles aria-hidden="true" className="empty-decoration" size={16} />
    </section> : <ul className="history-list" aria-label="Saved games">{records.map(({ session }) => {
      const label = session.status === "completed" ? "Completed" : session.status === "abandoned" ? "Abandoned" : "In progress";
      const result = session.status === "completed" ? classifyResult(session.earnedPoints, session.maximumPossiblePoints) : null;
      return <li className="history-card" key={session.id}><div><h2>{gameCategoryLabel(session.categoryId)}</h2><p>{gameModeDefinitions[session.mode].label} · <time dateTime={session.updatedAt}>{new Date(session.updatedAt).toLocaleString()}</time></p><p>Score {session.earnedPoints} / {session.maximumPossiblePoints} · {result?.ok ? `${result.masteryPercent}% mastery` : `${session.answers.length} of ${session.questions.length} answered`}</p></div><div className="history-actions"><span className={`history-status status-${session.status}`}>{label}</span>{resumable(session) ? <Link className="secondary-button" href={sessionHref("play", session.id)}>{session.status === "completed" ? "Final feedback" : "Resume"}</Link> : session.status === "completed" && <Link className="secondary-button" href={sessionHref("result", session.id)}>View Results</Link>}</div></li>;
    })}</ul>)}
  </AppShell>;
}
