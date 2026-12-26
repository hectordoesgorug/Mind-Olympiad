import { appInfo } from "@/lib/app-info";

export default function HomePage() {
  return (
    <main className="home-shell">
      <section className="identity-card" aria-labelledby="wordmark">
        <p className="eyebrow">{appInfo.name}</p>
        <h1 id="wordmark">{appInfo.wordmark}</h1>
        <p className="subtitle">{appInfo.subtitle}</p>
      </section>
    </main>
  );
}

