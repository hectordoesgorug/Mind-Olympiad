import { History, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";

export default function HistoryPage() {
  return (
    <AppShell title="History" backHref="/" backLabel="Main menu">
      <section className="page-intro" aria-labelledby="history-title">
        <p className="eyebrow">A record of your journey</p>
        <h1 id="history-title">Game history</h1>
        <p>Completed games will have a home here when saved history is added.</p>
      </section>
      <section className="empty-state" aria-labelledby="history-empty-title">
        <span className="empty-state-icon"><History aria-hidden="true" size={27} /></span>
        <h2 id="history-empty-title">History is not available yet</h2>
        <p>Completed games and scores are not saved yet. Active game progress and question encounters stay in memory and disappear when you refresh or close this app.</p>
        <Sparkles aria-hidden="true" className="empty-decoration" size={16} />
      </section>
    </AppShell>
  );
}
