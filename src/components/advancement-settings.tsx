"use client";

import { useSyncExternalStore } from "react";

const key = "mind-olympiad-advancement";
type Mode = "automatic" | "manual";
let unsaved: Mode | null = null;

function readMode(): Mode | "temporary-automatic" | "temporary-manual" {
  if (unsaved) return unsaved === "manual" ? "temporary-manual" : "temporary-automatic";
  try { return localStorage.getItem(key) === "manual" ? "manual" : "automatic"; }
  catch { return "temporary-automatic"; }
}

function subscribe(update: () => void) {
  window.addEventListener("storage", update);
  window.addEventListener(key, update);
  return () => {
    window.removeEventListener("storage", update);
    window.removeEventListener(key, update);
  };
}

export function setAdvancement(mode: Mode) {
  try {
    localStorage.setItem(key, mode);
    unsaved = null;
  } catch { unsaved = mode; }
  window.dispatchEvent(new Event(key));
  return !unsaved;
}

export function useAdvancement() {
  const value = useSyncExternalStore(subscribe, readMode, () => "automatic");
  return { manual: value.endsWith("manual"), temporary: value.startsWith("temporary-") };
}

export function AdvancementSettings() {
  const { manual, temporary } = useAdvancement();
  return (
    <section className="settings-panel data-panel compact-gameplay" aria-labelledby="gameplay-title">
      <h2 id="gameplay-title">Gameplay</h2>
      <div className="settings-segments" role="radiogroup" aria-label="Advancement">
        <label className="advancement-option">
          <input type="radio" name="advancement" aria-label="Automatic advancement" checked={!manual} onChange={() => setAdvancement("automatic")} />
          Automatic
        </label>
        <label className="advancement-option">
          <input type="radio" name="advancement" aria-label="Manual advancement" checked={manual} onChange={() => setAdvancement("manual")} />
          Manual
        </label>
      </div>
      <p className="settings-footnote">{manual ? "Select Next Question or See Results when ready." : "Continue after 3 seconds, with the option to pause and review."}</p>
      {temporary && <p role="alert" className="form-error">Advancement preference could not be saved. This choice lasts until reload. <button type="button" className="secondary-button" onClick={() => setAdvancement(manual ? "manual" : "automatic")}>Retry saving</button></p>}
    </section>
  );
}
