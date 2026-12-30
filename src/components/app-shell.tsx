import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { appInfo } from "@/lib/app-info";

interface AppShellProps {
  readonly children: React.ReactNode;
  readonly title?: string;
  readonly backHref?: string;
  readonly backLabel?: string;
  readonly width?: "menu" | "settings" | "standard";
}

export function LaurelMark() {
  return (
    <svg aria-hidden="true" className="laurel-mark" viewBox="0 0 42 48" fill="none">
      <path d="M20.8 42C9.9 36.7 5.5 25.4 9 10.7M21.2 42C32.1 36.7 36.5 25.4 33 10.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M9.3 12.8C5.8 12.2 4.2 9.4 4.8 6.2c3.2.4 5.1 2.8 4.5 6.6ZM10.1 20.3c-3.5.5-6-1.4-6.5-4.6 3.1-1 5.8.6 6.5 4.6ZM13.3 27.4c-3.5 1.4-6.2.2-7.5-2.7 2.6-1.8 5.7-1 7.5 2.7ZM17.9 33.6c-3.1 2.1-6.1 1.5-7.9-1.1 2.1-2.3 5.2-2.2 7.9 1.1ZM32.7 12.8c3.5-.6 5.1-3.4 4.5-6.6-3.2.4-5.1 2.8-4.5 6.6ZM31.9 20.3c3.5.5 6-1.4 6.5-4.6-3.1-1-5.8.6-6.5 4.6ZM28.7 27.4c3.5 1.4 6.2.2 7.5-2.7-2.6-1.8-5.7-1-7.5 2.7ZM24.1 33.6c3.1 2.1 6.1 1.5 7.9-1.1-2.1-2.3-5.2-2.2-7.9 1.1Z" fill="currentColor" />
      <path d="M21 9l2.1 7.9L30 20l-6.9 3.1L21 31l-2.1-7.9L12 20l6.9-3.1Z" fill="currentColor" />
    </svg>
  );
}

export function AppShell({ children, title, backHref, backLabel = "Back", width = "standard" }: AppShellProps) {
  return (
    <div className="app-frame">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <Link aria-label={`${appInfo.wordmark} main menu`} className="brand-lockup" href="/">
          <LaurelMark />
          <span className="brand-copy"><strong>{appInfo.wordmark}</strong><span>{appInfo.subtitle}</span></span>
        </Link>
        <div className="header-context">
          {title && <span className="header-title">{title}</span>}
          {backHref && <Link className="back-link" href={backHref}><ArrowLeft aria-hidden="true" size={17} />{backLabel}</Link>}
        </div>
      </header>
      <main className={`page-content content-${width}`} id="main-content">{children}</main>
      <footer className="site-footer"><span>Mind Olympiad</span><span aria-hidden="true">·</span><span>Curiosity is its own reward.</span></footer>
    </div>
  );
}
