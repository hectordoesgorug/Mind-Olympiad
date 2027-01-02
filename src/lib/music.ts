import type { GameSession } from "@/lib/game";

export type MusicTrack = "lobby" | "easy" | "medium" | "hard";
const key = "mind-olympiad-music";
export const musicDefaults = { enabled: true, volume: 20 };
type MusicPreferences = typeof musicDefaults;
const initial = { ...musicDefaults, temporary: false };
let preferences = initial;
const listeners = new Set<() => void>();

export const musicSnapshot = () => preferences;
export const serverMusicSnapshot = () => initial;
export function subscribeMusic(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function parseMusic(raw: string | null): MusicPreferences {
  try {
    const value = JSON.parse(raw ?? "null");
    if (typeof value?.enabled === "boolean" && Number.isInteger(value.volume) && value.volume >= 0 && value.volume <= 100) {
      return { enabled: value.enabled, volume: value.volume };
    }
  } catch { /* Use defaults for unreadable preferences. */ }
  return musicDefaults;
}

export function musicTrackForSession(session: GameSession | null): MusicTrack {
  if (!session || session.status !== "in-progress") return "lobby";
  if (session.categoryId === "grand-expert") return "hard";
  if (session.mode === "one-piece") return "medium";
  return session.questions[session.currentQuestionIndex]?.question.difficulty ?? "lobby";
}

let desired: MusicTrack = "lobby";
let reconcile: (() => void) | undefined;

export function setMusicTrack(track: MusicTrack) {
  if (desired === track) return;
  desired = track;
  reconcile?.();
}

function apply(value: MusicPreferences, temporary: boolean) {
  preferences = { ...value, temporary };
  reconcile?.();
  listeners.forEach(notify => notify());
}

export function setMusic({ enabled, volume }: MusicPreferences) {
  const value = parseMusic(JSON.stringify({ enabled, volume }));
  let saved = true;
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { saved = false; }
  apply(value, !saved);
  return saved;
}

/** One reusable native media element per mounted document. Its loop never shares the SFX voice. */
export function installMusic() {
  let media: HTMLAudioElement | undefined;
  let loaded: MusicTrack | undefined;
  let activated = false;
  let hiddenByPagehide = false;
  let unavailable = false;
  let pending = false;
  let generation = 0;
  let frame = 0;
  const failures = new Set<MusicTrack>();

  function cancelFade() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function pause() {
    generation++;
    pending = false;
    cancelFade();
    media?.pause();
  }

  function release() {
    pause();
    if (media && loaded) {
      loaded = undefined;
      media.removeAttribute("src");
      media.load();
    }
  }

  function onError() {
    if (!media?.error || !loaded) return;
    failures.add(loaded);
    release();
  }

  function fadeIn(element: HTMLAudioElement, token: number) {
    const started = performance.now();
    function step(at: number) {
      if (token !== generation) return;
      const progress = Math.min(1, Math.max(0, (at - started) / 350));
      element.volume = preferences.volume / 100 * progress;
      frame = progress < 1 ? requestAnimationFrame(step) : 0;
    }
    frame = requestAnimationFrame(step);
  }

  function update() {
    if (!preferences.enabled || !preferences.volume) {
      if (media) { media.volume = 0; release(); }
      return;
    }
    if (!activated || unavailable || document.hidden || hiddenByPagehide) {
      if (media) pause();
      return;
    }
    if (failures.has(desired)) {
      if (media) release();
      return;
    }
    try {
      if (!media) {
        media = new Audio();
        media.preload = "none";
        media.loop = true;
        media.addEventListener("error", onError);
      }
      if (loaded !== desired) {
        pause();
        loaded = desired;
        media.src = "/audio/music/" + loaded + ".mp3";
      }
      const element = media;
      if (pending || !element.paused) {
        // Preference updates apply without waiting for the transition.
        cancelFade();
        element.volume = preferences.volume / 100;
        return;
      }
      const token = ++generation;
      pending = true;
      element.volume = 0;
      void element.play().then(() => {
        if (generation !== token) return;
        pending = false;
        fadeIn(element, token);
      }).catch((error: unknown) => {
        if (generation !== token) return;
        pending = false;
        if (error instanceof DOMException && error.name === "NotAllowedError") {
          activated = false; // The next trusted gesture can retry.
          pause();
        } else {
          if (loaded) failures.add(loaded);
          release();
        }
      });
    } catch {
      unavailable = true;
      release();
    }
  }

  function sync(event?: StorageEvent) {
    if (event?.key != null && event.key !== key) return;
    try { apply(parseMusic(localStorage.getItem(key)), false); }
    catch { apply(musicDefaults, true); }
  }

  function activate(event: MouseEvent | KeyboardEvent) {
    if (!event.isTrusted || document.hidden) return;
    if (event instanceof KeyboardEvent && (event.repeat || !["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key))) return;
    if (activated) return;
    activated = true;
    update();
  }

  function pagehide() { hiddenByPagehide = true; pause(); }
  function pageshow() { hiddenByPagehide = false; update(); }
  reconcile = update;
  sync();
  document.addEventListener("click", activate, true);
  document.addEventListener("keydown", activate, true);
  document.addEventListener("visibilitychange", update);
  window.addEventListener("storage", sync);
  window.addEventListener("pagehide", pagehide);
  window.addEventListener("pageshow", pageshow);

  return () => {
    reconcile = undefined;
    document.removeEventListener("click", activate, true);
    document.removeEventListener("keydown", activate, true);
    document.removeEventListener("visibilitychange", update);
    window.removeEventListener("storage", sync);
    window.removeEventListener("pagehide", pagehide);
    window.removeEventListener("pageshow", pageshow);
    media?.removeEventListener("error", onError);
    release();
    media = undefined;
  };
}
