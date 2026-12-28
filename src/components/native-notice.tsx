"use client";

import { useGame } from "./game-provider";

export function NativeNotice() {
  const { nativeBank } = useGame();
  if (nativeBank) return null;
  if (nativeBank === null) {
    // A failed chunk can remain rejected in the module runtime until reload.
    return <div className="storage-notice" role="alert">Native questions could not be loaded. <button type="button" onClick={() => window.location.reload()}>Reload to retry</button></div>;
  }
  return <p className="storage-notice" role="status">Loading native questions…</p>;
}
