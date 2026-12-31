"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, BookOpen, Crown, Landmark } from "lucide-react";
import { categoryStyle } from "@/lib/category-presentation";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { getCategoryById, getOrdinaryQuestionBanks, type CategoryRecord } from "@/lib/catalog";
import { selectGameQuestions, type GameMode, type SelectionResult } from "@/lib/game";
import { summarizeCoverage } from "@/lib/questions/coverage";
import { savedSetup, sessionHref, validSessionId, type SavedSetup } from "@/lib/persistence/model";
import { NativeNotice } from "./native-notice";
import { StorageNotice } from "@/components/storage-notice";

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
  return <Suspense fallback={<AppShell title={`${category.name} setup`} backHref="/categories" backLabel="All categories"><p role="status">Loading setup…</p></AppShell>}><SetupWithSavedSelection category={category} items={items} /></Suspense>;
}

function SetupWithSavedSelection({ category, items }: { readonly category: CategoryRecord; readonly items: readonly CategoryRecord[] }) {
  const { snapshot, state, nativeBank } = useGame();
  const params = useSearchParams();
  if (!nativeBank) return <AppShell title={category.name + " setup"} backHref="/categories" backLabel="All categories"><StorageNotice /><NativeNotice /></AppShell>;
  const id = params.get("replay");
  const replay = validSessionId(id) ? snapshot.sessions.find((record) => record.id === id && record.session.status === "completed" && record.session.phase === "results") : undefined;
  const candidate = replay ? savedSetup(replay.session) : state.lastSetup;
  const prior = candidate && items.some(({ id }) => id === candidate.categoryId) ? candidate : null;
  return <SetupForm key={JSON.stringify(prior)} category={category} items={items} prior={prior} />;
}

function SetupForm({ category, items, prior }: { readonly category: CategoryRecord; readonly items: readonly CategoryRecord[]; readonly prior: SavedSetup | null }) {
  const router = useRouter();
  const { state, status, ready, startGame, abandon, questions: pool } = useGame();
  const countsByBank = useMemo(() => summarizeCoverage("combined", pool).countsBySubcategory, [pool]);
  const [selectedBank, setSelectedBank] = useState(prior?.categoryId ?? items[0]?.id ?? "");
  const [mode, setMode] = useState<GameMode>(prior?.requestedMode ?? "standard");
  const [customBankIds, setCustomBankIds] = useState<readonly string[]>(prior?.customBankIds ?? []);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [message, setMessage] = useState("");
  const chosenCustomIds = selectedBank === "grand-custom" ? customBankIds : [];
  const forced = selectedBank === "grand-lightning";
  const effectiveMode = forced ? "time-crunch" : mode;
  // Mode affects order and presentation only. All modes use the same quotas.
  const coverageById = useMemo(
    () => new Map(items.map((child) => [
      child.id,
      selectGameQuestions(pool, child.id, "standard", child.id === "grand-custom" ? customBankIds : [], [], () => 0.5),
    ])),
    [items, pool, customBankIds],
  );
  const selectedCoverage = coverageById.get(selectedBank) ?? selectGameQuestions(pool, selectedBank, mode, chosenCustomIds, [], () => 0.5);
  const playable = selectedCoverage.ok;

  function toggleCustomBank(id: string) {
    setCustomBankIds((previous) => {
      if (previous.includes(id)) return previous.filter((bankId) => bankId !== id);
      return previous.length < 4 ? [...previous, id] : previous;
    });
  }

  async function begin() {
    const result = await startGame(selectedBank, mode, chosenCustomIds);
    if (!result.ok && result.error === "unfinished-session") {
      setConfirmReplace(true);
      return;
    }
    if (!result.ok) {
      if (result.error !== "storage") setMessage("This selection does not have enough distinct validated questions or a valid setup.");
      return;
    }
    setConfirmReplace(false);
    router.push(sessionHref("play", result.id));
  }

  async function abandonAndStart() {
    if (!state.session || !await abandon(state.session.id)) {
      setConfirmReplace(false);
      setMessage("The active game could not be abandoned. Please try again.");
      return;
    }
    await begin();
  }

  return (
    <AppShell title={`${category.name} setup`} backHref="/categories" backLabel="All categories">
      <StorageNotice />
      <div className="game-setup" style={categoryStyle(category.id)}>
        <h1 className="lobby-title"><span className="medallion" aria-hidden="true" />{category.name}</h1>
        <section className="setup-section" aria-labelledby="bank-heading">
          <div className="setup-heading"><h2 id="bank-heading">Game selection</h2><span>30 questions</span></div>
          <div className="subcategory-list" role="radiogroup" aria-label="Game selection">
            {items.map((child) => {
              const isOrdinary = child.type === "ordinary-bank";
              const selected = child.id === selectedBank;
              const coverage = coverageById.get(child.id)!;
              const ready = coverage.ok;
              const description = child.type === "subject-tournament" ? `${category.name} Tournament · pooled from the four sibling banks · 10 per difficulty · 600 points` : formatDescriptions[child.id];
              const Icon = child.type === "ordinary-bank" ? BookOpen : child.type === "subject-tournament" ? Landmark : Crown;
              return (
                <button className={`subcategory-card setup-bank-card${selected ? " is-selected" : ""}`} type="button" role="radio" aria-checked={selected} disabled={status === "loading"} key={child.id} onClick={() => { setSelectedBank(child.id); setMessage(""); }}>
                  <span className="subcategory-icon"><Icon aria-hidden="true" size={21} strokeWidth={1.7} /></span>
                  <span className="subcategory-copy"><span className="subcategory-type">{isOrdinary ? "Question bank" : child.type === "subject-tournament" ? "Subject tournament" : "Grand tournament format"}</span><strong>{child.name}</strong>{description && <span className="bank-status">{description}</span>}<span className={`bank-status${ready ? " is-ready" : ""}`}>{ready ? "Ready to play" : "Not ready"} · {coverageText(coverage)}</span></span>
                  <span className="mode-radio" aria-hidden="true" />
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
              const counts = countsByBank[item.id] ?? { easy: 0, medium: 0, hard: 0 };
              return <label className="custom-bank-option" key={item.id}><input type="checkbox" checked={checked} disabled={!checked && customBankIds.length === 4} onChange={() => toggleCustomBank(item.id)} /><span>{item.name}<small>{getCategoryById(item.parentId ?? "")?.name}</small><small>Easy {counts.easy} · Medium {counts.medium} · Hard {counts.hard}</small></span></label>;
            })}
          </div>
        </section>}
        <section className="setup-section" aria-labelledby="mode-heading">
          <div className="setup-heading"><h2 id="mode-heading">Game mode</h2><span>{forced ? "Lightning Mix requires Time Crunch" : "Choose your mode"}</span></div>
          <div className="mode-grid" role="radiogroup" aria-label="Game mode">
            {modes.map((item) => (
              <button className={`mode-card${effectiveMode === item.id ? " is-selected" : ""}`} type="button" role="radio" aria-checked={effectiveMode === item.id} disabled={status === "loading" || (forced && item.id !== "time-crunch")} key={item.id} onClick={() => setMode(item.id)}>
                <span className="mode-radio" aria-hidden="true" />
                <span className="mode-copy"><strong>{item.label}</strong><span>{item.id === "one-piece" ? "Randomized order · untimed multiple choice" : item.description}</span><small>{forced && item.id === "time-crunch" ? "7 seconds Easy, 10 Medium, 13 Hard." : selectedBank === "grand-expert" ? item.id === "time-crunch" ? "20 seconds per Hard question." : "30 Hard questions." : item.detail}</small></span>
              </button>
            ))}
          </div>
        </section>
        {message && <p className="form-error" role="alert">{message}</p>}
        <div className="setup-actions"><button className="primary-button" type="button" disabled={!playable || !ready} onClick={() => void begin()}>Begin Game <ArrowRight aria-hidden="true" size={18} /></button><span className="disabled-reason">{playable ? `Maximum ${selectedBank === "grand-expert" ? 900 : 600} points` : `Not ready: ${coverageText(selectedCoverage)}. Required distinct question quotas must be met.`}</span></div>
        <p className="informational-note">Game progress and encounter history are saved in this browser. Deleting browser data can remove saved games.</p>
      </div>
      {confirmReplace && <div className="dialog-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true" aria-labelledby="replace-title"><h2 id="replace-title">An unfinished game is active</h2><p>Resume the unfinished game before starting another, or abandon an in-progress game. Recorded encounters remain saved.</p><div className="dialog-actions"><button className="secondary-button" type="button" disabled={!ready} onClick={() => { if (state.session) router.push(sessionHref("play", state.session.id)); }}>Resume Game</button>{state.session?.status === "in-progress" && <button className="danger-button" type="button" disabled={!ready} onClick={() => void abandonAndStart()}>Abandon and Start New Game</button>}<button className="text-button" type="button" onClick={() => setConfirmReplace(false)}>Cancel</button></div></section></div>}
    </AppShell>
  );
}
