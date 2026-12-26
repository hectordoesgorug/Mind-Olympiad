import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import pilot from "@/data/question-packs/native/general-science-pilot.v1.json";

const modeNames = ["Standard", "Time Crunch", "One Piece", "No Choice"] as const;
type PilotRecord = (typeof pilot.questions)[number];

async function setup(page: Page, mode = "Standard", bankName = "General Science") {
  await page.goto("/categories/science");
  await page.getByRole("radio", { name: new RegExp(bankName) }).click();
  await page.getByRole("radio", { name: new RegExp(mode) }).click();
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeEnabled({ timeout: 5000 });
}

async function begin(page: Page, mode = "Standard", bankName = "General Science") {
  await setup(page, mode, bankName);
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play$/);
}

function recordFor(prompt: string): PilotRecord {
  const record = pilot.questions.find((item) => item.prompt === prompt);
  if (!record) throw new Error(`No pilot record matches prompt: ${prompt}`);
  return record;
}

async function currentRecord(page: Page): Promise<PilotRecord> {
  return recordFor((await page.locator("#question-prompt").innerText()).trim());
}

async function clickChoice(page: Page, correct: boolean) {
  const record = await currentRecord(page);
  const choices = await page.locator(".answer-choice").allTextContents();
  const visibleIndex = choices.findIndex((text) => text.slice(1).trim() === record.canonicalAnswer);
  if (visibleIndex < 0) throw new Error("Correct answer is absent from the displayed choice permutation");
  const index = correct ? visibleIndex : (visibleIndex + 1) % 4;
  await page.locator(".answer-choice").nth(index).click();
  return { record, index, visibleIndex };
}

async function answerCurrent(page: Page, correct = true) {
  const { record } = await clickChoice(page, correct);
  await expect(page.locator(".answer-feedback")).toBeVisible();
  return record;
}

async function finishGame(page: Page) {
  const encounteredIds = new Set<string>();
  for (let index = 0; index < 30; index += 1) {
    await expect(page.getByText(`Question ${index + 1} of 30`, { exact: true })).toBeVisible();
    encounteredIds.add((await answerCurrent(page, true)).id);
    const next = page.getByRole("button", { name: index === 29 ? "See Results" : "Next Question" });
    await next.click();
    if (index === 29) break;
  }
  await expect(page).toHaveURL(/\/result$/);
  expect(encounteredIds.size).toBe(30);
  return encounteredIds;
}

function repeatSuggestion(page: Page) {
  return page.getByRole("region", { name: "Question bank expansion suggestion" });
}

async function answerUntilFifthRepeat(page: Page, priorIds: ReadonlySet<string>, timeoutFifth = false) {
  const suggestion = repeatSuggestion(page);
  let repeats = 0;
  for (let index = 0; index < 30; index += 1) {
    await expect(page.getByText(`Question ${index + 1} of 30`, { exact: true })).toBeVisible();
    await expect(suggestion).toHaveCount(0);
    if (priorIds.has((await currentRecord(page)).id)) repeats += 1;

    if (repeats === 5) {
      // Capture the first feedback DOM update, before later effects can change it.
      const container = page.locator(".play-container");
      await container.evaluate((element) => {
        const observer = new MutationObserver(() => {
          if (!element.querySelector(".answer-feedback")) return;
          element.setAttribute("data-suggestion-with-feedback", String(!!element.querySelector('[aria-label="Question bank expansion suggestion"]')));
          observer.disconnect();
        });
        observer.observe(element, { childList: true, subtree: true });
      });
      if (timeoutFifth) {
        await page.clock.fastForward(20_000);
        await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
      } else {
        await answerCurrent(page);
      }
      await expect(suggestion).toBeVisible();
      await expect(container).toHaveAttribute("data-suggestion-with-feedback", "true");
      return index;
    }

    await answerCurrent(page);
    await expect(suggestion).toHaveCount(0);
    await page.getByRole("button", { name: "Next Question" }).click();
  }
  throw new Error("The second game did not reach five previously encountered question IDs");
}

test("setup lists ordered banks and four modes, starts the pilot, and blocks incomplete banks", async ({ page }) => {
  await setup(page);
  const banks = page.getByRole("radiogroup", { name: "Ordinary question bank" }).getByRole("radio");
  await expect(banks).toHaveCount(5);
  await expect(banks.nth(0)).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("radiogroup", { name: "Game mode" }).getByRole("radio")).toHaveCount(4);
  await expect(page.getByRole("radio", { name: /Standard/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("Ready to play · 12 per difficulty")).toBeVisible();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play$/);
  await expect(page.getByRole("heading", { name: "Question 1 of 30" })).toHaveCount(0);
  await expect(page.getByText("Question 1 of 30", { exact: true })).toBeVisible();
  await page.goto("/categories/history");
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeDisabled();
  await expect(page.getByRole("radiogroup", { name: "Ordinary question bank" }).getByText(/Not ready · Easy 0\/10 · Medium 0\/10 · Hard 0\/10/).first()).toBeVisible();
});

test("all four ordinary modes create the intended question interactions", async ({ page }) => {
  for (const name of modeNames) {
    await begin(page, name);
    await expect(page.getByRole("button", { name: /Quit Game/ })).toBeVisible();
    if (name === "No Choice") {
      await expect(page.getByLabel("Your answer")).toBeVisible();
      await expect(page.locator(".answer-choice")).toHaveCount(0);
    } else {
      await expect(page.locator(".answer-choice")).toHaveCount(4);
      await expect(page.locator("#question-prompt")).toBeVisible();
    }
    if (name === "Time Crunch") await expect(page.getByRole("timer")).toContainText("10 sec");
    if (name === "No Choice") {
      const record = await currentRecord(page);
      await page.getByLabel("Your answer").fill(record.acceptedAliases?.[0] ?? record.canonicalAnswer);
      await page.getByRole("button", { name: "Submit Answer" }).click();
    } else {
      await answerCurrent(page, true);
    }
    await expect(page.getByRole("button", { name: "Next Question" })).toBeVisible();
    await page.getByRole("button", { name: "Quit Game" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();
  }
});

test("correct and incorrect choice feedback is immediate, clear, and manually advanced", async ({ page }) => {
  await begin(page, "Standard");
  const { index: correctIndex } = await clickChoice(page, true);
  await expect(page.getByRole("heading", { name: "Correct answer" })).toBeVisible();
  await expect(page.locator(".answer-choice.is-correct")).toHaveCount(1);
  await expect(page.locator(".answer-choice").nth(correctIndex)).toBeDisabled();
  await page.locator(".answer-choice").nth((correctIndex + 1) % 4).click({ force: true });
  await expect(page.locator(".answer-feedback")).toHaveCount(1);
  await expect(page.locator(".play-meta")).toContainText(/Score 10 \/ 600/);
  await expect(page.getByRole("button", { name: "Next Question" })).toBeVisible();
  await page.waitForTimeout(450);
  await expect(page.getByText("Question 1 of 30", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next Question" }).click();
  const { index: wrongIndex, visibleIndex } = await clickChoice(page, false);
  await expect(page.getByRole("heading", { name: "Not quite" })).toBeVisible();
  await expect(page.locator(".answer-choice.is-correct")).toHaveCount(1);
  await expect(page.locator(".answer-choice.is-incorrect")).toHaveCount(1);
  await expect(page.locator(".answer-choice.is-incorrect")).toContainText("" + String.fromCharCode(65 + wrongIndex));
  expect(wrongIndex).not.toBe(visibleIndex);
  await expect(page.getByText(/^Correct answer:/)).toBeVisible();
  await expect(page.locator(".answer-feedback")).toHaveAttribute("aria-live", "polite");
});

test("No Choice rejects blank input, accepts exact aliases, and submits with Enter", async ({ page }) => {
  await begin(page, "No Choice");
  const record = await currentRecord(page);
  const input = page.getByLabel("Your answer");
  await input.fill("   ");
  await input.press("Enter");
  await expect(page.locator(".form-error")).toContainText("Enter an answer");
  await expect(page.locator(".answer-feedback")).toHaveCount(0);
  await input.fill(record.acceptedAliases?.[0] ?? record.canonicalAnswer);
  await input.press("Enter");
  await expect(page.getByRole("heading", { name: "Correct answer" })).toBeVisible();
  await expect(page.locator(".answer-choice")).toHaveCount(0);
  await page.getByRole("button", { name: "Next Question" }).click();
  await expect(page.getByLabel("Your answer")).toHaveValue("");
});

test("Time Crunch expires against its absolute deadline and handles elapsed background time", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-26T20:00:00.000Z") });
  await begin(page, "Time Crunch");
  await expect(page.getByRole("timer")).toContainText("10 sec");
  await page.clock.fastForward(7500);
  await expect(page.getByRole("timer")).toHaveClass(/is-warning/);
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await page.clock.fastForward(3000);
  await page.getByRole("link", { name: "Resume" }).click();
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  await expect(page.getByText("Correct answer:")).toBeVisible();
  await expect(page.getByText("Question 1 of 30", { exact: true })).toBeVisible();
});

test("a complete game produces actual results and Play Again retains the previous bank and mode", async ({ page }) => {
  test.setTimeout(120_000);
  await begin(page, "One Piece");
  await finishGame(page);
  await expect(page.getByRole("heading", { name: "Olympian!" })).toBeVisible();
  await expect(page.getByText("600", { exact: true })).toBeVisible();
  await expect(page.getByText("out of 600 points")).toBeVisible();
  await expect(page.getByText("100% mastery")).toBeVisible();
  await page.getByRole("button", { name: "Play Again" }).click();
  await expect(page).toHaveURL(/\/categories\/science$/);
  await expect(page.getByRole("radio", { name: /General Science/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("radio", { name: /One Piece/ })).toHaveAttribute("aria-checked", "true");
});

test("unfinished sessions resume, quit can be cancelled or confirmed, and missing state recovers safely", async ({ page }) => {
  await begin(page, "Standard");
  await answerCurrent(page, true);
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resume General Science" })).toBeVisible();
  await page.getByRole("link", { name: "Resume" }).click();
  await expect(page.getByText("Question 1 of 30", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Quit Game" }).click();
  await expect(page.getByRole("dialog", { name: "Quit this game?" })).toBeVisible();
  await page.getByRole("button", { name: "Keep Playing" }).click();
  await expect(page.getByText("Question 1 of 30", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Quit Game" }).click();
  await page.getByRole("button", { name: "Quit Game", exact: true }).last().click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { name: "Resume General Science" })).toHaveCount(0);
  await page.goto("/play");
  await expect(page.getByRole("heading", { name: "There is no active game" })).toBeVisible();
  await page.goto("/result");
  await expect(page.getByRole("heading", { name: "There are no results to show" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: "Return to the main menu" })).toHaveAttribute("href", "/");
});

test("five repeated questions raise one dismissible suggestion across later games", async ({ page }) => {
  test.setTimeout(120_000);
  await begin(page, "Standard");
  const priorIds = await finishGame(page);
  await page.getByRole("button", { name: "Play Again" }).click();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play$/);
  const visibleAt = await answerUntilFifthRepeat(page, priorIds);
  await expect(page.getByText(/guided question-bank expansion workflow is planned; importing questions is not available yet/)).toBeVisible();
  await repeatSuggestion(page).getByRole("button", { name: "Dismiss" }).click();
  await expect(repeatSuggestion(page)).toHaveCount(0);
  for (let index = visibleAt; index < 29; index += 1) {
    await page.getByRole("button", { name: "Next Question" }).click();
    await expect(repeatSuggestion(page)).toHaveCount(0);
    await answerCurrent(page, true);
    await expect(repeatSuggestion(page)).toHaveCount(0);
  }
  await page.getByRole("button", { name: "See Results" }).click();
  await expect(page).toHaveURL(/\/result$/);
  await expect(repeatSuggestion(page)).toHaveCount(0);
});

test("fifth repeat timeout presents once and advancing without dismissal does not bring it back", async ({ page }) => {
  test.setTimeout(120_000);
  await begin(page, "Standard");
  const priorIds = await finishGame(page);
  await page.getByRole("button", { name: "Play Again" }).click();
  await page.getByRole("radio", { name: /Time Crunch/ }).click();
  await page.clock.install();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play$/);
  const visibleAt = await answerUntilFifthRepeat(page, priorIds, true);
  await expect(page.getByRole("timer")).toHaveCount(0);

  for (let index = visibleAt; index < 29; index += 1) {
    await page.getByRole("button", { name: "Next Question" }).click();
    await expect(repeatSuggestion(page)).toHaveCount(0);
    await answerCurrent(page);
    await expect(repeatSuggestion(page)).toHaveCount(0);
  }
  await page.getByRole("button", { name: "See Results" }).click();
  await expect(page).toHaveURL(/\/result$/);
  await expect(repeatSuggestion(page)).toHaveCount(0);
});

test("gameplay stays keyboard accessible and fits mobile Light and Dark layouts", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "light" });
  await begin(page, "Standard");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const firstChoice = page.locator(".answer-choice").first();
  await firstChoice.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /Correct answer|Not quite/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto("/settings");
  await page.getByRole("button", { name: /Dark/ }).click();
  await page.goto("/categories/science");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play$/);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test("M5 visual previews capture setup, play modes, feedback, results, repeats, and mobile Dark", async ({ page }) => {
  test.setTimeout(120_000);
  const previewDir = "test-results/m5-previews";
  await mkdir(previewDir, { recursive: true });
  await page.addInitScript(() => {
    const hideDevBadge = () => document.querySelectorAll("nextjs-portal").forEach((portal) => { (portal as HTMLElement).style.display = "none"; });
    new MutationObserver(hideDevBadge).observe(document.documentElement, { childList: true, subtree: true });
    hideDevBadge();
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/categories/science");
  await page.screenshot({ path: `${previewDir}/01-setup.png`, fullPage: true });

  await begin(page, "Standard");
  await page.screenshot({ path: `${previewDir}/02-standard-question.png`, fullPage: true });
  await answerCurrent(page, true);
  await page.screenshot({ path: `${previewDir}/03-correct-feedback.png`, fullPage: true });
  await page.getByRole("button", { name: "Next Question" }).click();
  await answerCurrent(page, false);
  await page.screenshot({ path: `${previewDir}/04-incorrect-feedback.png`, fullPage: true });

  await page.goto("/categories/science");
  await begin(page, "Time Crunch");
  await page.screenshot({ path: `${previewDir}/05-time-crunch.png`, fullPage: true });
  await page.getByRole("button", { name: "Quit Game" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();
  await page.goto("/categories/science");
  await begin(page, "No Choice");
  await page.screenshot({ path: `${previewDir}/06-no-choice.png`, fullPage: true });
  await page.getByLabel("Your answer").fill((await currentRecord(page)).canonicalAnswer);
  await page.getByRole("button", { name: "Submit Answer" }).click();
  await page.getByRole("button", { name: "Quit Game" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();

  await page.goto("/categories/science");
  await begin(page);
  const priorIds = await finishGame(page);
  await page.screenshot({ path: `${previewDir}/07-results.png`, fullPage: true });
  await page.getByRole("button", { name: "Play Again" }).click();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await answerUntilFifthRepeat(page, priorIds);
  await page.screenshot({ path: `${previewDir}/08-repeat-suggestion.png`, fullPage: true });
  await repeatSuggestion(page).getByRole("button", { name: "Dismiss" }).click();
  await expect(repeatSuggestion(page)).toHaveCount(0);

  await page.goto("/settings");
  await page.getByRole("button", { name: /Dark/ }).click();
  await page.goto("/categories/science");
  await page.setViewportSize({ width: 390, height: 844 });
  await begin(page);
  await page.screenshot({ path: `${previewDir}/09-mobile-dark.png`, fullPage: true });
});
