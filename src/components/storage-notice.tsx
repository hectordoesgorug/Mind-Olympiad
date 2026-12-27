"use client";

import { useGame } from "@/components/game-provider";

export function StorageNotice() {
  const { status, error, pending, refresh } = useGame();
  if (status === "error") return <section className="storage-notice" role="alert"><p>{error}</p><button type="button" className="secondary-button" disabled={pending} onClick={() => void refresh()}>Refresh saved state</button></section>;
  if (status === "loading" || pending) return <p className="storage-notice" role="status">{status === "loading" ? "Loading saved data…" : "Updating saved data…"}</p>;
  return null;
}
