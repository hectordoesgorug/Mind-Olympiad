"use client";

import { createContext, Suspense, useContext, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { categoryStyle } from "@/lib/category-presentation";
import { AppShell } from "@/components/app-shell";
import { useGame } from "@/components/game-provider";
import { getCategoryById, getOrdinaryQuestionBanks, isOrdinaryQuestionBankId, type CategoryRecord } from "@/lib/catalog";
import { gameCategoryLabel, gameModeDefinitions, resolveGameSetup, selectGameQuestions, type GameMode, type SelectionResult } from "@/lib/game";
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
const ModeContext = createContext<{ draft: SavedSetup | null; setDraft: (draft: SavedSetup) => void }>({ draft: null, setDraft: () => {} });

export function SelectionFlow({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<SavedSetup | null>(null);
  return <ModeContext.Provider value={{ draft, setDraft }}>{children}</ModeContext.Provider>;
}

const descriptions: Record<GameMode, string> = {
  standard: "Untimed multiple choice",
  "time-crunch": "Timed multiple choice",
  "one-piece": "Shuffled order · untimed multiple choice",
  "no-choice": "Type the answer or an accepted exact alias.",
};

type Props = { category: CategoryRecord; items: readonly CategoryRecord[]; game?: CategoryRecord };

function medal(item: CategoryRecord) {
  const folder = item.type === "ordinary-bank" ? "subjects" : "tournaments";
  return <span className="medallion" aria-hidden="true" style={{ backgroundImage: `url("/art/${folder}/${item.id}.webp")` }} />;
}

function format(item: CategoryRecord, category: CategoryRecord) {
  return item.type === "subject-tournament" ? `${category.name} Tournament · pooled from the four sibling banks · 10 per difficulty · 600 points` : formatDescriptions[item.id];
}

function mixQuery(ids: readonly string[]) {
  const query = new URLSearchParams({ mix: "1" });
  for (const id of ids) query.append("bank", id);
  return "?" + query;
}

export function CategoryGameSetup(props: Props) {
  return <Suspense fallback={<AppShell title={props.category.name}><p role="status">Loading setup…</p></AppShell>}><SetupWithSavedSelection {...props} /></Suspense>;
}

function SetupWithSavedSelection({ category, items, game }: Props) {
  const { snapshot, state, nativeBank, status } = useGame();
  const params = useSearchParams();
  const router = useRouter();
  const parent = `/categories/${category.slug}`;
  const id = params.get("replay");
  const replay = validSessionId(id) && params.getAll("replay").length === 1
    ? snapshot.sessions.find((record) => record.id === id && record.session.status === "completed" && record.session.phase === "results")?.session
    : undefined;
  const target = items.find((item) => item.id === replay?.categoryId);
  const banks = params.getAll("bank");
  const custom = game?.id === "grand-custom";
  const invalidMix = custom && !replay && !resolveGameSetup(game.id, "standard", banks);
  let redirect: string | null = null;
  if (status !== "loading") {
    if (id !== null && (!target || (game && target.id !== game.id))) redirect = parent;
    else if (target && !game) redirect = `${parent}/${target.slug}?replay=${id}`;
    else if (invalidMix) redirect = parent + mixQuery([]);
  }
  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);
  if (!nativeBank || status === "loading" || redirect) return <AppShell title={category.name} backHref="/categories" backLabel="All categories"><StorageNotice /><NativeNotice /></AppShell>;

  const prior = replay ? savedSetup(replay) : state.lastSetup;
  if (!game) {
    const open = category.id === "grand-tournament" && params.has("mix");
    const ids = open ? banks : prior?.categoryId === "grand-custom" ? prior.customBankIds : [];
    const valid = ids.length <= 4 && new Set(ids).size === ids.length && ids.every(isOrdinaryQuestionBankId);
    return <SubjectPage category={category} items={items} open={open} ids={valid ? ids : []} />;
  }
  const ids = custom ? replay?.customBankIds ?? banks : [];
  const same = prior?.categoryId === game.id && prior.customBankIds.join() === ids.join();
  return <ModePage key={game.id + ids.join() + id} category={category} game={game} ids={ids} initial={same ? prior.requestedMode : game.id === "grand-lightning" ? "time-crunch" : "standard"} />;
}

function SubjectPage({ category, items, open, ids }: Props & { open: boolean; ids: readonly string[] }) {
  const { questions: pool } = useGame();
  const router = useRouter();
  const parent = `/categories/${category.slug}`;
  const [customBankIds, setCustomBankIds] = useState(ids);
  const countsByBank = useMemo(() => open ? summarizeCoverage("combined", pool).countsBySubcategory : null, [open, pool]);
  const custom = items.find((child) => child.id === "grand-custom");
  // Editing the mix does not affect the other tournaments' quotas.
  const coverage = useMemo(() => new Map(items.filter((child) => child !== custom).map((child) => [
    child.id, selectGameQuestions(pool, child.id, "standard", [], [], () => 0.5),
  ])), [custom, items, pool]);
  const mix = custom && selectGameQuestions(pool, custom.id, "standard", customBankIds, [], () => 0.5);

  function showPicker(ids: readonly string[]) {
    setCustomBankIds(ids);
    window.history.replaceState(null, "", parent + mixQuery(ids));
  }
  function toggleCustomBank(id: string) {
    if (customBankIds.includes(id)) showPicker(customBankIds.filter((bankId) => bankId !== id));
    else if (customBankIds.length < 4) showPicker([...customBankIds, id]);
  }
  useEffect(() => {
    if (open) document.getElementById("custom-heading")?.focus();
  }, [open]);

  return (
    <AppShell title="Choose a game" backHref="/categories" backLabel="All categories">
      <StorageNotice />
      <div className="game-setup" style={categoryStyle(category.id)}>
        <h1 className="lobby-title"><span className="medallion" aria-hidden="true" />{category.name}</h1>
        <section className="setup-section" aria-labelledby="bank-heading">
          <div className="setup-heading"><h2 id="bank-heading">Game selection</h2><span>30 questions</span></div>
          <div className="subcategory-list">
            {items.map((child) => {
              const result = child === custom ? mix! : coverage.get(child.id)!;
              const description = format(child, category);
              const content = <>
                {medal(child)}
                <span className="subcategory-copy">
                  <span className="subcategory-type">{child.type === "ordinary-bank" ? "Question bank" : child.type === "subject-tournament" ? "Subject tournament" : "Grand tournament format"}</span>
                  <strong>{child.name}</strong>
                  {description && <span className="bank-status">{description}</span>}
                  <span className={`bank-status${result.ok ? " is-ready" : ""}`}>{result.ok ? "Ready to play" : "Not ready"} · {coverageText(result)}</span>
                </span>
              </>;
              return child === custom
                ? <button type="button" className={`subcategory-card setup-bank-card${open ? " is-selected" : ""}`} key={child.id} aria-expanded={open} onClick={() => open ? document.getElementById("custom-heading")?.focus() : showPicker(customBankIds)}>{content}</button>
                : <Link className="subcategory-card setup-bank-card" key={child.id} href={`${parent}/${child.slug}`}>{content}</Link>;
            })}
          </div>
        </section>
        {open && custom && mix && <section className="setup-section" aria-labelledby="custom-heading">
          <div className="setup-heading"><h2 id="custom-heading" tabIndex={-1}>Custom Mix banks</h2><span>{customBankIds.length} of 4 selected</span></div>
          <p className="bank-status">Choose two to four ordinary banks. Scroll to browse all 36. {customBankIds.length ? `Selected: ${customBankIds.map((id) => getCategoryById(id)?.name).join(", ")}` : "No banks selected."}</p>
          <div className="custom-bank-picker" role="group" aria-label="Custom Mix banks">
            {getOrdinaryQuestionBanks().map((item) => {
              const checked = customBankIds.includes(item.id);
              const counts = countsByBank?.[item.id] ?? { easy: 0, medium: 0, hard: 0 };
              return <label className="custom-bank-option" key={item.id}><input type="checkbox" checked={checked} disabled={!checked && customBankIds.length === 4} onChange={() => toggleCustomBank(item.id)} /><span>{item.name}<small>{getCategoryById(item.parentId ?? "")?.name}</small><small>Easy {counts.easy} · Medium {counts.medium} · Hard {counts.hard}</small></span></label>;
            })}
          </div>
          <div className="setup-actions">
            <button type="button" className="primary-button" disabled={!mix.ok} onClick={() => router.push(parent + "/" + custom.slug + mixQuery(customBankIds))}>Continue to Mode</button>
            <span className="bank-status" role="status">{coverageText(mix)}</span>
          </div>
        </section>}
      </div>
    </AppShell>
  );
}

function ModePage({ category, game, ids: chosenCustomIds, initial }: { category: CategoryRecord; game: CategoryRecord; ids: readonly string[]; initial: GameMode }) {
  const router = useRouter();
  const { state, pending, ready, startGame, abandon, questions: pool } = useGame();
  const selectedBank = game.id;
  const forced = selectedBank === "grand-lightning";
  const expert = selectedBank === "grand-expert";
  const custom = selectedBank === "grand-custom";
  const { draft, setDraft } = useContext(ModeContext);
  const params = useSearchParams();
  const queryMode = params.get("mode");
  const sameDraft = draft?.categoryId === game.id && draft.customBankIds.join() === chosenCustomIds.join();
  const [mode, setMode] = useState<GameMode>(queryMode && Object.hasOwn(gameModeDefinitions, queryMode) && !forced ? queryMode as GameMode
    : sameDraft && !params.has("replay") ? draft.requestedMode : initial);
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [message, setMessage] = useState("");
  const selectedCoverage = selectGameQuestions(pool, selectedBank, mode, chosenCustomIds, [], () => 0.5);
  const playable = selectedCoverage.ok;
  const back = "/categories/" + category.slug + (custom ? mixQuery(chosenCustomIds) : "");
  const choices = forced ? [gameModeDefinitions["time-crunch"]] : Object.values(gameModeDefinitions);
  const timing = forced ? "7 seconds Easy, 10 Medium, 13 Hard." : expert ? "20 seconds per Hard question." : "10 seconds Easy, 15 Medium, 20 Hard.";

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
    <AppShell title="Choose a mode" backHref={back} backLabel={custom ? "Edit banks" : "Game selection"}>
      <StorageNotice />
      <div className="game-setup" style={categoryStyle(category.id)}>
        <h1 className="lobby-title">{medal(game)}{gameCategoryLabel(game.id)}</h1>
        <section className="setup-section" aria-labelledby="mode-heading">
          <div className="setup-heading"><h2 id="mode-heading">Game mode</h2><span>{forced ? "Lightning Mix requires Time Crunch" : "30 questions"}</span></div>
          <p className="format-detail">{format(game, category) ?? "10 Easy, 10 Medium, 10 Hard"}</p>
          {custom && <p>{chosenCustomIds.map((id) => getCategoryById(id)?.name).join(", ")}</p>}
          <div className="mode-grid" role="radiogroup" aria-label="Game mode">
            {choices.map(({ id, label }) => (
              <label className={`mode-card${forced || mode === id ? " is-selected" : ""}`} key={id}>
                <span className="medallion" aria-hidden="true" style={{ backgroundImage: `url("/art/modes/${id}.webp")` }} />
                <span className="mode-copy"><strong>{label}</strong><span>{descriptions[id]}</span>
                  <small>{id === "time-crunch" ? timing : expert ? "30 Hard questions." : id !== "one-piece" ? "Progressive difficulty" : "All 30 questions shuffled"}</small>
                </span>
                <input type="radio" name="mode" checked={forced || mode === id} disabled={confirmReplace || pending} onChange={() => {
                  setMode(id);
                  const query = new URLSearchParams(params);
                  query.set("mode", id);
                  window.history.replaceState(null, "", "?" + query);
                  setDraft({ categoryId: game.id, customBankIds: chosenCustomIds, requestedMode: id });
                }} />
              </label>
            ))}
          </div>
          <span className={`bank-status${playable ? " is-ready" : ""}`}>{playable ? "Ready to play" : "Not ready"} · {coverageText(selectedCoverage)}</span>
        </section>
        {message && <p className="form-error" role="alert">{message}</p>}
        <div className="setup-actions"><button className="primary-button" type="button" disabled={!playable || !ready} onClick={() => void begin()}>Begin Game</button><span className="disabled-reason">{playable ? `Maximum ${selectedBank === "grand-expert" ? 900 : 600} points` : `Not ready: ${coverageText(selectedCoverage)}. Required distinct question quotas must be met.`}</span></div>
        <p className="informational-note">Game progress and encounter history are saved in this browser. Deleting browser data can remove saved games.</p>
      </div>
      {confirmReplace && <div className="dialog-backdrop"><section className="confirmation-dialog" role="dialog" aria-modal="true" aria-labelledby="replace-title"><h2 id="replace-title">An unfinished game is active</h2><p>Resume the unfinished game before starting another, or abandon an in-progress game. Recorded encounters remain saved.</p><div className="dialog-actions"><button className="secondary-button" type="button" disabled={!ready} onClick={() => { if (state.session) router.push(sessionHref("play", state.session.id)); }}>Resume Game</button>{state.session?.status === "in-progress" && <button className="danger-button" type="button" disabled={!ready} onClick={() => void abandonAndStart()}>Abandon and Start New Game</button>}<button className="text-button" type="button" onClick={() => setConfirmReplace(false)}>Cancel</button></div></section></div>}
    </AppShell>
  );
}
