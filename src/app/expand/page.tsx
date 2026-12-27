import { Suspense } from "react";
import { ExpansionScreen } from "@/components/expansion-screen";
import { AppShell } from "@/components/app-shell";

export default function ExpandPage() {
  return <Suspense fallback={<AppShell title="Question bank expansion" backHref="/settings" backLabel="Settings"><p role="status">Loading expansion…</p></AppShell>}><ExpansionScreen /></Suspense>;
}
