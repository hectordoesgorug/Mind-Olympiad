import { History, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";

export default function HistoryPage() {
  return (
    <AppShell title="History" backHref="/" backLabel="Main menu">
      <section className="page-intro" aria-labelledby="history-title">
        <p className="eyebrow">A record of your journey</p>
        <h1 id="history-title">Game history</h1>
        <p>Completed games will have a home here once gameplay and session storage are available.</p>
      </section>
      <section className="empty-state" aria-labelledby="history-empty-title">
        <span className="empty-state-icon"><History aria-hidden="true" size={27} /></span>
        <h2 id="history-empty-title">History is not available yet</h2>
        <p>There are no saved games or scores to show. Nothing has been played or stored in this version.</p>
        <Sparkles aria-hidden="true" className="empty-decoration" size={16} />
      </section>
    </AppShell>
  );
}
