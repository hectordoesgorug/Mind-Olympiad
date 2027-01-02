import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { cues, observeSounds } from "./audio-probe";
import { holdReset, savedData } from "./persistence-helpers";

const volume = (page: Page) => page.getByRole("slider", { name: "Sound volume" });
const toggle = (page: Page) => page.getByRole("checkbox", { name: "Sound effects" });
const sample = (page: Page) => page.getByRole("button", { name: "Test Sound" });

async function openAudio(page: Page) {
  const disclosure = page.locator("#audio-settings details");
  if (!(await disclosure.evaluate((element) => (element as HTMLDetailsElement).open))) await disclosure.locator("summary").click();
}

async function openDataManagement(page: Page) {
  const disclosure = page.locator("#data-management details");
  if (!(await disclosure.evaluate((element) => (element as HTMLDetailsElement).open))) await disclosure.locator("summary").click();
}

test("audio controls persist, mute instantly and reset only with full reset", async ({ page }) => {
  await observeSounds(page);
  await page.goto("/settings");
  await openAudio(page);
  await expect(toggle(page)).toBeChecked();
  await openDataManagement(page);
  await expect(page.getByRole("button", { name: "Export Backup" })).toBeEnabled();
  await expect(toggle(page)).toBeChecked();
  await expect(volume(page)).toHaveValue("50");
  await volume(page).press("ArrowLeft");
  await expect(volume(page)).toHaveAttribute("aria-valuetext", "49%");
  expect(await cues(page)).toEqual([]);
  await sample(page).press("Enter");
  await expect.poll(() => cues(page)).toEqual(["correct"]);
  expect(await page.evaluate(() => window.soundProbe.gain)).toBe(0.49);
  await toggle(page).uncheck();
  await expect(sample(page)).toBeDisabled();
  expect(await page.evaluate(() => window.soundProbe.gain)).toBe(0);
  await page.reload();
  await openAudio(page);
  await expect(toggle(page)).not.toBeChecked();
  await expect(volume(page)).toHaveValue("49");
  await toggle(page).check();
  await volume(page).press("Home");
  await expect(sample(page)).toBeDisabled();
  await volume(page).press("End");
  await sample(page).click();
  await expect.poll(() => cues(page)).toEqual(["correct"]);
  expect(await page.evaluate(() => window.soundProbe.gain)).toBe(1);
  await openDataManagement(page);
  const backup = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export Backup" }).click();
  const path = await (await backup).path();
  await volume(page).press("ArrowLeft");
  await page.getByLabel("Restore Backup", { exact: true }).setInputFiles({ name: "backup.json", mimeType: "application/json", buffer: await readFile(path) });
  await page.getByRole("button", { name: "Confirm Restore" }).click();
  await expect(page.getByText(/Backup restored/)).toBeVisible();
  await expect(volume(page)).toHaveValue("99");
  await toggle(page).uncheck();
  await openDataManagement(page);
  await holdReset(page, "Reset All Data");
  await expect(volume(page)).toHaveValue("50");
  await expect(toggle(page)).toBeChecked();
});

test("audio works temporarily when local storage fails", async ({ page }) => {
  await page.addInitScript(() => {
    for (const method of ["getItem", "setItem"] as const) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (key: string, value = "") {
        if (key === "mind-olympiad-audio") throw new Error("storage blocked");
        return Reflect.apply(original, this, [key, value]);
      };
    }
  });
  await page.goto("/settings");
  await openAudio(page);
  await expect(page.getByText(/Sound settings are temporary/)).toBeVisible();
  await volume(page).press("End");
  await toggle(page).uncheck();
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await page.getByRole("link", { name: /Settings/ }).click();
  await openAudio(page);
  await expect(volume(page)).toHaveValue("100");
  await expect(toggle(page)).not.toBeChecked();
});

async function manual(page: Page, mode: string) {
  await page.addInitScript(() => localStorage.setItem("mind-olympiad-advancement", "manual"));
  await page.goto("/categories/science/sci-general");
  await page.getByRole("radio", { name: new RegExp(mode) }).click();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page.locator("#question-prompt")).toBeVisible();
}

test("audio for typed answers follows committed outcomes and manual advancement", async ({ page }) => {
  await observeSounds(page);
  await manual(page, "No Choice");
  const input = page.getByLabel("Your answer");
  await input.fill((await savedData(page)).sessions[0].session.questions[0].question.canonicalAnswer);
  expect(await cues(page)).toEqual(["button-press"]);
  await input.press("Enter");
  await page.getByRole("button", { name: "Next Question" }).click();
  await input.fill("Impossible answer");
  await page.getByRole("button", { name: "Submit Answer" }).click();
  await expect.poll(() => cues(page)).toEqual(["button-press", "correct", "next-question", "incorrect"]);
});

test("late audio is discarded after navigation away from One Piece", async ({ page }) => {
  await observeSounds(page, "slow");
  await manual(page, "One Piece");
  const item = (await savedData(page)).sessions[0].session.questions[0];
  await page.locator(".answer-choice").nth(item.choiceOrder!.indexOf(item.question.correctChoiceIndex)).click();
  await expect(page.locator(".feedback-correct")).toBeVisible();
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.evaluate(() => window.soundProbe.release!());
  await expect(page.getByRole("link", { name: "Resume" })).toBeVisible();
  expect(await cues(page)).toEqual(["button-press", "button-press"]);
});

for (const failure of ["blocked", "missing", "decode"] as const) {
  test("audio failure leaves gameplay operable for " + failure, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await observeSounds(page, failure);
    await manual(page, "Standard");
    for (let i = 0; i < 2; i++) {
      await page.locator(".answer-choice").first().click();
      await page.getByRole("button", { name: "Next Question" }).click();
    }
    await expect(page.getByText("Question 3 of 30")).toBeVisible();
    expect(await cues(page)).toEqual([]);
    const requests = await page.evaluate(() => window.soundProbe.requests);
    expect(new Set(requests).size).toBe(requests.length);
    expect(errors).toEqual([]);
  });
}

test("audio ticks skip hidden seconds and stay quiet during pause in Lightning Mix", async ({ page }) => {
  await observeSounds(page);
  await page.clock.install();
  await page.goto("/categories/grand-tournament/grand-lightning");
  await expect(page.getByRole("radio", { name: /Time Crunch/ })).toBeChecked();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  const deadline = Date.parse((await savedData(page)).sessions[0].session.currentDeadlineAt!);
  await page.clock.pauseAt(new Date(deadline - 5500));
  // Sample inside each displayed second. The browser can schedule the boundary
  // callback a millisecond after the absolute deadline offset.
  const timer = page.getByRole("timer");
  await expect(timer).toHaveText("6 sec");
  expect(await cues(page)).toEqual(["button-press"]);
  await page.clock.runFor(600);
  await expect(timer).toHaveText("5 sec");
  await expect.poll(() => cues(page)).toEqual(["button-press", "urgency-tick"]);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.clock.fastForward(3200);
  await expect(timer).toHaveText("2 sec");
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("timer")).toHaveText("2 sec");
  expect(await cues(page)).toEqual(["button-press", "urgency-tick"]);
  await page.clock.runFor(800);
  await expect(page.getByRole("timer")).toHaveText("1 sec");
  await expect.poll(() => cues(page)).toEqual(["button-press", "urgency-tick", "urgency-tick"]);
  await page.clock.runFor(1000);
  await expect(page.locator(".feedback-timeout")).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.clock.runFor(5000);
  expect(await cues(page)).toEqual(["button-press", "urgency-tick", "urgency-tick", "timeout"]);
  await page.getByRole("button", { name: "Resume" }).click();
  await page.clock.runFor(1000);
  await expect.poll(async () => (await cues(page)).at(-1)).toBe("advance-tick");
});
