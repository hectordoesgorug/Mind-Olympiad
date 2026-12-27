import { ResultScreen } from "@/components/result-screen";
import { Suspense } from "react";

export default function ResultPage() {
  return <Suspense fallback={<p role="status">Loading results…</p>}><ResultScreen /></Suspense>;
}
