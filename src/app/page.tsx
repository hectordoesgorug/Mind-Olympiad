import Link from "next/link";
import { ArrowRight, History, Info, Settings, Trophy } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ResumeCard } from "@/components/resume-card";
import { PlayerGreeting } from "@/components/player-greeting";

const menuItems = [
  { href: "/history", label: "History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/about", label: "About", icon: Info },
] as const;

export default function HomePage() {
  return (
    <AppShell width="menu">
      <section className="welcome-section" aria-labelledby="welcome-title">
        <PlayerGreeting />
        <Link className="primary-button new-game" href="/categories">
          <Trophy aria-hidden="true" size={21} /> New Game <ArrowRight aria-hidden="true" size={19} />
        </Link>
      </section>
      <ResumeCard />
      <nav className="menu-grid" aria-label="Main menu">
        {menuItems.map(({ href, label, icon: Icon }) => (
          <Link className="menu-card" href={href} key={href}>
            <Icon aria-hidden="true" size={22} strokeWidth={1.8} />{label}
          </Link>
        ))}
      </nav>
    </AppShell>
  );
}
