import type { Page } from "@playwright/test";

declare global {
  interface Window {
    soundProbe: { cues: string[]; requests: string[]; gain: number; stops: number; release?: () => void };
  }
}

// Exercise the production controller while replacing only network and Web Audio.
export async function observeSounds(page: Page, failure?: "blocked" | "missing" | "decode" | "slow") {
  await page.addInitScript((failure) => {
    const probe: Window["soundProbe"] = window.soundProbe = { cues: [], requests: [], gain: 0, stops: 0 };
    const original = window.fetch;
    window.fetch = async (url, options) => {
      if (typeof url !== "string" || !url.startsWith("/audio/")) return original(url, options);
      const name = url.slice(7, -4);
      probe.requests.push(name);
      if (failure === "slow" && name === "correct") await new Promise<void>((resolve) => { probe.release = resolve; });
      return new Response(name, { status: failure === "missing" ? 404 : 200 });
    };
    class Context {
      state = failure === "blocked" ? "suspended" : "running";
      async resume() { throw new Error("blocked"); }
      async close() {}
      createGain() {
        return { gain: { set value(value: number) { probe.gain = value; } }, connect() {} };
      }
      async decodeAudioData(data: ArrayBuffer) {
        if (failure === "decode") throw new Error("invalid clip");
        return new TextDecoder().decode(data);
      }
      createBufferSource() {
        return {
          buffer: "", connect() {}, disconnect() {}, onended() {},
          start() {
            probe.cues.push(this.buffer);
            setTimeout(() => this.onended(), this.buffer === "streak" ? 1550 : 200);
          },
          stop() { probe.stops++; },
        };
      }
    }
    Object.defineProperty(window, "AudioContext", { value: Context });
  }, failure);
}

export function cues(page: Page) {
  return page.evaluate(() => window.soundProbe.cues);
}
