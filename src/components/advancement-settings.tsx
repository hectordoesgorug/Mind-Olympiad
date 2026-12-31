"use client";

import { useSyncExternalStore } from "react";
import { FastForward } from "lucide-react";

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
    <section className="settings-panel data-panel" aria-labelledby="gameplay-title">
      <div className="settings-panel-heading">
        <span className="settings-icon"><FastForward aria-hidden="true" size={22} /></span>
        <div><h2 id="gameplay-title">Gameplay</h2><p>Choose how to continue after an answer.</p></div>
      </div>
      <div className="appearance-options">
        <label className="custom-bank-option">
          <input type="radio" name="advancement" checked={!manual} onChange={() => setAdvancement("automatic")} />
          <span>Automatic advancement<small>Continue after three seconds. Pause to review your answer.</small></span>
        </label>
        <label className="custom-bank-option">
          <input type="radio" name="advancement" checked={manual} onChange={() => setAdvancement("manual")} />
          <span>Manual advancement<small>Use Next Question or See Results when ready.</small></span>
        </label>
      </div>
      <p className="settings-footnote">{temporary ? "This preference is temporary." : "Saved in this browser."} Backups do not include or replace this preference.</p>
      {temporary && <p role="alert" className="form-error">Advancement preference could not be saved. This choice lasts until reload. <button type="button" className="secondary-button" onClick={() => setAdvancement(manual ? "manual" : "automatic")}>Retry saving</button></p>}
    </section>
  );
}
