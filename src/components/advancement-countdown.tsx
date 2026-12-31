"use client";

import { useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { playSound, stopGameSound } from "@/lib/audio";
import { Pause, Play } from "lucide-react";

const duration = 3000;

interface CountdownProps {
  final: boolean;
  startPaused: boolean;
  ready: boolean;
  dialogOpen: boolean;
  advance: () => Promise<void>;
}

export function AdvancementCountdown({ final, startPaused, ready, dialogOpen, advance }: CountdownProps) {
  const control = useRef<HTMLButtonElement>(null);
  const remaining = useRef(duration);
  const [display, setDisplay] = useState(duration);
  const [paused, setPaused] = useState(startPaused);
  const finish = useEffectEvent(advance);
  const seconds = Math.ceil(display / 1000);
  // The outcome owns the first (3 second) boundary. Resume never replays a number.
  const lastSecond = useRef(seconds);
  useLayoutEffect(() => {
    const changed = lastSecond.current !== seconds;
    lastSecond.current = seconds;
    if (paused || dialogOpen) stopGameSound();
    else if (changed && ready && seconds > 0) void playSound("advance-tick");
  }, [seconds, paused, dialogOpen, ready]);

  useLayoutEffect(() => {
    if (dialogOpen) return;
    const button = control.current!;
    const feedback = button.closest("main")!.querySelector<HTMLElement>(".answer-feedback")!;

    const reveal = () => {
      const top = feedback.getBoundingClientRect().top;
      const bottom = button.getBoundingClientRect().bottom;
      const height = window.visualViewport?.height ?? window.innerHeight;
      if (bottom - top + 24 > height) {
        setPaused(true);
        if (document.activeElement === button) feedback.focus({ preventScroll: true });
        feedback.scrollIntoView({ block: "start", behavior: "instant" });
      } else if (top < 0) {
        feedback.scrollIntoView({ block: "start", behavior: "instant" });
      } else if (bottom + 12 > height) {
        button.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    };
    if (!document.hidden) {
      button.focus({ preventScroll: true });
      reveal();
    }

    window.addEventListener("resize", reveal);
    return () => window.removeEventListener("resize", reveal);
  }, [dialogOpen]);

  useLayoutEffect(() => {
    if (paused) return;
    const pause = () => setPaused(true);
    const visibility = () => { if (document.hidden) pause(); };
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", pause);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("pagehide", pause);
    };
  }, [paused]);

  useLayoutEffect(() => {
    if (paused || !ready || dialogOpen || document.hidden || remaining.current <= 0) return;
    const deadline = performance.now() + remaining.current;
    let timer: number;
    function tick() {
      if (document.hidden) { setPaused(true); return; }
      remaining.current = Math.max(0, deadline - performance.now());
      setDisplay(remaining.current);
      if (remaining.current > 0) {
        timer = window.setTimeout(tick, Math.min(100, remaining.current));
      } else {
        void finish();
      }
    }
    timer = window.setTimeout(tick, Math.min(100, remaining.current));
    return () => {
      window.clearTimeout(timer);
      if (remaining.current > 0) remaining.current = Math.max(1, deadline - performance.now());
    };
  }, [paused, ready, dialogOpen]);

  return (
    <div className="advance-countdown">
      <div>
        <p id="advance-time">{final ? "Results" : "Next question"} {paused ? "paused · " : "in "}{seconds} sec</p>
        <div className="progress-track" aria-hidden="true"><span style={{ width: `${display / duration * 100}%` }} /></div>
      </div>
      <button className="primary-button" type="button" aria-describedby="advance-time" disabled={!ready} ref={control} onClick={() => setPaused(!paused)}>
        {paused ? <Play aria-hidden="true" size={16} /> : <Pause aria-hidden="true" size={16} />}
        {paused ? "Resume" : "Pause"}
      </button>
    </div>
  );
}
