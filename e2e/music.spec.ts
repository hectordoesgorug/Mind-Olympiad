import { expect, test, type Page } from "@playwright/test";
import { advanceSession, selectGameQuestions, startSession, submitAnswer, type QuestionEncounter } from "@/lib/game";
import { makeCoverageFixture } from "@/lib/questions/fixtures/synthetic";
import { createBackup } from "@/lib/persistence/backup";
import { emptyMetadata, savedSetup } from "@/lib/persistence/model";
import { holdReset, installStorageTestModule, savedData } from "./persistence-helpers";
import { cues, observeSounds } from "./audio-probe";

declare global {
  interface Window {
    musicProbe: { sources: string[]; starts: string[]; paused: boolean; volume: number; created: number; loop: boolean; allow: boolean };
    nativeMusic?: HTMLMediaElement;
  }
}

async function mockMusic(page: Page, blocked = false) {
  await page.addInitScript(blocked => {
    const probe: Window["musicProbe"] = window.musicProbe = { sources: [] as string[], starts: [] as string[], paused: true, volume: 0, created: 0, loop: false, allow: !blocked };
    class TestAudio extends EventTarget {
      private path = "";
      error = null;
      preload = "";
      constructor() { super(); probe.created++; }
      get src() { return this.path; }
      set src(value) { this.path = value; probe.sources.push(value); }
      get paused() { return probe.paused; }
      set volume(value) { probe.volume = value; }
      get volume() { return probe.volume; }
      set loop(value) { probe.loop = value; }
      get loop() { return probe.loop; }
      play() {
        probe.starts.push(this.path);
        if (!probe.allow) return Promise.reject(new DOMException("User activation required", "NotAllowedError"));
        probe.paused = false;
        return Promise.resolve();
      }
      pause() { probe.paused = true; }
      removeAttribute(name: string) { if (name === "src") this.path = ""; }
      load() {}
    }
    Object.defineProperty(window, "Audio", { value: TestAudio });
  }, blocked);
}

const probe = (page: Page) => page.evaluate(() => window.musicProbe);
const slider = (page: Page) => page.getByRole("slider", { name: "Background Music" });
const mute = (page: Page) => page.getByRole("checkbox", { name: "Enable background music" });

async function openAudio(page: Page) {
  const disclosure = page.locator("#audio-settings details");
  if (!(await disclosure.evaluate((element) => (element as HTMLDetailsElement).open))) await disclosure.locator("summary").click();
}

test("music respects trusted activation, independent preferences, visibility and full reset", async ({ page, context }) => {
  await mockMusic(page);
  await observeSounds(page);
  await page.addInitScript(() => {
    if (!localStorage.getItem("mind-olympiad-audio")) localStorage.setItem("mind-olympiad-audio", JSON.stringify({ enabled: false, volume: 50 }));
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
  expect((await probe(page)).created).toBe(0);
  await page.getByRole("link", { name: "Settings" }).press("Enter");
  await openAudio(page);
  await expect(slider(page)).toHaveValue("20");
  await expect.poll(async () => (await probe(page)).starts).toEqual(["/audio/music/lobby.mp3"]);
  await expect.poll(async () => (await probe(page)).volume).toBe(0.2);
  expect((await probe(page)).loop).toBe(true);
  expect(await cues(page)).toEqual([]);
  await page.getByRole("checkbox", { name: "Sound effects" }).check();
  await page.getByRole("button", { name: "Test Sound" }).click();
  await expect.poll(() => cues(page)).toEqual(["correct"]);
  await slider(page).press("Home");
  await expect.poll(async () => (await probe(page)).paused).toBe(true);
  expect((await probe(page)).volume).toBe(0);
  await slider(page).press("End");
  await expect.poll(async () => (await probe(page)).paused).toBe(false);
  await expect.poll(async () => (await probe(page)).volume).toBe(1);
  await mute(page).uncheck();
  await expect(slider(page)).toHaveValue("100");
  expect((await probe(page)).paused).toBe(true);
  await mute(page).check();
  await expect.poll(async () => (await probe(page)).paused).toBe(false);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect((await probe(page)).paused).toBe(true);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(async () => (await probe(page)).paused).toBe(false);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
  expect((await probe(page)).paused).toBe(true);
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })));
  await expect.poll(async () => (await probe(page)).paused).toBe(false);
  const other = await context.newPage();
  await other.goto("/about");
  await other.evaluate(() => localStorage.setItem("mind-olympiad-music", JSON.stringify({ enabled: true, volume: 37 })));
  await other.close();
  await page.bringToFront();
  await expect(slider(page)).toHaveValue("37");
  await expect.poll(async () => (await probe(page)).volume).toBe(0.37);
  await page.reload();
  await expect(page.getByRole("button", { name: "Save profile" })).toBeEnabled();
  expect((await probe(page)).created).toBe(0);
  await openAudio(page);
  await expect(slider(page)).toHaveValue("37");
  await expect.poll(async () => (await probe(page)).created).toBe(1);
  await page.locator("#data-management > details > summary").click();
  await holdReset(page, "Reset All Data");
  await expect(slider(page)).toHaveValue("20");
  await expect(mute(page)).toBeChecked();
  await expect(page.getByRole("slider", { name: "Sound volume" })).toHaveValue("50");
});

test("music storage failure stays usable and a later trusted gesture retries autoplay", async ({ page }) => {
  await mockMusic(page, true);
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "mind-olympiad-music") throw new Error("storage denied");
      return original.call(this, key, value);
    };
    window.__restoreStorageTest = () => { Storage.prototype.setItem = original; };
  });
  await page.goto("/settings");
  await expect(page.getByRole("button", { name: "Save profile" })).toBeEnabled();
  await openAudio(page);
  await expect.poll(async () => (await probe(page)).starts.length).toBe(1);
  expect((await probe(page)).paused).toBe(true);
  await slider(page).press("ArrowRight");
  await expect(page.getByText(/Music settings are temporary/)).toBeVisible();
  await expect.poll(async () => (await probe(page)).starts.length).toBe(2);
  expect((await probe(page)).paused).toBe(true);
  await page.evaluate(() => { window.musicProbe.allow = true; window.__restoreStorageTest?.(); });
  await page.getByRole("button", { name: "Retry saving music" }).click();
  await expect.poll(async () => (await probe(page)).paused).toBe(false);
  await expect(page.getByText(/Music settings are temporary/)).toHaveCount(0);
  await expect(slider(page)).toHaveValue("21");
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("mind-olympiad-music")!).volume)).toBe(21);
});

function resumedBackup() {
  const pool = makeCoverageFixture("personal", 10).filter(q => q.subcategoryId === "sci-general");
  let history: readonly QuestionEncounter[] = [];
  const at = "2027-01-01T00:00:00.000Z";
  const selected = selectGameQuestions(pool, "sci-general", "standard", [], history, () => 0.5);
  if (!selected.ok) throw new Error(selected.error);
  const start = startSession("game-music-resume", "sci-general", "standard", selected.questions, history, at);
  if (!start.ok) throw new Error(start.error);
  let session = start.value;
  for (let i = 0; i < 9; i++) {
    const { question, choiceOrder } = session.questions[i];
    const answer = submitAnswer(session, history, question.id, i, { kind: "choice", displayedChoiceIndex: choiceOrder!.indexOf(question.correctChoiceIndex) }, at);
    if (!answer.ok) throw new Error(answer.error);
    history = answer.value.history;
    const next = advanceSession(answer.value.session, at);
    if (!next.ok) throw new Error(next.error);
    session = next.value;
  }
  return createBackup({ metadata: { ...emptyMetadata, currentSessionId: session.id, lastSetup: savedSetup(session) }, sessions: [{ id: session.id, session, suggestionVisible: false }], encounters: history, personalQuestions: pool, profile: null }, "system", at);
}

test("music follows resumed progressive stages and stays on one loop within a stage", async ({ page }) => {
  test.setTimeout(90_000);
  await mockMusic(page);
  await observeSounds(page);
  await page.addInitScript(() => localStorage.setItem("mind-olympiad-advancement", "manual"));
  await page.goto("/");
  await installStorageTestModule(page);
  await page.evaluate(async backup => window.__storageTest.restoreBackup(0, backup), resumedBackup());
  await page.goto("/play?session=game-music-resume");
  await expect(page.getByText("Question 10 of 30", { exact: true })).toBeVisible();
  expect((await probe(page)).created).toBe(0);
  for (let number = 10; number <= 20; number++) {
    const session = (await savedData(page)).sessions.find(s => s.id === "game-music-resume")!.session;
    const item = session.questions[number - 1];
    await page.locator(".answer-choice").nth(item.choiceOrder!.indexOf(item.question.correctChoiceIndex)).click();
    await expect(page.getByRole("heading", { name: "Correct answer" })).toBeVisible();
    await expect.poll(async () => (await probe(page)).sources.at(-1)).toBe("/audio/music/" + (number === 10 ? "easy" : "medium") + ".mp3");
    await page.getByRole("button", { name: "Next Question" }).click();
    await expect(page.getByText("Question " + (number + 1) + " of 30", { exact: true })).toBeVisible();
  }
  await expect.poll(async () => (await probe(page)).sources).toEqual(["/audio/music/easy.mp3", "/audio/music/medium.mp3", "/audio/music/hard.mp3"]);
  expect((await probe(page)).created).toBe(1);
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect.poll(async () => (await probe(page)).sources.at(-1)).toBe("/audio/music/lobby.mp3");
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  await expect.poll(async () => (await probe(page)).sources.at(-1)).toBe("/audio/music/hard.mp3");
});

test("native music loads only lobby after a trusted keyboard action", async ({ page }) => {
  const requests = new Set<string>();
  page.on("request", request => { const path = new URL(request.url()).pathname; if (path.startsWith("/audio/music/")) requests.add(path); });
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/audio/music/")) window.nativeMusic = this;
      return play.call(this);
    };
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
  expect([...requests]).toEqual([]);
  await page.getByRole("link", { name: "Settings" }).press("Enter");
  await expect.poll(() => [...requests]).toEqual(["/audio/music/lobby.mp3"]);
  await expect.poll(() => page.evaluate(() => !!window.nativeMusic && !window.nativeMusic.paused && window.nativeMusic.currentTime > 0)).toBe(true);
  await expect.poll(() => page.evaluate(() => window.nativeMusic?.volume)).toBe(0.2);
  await openAudio(page);
  await slider(page).press("Home");
  await expect.poll(() => page.evaluate(() => window.nativeMusic?.paused)).toBe(true);
  requests.clear();
  await page.reload();
  await openAudio(page);
  await expect(slider(page)).toHaveValue("0");
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
  expect([...requests]).toEqual([]);
  expect(await page.evaluate(() => !!window.nativeMusic)).toBe(false);
});

test("music overrides shuffled rounds and Expert Mix and returns to lobby on quit", async ({ page }) => {
  await mockMusic(page);
  await page.addInitScript(() => localStorage.setItem("mind-olympiad-advancement", "manual"));
  for (const [route, track] of [["/categories/science/sci-general", "medium"], ["/categories/grand-tournament/grand-expert", "hard"]] as const) {
    await page.goto(route);
    await page.getByRole("radio", { name: /One Piece/ }).check();
    await page.getByRole("button", { name: "Begin Game" }).click();
    await expect(page.locator("#question-prompt")).toBeVisible();
    await expect.poll(async () => (await probe(page)).sources.at(-1)).toBe("/audio/music/" + track + ".mp3");
    await page.locator(".answer-choice").first().click();
    await page.getByRole("button", { name: "Next Question" }).click();
    await expect(page.getByText("Question 2 of 30", { exact: true })).toBeVisible();
    expect((await probe(page)).sources.filter(src => src.endsWith("/" + track + ".mp3"))).toHaveLength(1);
    await page.getByRole("button", { name: "Quit Game", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(async () => (await probe(page)).sources.at(-1)).toBe("/audio/music/lobby.mp3");
    expect((await probe(page)).created).toBe(1);
  }
});

test("native music failure is bounded and gameplay remains usable", async ({ page }) => {
  let lobbyRequests = 0;
  await page.route("**/audio/music/lobby.mp3", route => { lobbyRequests++; return route.abort(); });
  await page.addInitScript(() => {
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (this.src.includes("/audio/music/")) window.nativeMusic = this;
      return play.call(this);
    };
  });
  await page.goto("/");
  await page.getByRole("link", { name: "New Game" }).click();
  await expect(page).toHaveURL(/categories$/);
  await expect.poll(() => lobbyRequests).toBeGreaterThan(0);
  await expect.poll(() => page.evaluate(() => window.nativeMusic?.getAttribute("src"))).toBeNull();
  const failed = lobbyRequests;
  await page.getByRole("link", { name: "Science", exact: true }).click();
  await page.getByRole("link", { name: /General Science/ }).click();
  expect(lobbyRequests).toBe(failed);
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page.locator("#question-prompt")).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!window.nativeMusic && window.nativeMusic.src.endsWith("/easy.mp3") && !window.nativeMusic.paused)).toBe(true);
  expect(lobbyRequests).toBe(failed);
});
