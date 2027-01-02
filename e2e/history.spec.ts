import { expect, test, type Page } from "@playwright/test";
import { abandonSession, advanceSession, selectOrdinaryQuestions, setExpansionSuggestion, startSession, submitAnswer, type SessionResult } from "@/lib/game";
import { makeCoverageFixture } from "@/lib/questions/fixtures/synthetic";
import { createBackup } from "@/lib/persistence/backup";
import { emptyMetadata, savedSetup, type StoredSession } from "@/lib/persistence/model";
import { installStorageTestModule, savedData } from "./persistence-helpers";
import { observeSounds, cues } from "./audio-probe";

const at = "2026-12-27T03:00:00.000Z";
const pool = makeCoverageFixture("native", 10);
function unwrap<T>(result: SessionResult<T>) {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function fixture(id: string, count = 0, timed = false) {
  const mode = timed ? "time-crunch" : "standard";
  const selected = selectOrdinaryQuestions(pool, "sci-general", mode, [], () => 0.5);
  if (!selected.ok) throw new Error(selected.error);
  let encounters = selected.questions.map(({ question }) => ({ questionId: question.id, encounterCount: 1, lastEncounterAt: at }));
  let session = unwrap(startSession(id, "sci-general", mode, selected.questions, encounters, at));
  for (let i = 0; i < count; i++) {
    if (i) session = unwrap(advanceSession(session, at));
    const q = session.questions[i];
    const answer = unwrap(submitAnswer(session, encounters, q.question.id, i, { kind: "choice", displayedChoiceIndex: q.choiceOrder!.indexOf(q.question.correctChoiceIndex) }, at));
    encounters = [...answer.history];
    session = answer.session;
    if (i === 4) session = unwrap(setExpansionSuggestion(session, count === 6 ? "presented" : "dismissed", at));
  }
  return { session, encounters };
}

async function seed(page: Page, count: number, currentCount?: number) {
  const old = fixture("game-old", count, true);
  const current = currentCount === undefined ? null : fixture("game-current", currentCount).session;
  const sessions: StoredSession[] = [{ id: old.session.id, session: unwrap(abandonSession(old.session, at)), suggestionVisible: false }];
  if (current) sessions.push({ id: current.id, session: current, suggestionVisible: false });
  const backup = createBackup({
    metadata: { ...emptyMetadata, currentSessionId: current?.id ?? null, lastSetup: savedSetup(current ?? old.session) },
    sessions, encounters: old.encounters, personalQuestions: [], profile: null,
  }, "system", at);
  await page.goto("/history");
  await expect(page.getByText("No saved games yet")).toBeVisible();
  await installStorageTestModule(page);
  await page.evaluate((backup) => window.__storageTest.restoreBackup(0, backup), backup);
  await page.reload();
  await expect(page.locator(".history-card")).toHaveCount(sessions.length);
  return backup;
}

test("switch confirmation, rollback and paused feedback preserve the original game", async ({ page }, info) => {
  await observeSounds(page);
  const backup = await seed(page, 5, 0);
  const before = await savedData(page);
  const resume = page.getByRole("button", { name: "Resume", exact: true });
  for (const width of [360, 1280]) for (const colorScheme of ["light", "dark"] as const) {
    await page.setViewportSize({ width, height: 850 });
    await page.emulateMedia({ colorScheme });
    await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath("history-" + width + "-" + colorScheme + ".png"), fullPage: true, style: "nextjs-portal { visibility: hidden !important; }" });
  }
  await resume.press("Enter");
  await expect(page.getByRole("dialog")).toContainText("can resume it later");
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(resume).toBeFocused();
  expect(await savedData(page)).toEqual(before);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    let writes = 0;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "sessions" && ++writes === 2) this.transaction.abort();
      return put.apply(this, args);
    };
  });
  await resume.click();
  await page.getByText("Switch and Resume").click();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("save failed");
  expect(await savedData(page)).toEqual(before);
  await expect(page.getByRole("button", { name: "Refresh saved state" })).toBeFocused();
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await resume.click();
  await page.getByText("Switch and Resume").click();
  await expect(page).toHaveURL(/play\?session=game-old$/);
  await expect(page.locator("#advance-time")).toContainText("paused");
  await expect(page.getByLabel("Streak: 5 consecutive correct answers")).toBeVisible();
  await expect(page.locator(".outcome-enter, .streak-message, .expansion-suggestion")).toHaveCount(0);
  expect((await cues(page)).filter(cue => cue !== "button-press")).toEqual([]);
  const after = await savedData(page);
  expect(after.metadata).toMatchObject({ currentSessionId: "game-old", revision: 2, lastSetup: savedSetup(backup.sessions[0].session) });
  expect(after.encounters).toEqual(before.encounters);
  expect(after.sessions.find(r => r.id === "game-old")?.session).toEqual({ ...backup.sessions[0].session, status: "in-progress", phase: "feedback", updatedAt: expect.any(String) });
  expect(after.sessions.find(r => r.id === "game-current")?.session.status).toBe("abandoned");
});

test("timed resume starts once, expires after reload and deletion invalidates play", async ({ page }) => {
  const start = Date.parse(at) + 86400000;
  await page.clock.setFixedTime(start);
  const backup = await seed(page, 0);
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Resume" })).toHaveCount(0);
  await page.goto("/history");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.getByRole("timer")).toHaveText("10 sec");
  await page.clock.setFixedTime(start + 4000);
  await page.reload();
  await expect(page.getByRole("timer")).toHaveText("6 sec");
  await page.clock.setFixedTime(start + 11000);
  await page.reload();
  await expect(page.getByText("Time is up", { exact: true })).toBeVisible();
  const before = await savedData(page);
  expect(before.sessions[0].session.answers).toHaveLength(1);
  expect(before.sessions[0].session.questions).toEqual(backup.sessions[0].session.questions);
  await page.goto("/history");
  const remove = page.getByRole("button", { name: "Delete", exact: true });
  await remove.press("Enter");
  expect(await savedData(page)).toEqual(before);
  await remove.focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(500);
  await page.keyboard.up("Space");
  expect(await savedData(page)).toEqual(before);
  await remove.press("Space", { delay: 1600 });
  await expect(page.getByText("No saved games yet")).toBeVisible();
  await expect(page.locator("#history-title")).toBeFocused();
  const after = await savedData(page);
  expect(after).toEqual({ ...before, sessions: [], metadata: { ...before.metadata, revision: before.metadata.revision + 1, currentSessionId: null } });
  expect(createBackup(after, "system", at).sessions).toEqual([]);
  await page.goto("/play?session=game-old");
  await expect(page.getByText("There is no active game")).toBeVisible();
  await installStorageTestModule(page);
  const restored = await page.evaluate(({ revision, backup }) => window.__storageTest.restoreBackup(revision, backup), { revision: after.metadata.revision, backup });
  expect(restored.sessions).toEqual(backup.sessions);
});

for (const switchGame of [true, false]) test("final feedback preserves results on " + (switchGame ? "switch" : "History view"), async ({ page }) => {
  await observeSounds(page);
  const backup = await seed(page, 5, 30);
  await expect(page.getByRole("link", { name: "Resume final feedback" })).toBeVisible();
  if (switchGame) {
    await page.getByRole("button", { name: "Resume", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("keep your completed results");
    await page.getByText("Switch and Resume").click();
    await expect(page.locator("#advance-time")).toContainText("paused");
    await page.goto("/history");
    await page.getByRole("link", { name: "View Results" }).click();
  } else {
    await page.getByRole("button", { name: "View Results" }).click();
  }
  await expect(page.locator("#result-title")).toBeVisible();
  await expect(page.locator(".celebration")).toHaveCount(0);
  expect((await cues(page)).filter(cue => cue !== "button-press")).toEqual([]);
  const after = await savedData(page);
  expect(after.sessions.find(r => r.id === "game-current")?.session).toEqual({ ...backup.sessions[1].session, phase: "results", updatedAt: expect.any(String) });
  await page.goto("/history");
  await page.locator(".history-card").filter({ hasText: "Completed" }).getByRole("button", { name: "Delete" }).press("Space", { delay: 1600 });
  await expect(page.locator(".history-card")).toHaveCount(1);
  const remaining = await savedData(page);
  expect(remaining.metadata.currentSessionId).toBe(switchGame ? "game-old" : null);
  expect(remaining.sessions).toEqual(after.sessions.filter(r => r.id === "game-old"));
  await page.goto("/result?session=game-current");
  await expect(page.getByText("There are no results to show")).toBeVisible();
});

test("stale confirmation, interrupted deletion and competing requests keep one committed revision", async ({ page, context }) => {
  await seed(page, 5, 0);
  const other = await context.newPage();
  await other.goto("/history");
  await expect(other.locator(".history-card")).toHaveCount(2);
  await installStorageTestModule(other);
  const remove = page.locator(".history-card").filter({ hasText: "Abandoned" }).getByRole("button", { name: "Delete" });
  await page.bringToFront();
  await remove.hover();
  await page.mouse.down();
  await page.waitForTimeout(1600);
  await other.evaluate(() => window.__storageTest.saveProfile(1, "Other player", new Date().toISOString()));
  const original = await savedData(page);
  await page.mouse.up();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("changed");
  expect(await savedData(page)).toEqual(original);
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await remove.hover();
  await page.mouse.down();
  await page.waitForTimeout(1600);
  await page.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (...args) {
      if (this.name === "app-metadata") this.transaction.abort();
      return put.apply(this, args);
    };
  });
  await page.mouse.up();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("save failed");
  expect(await savedData(page)).toEqual(original);
  const outcomes = await other.evaluate(async () => {
    const { changeHistory } = window.__storageTest;
    const invalid = await Promise.allSettled([changeHistory(2, "game-missing", "delete"), changeHistory(2, "game-old", "resume"), changeHistory(2, "game-current", "switch")]);
    const attempts = await Promise.allSettled([changeHistory(2, "game-old", "delete"), changeHistory(2, "game-old", "delete"), changeHistory(2, "game-old", "switch")]);
    return [invalid, attempts].map(group => group.map(item => item.status));
  });
  expect(outcomes[0]).toEqual(["rejected", "rejected", "rejected"]);
  expect(outcomes[1]).toEqual(["fulfilled", "rejected", "rejected"]);
  expect(await savedData(page)).toEqual({ ...original, sessions: original.sessions.filter(r => r.id !== "game-old"), metadata: { ...original.metadata, revision: 3 } });
});

test("repeated switches preserve presented suggestions and completed results", async ({ page }) => {
  const backup = await seed(page, 6, 30);
  await page.getByRole("button", { name: "View Results" }).click();
  await expect(page.locator("#result-title")).toBeVisible();
  const completed = (await savedData(page)).sessions.find(r => r.id === "game-current");
  await page.goto("/history");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.locator("#advance-time")).toContainText("paused");
  await expect(page.locator(".expansion-suggestion")).toHaveCount(0);
  await page.getByRole("button", { name: "Quit Game" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/history");
  await page.getByRole("button", { name: "Resume" }).click();
  await expect(page.locator("#advance-time")).toContainText("paused");
  const after = await savedData(page);
  expect(after.sessions.find(r => r.id === "game-current")).toEqual(completed);
  expect(after.sessions.find(r => r.id === "game-old")?.session.repeatTracking).toEqual(backup.sessions[0].session.repeatTracking);
  expect(after.metadata.revision).toBe(5);
});
