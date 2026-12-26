import { BookOpenCheck, CircleHelp, Compass, Layers3 } from "lucide-react";
import { AppShell } from "@/components/app-shell";

const facts = [
  { icon: CircleHelp, title: "Educational, single-player trivia", text: "Mind Olympiad is being built as a focused place to explore questions across a wide range of subjects." },
  { icon: Compass, title: "Four ordinary game modes", text: "Standard, Time Crunch, One Piece, and No Choice are defined. Playable game screens are not available yet." },
  { icon: BookOpenCheck, title: "Difficulty-weighted scoring", text: "The planned scoring awards more points for harder questions, with no points deducted for an incorrect answer." },
  { icon: Layers3, title: "Local-first by design", text: "The project includes native and personal question-bank concepts. Gameplay storage, imports, and account services are not implemented." },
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
      <p className="informational-note">This foundation has category browsing and appearance settings. It does not yet offer playable sessions or saved results.</p>
    </AppShell>
  );
}
