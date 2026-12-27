"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpen, Crown, Landmark } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { getCategoryById, getOrdinaryQuestionBanks, type CategoryRecord } from "@/lib/catalog";
import { selectGameQuestions, type GameMode, type SelectionResult } from "@/lib/game";
import { combineQuestionBanks } from "@/lib/questions/combine";

const bank = loadNativeQuestionBank();
const pool = combineQuestionBanks(bank.questions, []).questions;
const formatDescriptions: Readonly<Record<string, string>> = {
  "grand-all": "All ordinary banks · 10 Easy, 10 Medium, 10 Hard · 600 points",
  "grand-svsh": "Science, Mathematics, Technology vs History, Philosophy & Society, Language & Literature, Arts & Culture · 5 per group per difficulty · 600 points",
  "grand-lightning": "All ordinary banks · forced Time Crunch · 7/10/13 seconds · 600 points",
  "grand-expert": "All ordinary banks · 30 Hard questions · 900 points",
  "grand-custom": "Choose 2–4 ordinary banks · 10 per difficulty · 600 points",
};

function coverageText(result: SelectionResult) {
  if (!result.buckets) return "Choose 2–4 distinct ordinary banks";
  return result.buckets.map(({ difficulty, group, available, required }) => `${group ? `${group} ` : ""}${difficulty[0].toUpperCase()}${difficulty.slice(1)} ${available}/${required}`).join(" · ");
}
const modes: readonly { id: GameMode; label: string; description: string; detail: string }[] = [
  { id: "standard", label: "Standard", description: "Progressive difficulty · untimed multiple choice", detail: "10 Easy, then 10 Medium, then 10 Hard questions." },
  { id: "time-crunch", label: "Time Crunch", description: "Progressive difficulty · timed multiple choice", detail: "10 seconds Easy, 15 Medium, and 20 Hard per question." },
  { id: "one-piece", label: "One Piece", description: "Randomized difficulty order · untimed multiple choice", detail: "All 30 questions are presented in a shuffled difficulty order." },
  { id: "no-choice", label: "No Choice", description: "Progressive difficulty · typed answers", detail: "Type the canonical answer or an accepted exact alias." },
];

export function CategoryGameSetup({ category, items }: { readonly category: CategoryRecord; readonly items: readonly CategoryRecord[] }) {
  const router = useRouter();
  const { state, startGame, abandon } = useGame();
  const prior = state.lastSetup && items.some(({ id }) => id === state.lastSetup?.categoryId) ? state.lastSetup : null;
  const [selectedBank, setSelectedBank] = useState(prior?.categoryId ?? items[0]?.id ?? "");
  const [mode, setMode] = useState<GameMode>(prior?.requestedMode ?? "standard");
  const [customBankIds, setCustomBankIds] = useState<readonly string[]>(prior?.customBankIds ?? []);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [message, setMessage] = useState("");
  const chosenCustomIds = selectedBank === "grand-custom" ? customBankIds : [];
  const forced = selectedBank === "grand-lightning";
  const effectiveMode = forced ? "time-crunch" : mode;
  const selectedCoverage = selectGameQuestions(pool, selectedBank, mode, chosenCustomIds, [], () => 0.5);
  const playable = selectedCoverage.ok;

  function toggleCustomBank(id: string) {
    setCustomBankIds((previous) => {
      if (previous.includes(id)) return previous.filter((bankId) => bankId !== id);
      return previous.length < 4 ? [...previous, id] : previous;
    });
  }

  function begin() {
    const result = startGame(selectedBank, mode, chosenCustomIds);
    if (result === "unfinished-session") {
      setConfirmReplace(true);
      return;
    }
    if (result) {
      setMessage("This selection does not have enough distinct validated questions or a valid setup.");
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
        <p>Choose a question bank or tournament format and a game mode.</p>
      </section>
      <section className="setup-section" aria-labelledby="bank-heading">
        <div className="setup-heading"><h2 id="bank-heading">Game selection</h2><span>30 questions</span></div>
        <div className="subcategory-list" role="radiogroup" aria-label="Game selection">
          {items.map((child, index) => {
            const isOrdinary = child.type === "ordinary-bank";
            const selected = child.id === selectedBank;
            const coverage = selectGameQuestions(pool, child.id, mode, child.id === "grand-custom" ? customBankIds : [], [], () => 0.5);
            const ready = coverage.ok;
            const description = child.type === "subject-tournament" ? `${category.name} Tournament · pooled from the four sibling banks · 10 per difficulty · 600 points` : formatDescriptions[child.id];
            const Icon = child.type === "ordinary-bank" ? BookOpen : child.type === "subject-tournament" ? Landmark : Crown;
            return (
              <button className={`subcategory-card setup-bank-card${selected ? " is-selected" : ""}`} type="button" role="radio" aria-checked={selected} key={child.id} onClick={() => { setSelectedBank(child.id); setMessage(""); }}>
                <span className="subcategory-icon"><Icon aria-hidden="true" size={21} strokeWidth={1.7} /></span>
                <span className="subcategory-copy"><span className="subcategory-type">{isOrdinary ? "Question bank" : child.type === "subject-tournament" ? "Subject tournament" : "Grand tournament format"}</span><strong>{child.name}</strong>{description && <span className="bank-status">{description}</span>}<span className={`bank-status${ready ? " is-ready" : ""}`}>{ready ? "Ready to play" : "Not ready"} · {coverageText(coverage)}</span></span>
                <span className="subcategory-index">{String(index + 1).padStart(2, "0")}</span>
              </button>
            );
          })}
        </div>
      </section>
      {selectedBank === "grand-custom" && <section className="setup-section" aria-labelledby="custom-heading">
        <div className="setup-heading"><h2 id="custom-heading">Custom Mix banks</h2><span>{customBankIds.length} of 4 selected</span></div>
        <p className="bank-status">Choose two to four ordinary banks. Scroll to browse all 36. {customBankIds.length ? `Selected: ${customBankIds.map((id) => getCategoryById(id)?.name).join(", ")}` : "No banks selected."}</p>
        <div className="custom-bank-picker" role="group" aria-label="Custom Mix banks">
          {getOrdinaryQuestionBanks().map((item) => {
            const checked = customBankIds.includes(item.id);
            const counts = bank.coverage.native.countsBySubcategory[item.id] ?? { easy: 0, medium: 0, hard: 0 };
            return <label className="custom-bank-option" key={item.id}><input type="checkbox" checked={checked} disabled={!checked && customBankIds.length === 4} onChange={() => toggleCustomBank(item.id)} /><span>{item.name}<small>{getCategoryById(item.parentId ?? "")?.name}</small><small>Easy {counts.easy} · Medium {counts.medium} · Hard {counts.hard}</small></span></label>;
          })}
        </div>
      </section>}
      <section className="setup-section" aria-labelledby="mode-heading">
        <div className="setup-heading"><h2 id="mode-heading">Game mode</h2><span>{forced ? "Lightning Mix requires Time Crunch" : "Choose your mode"}</span></div>
        <div className="mode-grid" role="radiogroup" aria-label="Game mode">
          {modes.map((item) => (
            <button className={`mode-card${effectiveMode === item.id ? " is-selected" : ""}`} type="button" role="radio" aria-checked={effectiveMode === item.id} disabled={forced && item.id !== "time-crunch"} key={item.id} onClick={() => setMode(item.id)}>
              <span className="mode-radio" aria-hidden="true" />
              <span className="mode-copy"><strong>{item.label}</strong><span>{item.id === "one-piece" ? "Randomized order · untimed multiple choice" : item.description}</span><small>{forced && item.id === "time-crunch" ? "7 seconds Easy, 10 Medium, 13 Hard." : selectedBank === "grand-expert" ? item.id === "time-crunch" ? "20 seconds per Hard question." : "30 Hard questions." : item.detail}</small></span>
            </button>
          ))}
        </div>
      </section>
      {message && <p className="form-error" role="alert">{message}</p>}
      <div className="setup-actions"><button className="primary-button" type="button" disabled={!playable} onClick={begin}>Begin Game <ArrowRight aria-hidden="true" size={18} /></button><span className="disabled-reason">{playable ? `Maximum ${selectedBank === "grand-expert" ? 900 : 600} points` : `Not ready: ${coverageText(selectedCoverage)}. Required distinct question quotas must be met.`}</span></div>
      <p className="informational-note">Game progress and encounter history are held in memory only. Refreshing or closing this app clears them.</p>
      {confirmReplace && <div className="dialog-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true" aria-labelledby="replace-title"><h2 id="replace-title">An unfinished game is active</h2><p>Resume that game, or abandon it before starting a new one? Its recorded encounters will be kept for this app session.</p><div className="dialog-actions"><button className="secondary-button" type="button" onClick={() => router.push("/play")}>Resume Game</button><button className="danger-button" type="button" onClick={abandonAndStart}>Abandon and Start New Game</button><button className="text-button" type="button" onClick={() => setConfirmReplace(false)}>Cancel</button></div></section></div>}
    </AppShell>
  );
}
