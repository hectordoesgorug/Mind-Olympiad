import { PlayScreen } from "@/components/play-screen";
import { Suspense } from "react";

export default function PlayPage() {
  return <Suspense fallback={<p role="status">Loading game…</p>}><PlayScreen /></Suspense>;
}
