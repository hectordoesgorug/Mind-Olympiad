import { cues, observeSounds } from "./audio-probe";
import { expect, test, type Page } from "@playwright/test";
import { holdSave, savedData } from "./persistence-helpers";

async function begin(page: Page, mode = "Standard") {
  await page.clock.install();
  await page.goto("/categories/science/sci-general");
  await page.getByRole("radio", { name: new RegExp(mode) }).click();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page.locator("#question-prompt")).toBeVisible();
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
}

async function answer(page: Page, correct = true, hold = false) {
  const session = (await savedData(page)).sessions[0].session;
  const item = session.questions[session.currentQuestionIndex];
  const index = item.choiceOrder!.indexOf(item.question.correctChoiceIndex);
  const gate = hold ? await holdSave(page) : null;
  await page.locator(".answer-choice").nth(correct ? index : (index + 1) % 4).click();
  return gate;
}

const pause = (page: Page) => page.getByRole("button", { name: "Pause", exact: true });
const resume = (page: Page) => page.getByRole("button", { name: "Resume", exact: true });
const countdown = (page: Page) => page.locator(".advance-countdown");

test.describe("touch gameplay", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 406, height: 704 }, colorScheme: "dark" });

  test("tapping D leaves all four choices neutral after automatic advancement", async ({ page }) => {
    await begin(page, "Time Crunch");
    const choices = page.locator(".answer-choice");
    await choices.nth(3).tap();
    await expect(pause(page)).toBeVisible();
    await page.clock.runFor(3000);
    await expect(page.getByText("Question 2 of 30")).toBeVisible();
    await expect(page.locator('.answer-choice[aria-pressed="false"]')).toHaveCount(4);
    // Emulate browsers that keep :hover on the last tapped position.
    await choices.nth(3).hover();
    const colors = await choices.evaluateAll((cards) => cards.map((card) => {
      const style = getComputedStyle(card);
      return [style.backgroundColor, style.borderColor];
    }));
    expect(colors).toEqual(Array(4).fill(colors[0]));
  });
});

test("automatic advancement waits for both saves and advances once per committed answer", async ({ page }) => {
  await observeSounds(page);
  await begin(page);
  const streak = page.locator(".streak");
  await expect(streak).toHaveAccessibleName("Streak: 0 consecutive correct answers");
  const save = (await answer(page, true, true))!;
  await page.clock.runFor(4000);
  await expect(countdown(page)).toHaveCount(0);
  await expect(streak).toHaveText("0");
  await expect(page.locator(".points-gain")).toHaveCount(0);
  await expect(page.locator(".answer-feedback")).toHaveCount(0);
  expect(await cues(page)).toEqual(["button-press"]);
  await save.evaluate((release) => release());
  await expect(countdown(page)).toContainText("Next question in 3 sec");
  await expect(pause(page)).toBeFocused();
  await expect(page.locator(".feedback-correct")).toBeVisible();
  await expect(streak).toHaveText("1");
  await expect(page.locator(".points-gain")).toHaveText("+10 points");
  await page.clock.runFor(2999);
  await expect(countdown(page)).toContainText("1 sec");
  const gate = await holdSave(page);
  await page.clock.runFor(1);
  await expect(pause(page)).toBeDisabled();
  await page.clock.runFor(6000);
  await expect(page.locator(".feedback-correct")).toBeVisible();
  expect((await savedData(page)).sessions[0].session.phase).toBe("feedback");
  expect(await cues(page)).toEqual(["button-press", "correct", "advance-tick", "advance-tick"]);
  await gate.evaluate((release) => release());
  await expect(page.locator("#question-prompt")).toBeFocused();
  await expect(page.getByText("Question 2 of 30")).toBeVisible();
  await answer(page, false);
  await expect(page.locator(".feedback-incorrect")).toBeVisible();
  await expect(streak).toHaveText("0");
  await page.clock.fastForward(5000);
  await expect(page.getByText("Question 3 of 30")).toBeVisible();
  expect((await cues(page)).slice(4)).toEqual(["next-question", "incorrect", "next-question"]);
  const saved = await savedData(page);
  expect(saved.sessions[0].session.answers).toHaveLength(2);
  expect(saved.encounters).toHaveLength(2);
});

test("automatic pause preserves fractional time through keyboard, quit and visibility changes", async ({ page }) => {
  await page.setViewportSize({ width: 406, height: 704 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await begin(page);
  await answer(page);
  await expect(pause(page)).toBeFocused();
  await page.clock.runFor(1250);
  await page.keyboard.press("Space");
  await expect(resume(page)).toBeFocused();
  await expect(resume(page)).toHaveCSS("outline-style", "solid");
  await page.locator(".quit-button").click();
  await page.getByText("Keep Playing").click();
  await page.clock.runFor(5000);
  await resume(page).click();
  await page.clock.runFor(250);
  await page.locator(".quit-button").click();
  await page.clock.runFor(4000);
  await page.getByText("Keep Playing").click();
  await page.clock.runFor(100);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(resume(page)).toBeVisible();
  await page.clock.runFor(4000);
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(resume(page)).toBeEnabled();
  await page.clock.runFor(4000);
  await resume(page).click();
  await page.clock.runFor(1399);
  await expect(countdown(page)).toContainText("1 sec");
  await page.clock.runFor(1);
  await expect(page.getByText("Question 2 of 30")).toBeVisible();
});

test("automatic timeout respects the answer deadline while quit is open", async ({ page }) => {
  await begin(page, "Time Crunch");
  const deadline = Date.parse((await savedData(page)).sessions[0].session.currentDeadlineAt!);
  await page.locator(".quit-button").click();
  await page.clock.runFor(deadline - await page.evaluate(() => Date.now()));
  await expect(page.locator(".feedback-timeout")).toBeVisible();
  await page.clock.runFor(5000);
  await page.getByText("Keep Playing").click();
  await expect(countdown(page)).toContainText("3 sec");
  await page.clock.runFor(3000);
  await expect(page.getByRole("timer")).toHaveText("10 sec");
  expect((await savedData(page)).sessions[0].session.answers).toHaveLength(1);
});

test("automatic feedback recovery pauses after reload and after interrupted advancement", async ({ page }) => {
  await begin(page);
  await answer(page);
  await expect(pause(page)).toBeVisible();
  await page.clock.runFor(1400);
  await page.reload();
  await expect(countdown(page)).toContainText("paused · 3 sec");
  await page.clock.runFor(4000);
  await resume(page).click();
  await holdSave(page);
  await page.clock.runFor(3000);
  await expect(pause(page)).toBeDisabled();
  await page.reload();
  await expect(resume(page)).toBeEnabled();
  await resume(page).click();
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.clock.runFor(5000);
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(countdown(page)).toContainText("paused · 3 sec");
  await resume(page).click();
  await page.clock.runFor(3000);
  await expect(page.getByText("Question 2 of 30")).toBeVisible();
});

test("automatic advancement cancels on a conflicting revision and needs explicit recovery", async ({ page, context }) => {
  await begin(page);
  await answer(page);
  await expect(pause(page)).toBeEnabled();
  const other = await context.newPage();
  await other.goto("/settings");
  await other.getByLabel("Display name").fill("Second tab");
  await other.getByRole("button", { name: /Save Profile/i }).click();
  await expect.poll(async () => (await savedData(other)).profile?.displayName).toBe("Second tab");
  await page.clock.runFor(3000);
  await expect(page.locator(".storage-notice")).toContainText("another tab");
  await page.clock.runFor(6000);
  await expect(page.locator(".answer-feedback")).toBeVisible();
  await page.getByRole("button", { name: "Refresh saved state" }).click();
  await expect(resume(page)).toBeEnabled();
  await page.clock.runFor(5000);
  await expect(page.getByText("Question 1 of 30")).toBeVisible();
});

test("automatic preference validates, persists and reports temporary fallback", async ({ page }) => {
  await page.goto("/settings");
  const manual = page.getByRole("radio", { name: /Manual advancement/ });
  const automatic = page.getByRole("radio", { name: /Automatic advancement/ });
  await expect(automatic).toBeChecked();
  await manual.check();
  await page.reload();
  await expect(manual).toBeChecked();
  await page.evaluate(() => localStorage.setItem("mind-olympiad-advancement", "invalid"));
  await page.reload();
  await expect(automatic).toBeChecked();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "mind-olympiad-advancement") throw new Error("blocked");
      original.call(this, key, value);
    };
  });
  await manual.check();
  await expect(page.getByText(/Advancement preference could not be saved/)).toBeVisible();
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await page.getByRole("link", { name: /Settings/ }).click();
  await expect(manual).toBeChecked();
  await page.reload();
  await expect(automatic).toBeChecked();
});

test("automatic long typed feedback waits for the player on a short screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 400 });
  await begin(page, "No Choice");
  await page.getByLabel("Your answer").fill("Ω".repeat(700));
  await page.getByLabel("Your answer").press("Enter");
  await expect(resume(page)).toBeEnabled();
  await page.clock.runFor(6000);
  await expect(page.locator(".answer-feedback")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator(".answer-feedback")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(resume(page)).toBeFocused();
  await resume(page).click();
  await page.clock.runFor(3000);
  await expect(page.locator("#question-prompt")).toBeFocused();
});

test("automatic countdown cancels on preference changes and confirmed quit", async ({ page, context }) => {
  await begin(page);
  await answer(page);
  await expect(pause(page)).toBeEnabled();
  await pause(page).evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  const settings = await context.newPage();
  await settings.goto("/settings");
  await settings.getByRole("radio", { name: /Manual advancement/ }).check();
  await expect(page.getByRole("button", { name: "Next Question" })).toBeVisible();
  await page.clock.runFor(5000);
  await settings.getByRole("radio", { name: /Automatic advancement/ }).check();
  await expect(resume(page)).toBeEnabled();
  await resume(page).click();
  await page.locator(".quit-button").click();
  await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.clock.runFor(6000);
  const saved = await savedData(page);
  expect(saved.sessions[0].session).toMatchObject({ status: "abandoned", currentQuestionIndex: 0 });
  expect(saved.encounters).toHaveLength(1);
});

test("streak milestones survive pauses, recur after a miss and never replay on restore", async ({ page }) => {
  await observeSounds(page);
  await begin(page, "Time Crunch");
  const streak = page.locator(".streak");
  const message = page.locator(".streak-message");
  for (const [i, count] of [1, 2, 3, 0, 1, 2, 3].entries()) {
    if (i === 4) await page.emulateMedia({ reducedMotion: "reduce" });
    await answer(page, count > 0);
    await expect(pause(page)).toBeFocused();
    await expect(streak).toHaveText(String(count));
    await expect.poll(async () => (await cues(page)).at(-1)).toBe(count === 3 ? "streak" : count ? "correct" : "incorrect");
    if (count === 3) {
      await expect(message).toHaveText("On a roll!");
      if (i === 2) {
        await expect(message.locator("svg")).toHaveCSS("animation-name", "flourish");
        await expect(page.locator(".points-gain")).toHaveCSS("animation-name", "points-in");
      } else {
        const animations = () => page.locator(".question-panel").evaluate((panel) => panel.getAnimations({ subtree: true }).length);
        expect(await animations()).toBe(0);
        await page.emulateMedia({ reducedMotion: "no-preference" });
        expect(await animations()).toBe(0);
      }
      const original = await message.elementHandle();
      await pause(page).click();
      await page.clock.runFor(4000);
      await resume(page).click();
      expect(await original.evaluate((node) => node.isConnected)).toBe(true);
    } else await expect(message).toHaveCount(0);
    if (i === 6) break;
    await page.clock.runFor(3000);
    await expect(page.locator("#question-prompt")).toBeFocused();
    await expect(page.getByRole("timer")).toHaveText("10 sec");
  }
  await expect(page.locator(".play-meta strong")).toHaveText("60");
  await page.reload();
  await expect(resume(page)).toBeEnabled();
  expect(await cues(page)).toEqual([]);
  await expect(streak).toHaveText("3");
  await expect(message).toHaveCount(0);
  await expect(page.locator(".outcome-enter")).toHaveCount(0);
  await expect(page.locator(".points-gain")).toHaveText("+10 points");
  await resume(page).click();
  await page.clock.runFor(3000);
  await expect(page.getByRole("timer")).toHaveText("10 sec");
  // Let React display each warning boundary before moving the simulated clock again.
  for (let seconds = 5; seconds > 0; seconds--) {
    await page.clock.runFor(seconds === 5 ? 5000 : 1000);
    await expect(page.getByRole("timer")).toHaveText(seconds + " sec");
    await expect.poll(async () => (await cues(page)).filter((cue) => cue === "urgency-tick").length).toBe(6 - seconds);
  }
  await page.clock.runFor(1000);
  await expect(page.locator(".feedback-timeout")).toBeVisible();
  await expect(streak).toHaveText("0");
  await expect.poll(() => cues(page)).toEqual(["advance-tick", "advance-tick", "next-question", ...Array(5).fill("urgency-tick"), "timeout"]);
  await expect(page.locator(".is-correct")).toHaveCount(1);
  await expect(page.locator(".points-gain")).toHaveCount(0);
});
