"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

const dustPositions = [
  [18, 17], [23, 43], [30, 29], [36, 12], [38, 48], [44, 35], [47, 8],
  [55, 22], [58, 42], [63, 15], [67, 46], [73, 25], [79, 53], [84, 31],
] as const;

export function HomeHero({ children }: { readonly children: ReactNode }) {
  const hero = useRef<HTMLElement>(null);
  const parallax = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = hero.current!;
    const layer = parallax.current!;
    const home = element.closest(".content-menu");
    const motion = window.matchMedia("(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)");
    let bounds: DOMRect | undefined;
    let frame = 0;
    let x = 0;
    let y = 0;

    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      bounds = undefined;
      layer.style.removeProperty("--hall-x");
      layer.style.removeProperty("--hall-y");
    }

    function move(event: PointerEvent) {
      if (!motion.matches || document.hidden || event.pointerType !== "mouse") return;
      bounds ??= element.getBoundingClientRect();
      x = Math.max(-5, Math.min(5, ((event.clientX - bounds.left) / bounds.width - 0.5) * 10));
      y = Math.max(-3, Math.min(3, ((event.clientY - bounds.top) / bounds.height - 0.5) * 6));
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        layer.style.setProperty("--hall-x", x + "px");
        layer.style.setProperty("--hall-y", y + "px");
      });
    }

    function visibility() {
      home?.toggleAttribute("data-home-paused", document.hidden);
      if (document.hidden) reset();
    }

    visibility();
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerleave", reset);
    window.addEventListener("resize", reset);
    window.addEventListener("scroll", reset, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    motion.addEventListener("change", reset);
    return () => {
      reset();
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", reset);
      window.removeEventListener("resize", reset);
      window.removeEventListener("scroll", reset);
      document.removeEventListener("visibilitychange", visibility);
      motion.removeEventListener("change", reset);
      home?.removeAttribute("data-home-paused");
    };
  }, []);

  return <section ref={hero} className="welcome-section" aria-labelledby="welcome-title">
    <div className="hall-scene" aria-hidden="true">
      <div className="hall-parallax" ref={parallax}>
        <div className="hall-camera">
          <span className="hall-star" />
          <span className="hall-flame left" />
          <span className="hall-flame right" />
          {dustPositions.map(([x, y], index) => <span className="hall-dust" key={index}
            style={{ "--dust-x": x + "%", "--dust-y": y + "%", "--dust-delay": -(index % 7) * 0.7 + "s", "--dust-size": 1 + index % 3 + "px" } as CSSProperties} />)}
        </div>
      </div>
    </div>
    <span className="hall-border-shine" aria-hidden="true" />
    {children}
  </section>;
}
