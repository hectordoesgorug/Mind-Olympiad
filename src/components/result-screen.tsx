"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Medal } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { StorageNotice } from "@/components/storage-notice";
import { validSessionId } from "@/lib/persistence/model";
import { getCategoryById } from "@/lib/catalog";
import { classifyResult, gameCategoryLabel } from "@/lib/game";

export function ResultScreen() {
  const router = useRouter();
  const params = useSearchParams();
  const { snapshot, status, ready, dismissSuggestion } = useGame();
  const requested = params.getAll("session");
  const id = requested.length === 0 ? snapshot.metadata.currentSessionId : requested.length === 1 && validSessionId(requested[0]) ? requested[0] : null;
  const record = snapshot.sessions.find((item) => item.id === id);
  const session = record?.session;
  if (!session || session.status !== "completed" || session.phase !== "results") {
    return <AppShell title="Results unavailable" backHref="/" backLabel="Main menu"><StorageNotice />{status === "ready" && <section className="empty-state"><h1>There are no results to show</h1><p>The requested saved result is unavailable. Check your game history.</p><Link className="button-link" href="/">Return to the main menu <ArrowRight aria-hidden="true" size={17} /></Link></section>}</AppShell>;
  }
  const category = getCategoryById(session.categoryId);
  const mainCategory = category?.parentId ? getCategoryById(category.parentId) : undefined;
  const result = classifyResult(session.earnedPoints, session.maximumPossiblePoints);
  if (!result.ok) return <AppShell title="Results unavailable" backHref="/" backLabel="Main menu"><section className="empty-state"><h1>Results could not be calculated</h1><Link className="button-link" href="/">Return to the main menu</Link></section></AppShell>;
  const mode = session.mode === "time-crunch" ? "Time Crunch" : session.mode === "one-piece" ? "One Piece" : session.mode === "no-choice" ? "No Choice" : "Standard";
  const repeatNames = session.repeatTracking.responsibleSubcategoryIds.map((id) => getCategoryById(id)?.name ?? id).join(", ");
  return <AppShell title="Game results" backHref="/" backLabel="Main menu"><StorageNotice /><section className="result-container" aria-labelledby="result-title"><div className="result-medal"><Medal aria-hidden="true" size={30} /></div><p className="eyebrow">{gameCategoryLabel(session.categoryId)} · {mode}</p><h1 id="result-title">{result.greeting}</h1><p className="result-encouragement">Every question is another chance to learn. Keep your curiosity in motion.</p><div className="score-card"><span className="score-label">Your score</span><strong className="earned-score">{session.earnedPoints}</strong><span className="score-maximum">out of {session.maximumPossiblePoints} points</span><div className="mastery-meter" role="progressbar" aria-label="Mastery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.masteryPercent}><span style={{ width: `${result.masteryPercent}%` }} /></div><strong className="mastery-value">{result.masteryPercent}% mastery</strong></div>
    {record?.suggestionVisible && <section className="expansion-suggestion result-suggestion" aria-label="Question bank expansion suggestion"><div><p className="eyebrow">A future option</p><h2>This bank may benefit from more variety</h2><p>You have encountered 5 or more questions from {repeatNames || category?.name || "this question bank"} in earlier games. A guided question-bank expansion workflow is planned; importing questions is not available yet.</p></div><button className="text-button" type="button" disabled={!ready} onClick={() => void dismissSuggestion(session.id)}>Dismiss</button></section>}
    <div className="result-actions"><button className="primary-button" type="button" onClick={() => router.push(mainCategory ? `/categories/${mainCategory.slug}?replay=${encodeURIComponent(session.id)}` : "/categories")}>Play Again <ArrowRight aria-hidden="true" size={18} /></button><Link className="secondary-button" href="/">Main Menu</Link></div><p className="memory-note">This result is saved in this browser. Deleting browser data can remove saved games.</p></section></AppShell>;
}
