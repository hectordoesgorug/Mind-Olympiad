"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

export type AppearancePreference = "light" | "dark" | "system";
const STORAGE_KEY = "mind-olympiad-appearance";

interface ThemeContextValue {
  readonly preference: AppearancePreference;
  readonly setPreference: (preference: AppearancePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
let memoryPreference: AppearancePreference | null = null;
const listeners = new Set<() => void>();

function readPreference(): AppearancePreference {
  if (memoryPreference) return memoryPreference;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") return saved;
  } catch {
    // Storage can be disabled; appearance still works for the current page.
  }
  return "system";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      memoryPreference = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function notifyPreferenceChange() {
  for (const listener of listeners) listener();
}

function applyAppearance(preference: AppearancePreference, systemIsDark: boolean) {
  document.documentElement.dataset.theme = preference === "system" ? (systemIsDark ? "dark" : "light") : preference;
  document.documentElement.dataset.appearance = preference;
}

export function ThemeProvider({ children }: Readonly<{ children: React.ReactNode }>) {
  const preference = useSyncExternalStore<AppearancePreference>(subscribe, readPreference, () => "system");

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => applyAppearance(preference, query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [preference]);

  const setPreference = useCallback((next: AppearancePreference) => {
    memoryPreference = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Keep the selected appearance in memory if browser storage is unavailable.
    }
    notifyPreferenceChange();
  }, []);

  const value = useMemo(() => ({ preference, setPreference }), [preference, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemePreference() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useThemePreference must be used inside ThemeProvider");
  return context;
}
