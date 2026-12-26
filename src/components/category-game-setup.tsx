"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Crown, Landmark } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import type { CategoryRecord } from "@/lib/catalog";
import type { GameMode } from "@/lib/game";

const bank = loadNativeQuestionBank();
const modes: readonly { id: GameMode; label: string; description: string; detail: string }[] = [
  { id: "standard", label: "Standard", description: "Progressive difficulty · untimed multiple choice", detail: "10 Easy, then 10 Medium, then 10 Hard questions." },
  { id: "time-crunch", label: "Time Crunch", description: "Progressive difficulty · timed multiple choice", detail: "10 seconds Easy, 15 Medium, and 20 Hard per question." },
  { id: "one-piece", label: "One Piece", description: "Randomized difficulty order · untimed multiple choice", detail: "All 30 questions are presented in a shuffled difficulty order." },
  { id: "no-choice", label: "No Choice", description: "Progressive difficulty · typed answers", detail: "Type the canonical answer or an accepted exact alias." },
];

export function CategoryGameSetup({ category, items }: { readonly category: CategoryRecord; readonly items: readonly CategoryRecord[] }) {
  const router = useRouter();
  const { state, startGame, abandon } = useGame();
  const ordinary = items.filter((child) => child.type === "ordinary-bank");
  const prior = state.lastSetup && items.some(({ id }) => id === state.lastSetup?.categoryId) ? state.lastSetup : null;
  const [selectedBank, setSelectedBank] = useState(prior?.categoryId ?? ordinary[0]?.id ?? "");
  const [mode, setMode] = useState<GameMode>(prior?.mode ?? "standard");
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [message, setMessage] = useState("");
  const playable = bank.playableBankIds.includes(selectedBank);

  function begin(replaceActive = false) {
    const result = startGame(selectedBank, mode, replaceActive);
    if (result === "unfinished-session") {
      setConfirmReplace(true);
      return;
    }
    if (result) {
      setMessage("This question bank does not have enough validated questions to start a game.");
      return;
    }
    setConfirmReplace(false);
    router.push("/play");
  }

  function abandonAndStart() {
    if (!abandon()) {
      setMessage("The active game could not be abandoned. Please try again.");
      return;
    }
    begin();
  }

  return (
    <AppShell title={`${category.name} setup`} backHref="/categories" backLabel="All categories">
      <section className="page-intro category-detail-intro" aria-labelledby="category-title">
        <p className="eyebrow">Choose your challenge</p>
        <h1 id="category-title">{category.name}</h1>
        <p>Select an ordinary question bank and game mode. Tournament formats are not playable yet.</p>
      </section>
      <section className="setup-section" aria-labelledby="bank-heading">
        <div className="setup-heading"><h2 id="bank-heading">Question bank</h2><span>30 questions · 10 per difficulty</span></div>
        <div className="subcategory-list" role="radiogroup" aria-label="Ordinary question bank">
          {items.map((child, index) => {
            const isOrdinary = child.type === "ordinary-bank";
            const selected = child.id === selectedBank;
            const ready = isOrdinary && bank.playableBankIds.includes(child.id);
            const childCounts = bank.coverage.native.countsBySubcategory[child.id] ?? { easy: 0, medium: 0, hard: 0 };
            const Icon = child.type === "ordinary-bank" ? BookOpen : child.type === "subject-tournament" ? Landmark : Crown;
            return (
              <button className={`subcategory-card setup-bank-card${selected ? " is-selected" : ""}${!isOrdinary ? " is-unavailable" : ""}`} type="button" role="radio" aria-checked={selected} disabled={!isOrdinary} key={child.id} onClick={() => { setSelectedBank(child.id); setMessage(""); }}>
                <span className="subcategory-icon"><Icon aria-hidden="true" size={21} strokeWidth={1.7} /></span>
                <span className="subcategory-copy"><span className="subcategory-type">{isOrdinary ? "Question bank" : child.type === "subject-tournament" ? "Subject tournament" : "Grand tournament format"}</span><strong>{child.name}</strong><span className={`bank-status${ready ? " is-ready" : ""}`}>{ready ? "Ready to play · 12 per difficulty" : isOrdinary ? `Not ready · Easy ${childCounts.easy}/10 · Medium ${childCounts.medium}/10 · Hard ${childCounts.hard}/10` : "Coming in a later milestone"}</span></span>
                <span className="subcategory-index">{String(index + 1).padStart(2, "0")}</span>
              </button>
            );
          })}
        </div>
      </section>
      <section className="setup-section" aria-labelledby="mode-heading">
        <div className="setup-heading"><h2 id="mode-heading">Game mode</h2><span>Standard selected by default</span></div>
        <div className="mode-grid" role="radiogroup" aria-label="Game mode">
          {modes.map((item) => (
            <button className={`mode-card${mode === item.id ? " is-selected" : ""}`} type="button" role="radio" aria-checked={mode === item.id} key={item.id} onClick={() => setMode(item.id)}>
              <span className="mode-radio" aria-hidden="true" />
              <span className="mode-copy"><strong>{item.label}</strong><span>{item.description}</span><small>{item.detail}</small></span>
            </button>
          ))}
        </div>
      </section>
      {message && <p className="form-error" role="alert">{message}</p>}
      <div className="setup-actions"><button className="primary-button" type="button" disabled={!playable} onClick={() => begin()}>Begin Game <ArrowRight aria-hidden="true" size={18} /></button>{!playable && <span className="disabled-reason">Select a bank with at least 10 questions at each difficulty.</span>}</div>
      <p className="informational-note">Game progress and encounter history are held in memory only. Refreshing or closing this app clears them.</p>
      {confirmReplace && <div className="dialog-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true" aria-labelledby="replace-title"><h2 id="replace-title">An unfinished game is active</h2><p>Resume that game, or abandon it before starting a new one? Its recorded encounters will be kept for this app session.</p><div className="dialog-actions"><button className="secondary-button" type="button" onClick={() => router.push("/play")}>Resume Game</button><button className="danger-button" type="button" onClick={abandonAndStart}>Abandon and Start New Game</button><button className="text-button" type="button" onClick={() => setConfirmReplace(false)}>Cancel</button></div></section></div>}
    </AppShell>
  );
}
