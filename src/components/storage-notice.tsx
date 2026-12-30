"use client";

import { useGame } from "@/components/game-provider";

export function StorageNotice({ announceOnlyWhileSaving = false }: { announceOnlyWhileSaving?: boolean }) {
  const { status, error, pending, refresh } = useGame();
  if (status === "error") return <section className="storage-notice" role="alert"><p>{error}</p><button type="button" className="secondary-button" disabled={pending} onClick={() => void refresh()}>Refresh saved state</button></section>;
  if (status === "loading") return <p className="storage-notice" role="status">Loading saved data…</p>;
  if (announceOnlyWhileSaving || pending) return <p className={announceOnlyWhileSaving ? "sr-only" : "storage-notice"} role="status">{pending ? "Updating saved data…" : ""}</p>;
  return null;
}
