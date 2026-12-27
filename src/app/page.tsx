import Link from "next/link";
import { ArrowRight, History, Info, Settings, Sparkles, Trophy } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ResumeCard } from "@/components/resume-card";
import { PlayerGreeting } from "@/components/player-greeting";

const menuItems = [
  { href: "/categories", label: "New Game", description: "Choose a category and explore the challenge ahead.", icon: Trophy, tone: "gold" },
  { href: "/history", label: "History", description: "Revisit your saved games and results.", icon: History, tone: "blue" },
  { href: "/settings", label: "Settings", description: "Personalize your profile and appearance.", icon: Settings, tone: "green" },
  { href: "/about", label: "About", description: "Learn about Mind Olympiad and its planned gameplay.", icon: Info, tone: "plum" },
] as const;

export default function HomePage() {
  return (
    <AppShell width="menu">
      <section className="welcome-section" aria-labelledby="welcome-title">
        <span className="welcome-mark" aria-hidden="true"><Sparkles size={19} /></span>
        <p className="eyebrow">A meeting of knowledge and curiosity</p>
        <PlayerGreeting />
        <p className="welcome-copy">Explore a world of questions, sharpen your thinking, and find your next favorite subject.</p>
      </section>
      <nav className="menu-grid" aria-label="Main menu">
        {menuItems.map(({ href, label, description, icon: Icon, tone }) => (
          <Link className={`menu-card tone-${tone}`} href={href} key={href}>
            <span className="menu-icon"><Icon aria-hidden="true" size={23} strokeWidth={1.8} /></span>
            <span className="menu-card-copy"><strong>{label}</strong><span>{description}</span></span>
            <ArrowRight aria-hidden="true" className="menu-arrow" size={19} />
          </Link>
        ))}
      </nav>
      <ResumeCard />
    </AppShell>
  );
}
