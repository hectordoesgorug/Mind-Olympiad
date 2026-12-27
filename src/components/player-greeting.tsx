"use client";

import { useGame } from "@/components/game-provider";

export function PlayerGreeting() {
  const { status, snapshot } = useGame();
  return <h1 id="welcome-title">{status === "ready" ? `Welcome, ${snapshot.profile?.displayName ?? "Champion"}!` : "Welcome!"}</h1>;
}
