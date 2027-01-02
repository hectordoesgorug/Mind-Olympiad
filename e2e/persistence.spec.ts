import { cues, observeSounds } from "./audio-probe";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { savedData } from "./persistence-helpers";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { makeCoverageFixture } from "@/lib/questions/fixtures/synthetic";
import { abandonSession, selectOrdinaryQuestions, startSession } from "@/lib/game";
import type { StoredSession } from "@/lib/persistence/model";

const records = loadNativeQuestionBank().questions;

async function preview(page: Page, name: string) {
  await mkdir("test-results/m7-previews", { recursive: true });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: `test-results/m7-previews/${name}.png`, fullPage: true, animations: "disabled", style: "nextjs-portal { visibility: hidden !important; }" });
}

async function setup(page: Page, mode = "Standard", lightning = false) {
  await page.goto(lightning ? "/categories/grand-tournament" : "/categories/science");
  await page.getByRole("link", { name: lightning ? /Lightning Mix/ : /General Science/ }).click();
  if (!lightning) await page.getByRole("radiogroup", { name: "Game mode" }).getByRole("radio", { name: new RegExp(mode) }).click();
}

async function begin(page: Page) {
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play\?session=game-/);
  await expect(page.locator("#question-prompt")).toBeVisible();
}

async function answer(page: Page, correct = true) {
  await expect(page.locator(".answer-feedback")).toHaveCount(0);
  await expect(page.locator(".answer-choice").first()).toBeEnabled();
  const prompt = (await page.locator("#question-prompt").innerText()).trim();
  const record = records.find((record) => record.prompt === prompt)!;
  expect(record).toBeDefined();
  const choices = await page.locator(".answer-choice").allTextContents();
  const index = choices.findIndex((choice) => choice.slice(1).trim() === record.canonicalAnswer);
  expect(index).toBeGreaterThanOrEqual(0);
  await page.locator(".answer-choice").nth(correct ? index : (index + 1) % 4).click();
  await expect(page.getByRole("heading", { name: correct ? "Correct answer" : "Not quite" })).toBeVisible();
  return record.id;
}

test("native loading gates setup and imports, while home and saved play need no pack", async ({ page }) => {
  let requests = 0;
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/*.js*", async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes(records[0].id)) {
      requests++;
      await gate;
    }
    await route.fulfill({ response });
  });
  try {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
    expect(requests).toBe(0);
    await page.goto("/settings", { waitUntil: "domcontentloaded" });
    await page.locator("#question-bank > details > summary").click();
    await expect.poll(() => requests).toBeGreaterThan(0);
    await expect(page.getByText("Loading native questions…")).toBeVisible();
    await expect(page.locator("#pack-file")).toBeDisabled();
    await expect(page.locator(".coverage-details")).toHaveCount(0);
    release();
    await expect(page.locator("#pack-file")).toBeEnabled();
    await setup(page);
    await begin(page);
    const prompt = await page.locator("#question-prompt").innerText();
    const count = requests;
    await page.reload();
    await expect(page.locator("#question-prompt")).toHaveText(prompt);
    expect(requests).toBe(count);
  } finally {
    release();
  }
});

test("failed native download offers retry without false readiness", async ({ page }) => {
  let fail = true;
  await page.route("**/*.js*", async (route) => {
    const response = await route.fetch();
    if (fail && (await response.text()).includes(records[0].id)) return route.abort();
    await route.fulfill({ response });
  });
  await page.goto("/categories/science/sci-general", { waitUntil: "domcontentloaded" });
  await expect(page.getByText(/Native questions could not be loaded/)).toBeVisible();
  await expect(page.getByText(/Not ready|Ready to play/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Begin Game" })).toHaveCount(0);
  fail = false;
  await page.getByRole("button", { name: "Reload to retry" }).click();
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeEnabled();
});

test("local profile validation and greeting survive reload, while empty history is truthful", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
  await page.getByRole("link", { name: /History/ }).click();
  await expect(page.getByRole("heading", { name: "No saved games yet" })).toBeVisible();
  await preview(page, "01-empty-history");
  await page.goto("/settings");
  const name = page.getByLabel("Display name");
  await expect(name).toHaveValue("Champion");
  await name.fill("x".repeat(41));
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.locator(".profile-form [role=alert]")).toContainText("40 characters");
  await name.fill("  Aster  ");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.reload();
  await expect(name).toHaveValue("Aster");
  await preview(page, "02-profile-settings");
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Aster!" })).toBeVisible();
  await preview(page, "03-personalized-menu");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Welcome, Aster!" })).toBeVisible();
  await page.goto("/settings");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(name).toHaveValue("Aster");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await preview(page, "04-mobile-dark-settings");
  await name.fill("<b>Text</b>");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome, <b>Text</b>!" })).toBeVisible();
  await page.goto("/settings");
  await name.fill("   ");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
});

test("exact progress, feedback, final feedback, history, anti-recycling and saved result replay persist", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mind-olympiad-advancement", "manual"));
  test.setTimeout(120_000);
  await setup(page);
  await begin(page);
  const playUrl = page.url();
  const choices = await page.locator(".answer-choice").allTextContents();
  const firstPrompt = await page.locator("#question-prompt").innerText();
  const firstId = await answer(page, false);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Not quite" })).toBeVisible();
  await expect(page.locator("#question-prompt")).toHaveText(firstPrompt);
  expect(await page.locator(".answer-choice").allTextContents()).toEqual(choices);
  await expect(page.locator(".answer-choice.is-incorrect")).toHaveCount(1);
  expect((await savedData(page)).encounters).toEqual([expect.objectContaining({ questionId: firstId, encounterCount: 1 })]);
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resume General Science" })).toBeVisible();
  await preview(page, "05-resume-card");
  await page.getByRole("link", { name: /History/ }).click();
  await expect(page.getByText("In progress", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(page).toHaveURL(playUrl);
  await expect(page.getByRole("heading", { name: "Not quite" })).toBeVisible();
  for (let index = 1; index < 30; index++) {
    await page.getByRole("button", { name: "Next Question" }).click();
    await expect(page.getByText(`Question ${index + 1} of 30`, { exact: true })).toBeVisible();
    await answer(page);
  }
  await expect(page.getByRole("button", { name: "See Results" })).toBeEnabled();
  const priorIds = new Set((await savedData(page)).sessions[0].session.answers.map((item) => item.questionId));
  await page.reload();
  await expect(page.getByRole("button", { name: "See Results" })).toBeEnabled();
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resume General Science" })).toBeVisible();
  await page.getByRole("link", { name: "Resume" }).click();
  await page.getByRole("button", { name: "See Results" }).click();
  await expect(page).toHaveURL(/\/result\?session=game-/);
  const resultUrl = page.url();
  await page.reload();
  await expect(page.getByText("590", { exact: true })).toBeVisible();
  await preview(page, "06-saved-results");
  await page.goto("/result?session=game-missing");
  await expect(page.getByRole("heading", { name: "There are no results to show" })).toBeVisible();
  await page.goto(resultUrl);
  await page.getByRole("button", { name: "Play Again" }).click();
  await expect(page).toHaveURL(/categories\/science\/sci-general\?replay=game-/);
  await expect(page.getByRole("radio", { name: /Standard/ })).toBeChecked();
  await begin(page);
  const unseen = await answer(page);
  expect(priorIds.has(unseen)).toBe(false);
  await page.getByRole("button", { name: "Next Question" }).click();
  await expect(page.getByText("Question 2 of 30", { exact: true })).toBeVisible();
  expect(priorIds.has(await answer(page))).toBe(false);
  await page.getByRole("button", { name: "Quit Game" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();
  await expect(page).toHaveURL(/\/$/);
  await setup(page, "One Piece");
  await begin(page);
  await page.goto("/history");
  await expect(page.locator(".history-card")).toHaveCount(3);
  await expect(page.locator(".history-status")).toHaveText(["In progress", "Abandoned", "Completed"]);
  await preview(page, "07-populated-history");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await preview(page, "08-mobile-dark-history");
  await page.getByRole("link", { name: "View Results" }).click();
  await expect(page).toHaveURL(resultUrl);
  await expect(page.getByText("590", { exact: true })).toBeVisible();
  await page.goto(playUrl);
  await expect(page.getByRole("heading", { name: "There is no active game" })).toBeVisible();
});

for (const lightning of [false, true]) test(`${lightning ? "Lightning Mix" : "Ordinary Time Crunch"} recovers exactly one expired deadline on reload`, async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mind-olympiad-advancement", "manual"));
  const start = new Date("2026-12-27T03:00:00Z");
  await page.clock.setFixedTime(start);
  await setup(page, "Time Crunch", lightning);
  await begin(page);
  const duration = lightning ? 7 : 10;
  await expect(page.getByRole("timer")).toHaveText(`${duration} sec`);
  const before = await savedData(page);
  const original = before.sessions[0].session;
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Resume" })).toBeVisible();
  await page.clock.setFixedTime(new Date(start.getTime() + (duration + 2) * 1000));
  await page.reload();
  const resume = page.getByRole("link", { name: "Resume" });
  await expect(resume).toHaveAttribute("href", `/play?session=${original.id}`);
  await page.goto((await resume.getAttribute("href"))!);
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  await expect(page.getByText("Question 1 of 30", { exact: true })).toBeVisible();
  const after = await savedData(page);
  expect(after.sessions[0].session.questions).toEqual(original.questions);
  expect(after.sessions[0].session.answers).toHaveLength(1);
  expect(after.encounters).toEqual([expect.objectContaining({ questionId: original.questions[0].question.id, encounterCount: 1 })]);
  expect(after.sessions[0].session.currentDeadlineAt).toBeNull();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  expect((await savedData(page)).encounters).toEqual(after.encounters);
  if (!lightning) await preview(page, "09-recovered-timeout");
  await page.getByRole("button", { name: "Next Question" }).click();
  await expect(page.getByText("Question 2 of 30", { exact: true })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText(`${duration} sec`);
});

test("storage unavailable blocks gameplay but keeps browsing and appearance usable, then retries", async ({ page }) => {
  await page.addInitScript(() => {
    const original = IDBFactory.prototype.open;
    IDBFactory.prototype.open = () => { throw new DOMException("storage denied", "SecurityError"); };
    window.__restoreStorageTest = () => { IDBFactory.prototype.open = original; };
  });
  await page.goto("/categories/science");
  await page.getByRole("link", { name: /General Science/ }).click();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("Browser storage is unavailable");
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeDisabled();
  await page.goto("/settings");
  await page.getByRole("button", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/categories/science");
  await page.getByRole("link", { name: /General Science/ }).click();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("Browser storage is unavailable");
  await page.evaluate(() => window.__restoreStorageTest?.());
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeEnabled();
  await begin(page);
});

async function abortSessionWrites(page: Page) {
  await page.evaluate(() => {
    const original = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(...args) { if (this.name === "sessions") this.transaction.abort(); return original.apply(this, args); };
    window.__restoreStorageTest = () => { IDBObjectStore.prototype.put = original; };
  });
}

test("failed timeout write keeps the original deadline and refresh recovers it once", async ({ page }) => {
  await observeSounds(page);
  const start = Date.parse("2026-12-27T03:00:00Z");
  await page.clock.setFixedTime(start);
  await setup(page, "Time Crunch");
  await begin(page);
  const before = await savedData(page);
  await page.evaluate(() => { window.soundProbe.cues = []; });
  await abortSessionWrites(page);
  await page.clock.setFixedTime(start + 10_500);
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("The save failed");
  await expect(page.getByRole("timer")).toHaveText("0 sec");
  await expect(page.locator(".answer-feedback")).toHaveCount(0);
  expect(await savedData(page)).toEqual(before);
  expect(await cues(page)).toEqual([]);
  await page.evaluate(() => window.__restoreStorageTest?.());
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  const recovered = await savedData(page);
  expect(recovered.sessions[0].session.answers).toEqual([expect.objectContaining({ timedOut: true })]);
  expect(recovered.encounters).toEqual([expect.objectContaining({ encounterCount: 1 })]);
});

test("aborted gameplay transaction retains the committed question and can be retried safely", async ({ page }) => {
  await observeSounds(page);
  await page.addInitScript(() => localStorage.setItem("mind-olympiad-advancement", "manual"));
  await setup(page);
  await begin(page);
  const before = await savedData(page);
  await page.evaluate(() => { window.soundProbe.cues = []; });
  await abortSessionWrites(page);
  await page.locator(".answer-choice").first().click();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("The save failed");
  await expect(page.locator(".answer-feedback")).toHaveCount(0);
  await expect(page.locator(".answer-choice").first()).toBeDisabled();
  expect(await savedData(page)).toEqual(before);
  expect(await cues(page)).toEqual([]);
  await page.evaluate(() => window.__restoreStorageTest?.());
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await expect(page.locator(".answer-choice").first()).toBeEnabled();
  await answer(page);
  const committed = await savedData(page);
  expect(committed.sessions[0].session.answers).toHaveLength(1);
  expect(committed.encounters[0].encounterCount).toBe(1);

  await page.evaluate(() => { window.soundProbe.cues = []; });
  await abortSessionWrites(page);
  const next = page.getByRole("button", { name: "Next Question" });
  await next.click();
  await expect(page.getByRole("alert").filter({ hasText: "The save failed" })).toBeVisible();
  await expect(next).toBeDisabled();
  await expect(page.locator(".answer-feedback")).toBeVisible();
  await expect(page.locator("#question-prompt")).not.toBeFocused();
  expect(await savedData(page)).toEqual(committed);
  expect(await cues(page)).toEqual([]);
  await page.evaluate(() => window.__restoreStorageTest?.());
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await next.click();
  await expect(page.locator("#question-prompt")).toBeFocused();
  await expect(page.getByText("Question 2 of 30", { exact: true })).toBeVisible();
});

test("stale tab cannot double-record answers and refresh reconciles the committed state", async ({ page, context }) => {
  await setup(page);
  await begin(page);
  const second = await context.newPage();
  await second.goto(page.url());
  await expect(second.locator(".answer-choice").first()).toBeEnabled();
  await page.evaluate(() => (document.querySelector(".answer-choice") as HTMLButtonElement).click());
  await expect(page.locator(".answer-feedback")).toBeVisible();
  // Dispatch in the stale tab without foregrounding it and triggering focus reconciliation.
  await second.evaluate(() => (document.querySelector(".answer-choice") as HTMLButtonElement).click());
  await expect(second.locator(".storage-notice[role=alert]")).toContainText("changed in another tab");
  await expect(second.locator(".answer-feedback")).toHaveCount(0);
  await second.getByRole("button", { name: "Refresh saved state" }).click();
  await expect(second.locator(".answer-feedback")).toBeVisible();
  const data = await savedData(second);
  expect(data.sessions[0].session.answers).toHaveLength(1);
  expect(data.encounters[0].encounterCount).toBe(1);
  await second.close();
});

test("history displays the latest 50 without deleting older records", async ({ page }) => {
  await page.goto("/history");
  await expect(page.getByRole("heading", { name: "No saved games yet" })).toBeVisible();
  const pool = makeCoverageFixture("native", 10);
  const selected = selectOrdinaryQuestions(pool, "sci-general", "standard", [], () => 0.5);
  if (!selected.ok) throw new Error(selected.error);
  const fixtures: StoredSession[] = Array.from({ length: 52 }, (_, index) => {
    const id = `game-history-${index}`;
    const at = new Date(Date.UTC(2026, 11, 27, 0, index)).toISOString();
    const started = startSession(id, "sci-general", "standard", selected.questions, [], at);
    if (!started.ok) throw new Error(started.error);
    const abandoned = abandonSession(started.value, at);
    if (!abandoned.ok) throw new Error(abandoned.error);
    return { id, session: abandoned.value, suggestionVisible: false };
  });
  await page.evaluate(async (fixtures) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const req = indexedDB.open("mind-olympiad", 1); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    try { await new Promise<void>((resolve, reject) => { const tx = db.transaction(["sessions", "app-metadata"], "readwrite"); for (const record of fixtures) tx.objectStore("sessions").add(record); tx.objectStore("app-metadata").put({ id: "app", revision: 1, currentSessionId: null, lastSetup: null }); tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error); }); }
    finally { db.close(); }
  }, fixtures);
  await page.reload();
  await expect(page.locator(".history-card")).toHaveCount(50);
  const times = await page.locator(".history-card time").evaluateAll((elements) => elements.map((element) => element.getAttribute("datetime")));
  expect(times).toEqual(fixtures.slice(2).reverse().map(({ session }) => session.updatedAt));
  expect((await savedData(page)).sessions).toHaveLength(52);
  const remove = page.locator(".history-card").last().getByRole("button", { name: "Delete" });
  await remove.focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(1600);
  await page.keyboard.up("Space");
  await expect(page.locator(".history-card time").last()).toHaveAttribute("datetime", fixtures[1].session.updatedAt);
  await expect(page.locator(".history-card")).toHaveCount(50);
  const remaining = await savedData(page);
  expect(remaining.sessions).toHaveLength(51);
  expect(remaining.sessions.some(record => record.id === fixtures[2].id)).toBe(false);
  expect(remaining.metadata.currentSessionId).toBeNull();
});

test("unrecognized saved metadata is shown as a recoverable error without clearing data", async ({ page }) => {
  await page.goto("/history");
  await expect(page.getByRole("heading", { name: "No saved games yet" })).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => { const req = indexedDB.open("mind-olympiad", 1); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    try { await new Promise<void>((resolve, reject) => { const tx = db.transaction("app-metadata", "readwrite"); tx.objectStore("app-metadata").put({ id: "app", revision: -1, currentSessionId: null, lastSetup: null }); tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error); }); }
    finally { db.close(); }
  });
  await page.reload();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("unrecognized or inconsistent");
  await expect(page.getByRole("heading", { name: "No saved games yet" })).toHaveCount(0);
  expect((await savedData(page)).metadata.revision).toBe(-1);
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await expect(page.locator(".storage-notice[role=alert]")).toBeVisible();
  expect((await savedData(page)).metadata.revision).toBe(-1);
});

test("duplicate Begin Game interactions create only one durable unfinished session", async ({ page }) => {
  await setup(page);
  const beginButton = page.getByRole("button", { name: "Begin Game" });
  await expect(beginButton).toBeEnabled();
  await beginButton.evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  await expect(page).toHaveURL(/\/play\?session=game-/);
  await expect(page.locator("#question-prompt")).toBeVisible();
  const data = await savedData(page);
  expect(data.sessions).toHaveLength(1);
  expect(data.sessions[0].session.status).toBe("in-progress");
  expect(data.metadata.currentSessionId).toBe(data.sessions[0].id);
  expect(data.encounters).toEqual([]);
});
