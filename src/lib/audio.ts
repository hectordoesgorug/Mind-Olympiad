export type Cue = "button-press" | "correct" | "incorrect" | "timeout" | "urgency-tick" | "advance-tick"
  | "next-question" | "streak" | "complete" | "olympian" | "perfect";

const key = "mind-olympiad-audio";
export const audioDefaults = { enabled: true, volume: 50 };
type Preferences = typeof audioDefaults;
const initial = { ...audioDefaults, temporary: false };
let settings = initial;
const listeners = new Set<() => void>();

export const audioSnapshot = () => settings;
export const serverAudioSnapshot = () => initial;
export function subscribeAudio(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function parseAudio(raw: string | null): Preferences {
  try {
    const value = JSON.parse(raw ?? "null");
    if (typeof value?.enabled === "boolean" && Number.isInteger(value.volume) && value.volume >= 0 && value.volume <= 100) {
      return { enabled: value.enabled, volume: value.volume };
    }
  } catch { /* Fall back to the initial preference. */ }
  return audioDefaults;
}

function apply(value: Preferences, temporary: boolean) {
  settings = { ...value, temporary };
  if (!value.enabled || !value.volume) stopSound();
  if (gain) gain.gain.value = value.enabled ? value.volume / 100 : 0;
  listeners.forEach((notify) => notify());
}

export function setAudio({ enabled, volume }: Preferences) {
  const value = { enabled, volume };
  let saved = true;
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { saved = false; }
  apply(value, !saved);
  return saved;
}

// One context and one voice per document. Cache failures too so a missing cue
// cannot cause a fetch loop on every tick.
let context: AudioContext | undefined;
let gain: GainNode | undefined;
let source: AudioBufferSourceNode | undefined;
let blocked = false;
let resuming = false;
let active: Cue | undefined;
let generation = 0;
const buffers = new Map<Cue, Promise<AudioBuffer | null>>();

function stopSound() {
  generation++;
  active = undefined;
  if (source) {
    source.stop();
    source.disconnect();
    source = undefined;
  }
}

export function stopGameSound() {
  if (active !== "button-press") stopSound();
}

function unlock() {
  if (blocked || document.hidden || !settings.enabled || !settings.volume) return;
  try {
    if (!context) {
      context = new AudioContext();
      gain = context.createGain();
      gain.gain.value = settings.volume / 100;
      gain.connect(context.destination);
    }
    if (context.state === "suspended" && !resuming) {
      resuming = true;
      void context.resume().catch(() => { blocked = true; }).finally(() => { resuming = false; });
    }
  } catch { blocked = true; }
}

function load(ctx: AudioContext, cue: Cue) {
  let buffer = buffers.get(cue);
  if (!buffer) {
    const controller = new AbortController();
    const limit = window.setTimeout(() => controller.abort(), 5000);
    buffer = fetch("/audio/" + cue + ".mp3", { signal: controller.signal })
      .then((response) => response.ok ? response.arrayBuffer() : null)
      .then((data) => data && ctx.decodeAudioData(data))
      .catch(() => null)
      .finally(() => window.clearTimeout(limit));
    buffers.set(cue, buffer);
  }
  return buffer;
}

export async function playSound(cue: Cue) {
  const ctx = context;
  if (!ctx || !gain || blocked || document.hidden || !settings.enabled || !settings.volume) return;
  const tick = cue === "urgency-tick" || cue === "advance-tick";
  if (tick && active && !active.endsWith("-tick") && active !== "button-press") return;
  stopSound();
  active = cue;
  const token = generation;
  const started = performance.now();
  try {
    const buffer = await load(ctx, cue);
    if (token !== generation) return;
    if (!buffer || ctx.state !== "running" || document.hidden || performance.now() - started > (tick ? 180 : 500)) {
      active = undefined;
      return;
    }
    const voice = ctx.createBufferSource();
    voice.buffer = buffer;
    voice.connect(gain);
    voice.onended = () => {
      voice.disconnect();
      if (source === voice) { source = undefined; active = undefined; }
    };
    source = voice;
    voice.start();
  } catch {
    if (generation === token) { source?.disconnect(); source = undefined; active = undefined; }
  }
}

export function installAudio() {
  function sync(event?: StorageEvent) {
    if (event?.key != null && event.key !== key) return;
    try { apply(parseAudio(localStorage.getItem(key)), false); }
    catch { apply(audioDefaults, true); }
  }
  function activate(event: MouseEvent | KeyboardEvent) {
    if (!event.isTrusted || !(event.target instanceof Element) || document.hidden) return;
    if (event instanceof KeyboardEvent && (event.repeat || !["Enter", " "].includes(event.key))) return;
    const control = event.target.closest("button, a, .typed-answer-form");
    if (!control || control.matches(":disabled, [aria-disabled=true]")) return;
    unlock();
    if (event.type !== "click") return;
    if (control.matches(".answer-choice, .typed-answer-form button, .next-question-button, .quit-button")) stopSound();
    if (control.matches("a:not(.skip-link), .setup-actions .primary-button, .result-actions .primary-button, .dialog-backdrop .dialog-actions .secondary-button, .dialog-actions .danger-button")) {
      void playSound("button-press");
    }
  }
  function visibility() { if (document.hidden) stopSound(); }
  sync();
  window.addEventListener("storage", sync);
  document.addEventListener("click", activate, true);
  document.addEventListener("keydown", activate, true);
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", stopSound);
  window.addEventListener("popstate", stopSound);
  return () => {
    window.removeEventListener("storage", sync);
    document.removeEventListener("click", activate, true);
    document.removeEventListener("keydown", activate, true);
    document.removeEventListener("visibilitychange", visibility);
    window.removeEventListener("pagehide", stopSound);
    window.removeEventListener("popstate", stopSound);
    stopSound();
    void context?.close().catch(() => {});
    context = undefined;
    gain = undefined;
    blocked = false;
    resuming = false;
    buffers.clear();
  };
}
