"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { playSound, stopGameSound } from "@/lib/audio";
import { ArrowRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { StorageNotice } from "@/components/storage-notice";
import { validSessionId } from "@/lib/persistence/model";
import { getCategoryById } from "@/lib/catalog";
import { classifyResult, gameCategoryLabel, gameModeDefinitions, resultStats, type Award, type GameSession } from "@/lib/game";
import { expansionHref } from "@/lib/questions/expansion";
import { ExpansionSuggestion } from "@/components/expansion-suggestion";

const awards = {
  subdued: { label: "Laurel emblem", count: 0, duration: 650, colors: [] },
  laurel: { label: "Golden laurel", count: 8, duration: 1100, colors: ["#e7ab31"] },
  bronze: { label: "Bronze medal", count: 18, duration: 1400, colors: ["#c57943", "#f5c453"] },
  silver: { label: "Silver medal", count: 32, duration: 1800, colors: ["#9daecb", "#efb736", "#dadfe8"] },
  trophy: { label: "Gold trophy", count: 55, duration: 2200, colors: ["#efb32e", "#fff4ce", "#c88718"] },
  perfect: { label: "Perfect Game", count: 80, duration: 2700, colors: ["#ffbf32", "#49b8ca", "#e56a74", "#9076ed", "#59cd97", "#ffe390"] },
};

function AwardStage({ session, award, perfect }: { session: GameSession; award: Award; perfect: boolean }) {
  const { takeCelebration } = useGame();
  const tier = perfect ? "perfect" : award;
  const { count, duration, colors } = awards[tier];
  const [initialSession] = useState(session);
  const [particles, setParticles] = useState<number | null>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let cancelled = false;
    let timer: number;
    const stop = () => setParticles(null);
    // Consume once after mount, including under Strict Mode's setup/cleanup probe.
    queueMicrotask(() => {
      if (cancelled || !takeCelebration(initialSession)) return;
      void playSound(tier === "perfect" ? "perfect" : tier === "trophy" ? "olympian" : "complete");
      if (motion.matches) return;
      setParticles(window.matchMedia("(max-width: 640px)").matches ? Math.ceil(count / 2) : count);
      timer = window.setTimeout(stop, duration);
      motion.addEventListener("change", stop);
      window.addEventListener("pagehide", stop);
      window.addEventListener("popstate", stop);
    });
    return () => {
      cancelled = true;
      stopGameSound();
      window.clearTimeout(timer);
      motion.removeEventListener("change", stop);
      window.removeEventListener("pagehide", stop);
      window.removeEventListener("popstate", stop);
    };
  }, [initialSession, takeCelebration, count, duration, tier]);

  return <div className="award-stage" data-tier={tier}>
    {particles !== null && <div className="celebration" aria-hidden="true">
      {Array.from({ length: particles }, (_, i) => {
        const star = tier === "laurel" || (perfect && i % 5 === 0);
        return <i key={i} className={star ? "burst" : undefined} style={{
          left: (3 + (i * 37 % 94)) + "%",
          top: star ? (12 + i * 23 % 68) + "%" : 0,
          background: star ? "#efb32e" : colors[i % colors.length],
          animationDelay: duration * ((i * 17) % 32) / 100 + "ms",
          animationDuration: duration * (48 + (i * 13) % 21) / 100 + "ms",
          "--drift": (i * 47 % 91 - 45) + "px",
        } as CSSProperties} />;
      })}
    </div>}
    <div className="award-art" aria-hidden="true" style={{ backgroundImage: 'url("/art/awards/' + (award === "subdued" ? "laurel" : award) + '.webp")' }} />
    <p className="award-caption"><span aria-hidden="true">&#10022;</span> {awards[tier].label} <span aria-hidden="true">&#10022;</span></p>
  </div>;
}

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
  const stats = resultStats(session);
  return <AppShell title="Game results" backHref="/" backLabel="Main menu">
    <StorageNotice />
    <section className="result-container" aria-labelledby="result-title">
      <p className="eyebrow">{gameCategoryLabel(session.categoryId)} &middot; {gameModeDefinitions[session.mode].label}</p>
      <AwardStage key={session.id} session={session} award={result.award} perfect={stats.perfect} />
      <h1 id="result-title">{result.greeting}</h1>
      <div className="score-card">
        <div className="result-score">
          <div><span className="score-label">Your score</span><strong className="earned-score">{session.earnedPoints}</strong><span className="score-maximum">out of {session.maximumPossiblePoints} points</span></div>
          <div>
            <strong>{result.masteryPercent}% mastery</strong>
            <div className="mastery-meter" role="progressbar" aria-label="Mastery" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.masteryPercent}><span style={{ width: `${result.masteryPercent}%` }} /></div>
            <span className="score-label">Weighted by points</span>
          </div>
        </div>
        <dl className="result-stats">
          <div><dt>Correct</dt><dd>{stats.correct} / {stats.total}</dd></div>
          <div><dt>Accuracy</dt><dd>{stats.accuracy}%</dd></div>
          <div><dt>Incorrect</dt><dd>{stats.incorrect}</dd></div>
          {(session.mode === "time-crunch" || stats.timeouts > 0) && <div><dt>Timeouts</dt><dd>{stats.timeouts}</dd></div>}
          <div><dt>Best streak</dt><dd>{stats.bestStreak}</dd></div>
        </dl>
      </div>
      {record?.suggestionVisible && <ExpansionSuggestion bankIds={session.repeatTracking.responsibleSubcategoryIds} result ready={ready} dismiss={() => void dismissSuggestion(session.id)} />}
      <div className="result-actions">
        <button className="primary-button" type="button" onClick={() => router.push(mainCategory && category ? `/categories/${mainCategory.slug}/${category.slug}?replay=${encodeURIComponent(session.id)}` : "/categories")}>Play Again <ArrowRight aria-hidden="true" size={18} /></button>
        <Link className="secondary-button" href="/">Main Menu</Link>
        <Link className="secondary-button" href={expansionHref(category?.type === "ordinary-bank" ? [category.id] : session.repeatTracking.responsibleSubcategoryIds)}>Generate Question Pack</Link>
      </div>
      <p className="memory-note">This result is saved in this browser. Deleting browser data can remove saved games.</p>
    </section>
  </AppShell>;
}
