"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function SettingsDisclosure({ id, titleId, title, icon, locked, children, feedback }: {
  id: string; titleId: string; title: string; icon: ReactNode; locked: boolean;
  children: ReactNode; feedback?: ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    let frame = 0;
    function reveal() {
      const hash = window.location.hash.slice(1);
      const target = document.getElementById(hash);
      const details = ref.current;
      if (!target || !details || !details.parentElement?.contains(target)) return;
      details.open = true;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const focus = target.id === id ? details.querySelector("summary") : target;
        focus?.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start" });
      });
    }
    function sameHash(event: MouseEvent) {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (link?.hash && link.hash === window.location.hash && link.pathname === window.location.pathname) reveal();
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    document.addEventListener("click", sameHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", reveal);
      document.removeEventListener("click", sameHash);
    };
  }, [id]);
  return <section id={id} className="settings-panel settings-disclosure" aria-labelledby={titleId}>
    {/* The browser may open a fragment target before React hydrates. */}
    <details ref={ref} suppressHydrationWarning>
      <summary aria-disabled={locked || undefined} onClick={(event) => {
        if (locked && ref.current?.open) event.preventDefault();
      }}>
        {icon}<h2 id={titleId}>{title}</h2><ChevronDown className="disclosure-chevron" aria-hidden="true" size={18} />
      </summary>
      <div className="data-panel disclosure-content">{children}</div>
    </details>
    {feedback}
  </section>;
}
