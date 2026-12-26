import Link from "next/link";
import { ArrowLeft, Compass } from "lucide-react";
import { AppShell } from "@/components/app-shell";

export default function NotFound() {
  return (
    <AppShell title="Page not found">
      <section className="not-found-state" aria-labelledby="not-found-title">
        <span className="not-found-icon"><Compass aria-hidden="true" size={30} /></span>
        <p className="eyebrow">A path not yet mapped</p>
        <h1 id="not-found-title">We couldn’t find that page.</h1>
        <p>The address may have changed, or the page may not be part of this version.</p>
        <Link className="button-link" href="/"><ArrowLeft aria-hidden="true" size={17} />Return to the main menu</Link>
      </section>
    </AppShell>
  );
}
