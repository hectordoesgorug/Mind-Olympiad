import { BookOpenCheck, CircleHelp, Compass, Layers3 } from "lucide-react";
import { AppShell } from "@/components/app-shell";

const facts = [
  { icon: CircleHelp, title: "Educational, single-player trivia", text: "Mind Olympiad is being built as a focused place to explore questions across a wide range of subjects." },
  { icon: Compass, title: "Four ordinary game modes", text: "Play eligible ordinary banks and tournaments in Standard, Time Crunch, One Piece, or No Choice. Lightning Mix uses its own shorter Time Crunch deadlines." },
  { icon: BookOpenCheck, title: "Difficulty-weighted scoring", text: "Earn 10 points for an Easy, 20 for a Medium, or 30 for a Hard correct answer. Incorrect answers and timeouts award no points." },
  { icon: Layers3, title: "Local-first by design", text: "Your profile, games and encounters are saved locally in this browser. Use Settings for question-pack import and backups. Storage deletion or eviction can remove saved data." },
];

export default function AboutPage() {
  return (
    <AppShell title="About" backHref="/" backLabel="Main menu">
      <section className="page-intro" aria-labelledby="about-title">
        <p className="eyebrow">The idea behind the challenge</p>
        <h1 id="about-title">About Mind Olympiad</h1>
        <p>A calm, considered home for curiosity and educational trivia.</p>
      </section>
      <section className="about-grid" aria-label="About Mind Olympiad">
        {facts.map(({ icon: Icon, title, text }) => (
          <article className="about-card" key={title}><span className="about-icon"><Icon aria-hidden="true" size={21} /></span><h2>{title}</h2><p>{text}</p></article>
        ))}
      </section>
      <p className="informational-note">4,800 native questions are available across 32 banks with 150 questions each. Science, History, Philosophy &amp; Society, General Knowledge, Mathematics, Technology, Language &amp; Literature and Arts &amp; Culture each have 600. The native target is 5,400 questions across 36 banks, with 600 still to add. Personal question packs can expand eligible banks through local import and external prompt generation.</p>
    </AppShell>
  );
}
