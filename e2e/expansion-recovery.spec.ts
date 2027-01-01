import { useSparseSports } from "./sparse-sports";
import { mkdir, readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { abandonSession, advanceSession, selectGameQuestions, setExpansionSuggestion, startSession, submitAnswer, type GameSession, type GameMode, type QuestionEncounter } from "@/lib/game";
import { makeCoverageFixture, makeSyntheticQuestion } from "@/lib/questions/fixtures/synthetic";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { validateQuestionPack } from "@/lib/questions";
import { personalQuestionPack } from "@/lib/questions/expansion";
import { createBackup, validateBackup, type BackupV1 } from "@/lib/persistence/backup";
import { emptyMetadata, savedSetup, type StorageSnapshot, type StoredSession } from "@/lib/persistence/model";
import { holdSave, installStorageTestModule, savedData } from "./persistence-helpers";

const at = "2026-12-26T12:00:00.000Z";
const native = loadNativeQuestionBank().questions;
const personal = makeCoverageFixture("personal", 10).filter((q) => q.subcategoryId === "sport-global");
const settings = (page: Page) => page.getByRole("region", { name: "Data Management" });

async function readySettings(page: Page) {
  await page.goto("/settings");
  await expect(settings(page).getByRole("button", { name: "Export Backup" })).toBeEnabled();
}

async function upload(page: Page, label: string, value: unknown) {
  const input = page.getByLabel(label, { exact: true });
  await expect(input).toBeEnabled();
  await input.setInputFiles({ name: "isolated-test.json", mimeType: "application/json", buffer: Buffer.from(typeof value === "string" ? value : JSON.stringify(value)) });
}

async function reviewRestore(page: Page, backup: unknown) {
  await upload(page, "Restore Backup", backup);
  const dialog = page.getByRole("dialog", { name: "Restore Backup" });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function restore(page: Page, backup: BackupV1) {
  const dialog = await reviewRestore(page, backup);
  await dialog.getByRole("button", { name: "Confirm Restore" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(settings(page).getByText("Backup restored. Player data and appearance were saved.")).toBeVisible();
}

async function download(page: Page, name: string) {
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name, exact: true }).click();
  const result = await pending;
  return { filename: result.suggestedFilename(), value: JSON.parse(await readFile(await result.path(), "utf8")) as unknown };
}

async function preview(page: Page, name: string, selector?: string) {
  await mkdir("test-results/m8-previews", { recursive: true });
  const options = { path: `test-results/m8-previews/${name}.png`, animations: "disabled" as const, style: "nextjs-portal { visibility: hidden !important; }" };
  if (selector) await page.locator(selector).screenshot(options);
  else { await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" })); await page.screenshot({ ...options, fullPage: true }); }
}

function start(id: string, mode: GameMode = "standard", bank = "sport-global", pool = personal, custom: readonly string[] = [], encounters: readonly QuestionEncounter[] = []): GameSession {
  const selected = selectGameQuestions(pool, bank, mode, custom, encounters, () => 0.5);
  if (!selected.ok) throw new Error(selected.error);
  const result = startSession(id, bank, mode, selected.questions, encounters, at, custom);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function answer(session: GameSession, encounters: readonly QuestionEncounter[] = []) {
  const q = session.questions[session.currentQuestionIndex];
  const result = submitAnswer(session, encounters, q.question.id, session.currentQuestionIndex, { kind: "choice", displayedChoiceIndex: q.choiceOrder!.indexOf(q.question.correctChoiceIndex) }, at);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function advance(session: GameSession) {
  const result = advanceSession(session, at);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function finish(session: GameSession, encounters: readonly QuestionEncounter[] = [], finalFeedback = false) {
  for (let i = 0; i < 30; i++) {
    const outcome = answer(session, encounters);
    session = outcome.session;
    encounters = outcome.history;
    if (i < 29 || !finalFeedback) session = advance(session);
  }
  return { session, encounters };
}

function record(session: GameSession, suggestionVisible = false): StoredSession { return { id: session.id, session, suggestionVisible }; }

function backupFixture(historyCount = 1, finalFeedback = false): BackupV1 {
  const finished = finish(start("game-completed"), [], finalFeedback);
  const activeOutcome = finalFeedback ? null : answer(start("game-active", "standard", "sport-global", personal, [], finished.encounters), finished.encounters);
  const current = activeOutcome?.session ?? finished.session;
  const historical = Array.from({ length: historyCount }, (_, index) => {
    const abandoned = abandonSession(start(`game-abandoned-${index}`), at);
    if (!abandoned.ok) throw new Error(abandoned.error);
    return record(abandoned.value);
  });
  const snapshot: StorageSnapshot = {
    metadata: { ...emptyMetadata, currentSessionId: current.id, lastSetup: savedSetup(current) },
    profile: { id: "player", displayName: "Synthetic Player", createdAt: at, updatedAt: at },
    sessions: finalFeedback ? [record(current), ...historical] : [record(current), record(finished.session), ...historical],
    encounters: activeOutcome?.history ?? finished.encounters, personalQuestions: personal,
  };
  return createBackup(snapshot, "dark", at);
}

test("native corpus expansion preserves previously imported records and reports playable coverage", async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000);
  const addedNative = native.find((question) => question.subcategoryId === "sci-physics" && question.difficulty === "easy")!;
  const priorNative = native.filter((question) =>
    ["hist-ancient", "sci-general", "sci-biology"].includes(question.subcategoryId) && Number(question.id.split("-").at(-1)) <= 36);
  expect(priorNative).toHaveLength(108);
  const collision = makeSyntheticQuestion("personal", "prior-release", addedNative.subcategoryId, addedNative.difficulty, { prompt: `  ${addedNative.prompt.toUpperCase()}  ` });
  const pool = [collision, ...makeCoverageFixture("personal", 10).filter((question) => question.subcategoryId === addedNative.subcategoryId && question.id !== `personal:coverage-${addedNative.subcategoryId}-${addedNative.difficulty}-1`)];
  const finished = finish(start("game-upgrade-completed", "standard", addedNative.subcategoryId, pool));
  const active = answer(start("game-upgrade-active", "standard", addedNative.subcategoryId, pool, [], finished.encounters), finished.encounters);
  const abandoned = abandonSession(start("game-upgrade-abandoned", "standard", addedNative.subcategoryId, pool), at);
  if (!abandoned.ok) throw new Error(abandoned.error);
  const priorSnapshot: StorageSnapshot = {
    metadata: { ...emptyMetadata, currentSessionId: active.session.id, lastSetup: savedSetup(active.session) },
    profile: null, sessions: [record(active.session), record(finished.session), record(abandoned.value)],
    encounters: active.history, personalQuestions: pool,
  };
  const priorBackup = createBackup(priorSnapshot, "light", at);
  expect(validateQuestionPack(personalQuestionPack(pool), priorNative).summary.accepted).toBe(pool.length);
  await page.goto("/about");
  await installStorageTestModule(page, [{ format: "mind-olympiad-question-pack", schemaVersion: 1, subcategoryIds: [...new Set(priorNative.map((question) => question.subcategoryId))], questions: priorNative }]);
  await page.evaluate(async ({ priorBackup, pool }) => {
    const api = window.__storageTest;
    const metadata = await api.addPersonalQuestions(0, pool);
    await api.restoreBackup(metadata.revision, priorBackup);
  }, { priorBackup, pool });
  const original = await savedData(page);
  await page.goto("/settings");
  const bank = page.getByRole("region", { name: "Question Bank" });
  await expect(bank.getByRole("button", { name: "Export Personal Bank" })).toBeEnabled();
  await expect(bank.getByText("1 personal question duplicates a native question and is excluded from gameplay. It remains saved in your personal bank.")).toBeVisible();
  expect(await savedData(page)).toEqual(original);
  await expect(bank.locator(".data-counts dd")).toHaveText([String(native.length), String(pool.length), String(native.length + pool.length - 1)]);
  await bank.getByText("Coverage by ordinary bank and difficulty").click();
  for (const name of [/^General Science/, /^Biology/, /^Chemistry/, /^Physics/, /^Ancient/, /^Medieval/, /^Modern World/, /^Philippine & Asian/, /^Logic & Critical Thinking/, /^Ethics & Political Philosophy/, /^Sociology & Anthropology/, /^Psychology & Culture/, /^World Trivia/, /^Geography & Places/, /^Arts & Literature/, /^Pop Culture & Media/, /^Arithmetic & Algebra/, /^Geometry/, /^Statistics & Probability/, /^Problem Solving/, /^Computing/, /^Internet & Cybersecurity/, /^Engineering/, /^Space & Emerging Tech/, /^English Usage/, /^World Literature/, /^Mythology/, /^Rhetoric & Writing/, /^Visual Arts/, /^Music/, /^Film & Theater/, /^Food & Traditions/, /^Global Sports/, /^Olympics/, /^Board & Card Games/, /^Esports & Video Games/]) {
    await expect(bank.getByRole("row", { name }).getByText(/Ready · Target met/)).toHaveCount(3);
  }
  await expect(bank.getByRole("row", { name: /^Physics/ })).toContainText("50 + 9 = 59");
  await expect(bank).not.toContainText(collision.prompt.trim());
  await expect(bank).not.toContainText(collision.canonicalAnswer);
  await mkdir("test-results/m9.0-previews", { recursive: true });
  for (const theme of ["Light", "Dark"]) {
    await page.getByRole("button", { name: new RegExp(`^${theme}`) }).click();
    await expect(page.locator("html")).toHaveAttribute("data-appearance", theme.toLowerCase());
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await bank.evaluate((element) => element.scrollIntoView({ block: "start", behavior: "instant" }));
      if (width !== 320) await page.screenshot({ path: `test-results/m9.0-previews/after-${theme.toLowerCase()}-${width}.png`, animations: "disabled", style: "nextjs-portal { visibility: hidden !important; }" });
      if (width < 768) {
        const table = bank.locator(".coverage-table-wrap").first();
        expect(await table.evaluate((element) => { element.scrollLeft = element.scrollWidth; return element.scrollLeft; })).toBeGreaterThan(0);
        await table.evaluate((element) => { element.scrollLeft = 0; });
      }
    }
  }
  const exported = await download(page, "Export Personal Bank");
  expect(exported.value).toEqual(personalQuestionPack(original.personalQuestions));
  expect(validateQuestionPack(exported.value, native).summary.duplicate).toBe(1);
  const savedBackup = await download(page, "Export Backup");
  const validated = validateBackup(savedBackup.value);
  expect(validated.valid).toBe(true);
  if (!validated.valid) throw new Error(validated.error);
  expect(validated.snapshot).toEqual({ ...original, metadata: { ...original.metadata, revision: 0 } });
  const other = await browser.newContext({ baseURL });
  try {
    const second = await other.newPage();
    await readySettings(second);
    await restore(second, validated.backup);
    const restored = await savedData(second);
    expect(restored).toEqual({ ...original, metadata: { ...original.metadata, revision: 1 } });
    await restore(second, priorBackup);
    expect(await savedData(second)).toEqual({ ...original, metadata: { ...original.metadata, revision: 2 } });
    await second.goto(`/play?session=${active.session.id}`);
    await expect(second.locator("#question-prompt")).toHaveText(active.session.questions[0].question.prompt);
    await expect(second.getByRole("heading", { name: "Correct answer" })).toBeVisible();
    await second.goto(`/result?session=${finished.session.id}`);
    await expect(second.getByText("100% mastery")).toBeVisible();
    await readySettings(second);
    const secondBank = second.getByRole("region", { name: "Question Bank" });
    const unrelated = makeSyntheticQuestion("personal", "upgrade-unrelated", addedNative.subcategoryId, "easy");
    await upload(second, "Import Question Pack", personalQuestionPack([{ ...collision, prompt: "A new prompt with an existing ID?" }, unrelated]));
    const review = secondBank.getByRole("region", { name: "Import review" });
    await expect(review.locator("dd")).toHaveText(["1", "1", "0", "0"]);
    await review.getByRole("button", { name: "Confirm Import" }).click();
    await expect(secondBank.getByText("Imported 1 personal question.")).toBeVisible();
    expect((await savedData(second)).personalQuestions).toEqual(expect.arrayContaining([...original.personalQuestions, unrelated]));

    const anotherNative = native.find((question) => question.subcategoryId === "sci-chemistry")!;
    const anotherCollision = makeSyntheticQuestion("personal", "another-prior-release", anotherNative.subcategoryId, anotherNative.difficulty, { prompt: anotherNative.prompt });
    const pluralBackup = { ...validated.backup, personalQuestions: [...validated.backup.personalQuestions, anotherCollision] };
    await restore(second, pluralBackup);
    await expect(secondBank.getByText("2 personal questions duplicate native questions and are excluded from gameplay. They remain saved in your personal bank.")).toBeVisible();
    const beforeReset = await savedData(second);
    await settings(second).getByRole("button", { name: "Reset Progress", exact: true }).click();
    await second.getByRole("button", { name: "Confirm Reset Progress" }).click();
    await expect(second.getByText("Progress reset.")).toBeVisible();
    const progress = await savedData(second);
    expect(progress.personalQuestions).toEqual(beforeReset.personalQuestions);
    expect(progress.sessions).toEqual(beforeReset.sessions.filter(({ session }) => session.status !== "in-progress"));
    expect(progress.encounters).toEqual([]);
    await settings(second).getByRole("button", { name: "Reset Personal Bank", exact: true }).click();
    await second.getByRole("button", { name: "Confirm Reset Personal Bank" }).click();
    await expect(second.getByText("Personal bank reset.")).toBeVisible();
    expect((await savedData(second)).sessions).toEqual(progress.sessions);
    expect((await savedData(second)).personalQuestions).toEqual([]);
    await restore(second, pluralBackup);
    await settings(second).getByRole("button", { name: "Reset All Data", exact: true }).click();
    await second.getByRole("button", { name: "Confirm Reset All Data" }).click();
    await expect(second.getByText("All player data reset and System appearance saved.")).toBeVisible();
    expect(await savedData(second)).toMatchObject({ personalQuestions: [], sessions: [], encounters: [], profile: null });
  } finally { await other.close(); }
});

test("generation uses canonical banks, chosen quantity and clipboard without revealing question content", async ({ page, context }) => {
  await readySettings(page);
  await page.getByRole("link", { name: "Generate Question Pack", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Generate Question Pack" })).toBeVisible();
  await expect(page.getByLabel("Question quantity")).toHaveValue("12");
  await page.getByLabel("Main category").selectOption("science");
  await expect(page.getByLabel("Question bank", { exact: true }).locator("option")).toHaveCount(4);
  await page.getByLabel("Question bank", { exact: true }).selectOption("sci-physics");
  await page.getByLabel("Difficulty").selectOption("hard");
  await page.getByLabel("Question quantity").fill("7");
  await preview(page, "01-generation-config");
  await page.getByRole("button", { name: "Generate Prompt" }).click();
  const prompt = page.getByRole("textbox", { name: "Generated prompt" });
  await expect(prompt).toHaveValue(/exactly 7 English-language/);
  const text = await prompt.inputValue();
  expect(text).toContain('subcategoryIds: ["sci-physics"]');
  expect(text).toContain('difficulty: "hard"');
  expect(text).toContain('"status": "unreviewed"');
  expect(text).not.toContain(native[0].prompt);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy Prompt" }).click();
  await expect(page.getByRole("status")).toContainText("Prompt copied.");
  // The native Windows clipboard serializes line endings as CRLF.
  expect((await page.evaluate(() => navigator.clipboard.readText())).replaceAll("\r\n", "\n")).toBe(text);
  await preview(page, "02-generated-prompt");
});

test("partially valid import is spoiler-free, idempotent, preserves active snapshots and exports to another browser", async ({ page, browser, baseURL }) => {
  await useSparseSports(page);
  test.setTimeout(90_000);
  await page.goto("/categories/science");
  await page.getByRole("link", { name: /General Science/ }).click();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page.locator("#question-prompt")).toBeVisible();
  const original = await savedData(page);
  await readySettings(page);
  const section = page.getByRole("region", { name: "Question Bank" });
  await expect(section.getByText("Your personal bank is empty.")).toBeVisible();
  await upload(page, "Import Question Pack", "{ malformed");
  await expect(section.getByRole("alert")).toContainText("valid JSON");
  await upload(page, "Import Question Pack", { ...personalQuestionPack(personal), schemaVersion: 2 });
  await expect(section.getByRole("alert")).toContainText("version");
  expect(await savedData(page)).toEqual(original);
  const duplicate = makeSyntheticQuestion("personal", "native-collision", native[0].subcategoryId, "easy", { prompt: native[0].prompt });
  const cross = makeSyntheticQuestion("personal", "cross-global", "sport-global", "easy", { prompt: native[0].prompt });
  const invalid = { ...personal[0], id: "personal:invalid", choices: ["bad"] };
  const pack = { ...personalQuestionPack([...personal, duplicate, cross]), questions: [...personal, duplicate, cross, invalid] };
  await upload(page, "Import Question Pack", pack);
  const review = section.getByRole("region", { name: "Import review" });
  await expect(review.locator("dd")).toHaveText(["31", "1", "1", "1"]);
  await expect(review).not.toContainText(personal[0].prompt);
  await expect(review).not.toContainText(personal[0].canonicalAnswer);
  await preview(page, "03-import-review", ".data-review");
  await review.getByRole("button", { name: "Confirm Import" }).click();
  await expect(section.getByRole("status")).toContainText("Imported 31 personal questions");
  const saved = await savedData(page);
  expect(saved.sessions).toEqual(original.sessions);
  expect(saved.personalQuestions).toHaveLength(31);
  await section.getByText("Coverage by ordinary bank and difficulty").click();
  await expect(section.getByRole("row", { name: /Global Sports/ })).toContainText("0 + 11 = 11");
  await preview(page, "04-question-bank-settings", "#question-bank");
  await section.getByText("Coverage by ordinary bank and difficulty").click();
  await preview(page, "05-import-success", "#question-bank");
  await upload(page, "Import Question Pack", pack);
  await expect(review.locator("dd")).toHaveText(["0", "32", "1", "0"]);
  await expect(review.getByRole("button", { name: "Confirm Import" })).toBeDisabled();
  await expect.poll(() => savedData(page)).toEqual(saved);
  await review.getByRole("button", { name: "Cancel Import" }).click();
  const exported = await download(page, "Export Personal Bank");
  expect(exported.filename).toMatch(/^mind-olympiad-personal-/);
  expect(validateQuestionPack(exported.value, native).acceptedQuestions).toEqual(saved.personalQuestions);

  const other = await browser.newContext({ baseURL });
  try {
    const second = await other.newPage();
    await useSparseSports(second);
    await readySettings(second);
    await upload(second, "Import Question Pack", exported.value);
    await expect(second.getByRole("region", { name: "Import review" }).locator("dd")).toHaveText(["31", "0", "0", "1"]);
    await second.getByRole("button", { name: "Confirm Import" }).click();
    await expect(second.getByText("Imported 31 personal questions.")).toBeVisible();
    await second.goto("/categories/sports-games");
    await second.getByRole("link", { name: /Global Sports/ }).click();
    await second.getByRole("button", { name: "Begin Game" }).click();
    await expect(second.locator("#question-prompt")).toBeVisible();
    const started = (await savedData(second)).sessions[0].session;
    expect(started.questions.every(({ question }) => question.origin === "personal" && question.subcategoryId === "sport-global")).toBe(true);
  } finally { await other.close(); }
});

test("backup round trip restores all 54 sessions, exact feedback, profile, appearance and personal bank in another context", async ({ page, browser, baseURL }) => {
  await useSparseSports(page);
  test.setTimeout(90_000);
  await readySettings(page);
  const fixture = backupFixture(52);
  const empty = await savedData(page);
  const cancelled = await reviewRestore(page, fixture);
  await page.keyboard.press("Escape");
  await expect(cancelled).toHaveCount(0);
  expect(await savedData(page)).toEqual(empty);
  await preview(page, "06-backup-management", "#data-management");
  const confirmation = await reviewRestore(page, fixture);
  await expect(confirmation.locator("dd")).toHaveText(["1", "54", "30", "30"]);
  await expect(confirmation).not.toContainText(personal[0].prompt);
  await expect(confirmation).not.toContainText("Synthetic Player");
  await preview(page, "06-restore-confirmation", "dialog");
  const current = await download(page, "Export Current Backup");
  expect(validateBackup(current.value).valid).toBe(true);
  await confirmation.getByRole("button", { name: "Confirm Restore" }).click();
  await expect(page.getByText("Backup restored. Player data and appearance were saved.")).toBeVisible();
  await expect(page.getByLabel("Display name")).toHaveValue("Synthetic Player");
  await expect(page.locator("html")).toHaveAttribute("data-appearance", "dark");
  const saved = await savedData(page);
  expect(saved.sessions).toHaveLength(54);
  await page.getByText("Coverage by ordinary bank and difficulty").click();
  await expect(page.getByRole("row", { name: /^Global Sports/ }).getByText(/Ready · Below native target/)).toHaveCount(3);
  const exported = await download(page, "Export Backup");
  expect(exported.filename).toMatch(/^mind-olympiad-backup-/);
  const validation = validateBackup(exported.value);
  expect(validation.valid).toBe(true);
  if (!validation.valid) throw new Error(validation.error);
  expect(validation.snapshot.sessions).toEqual(saved.sessions);
  expect(exported.value).not.toHaveProperty("revision");
  await page.goto("/history");
  await expect(page.locator(".history-card")).toHaveCount(50);
  const other = await browser.newContext({ baseURL });
  try {
    const second = await other.newPage();
    await readySettings(second);
    await restore(second, validation.backup);
    const restored = await savedData(second);
    expect(restored).toEqual(saved);
    await second.goto("/");
    await expect(second.getByRole("heading", { name: "Welcome, Synthetic Player!" })).toBeVisible();
    await second.getByRole("link", { name: "Resume", exact: true }).click();
    await expect(second.getByRole("heading", { name: "Correct answer" })).toBeVisible();
    const original = saved.sessions.find((item) => item.id === "game-active")!.session;
    const question = original.questions[0];
    await expect(second.locator("#question-prompt")).toHaveText(question.question.prompt);
    const choices = await second.locator(".answer-choice").allTextContents();
    expect(choices.map((choice) => choice.slice(1).trim())).toEqual(question.choiceOrder!.map((index) => question.question.choices[index]));
    await second.goto("/result?session=game-completed");
    await expect(second.getByText("100% mastery")).toBeVisible();
    await expect(second.getByRole("link", { name: "Generate Question Pack" })).toHaveAttribute("href", "/expand?bank=sport-global");
  } finally { await other.close(); }
});

test("scoped resets require confirmation, preserve snapshots and unrelated browser data, and restore default identity", async ({ page }) => {
  await useSparseSports(page);
  test.setTimeout(90_000);
  await readySettings(page);
  const manual = page.getByRole("radio", { name: /Manual advancement/ });
  await manual.check();
  await restore(page, backupFixture());
  await expect(manual).toBeChecked();
  await page.evaluate(() => localStorage.setItem("unrelated-test-key", "preserve-me"));
  const original = await savedData(page);
  for (const [title, name] of [["Reset Progress", "07-reset-progress"], ["Reset Personal Bank", "08-reset-personal"], ["Reset All Data", "09-reset-all"]]) {
    await settings(page).getByRole("button", { name: title, exact: true }).click();
    const dialog = page.getByRole("dialog", { name: title });
    await expect(dialog).toBeVisible();
    await preview(page, name, "dialog");
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toHaveCount(0);
    expect(await savedData(page)).toEqual(original);
    await expect(page.locator("html")).toHaveAttribute("data-appearance", "dark");
  }
  // Abort after the progress transaction has already started deleting its session records.
  await page.evaluate(() => {
    const clear = IDBObjectStore.prototype.clear;
    IDBObjectStore.prototype.clear = function () { if (this.name === "question-encounters") this.transaction.abort(); return clear.call(this); };
    window.__restoreStorageTest = () => { IDBObjectStore.prototype.clear = clear; };
  });
  await settings(page).getByRole("button", { name: "Reset Progress", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset Progress" }).click();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("save failed");
  expect(await savedData(page)).toEqual(original);
  await page.evaluate(() => window.__restoreStorageTest?.());
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await settings(page).getByRole("button", { name: "Reset Personal Bank", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset Personal Bank" }).click();
  await expect(page.getByText("Personal bank reset.")).toBeVisible();
  await expect(manual).toBeChecked();
  const withoutPersonal = await savedData(page);
  expect(withoutPersonal).toEqual({ ...original, metadata: { ...original.metadata, revision: original.metadata.revision + 1 }, personalQuestions: [] });
  await page.goto("/result?session=game-completed");
  await expect(page.getByText("100% mastery")).toBeVisible();
  await page.goto("/categories/sports-games");
  await page.getByRole("link", { name: /Global Sports/ }).click();
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeDisabled();
  await readySettings(page);
  await settings(page).getByRole("button", { name: "Reset Progress", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset Progress" }).click();
  await expect(page.getByText("Progress reset.")).toBeVisible();
  await expect(manual).toBeChecked();
  const withoutProgress = await savedData(page);
  expect(withoutProgress.sessions).toEqual(original.sessions.filter(({ session }) => session.status !== "in-progress"));
  expect(withoutProgress.encounters).toEqual([]);
  expect(withoutProgress.metadata).toMatchObject({ currentSessionId: null, lastSetup: null });
  expect(withoutProgress.profile).toEqual(original.profile);
  await expect(page.locator("html")).toHaveAttribute("data-appearance", "dark");

  await restore(page, backupFixture(1, true));
  await page.goto("/");
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(page.getByRole("button", { name: "See Results" })).toBeVisible();
  await readySettings(page);
  await settings(page).getByRole("button", { name: "Reset Progress", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset Progress" }).click();
  await expect(page.getByText("Progress reset.")).toBeVisible();
  expect((await savedData(page)).sessions.find(({ id }) => id === "game-completed")!.session.phase).toBe("results");
  await settings(page).getByRole("button", { name: "Reset All Data", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset All Data" }).click();
  await expect(page.getByText("All player data reset and System appearance saved.")).toBeVisible();
  await expect(page.getByRole("radio", { name: /Automatic advancement/ })).toBeChecked();
  const empty = await savedData(page);
  expect(empty).toMatchObject({ profile: null, sessions: [], encounters: [], personalQuestions: [], metadata: { currentSessionId: null, lastSetup: null } });
  await expect(page.locator("html")).toHaveAttribute("data-appearance", "system");
  expect(await page.evaluate(() => localStorage.getItem("unrelated-test-key"))).toBe("preserve-me");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
});

test("restore rejects inconsistent payloads, stale revisions and aborted writes; appearance failure is separately retryable", async ({ page, context }) => {
  test.setTimeout(90_000);
  await readySettings(page);
  const fixture = backupFixture();
  const original = await savedData(page);
  await upload(page, "Restore Backup", { ...fixture, sessions: [...fixture.sessions, fixture.sessions[0]] });
  await expect(settings(page).getByRole("alert")).toContainText("inconsistent");
  expect(await savedData(page)).toEqual(original);
  let dialog = await reviewRestore(page, fixture);
  // A concurrent writer commits between the review and confirmation, without refreshing this tab.
  const second = await context.newPage();
  await second.goto("/about");
  await installStorageTestModule(second);
  await second.evaluate(async () => { await window.__storageTest.saveProfile(0, "Concurrent Player", new Date().toISOString()); });
  const concurrent = await savedData(page);
  await dialog.getByRole("button", { name: "Confirm Restore" }).evaluate((button) => (button as HTMLButtonElement).click());
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("changed in another tab");
  expect(await savedData(page)).toEqual(concurrent);
  await second.close();
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await expect(settings(page).getByRole("button", { name: "Export Backup" })).toBeEnabled();
  dialog = await reviewRestore(page, fixture);
  await page.evaluate(() => {
    const add = IDBObjectStore.prototype.add;
    IDBObjectStore.prototype.add = function (...args) { if (this.name === "sessions") this.transaction.abort(); return add.apply(this, args); };
    window.__restoreStorageTest = () => { IDBObjectStore.prototype.add = add; };
  });
  await dialog.getByRole("button", { name: "Confirm Restore" }).click();
  await expect(page.locator(".storage-notice[role=alert]")).toContainText("save failed");
  expect(await savedData(page)).toEqual(concurrent);
  await page.evaluate(() => window.__restoreStorageTest?.());
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await expect(settings(page).getByRole("button", { name: "Export Backup" })).toBeEnabled();
  dialog = await reviewRestore(page, fixture);
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) { if (key === "mind-olympiad-appearance") throw new DOMException("denied", "SecurityError"); return setItem.call(this, key, value); };
    window.__restoreStorageTest = () => { Storage.prototype.setItem = setItem; };
  });
  await dialog.getByRole("button", { name: "Confirm Restore" }).click();
  await expect(settings(page).getByRole("alert")).toContainText("appearance preference could not be persisted");
  expect((await savedData(page)).profile?.displayName).toBe("Synthetic Player");
  expect((await savedData(page)).metadata.revision).toBe(concurrent.metadata.revision + 1);
  await expect(page.getByText("Backup restored. Player data and appearance were saved.")).toHaveCount(0);
  await page.evaluate(() => window.__restoreStorageTest?.());
  await page.getByRole("button", { name: "Retry Appearance" }).click();
  await expect(page.getByText("Backup restored. Player data and appearance were saved.")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("mind-olympiad-appearance"))).toBe("dark");
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) { if (key === "mind-olympiad-appearance") throw new DOMException("denied", "SecurityError"); return setItem.call(this, key, value); };
    window.__restoreStorageTest = () => { Storage.prototype.setItem = setItem; };
  });
  await settings(page).getByRole("button", { name: "Reset All Data", exact: true }).click();
  await page.getByRole("button", { name: "Confirm Reset All Data" }).click();
  await expect(settings(page).getByRole("alert")).toContainText("appearance preference could not be persisted");
  expect(await savedData(page)).toMatchObject({ profile: null, sessions: [], encounters: [], personalQuestions: [] });
  await page.evaluate(() => window.__restoreStorageTest?.());
  await page.getByRole("button", { name: "Retry Appearance" }).click();
  await expect(page.getByText("All player data reset and System appearance saved.")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("mind-olympiad-appearance"))).toBe("system");
});

for (const final of [false, true]) {
  test(`automatic ${final ? "Results waits for a successful write" : "fifth repeat pauses until explicit resume"}`, async ({ page }) => {
    await page.clock.install({ time: new Date("2026-12-31T00:00:00Z") });
    let history: readonly QuestionEncounter[] = final ? [] : personal.map(({ id }) => ({ questionId: id, encounterCount: 1, lastEncounterAt: at }));
    let session = start("game-countdown", "standard", "sport-global", personal, [], history);
    for (let i = 0; i < (final ? 29 : 4); i++) {
      const outcome = answer(session, history);
      history = outcome.history;
      session = advance(outcome.session);
    }
    await readySettings(page);
    await restore(page, createBackup({
      metadata: { ...emptyMetadata, currentSessionId: session.id, lastSetup: savedSetup(session) },
      sessions: [record(session)], encounters: history, personalQuestions: personal, profile: null,
    }, "system", at));
    await page.goto("/play?session=game-countdown");
    const choice = page.locator(".answer-choice").first();
    await expect(choice).toBeEnabled();
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
    await choice.click();
    const resume = page.getByRole("button", { name: "Resume", exact: true });
    if (!final) {
      const suggestion = page.locator(".expansion-suggestion");
      await expect(suggestion).toBeVisible();
      await page.clock.runFor(5000);
      await expect(resume).toBeEnabled();
      await expect(suggestion.getByRole("link")).toHaveAttribute("href", "/expand?bank=sport-global");
      await suggestion.getByText("Dismiss").click();
      await expect(suggestion).toHaveCount(0);
      await page.clock.runFor(5000);
      await resume.click();
      await page.clock.runFor(3000);
      await expect(page.getByText("Question 6 of 30")).toBeVisible();
      await choice.click();
      await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
      await expect(suggestion).toHaveCount(0);
      return;
    }
    await expect(page.locator(".advance-countdown")).toContainText("Results in 3 sec");
    await page.evaluate(() => {
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === "sessions") this.transaction.abort();
        return put.apply(this, args);
      };
    });
    await page.clock.runFor(3000);
    await expect(page.locator(".storage-notice")).toContainText("save failed");
    await expect(page.locator(".answer-feedback")).toBeVisible();
    await page.clock.runFor(5000);
    expect((await savedData(page)).sessions[0].session.phase).toBe("feedback");
    await page.reload();
    await expect(resume).toBeEnabled();
    await resume.click();
    const gate = await holdSave(page);
    await page.clock.runFor(3000);
    await expect(page.getByRole("button", { name: "Pause" })).toBeDisabled();
    await expect(page).toHaveURL(/play\?session=game-countdown/);
    await gate.evaluate((release) => release());
    await expect(page).toHaveURL(/result\?session=game-countdown/);
    await page.clock.resume();
    await expect(page.locator(".celebration")).toBeAttached();
    expect((await savedData(page)).sessions[0].session.phase).toBe("results");
  });
}

test("expired timed backup commits exactly one timeout and mixed tournament offers each recommended bank", async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.setFixedTime(new Date(Date.parse(at) + 15_000));
  await readySettings(page);
  const timed = start("game-timed", "time-crunch");
  const empty: StorageSnapshot = { metadata: { ...emptyMetadata, currentSessionId: timed.id, lastSetup: savedSetup(timed) }, profile: null, sessions: [record(timed)], encounters: [], personalQuestions: personal };
  await restore(page, createBackup(empty, "system", at));
  await page.goto("/");
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  const saved = await savedData(page);
  expect(saved.sessions[0].session.answers).toHaveLength(1);
  expect(saved.encounters).toHaveLength(1);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  expect(await savedData(page)).toEqual(saved);

  const banks = ["sci-physics", "sci-chemistry"];
  const pool = makeCoverageFixture("personal", 5).filter((item) => banks.includes(item.subcategoryId));
  let encounters = pool.map((question) => ({ questionId: question.id, encounterCount: 1, lastEncounterAt: at }));
  let mixed = start("game-mixed", "standard", "grand-custom", pool, banks, encounters);
  // Advance until both ordinary banks have contributed to the presented repeat suggestion.
  for (let i = 0; i < 10; i++) {
    const result = answer(mixed, encounters);
    mixed = result.session; encounters = [...result.history];
    if (mixed.repeatTracking.repeatCount >= 5 && mixed.repeatTracking.responsibleSubcategoryIds.length === 2) break;
    mixed = advance(mixed);
  }
  const presented = setExpansionSuggestion(mixed, "presented", at);
  if (!presented.ok) throw new Error(presented.error);
  mixed = presented.value;
  await readySettings(page);
  await restore(page, createBackup({ ...empty, metadata: { ...emptyMetadata, currentSessionId: mixed.id, lastSetup: savedSetup(mixed) }, sessions: [record(mixed, true)], encounters, personalQuestions: pool }, "system", at));
  await page.goto(`/play?session=${mixed.id}`);
  const suggestion = page.getByRole("region", { name: "Question bank expansion suggestion" });
  await expect(suggestion).toContainText("Physics");
  await expect(suggestion).toContainText("Chemistry");
  await suggestion.getByRole("link", { name: "Expand Question Bank" }).click();
  await expect(page.getByRole("button", { name: "Physics", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Chemistry", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Chemistry", exact: true }).click();
  await expect(page.getByLabel("Question bank", { exact: true })).toHaveValue("sci-chemistry");
  await preview(page, "10-mixed-expansion");
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(suggestion).toBeVisible();
  expect((await savedData(page)).sessions[0].session).toEqual(mixed);
});

test("mobile Light and Dark bank and recovery settings stay readable without page overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await readySettings(page);
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme as "light" | "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByText("Coverage by ordinary bank and difficulty").click();
    await expect(page.getByRole("row", { name: /Physics/ })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByText("Coverage by ordinary bank and difficulty").click();
    await preview(page, `11-mobile-${theme}`);
  }
});
