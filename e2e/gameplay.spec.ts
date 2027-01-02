import { cues, observeSounds } from "./audio-probe";
import { useSparseSports } from "./sparse-sports";
import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { getCategoryById, getOrdinaryQuestionBanks, getSubjectTournamentBanks } from "@/lib/catalog";
import { loadNativeQuestionBank } from "@/lib/questions/native-bank";
import { type QuestionRecord } from "@/lib/questions";
import { holdSave, savedData } from "./persistence-helpers";

// These flows exercise explicit Next Question and See Results actions.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("mind-olympiad-advancement", "manual"));
});

const modeNames = ["Standard", "Time Crunch", "One Piece", "No Choice"] as const;
const native = loadNativeQuestionBank().questions;

async function setup(page: Page, mode = "Standard", bankName = "General Science") {
  const bank = getOrdinaryQuestionBanks().find(({ name }) => name === bankName);
  if (!bank) throw new Error("Unknown ordinary bank " + bankName);
  await page.goto("/categories/" + bank.parentId);
  await page.getByRole("link", { name: new RegExp(bankName) }).click();
  await page.getByRole("radio", { name: new RegExp(mode) }).click();
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeEnabled({ timeout: 5000 });
}

async function begin(page: Page, mode = "Standard", bankName = "General Science") {
  await setup(page, mode, bankName);
  await startSelected(page);
}

function recordFor(prompt: string): QuestionRecord {
  const record = native.find((item) => item.prompt === prompt);
  if (!record) throw new Error(`No native record matches prompt: ${prompt}`);
  return record;
}

async function currentRecord(page: Page): Promise<QuestionRecord> {
  return recordFor((await page.locator("#question-prompt").innerText()).trim());
}

async function clickChoice(page: Page, correct: boolean) {
  // Advancement is transactional; wait for the new active question before reading its prompt and permutation.
  await expect(page.locator(".answer-feedback")).toHaveCount(0);
  await expect(page.locator(".answer-choice").first()).toBeEnabled();
  const record = await currentRecord(page);
  const choices = await page.locator(".answer-choice").allTextContents();
  const visibleIndex = choices.findIndex((text) => text.slice(1).trim() === record.canonicalAnswer);
  if (visibleIndex < 0) throw new Error("Correct answer is absent from the displayed choice permutation");
  const index = correct ? visibleIndex : (visibleIndex + 1) % 4;
  await page.locator(".answer-choice").nth(index).click();
  return { record, index, visibleIndex };
}

async function expectMarkedAnswer(page: Page) {
  const { canonicalAnswer } = await currentRecord(page);
  await expect(page.locator(".answer-choice.is-correct")).toContainText(canonicalAnswer);
  await expect(page.locator(".answer-feedback .sr-only")).toHaveText(`Correct answer: ${canonicalAnswer}`);
}

async function answerCurrent(page: Page, correct = true) {
  const { record } = await clickChoice(page, correct);
  await expect(page.locator(".answer-feedback")).toBeVisible();
  return record;
}

test("long prompts and unbroken choices wrap inside the narrow gameplay panel", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 704 });
  await begin(page);
  await page.locator("#question-prompt").evaluate((prompt) => { prompt.textContent = "Word ".repeat(100); });
  const choice = page.locator(".answer-choice").first();
  await choice.locator("span").last().evaluate((label) => { label.textContent = "W".repeat(200); });
  expect(await choice.evaluate((button) => button.scrollWidth <= button.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

async function finishGame(page: Page) {
  const encounteredIds = new Set<string>();
  for (let index = 0; index < 30; index += 1) {
    await expect(page.getByText(`Question ${index + 1} of 30`, { exact: true })).toBeVisible();
    encounteredIds.add((await answerCurrent(page, true)).id);
    const next = page.getByRole("button", { name: index === 29 ? "See Results" : "Next Question" });
    await next.click();
    if (index === 29) break;
  }
  await expect(page).toHaveURL(/\/result\?session=game-[a-zA-Z0-9-]+$/);
  expect(encounteredIds.size).toBe(30);
  return encounteredIds;
}

function repeatSuggestion(page: Page) {
  return page.getByRole("region", { name: "Question bank expansion suggestion" });
}

async function answerUntilFifthRepeat(page: Page, priorIds: ReadonlySet<string>, timeoutFifth = false) {
  const suggestion = repeatSuggestion(page);
  let repeats = 0;
  const contributors = new Set<string>();
  for (let index = 0; index < 30; index += 1) {
    await expect(page.getByText(`Question ${index + 1} of 30`, { exact: true })).toBeVisible();
    await expect(suggestion).toHaveCount(0);
    const record = await currentRecord(page);
    if (priorIds.has(record.id)) {
      repeats += 1;
      contributors.add(record.subcategoryId);
    }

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
      for (const id of contributors) await expect(suggestion).toContainText(getCategoryById(id)!.name);
      return index;
    }

    await answerCurrent(page);
    await expect(suggestion).toHaveCount(0);
    await page.getByRole("button", { name: "Next Question" }).click();
  }
  throw new Error("The replay did not reach five previously encountered question IDs");
}

test("setup lists ordered banks and four modes, starts the pilot, and blocks incomplete banks", async ({ page }) => {
  await useSparseSports(page);
  await page.goto("/categories/science");
  const banks = page.getByRole("region", { name: "Game selection" }).getByRole("link");
  await expect(banks).toHaveCount(5);
  await expect(banks.first()).toContainText("General Science");
  await expect(banks.first()).toContainText("Ready to play · Easy 50/10 · Medium 50/10 · Hard 50/10");
  await banks.first().click();
  await expect(page.getByRole("heading", { name: "General Science" })).toBeVisible();
  await expect(page.getByRole("radiogroup", { name: "Game mode" }).getByRole("radio")).toHaveCount(4);
  await expect(page.getByRole("radio", { name: /Standard/ })).toBeChecked();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play\?session=game-[a-zA-Z0-9-]+$/);
  await expect(page.getByRole("heading", { name: "Question 1 of 30" })).toHaveCount(0);
  await expect(page.getByText("Question 1 of 30", { exact: true })).toBeVisible();
  await page.goto("/categories/sports-games");
  await page.getByRole("link", { name: /Global Sports/ }).click();
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeDisabled();
  await expect(page.getByText(/Not ready · Easy 0\/10 · Medium 0\/10 · Hard 0\/10/).first()).toBeVisible();
});

for (const [bankName, bankId] of [["General Science", "sci-general"], ["Chemistry", "sci-chemistry"], ["Physics", "sci-physics"]] as const) for (const name of modeNames) {
  test(`${bankName} ordinary mode ${name} creates the intended question interactions`, async ({ page }) => {
    if (name === "Time Crunch") {
      // Fix the game clock while allowing Next.js navigation timers to run.
      await page.clock.setFixedTime(new Date("2026-12-26T20:00:00.000Z"));
    }
    await setup(page, name, bankName);
    if (bankName !== "General Science" && name === "Standard") {
      await page.setViewportSize({ width: 1440, height: 1000 });
      await mkdir("test-results/m9.1-previews", { recursive: true });
      await page.screenshot({ path: `test-results/m9.1-previews/${bankId}-setup.png`, fullPage: true, animations: "disabled", style: "nextjs-portal { visibility: hidden !important; }" });
    }
    await startSelected(page);
    if (bankName !== "General Science" && name === "Standard") {
      await page.screenshot({ path: `test-results/m9.1-previews/${bankId}-gameplay.png`, fullPage: true, animations: "disabled", style: "nextjs-portal { visibility: hidden !important; }" });
    }
    await expect(page.locator(".mode-pill")).toHaveText(name);
    await expect(page.getByRole("button", { name: /Quit Game/ })).toBeVisible();
    const initial = await savedData(page);
    expect(initial.sessions).toHaveLength(1);
    const session = initial.sessions[0].session;
    expect(initial.metadata.currentSessionId).toBe(session.id);
    expect(session).toMatchObject({ mode: name.toLowerCase().replace(" ", "-"), status: "in-progress", phase: "question", answers: [] });
    expect(session.questions).toHaveLength(30);
    expect(session.questions.every(({ question }) => question.origin === "native" && question.subcategoryId === bankId)).toBe(true);
    for (const difficulty of ["easy", "medium", "hard"]) expect(session.questions.filter(({ question }) => question.difficulty === difficulty)).toHaveLength(10);
    expect(initial.encounters).toEqual([]);
    if (name === "No Choice") {
      await expect(page.getByLabel("Your answer")).toBeVisible();
      await expect(page.locator(".answer-choice")).toHaveCount(0);
    } else {
      await expect(page.locator(".answer-choice")).toHaveCount(4);
      await expect(page.locator("#question-prompt")).toBeVisible();
    }
    if (name === "Time Crunch") {
      await expect(page.getByRole("timer")).toHaveText("10 sec");
      expect(session.currentDeadlineAt).toBe(new Date(Date.parse(session.updatedAt) + 10_000).toISOString());
    } else {
      await expect(page.getByRole("timer")).toHaveCount(0);
      expect(session.currentDeadlineAt).toBeNull();
    }
    if (name === "No Choice") {
      const record = await currentRecord(page);
      await page.getByLabel("Your answer").fill(record.acceptedAliases?.[0] ?? record.canonicalAnswer);
      await page.getByRole("button", { name: "Submit Answer" }).click();
    } else {
      await answerCurrent(page, true);
    }
    await expect(page.getByRole("heading", { name: "Correct answer" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next Question" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next Question" })).toHaveCSS("justify-self", "center");
    await page.getByRole("button", { name: "Quit Game" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();
    await expect(page).toHaveURL(/\/$/);

    const saved = await savedData(page);
    expect(saved.metadata.currentSessionId).toBeNull();
    expect(saved.sessions).toHaveLength(1);
    expect(saved.sessions[0].session).toMatchObject({
      id: session.id, status: "abandoned", phase: "abandoned", currentDeadlineAt: null,
      answers: [expect.objectContaining({ questionId: session.questions[0].question.id, correct: true, timedOut: false })],
    });
    expect(saved.encounters).toEqual([expect.objectContaining({ questionId: session.questions[0].question.id, encounterCount: 1 })]);
  });
}

test("correct and incorrect choice feedback is immediate, clear, and manually advanced", async ({ page }) => {
  await begin(page, "Standard");
  await expect(page.locator(".site-header, .site-footer")).toHaveCount(0);
  await expect(page.locator(".play-context h1")).toHaveText("General Science");
  await expect(page.locator(".difficulty-badge")).toHaveText("easy");
  await expect(page.locator(".points-label")).toHaveText("10 points");
  const progress = page.getByRole("progressbar", { name: "Game progress" });
  await expect(progress).toHaveAttribute("aria-valuemax", "30");
  await expect(progress).toHaveAttribute("aria-valuenow", "0");
  const { index: correctIndex } = await clickChoice(page, true);
  await expect(page.getByRole("heading", { name: "Correct answer" })).toBeVisible();
  await expect(page.locator(".answer-choice.is-correct")).toHaveCount(1);
  await expect(progress).toHaveAttribute("aria-valuenow", "1");
  await expect(page.locator(".feedback-correct .points-gain")).toHaveText("+10 points");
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
  await expectMarkedAnswer(page);
  await expect(page.locator('[aria-live="polite"] > .answer-feedback')).toBeVisible();
  await expect(page.locator(".is-incorrect").getByRole("img", { name: "Incorrect" })).toBeVisible();
  await expect(page.locator(".is-correct").getByRole("img", { name: "Correct" })).toBeVisible();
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
  await expect(page.locator(".streak")).toHaveText("1");
  await expect(page.locator(".points-gain")).toHaveText("+10 points");
  await page.getByRole("button", { name: "Next Question" }).click();
  await expect(input).toHaveValue("");
  const next = await currentRecord(page);
  await input.fill("deliberately incorrect");
  await input.press("Enter");
  await expect(page.locator(".canonical-answer")).toBeVisible();
  await expect(page.locator(".streak")).toHaveText("0");
  await expect(page.locator(".canonical-answer")).toHaveText(`Correct answer: ${next.canonicalAnswer}`);
});

// Capture the first DOM value before a later effect can correct it.
async function observeCountdowns(page: Page) {
  await page.addInitScript(() => {
    new MutationObserver(() => {
      const timer = document.querySelector('[role="timer"]');
      if (timer && !timer.hasAttribute("data-first-reading")) {
        timer.setAttribute("data-first-reading", timer.textContent ?? "");
      }
    }).observe(document, { childList: true, subtree: true });
  });
}

for (const lightning of [false, true]) {
  test(`${lightning ? "Lightning Mix" : "Time Crunch"} starts each countdown at its own difficulty duration`, async ({ page }) => {
    await observeCountdowns(page);
    await page.clock.setFixedTime(new Date("2026-12-26T20:00:00Z"));
    if (lightning) await selectTournament(page, "grand-tournament", /Lightning Mix/, "");
    else await setup(page, "Time Crunch");
    await startSelected(page);
    const timer = page.getByRole("timer");
    const durations = lightning ? [7, 10, 13] : [10, 15, 20];
    for (let i = 0; i <= 20; i++) {
      const expected = `${durations[Math.floor(i / 10)]} sec`;
      await expect(timer).toHaveAttribute("data-first-reading", expected);
      await expect(timer).toHaveText(expected);
      await expect(timer).toHaveAttribute("aria-live", "off");
      if (i === 20) break;
      await page.locator(".answer-choice").first().click();
      await page.locator(".next-question-button").click();
    }
  });
}

test("resume and reload first show the remaining time, including the warning interval", async ({ page }) => {
  await observeCountdowns(page);
  const start = Date.parse("2026-12-26T20:00:00Z");
  await page.clock.setFixedTime(start);
  await begin(page, "Time Crunch");
  const timer = page.getByRole("timer");
  await expect(timer).toHaveAttribute("data-first-reading", "10 sec");
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await page.clock.setFixedTime(start + 4500);
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(timer).toHaveAttribute("data-first-reading", "6 sec");
  const edge = page.locator(".timer-edge");
  await expect(edge).toHaveCount(0);
  const panelBounds = await page.locator(".question-panel").boundingBox();
  await page.clock.setFixedTime(start + 5000);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(timer).toHaveText("5 sec");
  await expect(edge).toHaveCSS("animation-name", "urgency");
  expect(await edge.boundingBox()).toEqual(panelBounds);
  await expect(edge).toHaveCSS("box-shadow", /inset/);
  await expect(edge).toHaveCSS("pointer-events", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(edge).toHaveCSS("animation-name", "none");
  await expect(edge).toHaveCSS("box-shadow", /inset/);
  await expect(edge).toHaveCSS("border-top-style", "solid");
  await page.clock.setFixedTime(start + 7500);
  await page.reload();
  await expect(timer).toHaveAttribute("data-first-reading", "3 sec");
  await expect(timer).toHaveClass(/is-warning/);
  await page.locator(".answer-choice").first().click();
  await page.locator(".next-question-button").click();
  await expect(timer).toHaveAttribute("data-first-reading", "10 sec");
  await expect(timer).not.toHaveClass(/is-warning/);
});

test("expiry shows zero while saving and publishes one outcome only after commit", async ({ page }) => {
  await page.clock.install();
  await begin(page, "Time Crunch");
  const saved = await savedData(page);
  const deadline = Date.parse(saved.sessions[0].session.currentDeadlineAt!);
  const timer = page.getByRole("timer");
  await page.clock.pauseAt(new Date(deadline - 1000));
  await expect(timer).toHaveText("1 sec");
  const gate = await holdSave(page);
  await page.clock.runFor(999);
  await expect(timer).toHaveText("1 sec");
  await expect(page.locator(".answer-choice").first()).toBeEnabled();
  await page.clock.runFor(1);
  await expect(timer).toHaveText("0 sec");
  await expect(page.locator(".timer-edge")).toHaveCount(0);
  await expect(timer).toHaveClass(/is-warning/);
  await expect(page.locator(".answer-choice").first()).toBeDisabled();
  await page.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
  });
  await page.clock.runFor(1500);
  await expect(page.locator(".answer-feedback")).toHaveCount(0);
  expect(await savedData(page)).toEqual(saved);
  await gate.evaluate((release) => release());
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  await expect(page.locator(".feedback-timeout")).toContainText("You earned 0 points.");
  await expect(page.locator(".is-correct")).toBeVisible();
  const after = await savedData(page);
  expect(after.sessions[0].session.answers).toEqual([expect.objectContaining({ timedOut: true, answeredAt: new Date(deadline).toISOString() })]);
  expect(after.encounters).toEqual([expect.objectContaining({ encounterCount: 1 })]);
});

test("visibility restoration reconciles a deadline missed while callbacks were suspended", async ({ page }) => {
  await page.clock.install();
  await begin(page, "Time Crunch");
  const deadline = Date.parse((await savedData(page)).sessions[0].session.currentDeadlineAt!);
  await page.clock.pauseAt(new Date(deadline - 4000));
  await page.clock.setSystemTime(new Date(deadline + 100));
  await expect(page.locator(".answer-feedback")).toHaveCount(0);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  await page.clock.runFor(5000);
  const saved = await savedData(page);
  expect(saved.sessions[0].session.answers).toHaveLength(1);
  expect(saved.encounters[0].encounterCount).toBe(1);
});

test("Time Crunch expires against its absolute deadline and handles elapsed background time", async ({ page }) => {
  const time = new Date("2026-12-26T20:00:00.000Z");
  await page.clock.setFixedTime(time);
  await begin(page, "Time Crunch");
  await expect(page.getByRole("timer")).toContainText("10 sec");
  await page.clock.setFixedTime(new Date(time.getTime() + 7500));
  await expect(page.getByRole("timer")).toHaveClass(/is-warning/);
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page.getByRole("link", { name: "Resume" })).toBeVisible();
  await page.clock.setFixedTime(new Date(time.getTime() + 10_500));
  await page.getByRole("link", { name: "Resume" }).click();
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  await expect(page.locator(".is-correct").getByRole("img", { name: "Correct" })).toBeVisible();
  await expectMarkedAnswer(page);
  await expect(page.getByText("Question 1 of 30", { exact: true })).toBeVisible();
});

test("a complete game produces actual results and Play Again retains the previous bank and mode", async ({ page }) => {
  test.setTimeout(120_000);
  await observeSounds(page);
  await begin(page, "One Piece");
  await finishGame(page);
  const expected = ["button-press", "button-press"]; // Subject link, then Begin Game.
  for (let i = 1; i <= 30; i++) {
    expected.push([3, 5, 10, 15, 20, 25, 30].includes(i) ? "streak" : "correct");
    expected.push(i === 30 ? "perfect" : "next-question");
  }
  await expect.poll(() => cues(page)).toEqual(expected);
  await expect(page.getByRole("heading", { name: "Olympian!" })).toBeVisible();
  await expect(page.getByText("600", { exact: true })).toBeVisible();
  await expect(page.getByText("out of 600 points")).toBeVisible();
  await expect(page.getByText("100% mastery")).toBeVisible();
  await page.getByRole("button", { name: "Play Again" }).click();
  await expect(page).toHaveURL(/\/categories\/science\/sci-general\?replay=game-[a-zA-Z0-9-]+$/);
  await expect(page.getByRole("heading", { name: "General Science" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /One Piece/ })).toBeChecked();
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

async function finishFiveGames(page: Page, bankName: string) {
  await begin(page, "Standard", bankName);
  const priorIds = await finishGame(page);
  for (let game = 2; game <= 5; game++) {
    await page.getByRole("button", { name: "Play Again" }).click();
    await startSelected(page);
    for (const id of await finishGame(page)) priorIds.add(id);
    expect(priorIds.size).toBe(game * 30);
  }
  return priorIds;
}

for (const [bankName, bankId] of [["Physics", "sci-physics"], ["Ancient & Prehistory", "hist-ancient"], ["Medieval & Early Modern", "hist-medieval"], ["Modern World", "hist-modern"], ["Philippine & Asian History", "hist-ph-asian"], ["Logic & Critical Thinking", "phi-logic"], ["Ethics & Political Philosophy", "phi-ethics"], ["Sociology & Anthropology", "phi-socio"], ["Psychology & Culture", "phi-psych"], ["World Trivia", "gk-trivia"], ["Geography & Places", "gk-geo"], ["Arts & Literature", "gk-arts-lit"], ["Pop Culture & Media", "gk-pop"], ["Arithmetic & Algebra", "math-arith"], ["Geometry", "math-geo"], ["Statistics & Probability", "math-stats"], ["Problem Solving", "math-problem"], ["Computing", "tech-computing"], ["Internet & Cybersecurity", "tech-internet"], ["Engineering", "tech-engineering"], ["Space & Emerging Tech", "tech-space"], ["English Usage", "lang-english"], ["World Literature", "lang-worldlit"], ["Mythology", "lang-myth"], ["Rhetoric & Writing", "lang-rhetoric"], ["Visual Arts", "art-visual"], ["Music", "art-music"], ["Film & Theater", "art-film"], ["Food & Traditions", "art-food"], ["Global Sports", "sport-global"], ["Olympics", "sport-olympics"], ["Board & Card Games", "sport-board"], ["Esports & Video Games", "sport-esports"]] as const) test(`${bankName} uses all 150 questions before suggesting expansion in game six`, async ({ page }) => {
  test.setTimeout(120_000);
  const priorIds = await finishFiveGames(page, bankName);
  await page.getByRole("button", { name: "Play Again" }).click();
  await startSelected(page);
  expect(await answerUntilFifthRepeat(page, priorIds)).toBe(4);
  await expect(repeatSuggestion(page).getByRole("link", { name: "Expand Question Bank" })).toHaveAttribute("href", "/expand?bank=" + bankId);
});

test("five repeated questions raise one dismissible suggestion across later games", async ({ page }) => {
  test.setTimeout(120_000);
  const priorIds = await finishFiveGames(page, "General Science");
  await page.getByRole("button", { name: "Play Again" }).click();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play\?session=game-[a-zA-Z0-9-]+$/);
  const visibleAt = await answerUntilFifthRepeat(page, priorIds);
  expect(visibleAt).toBe(4);
  await expect(repeatSuggestion(page).getByRole("link", { name: "Expand Question Bank" })).toHaveAttribute("href", "/expand?bank=sci-general");
  await page.reload();
  await expect(repeatSuggestion(page)).toBeVisible();
  await expect(page.getByText(`Question ${visibleAt + 1} of 30`, { exact: true })).toBeVisible();
  const beforeExpansion = await savedData(page);
  await repeatSuggestion(page).getByRole("link", { name: "Expand Question Bank" }).click();
  await expect(page.getByLabel("Question bank", { exact: true })).toHaveValue("sci-general");
  await mkdir("test-results/m8-previews", { recursive: true });
  await page.screenshot({ path: "test-results/m8-previews/repeat-expansion.png", fullPage: true, animations: "disabled", style: "nextjs-portal { visibility: hidden !important; }" });
  await expect(page.getByRole("link", { name: "Resume", exact: true })).toBeVisible();
  expect(await savedData(page)).toEqual(beforeExpansion);
  await page.getByRole("link", { name: "Resume", exact: true }).click();
  await expect(repeatSuggestion(page)).toBeVisible();
  await expect(page.getByText(`Question ${visibleAt + 1} of 30`, { exact: true })).toBeVisible();
  await repeatSuggestion(page).getByRole("button", { name: "Dismiss" }).click();
  await expect(repeatSuggestion(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Next Question" })).toBeEnabled();
  await expect(repeatSuggestion(page)).toHaveCount(0);
  for (let index = visibleAt; index < 29; index += 1) {
    await page.getByRole("button", { name: "Next Question" }).click();
    await expect(repeatSuggestion(page)).toHaveCount(0);
    await answerCurrent(page, true);
    await expect(repeatSuggestion(page)).toHaveCount(0);
  }
  await page.getByRole("button", { name: "See Results" }).click();
  await expect(page).toHaveURL(/\/result\?session=game-[a-zA-Z0-9-]+$/);
  await expect(repeatSuggestion(page)).toHaveCount(0);
});

test("fifth repeat timeout presents once and advancing without dismissal does not bring it back", async ({ page }) => {
  test.setTimeout(120_000);
  const priorIds = await finishFiveGames(page, "Biology");
  await page.getByRole("button", { name: "Play Again" }).click();
  await page.getByRole("radio", { name: /Time Crunch/ }).click();
  await page.clock.install();
  await page.getByRole("button", { name: "Begin Game" }).click();
  await expect(page).toHaveURL(/\/play\?session=game-[a-zA-Z0-9-]+$/);
  const visibleAt = await answerUntilFifthRepeat(page, priorIds, true);
  expect(visibleAt).toBe(4);
  await expect(page.getByRole("timer")).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 640 });
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));

  for (let index = visibleAt; index < 29; index += 1) {
    await page.getByRole("button", { name: "Next Question" }).click();
    await expect(repeatSuggestion(page)).toHaveCount(0);
    if (index === visibleAt) {
      await expect(page.locator("#question-prompt")).toBeFocused();
      await expect(page.locator(".question-heading")).toBeInViewport({ ratio: 1 });
    }
    await answerCurrent(page);
    await expect(repeatSuggestion(page)).toHaveCount(0);
  }
  await page.getByRole("button", { name: "See Results" }).click();
  await expect(page).toHaveURL(/\/result\?session=game-[a-zA-Z0-9-]+$/);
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
  await page.getByRole("link", { name: /General Science/ }).click();
  await startSelected(page);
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
  const earlierIds = new Set<string>();
  earlierIds.add((await answerCurrent(page, true)).id);
  await page.screenshot({ path: `${previewDir}/03-correct-feedback.png`, fullPage: true });
  await page.getByRole("button", { name: "Next Question" }).click();
  earlierIds.add((await answerCurrent(page, false)).id);
  await page.screenshot({ path: `${previewDir}/04-incorrect-feedback.png`, fullPage: true });

  await page.goto("/categories/science");
  await begin(page, "Time Crunch");
  await page.screenshot({ path: `${previewDir}/05-time-crunch.png`, fullPage: true });
  await page.getByRole("button", { name: "Quit Game" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();
  await page.goto("/categories/science");
  await begin(page, "No Choice");
  await page.screenshot({ path: `${previewDir}/06-no-choice.png`, fullPage: true });
  const typedRecord = await currentRecord(page);
  await page.getByLabel("Your answer").fill(typedRecord.canonicalAnswer);
  await page.getByRole("button", { name: "Submit Answer" }).click();
  await expect(page.getByRole("heading", { name: "Correct answer" })).toBeVisible();
  earlierIds.add(typedRecord.id);
  await page.getByRole("button", { name: "Quit Game" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Quit Game" }).click();

  await page.goto("/categories/science");
  const priorIds = await finishFiveGames(page, "Chemistry");
  for (const id of earlierIds) priorIds.add(id);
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

async function preview(page: Page, name: string) {
  await mkdir("test-results/m6-previews", { recursive: true });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await page.screenshot({ path: `test-results/m6-previews/${name}.png`, fullPage: true, animations: "disabled", style: "nextjs-portal { visibility: hidden !important; }" });
}

for (const [mode, theme, mobile] of [
  ["Standard", "light", true], ["Time Crunch", "dark", true],
  ["One Piece", "light", false], ["No Choice", "dark", true],
  ["Subject tournament", "dark", false], ["All Categories", "light", true],
] as const) {
  test(`stable saves and question focus in ${mode} (${theme})`, async ({ page }) => {
    await page.setViewportSize(mobile ? { width: 406, height: 704 } : { width: 1440, height: 1000 });
    await page.emulateMedia({ colorScheme: theme });
    if (mode === "Time Crunch") await page.clock.setFixedTime(new Date("2026-12-26T20:00:00Z"));
    if (mode === "Subject tournament" || mode === "All Categories") {
      await selectTournament(page, mode === "All Categories" ? "grand-tournament" : "science", new RegExp(mode));
      await startSelected(page);
    } else await begin(page, mode);
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    const panel = page.locator(".question-panel");
    const position = () => panel.evaluate((node) => [node.getBoundingClientRect().top, window.scrollY]);
    const prompt = page.locator("#question-prompt");
    const status = page.getByRole("main").getByRole("status");
    const next = page.locator(".next-question-button");
    const answer = mode === "No Choice" ? page.locator(".typed-answer-form button") : page.locator(".answer-choice").first();
    if (mode === "No Choice") await page.locator("#typed-answer").fill("An intentionally incorrect typed response with several words");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    const cards = () => page.locator(".answer-choice").evaluateAll((buttons) => buttons.map((button) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      return [x, y, width, height];
    }));
    const initialCards = await cards();
    const initial = await position();
    const save = await holdSave(page);
    await answer.evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
    await expect(status).toHaveText("Updating saved data…");
    await expect(answer).toBeDisabled();
    await expect(page.locator(".quit-button")).toBeDisabled();
    await expect(page.locator(".answer-feedback")).toHaveCount(0);
    expect(await position()).toEqual(initial);
    expect(await cards()).toEqual(initialCards);
    await save.evaluate((release) => release());
    await expect(next).toBeEnabled();
    await expect(status).toBeEmpty();
    expect(await cards()).toEqual(initialCards);
    expect(await position()).toEqual(initial);
    const saved = await savedData(page);
    expect(saved.sessions[0].session.answers).toHaveLength(1);
    expect(saved.encounters[0].encounterCount).toBe(1);

    // Compact feedback can fit on the phone. Force a short viewport to exercise scrolling.
    if (mobile) await page.setViewportSize({ width: 406, height: 420 });
    await next.focus();
    await page.evaluate((scrolled) => window.scrollTo({ top: scrolled ? document.body.scrollHeight : 0, behavior: "instant" }), mobile);
    const feedback = await position();
    if (mobile) expect(feedback[1]).toBeGreaterThan(0);
    const advance = await holdSave(page);
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("Updating saved data…");
    await expect(next).toBeDisabled();
    expect(await position()).toEqual(feedback);
    await advance.evaluate((release) => release());
    await expect(prompt).toBeFocused();
    await expect(prompt).toHaveCSS("outline-style", "solid");
    await expect(page.locator(".question-heading")).toBeInViewport({ ratio: 1 });
    await expect(prompt).toBeInViewport({ ratio: 1 });
    if (!mobile) expect(await position()).toEqual(initial);
    await page.keyboard.press("Tab");
    await expect(mode === "No Choice" ? page.locator("#typed-answer") : answer).toBeFocused();
    expect((await savedData(page)).sessions[0].session.currentQuestionIndex).toBe(1);
  });
}

test("desktop scrollbars: feedback keeps the cards in place when the page starts scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await begin(page);
  await expect(page.locator("html")).toHaveCSS("scrollbar-gutter", "stable");
  const panel = page.locator(".question-panel");
  const height = await panel.evaluate((node) => Math.ceil(node.getBoundingClientRect().bottom) + 40);
  await page.setViewportSize({ width: 1024, height });
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(height);
  const choice = page.locator(".answer-choice").first();
  const before = await choice.boundingBox();
  await answerCurrent(page, false);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(height);
  expect(await choice.boundingBox()).toEqual(before);
});
test("a tall next question starts with its heading in view and permits natural scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 560 });
  await begin(page);
  // Vary only the disposable context's saved prompts and choices to force both reflow directions.
  const prompts = ["Short first prompt?", "Ω".repeat(500), "Short third prompt?"];
  await page.evaluate(async (prompts) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("mind-olympiad");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction("sessions", "readwrite");
        const store = tx.objectStore("sessions");
        const records = store.getAll();
        records.onsuccess = () => {
          const record = records.result[0];
          prompts.forEach((prompt, i) => { record.session.questions[i].question.prompt = prompt; });
          for (const [i, item] of record.session.questions.slice(0, 2).entries()) {
            item.question.choices = ["A", "B", "C", "D"].map((letter) => letter.repeat(i ? 200 : 1));
            item.question.canonicalAnswer = item.question.choices[item.question.correctChoiceIndex];
          }
          store.put(record);
        };
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error);
      });
    } finally { db.close(); }
  }, prompts);
  await page.reload();
  const prompt = page.locator("#question-prompt");
  await expect(prompt).toHaveText(prompts[0]);
  await page.setViewportSize({ width: 406, height: 560 });
  const columns = () => page.locator(".answer-choice").evaluateAll((cards) => new Set(cards.map((card) => card.getBoundingClientRect().left)).size);
  expect(await columns()).toBe(2);
  for (const text of prompts.slice(1)) {
    await page.locator(".answer-choice").first().click();
    const next = page.locator(".next-question-button");
    await expect(next).toBeEnabled();
    await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
    await next.click();
    await expect(prompt).toHaveText(text);
    if (text === prompts[1]) {
      expect(await columns()).toBe(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    }
    await expect(prompt).toBeFocused();
    await expect(page.locator(".question-heading")).toBeInViewport({ ratio: 1 });
    await expect(prompt).toBeInViewport();
    expect(await prompt.evaluate((node) => node.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
  }
});

async function selectTournament(page: Page, route: string, selection: RegExp, mode = "Standard") {
  await page.goto(`/categories/${route}`);
  await page.getByRole("region", { name: "Game selection" }).getByRole("link", { name: selection }).click();
  if (mode) await page.getByRole("radiogroup", { name: "Game mode" }).getByRole("radio", { name: new RegExp(mode) }).click();
}

async function startSelected(page: Page) {
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeEnabled();
  await page.getByRole("button", { name: "Begin Game" }).click();
  const replace = page.getByRole("dialog", { name: "An unfinished game is active" });
  const question = page.locator("#question-prompt");
  const errors = page.locator(".storage-notice[role=alert], .form-error[role=alert]");
  await expect(replace.or(question).or(errors.first()).first()).toBeVisible();
  expect(await errors.allTextContents(), "Begin Game displayed an error").toEqual([]);
  if (await replace.isVisible()) {
    await replace.getByRole("button", { name: "Abandon and Start New Game" }).click();
    await expect(question.or(errors.first()).first()).toBeVisible();
    expect(await errors.allTextContents(), "Replacing the active game displayed an error").toEqual([]);
  }
  await expect(page).toHaveURL(/\/play\?session=game-[a-zA-Z0-9-]+$/);
  await expect(question).toBeVisible();
}

test("Science Subject Tournament uses sibling questions and incomplete tournaments are blocked", async ({ page }) => {
  await useSparseSports(page);
  await selectTournament(page, "science", /Subject tournament/);
  await expect(page.getByText(/Science Tournament · pooled from the four sibling banks/)).toBeVisible();
  await preview(page, "01-subject-setup");
  await startSelected(page);
  await expect(page.getByRole("heading", { name: "Science Tournament" })).toBeVisible();
  const siblings = getSubjectTournamentBanks("sci-tournament").map(({ id }) => id);
  expect(siblings).toEqual(["sci-general", "sci-biology", "sci-chemistry", "sci-physics"]);
  const session = (await savedData(page)).sessions[0].session;
  expect(session.questions).toHaveLength(30);
  expect(session.questions.every(({ question }) => siblings.includes(question.subcategoryId))).toBe(true);
  expect(siblings).toContain((await currentRecord(page)).subcategoryId);
  await expect(page.locator(".question-origin")).toBeVisible();
  await answerCurrent(page);
  await expect(page.getByRole("heading", { name: "Correct answer" })).toBeVisible();
  await selectTournament(page, "sports-games", /Subject tournament/);
  await expect(page.getByRole("button", { name: "Begin Game" })).toBeDisabled();
  await expect(page.locator(".bank-status").first()).toContainText("Not ready · Easy 1/10 · Medium 0/10 · Hard 0/10");
});

test("All Categories and Science vs Humanities use real mixed-bank questions", async ({ page }) => {
  test.setTimeout(120_000);
  await selectTournament(page, "grand-tournament", /All Categories/);
  await preview(page, "02-grand-setup");
  await startSelected(page);
  await expect(page.getByRole("heading", { name: "All Categories" })).toBeVisible();
  await answerCurrent(page);
  await expect(page.locator(".play-meta")).toContainText(/Score 10 \/ 600/);
  await selectTournament(page, "grand-tournament", /Science vs Humanities/);
  await startSelected(page);
  const counts: Record<string, number> = {};
  for (let i = 0; i < 30; i++) {
    const record = await answerCurrent(page);
    expect(record.subcategoryId).toMatch(/^(sci|math|tech|hist|phi|lang|art)-/);
    await expect(page.locator(".streak")).toHaveText(String(i + 1));
    await expect(page.locator(".points-gain")).toHaveText(`+${10 * (1 + Math.floor(i / 10))} points`);
    if (i === 29) await expect(page.locator(".streak-message")).toHaveText("Perfect game!");
    const group = /^(sci|math|tech)-/.test(record.subcategoryId) ? "science" : "humanities";
    const key = `${record.difficulty}-${group}`;
    counts[key] = (counts[key] ?? 0) + 1;
    await expect(page.locator(".question-origin")).toBeVisible();
    if (i === 5) await preview(page, "03-mixed-question");
    await page.getByRole("button", { name: i === 29 ? "See Results" : "Next Question" }).click();
  }
  expect(counts).toEqual({ "easy-humanities": 5, "easy-science": 5, "medium-humanities": 5, "medium-science": 5, "hard-humanities": 5, "hard-science": 5 });
  await expect(page.getByText("out of 600 points")).toBeVisible();
  await expect(page.getByText(/Science vs Humanities · Standard/)).toBeVisible();
});

test("Lightning Mix forces its timer without changing ordinary Time Crunch", async ({ page }) => {
  const time = new Date("2026-12-27T01:00:00Z");
  await page.clock.setFixedTime(time);
  await selectTournament(page, "grand-tournament", /Lightning Mix/, "");
  const modeGroup = page.getByRole("radiogroup", { name: "Game mode" });
  await expect(modeGroup.getByRole("radio", { name: /Time Crunch/ })).toBeChecked();
  await expect(modeGroup.getByRole("radio")).toHaveCount(1);
  await startSelected(page);
  await expect(page.getByRole("heading", { name: "Lightning Mix" })).toBeVisible();
  await expect(page.getByRole("timer")).toContainText("7 sec");
  await preview(page, "04-lightning-play");
  await page.clock.setFixedTime(new Date(time.getTime() + 7000));
  await expect(page.getByRole("heading", { name: "Time is up" })).toBeVisible();
  await expect(page.getByRole("timer")).toHaveCount(0);
  await page.getByRole("button", { name: "Next Question" }).click();
  await expect(page.getByRole("timer")).toContainText("7 sec");
});

test("mode navigation preserves keyboard choices and confirms replacement before starting Expert Mix", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 680 });
  await page.goto("/categories/science");
  const link = page.getByRole("link", { name: /General Science/ });
  await link.press("Enter");
  const standard = page.getByRole("radio", { name: /Standard/ });
  await standard.press("ArrowRight");
  const timed = page.getByRole("radio", { name: /Time Crunch/ });
  await expect(timed).toBeFocused();
  await expect(timed).toBeChecked();
  await page.goBack();
  await link.click();
  await expect(timed).toBeChecked();
  await page.goBack();
  await page.goForward();
  await expect(timed).toBeChecked();
  await standard.check();
  expect((await savedData(page)).sessions).toHaveLength(0);
  await startSelected(page);
  const first = page.url();
  await page.goto("/categories/grand-tournament/grand-expert");
  await expect(page.getByText("Maximum 900 points")).toBeVisible();
  await expect(page.getByText("20 seconds per Hard question.")).toBeVisible();
  await expect(page.locator(".format-detail")).toContainText("30 Hard questions");
  await expect(page.getByRole("radio")).toHaveCount(4);
  await page.getByRole("button", { name: "Begin Game" }).click();
  await page.getByRole("button", { name: "Resume Game" }).click();
  await expect(page).toHaveURL(first);
  await selectTournament(page, "grand-tournament", /Expert Mix/, "One Piece");
  await startSelected(page);
  await expect(page.locator(".difficulty-badge")).toHaveText("hard");
  await finishGame(page);
  await page.getByRole("button", { name: "Play Again" }).click();
  await expect(page.getByRole("heading", { name: "Expert Mix" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /One Piece/ })).toBeChecked();
  const id = new URL(page.url()).searchParams.get("replay");
  await page.goto("/categories/grand-tournament?replay=" + id);
  await expect(page).toHaveURL(/grand-expert[?]replay=game-/);
  await expect(page.getByRole("radio", { name: /One Piece/ })).toBeChecked();
});

test("invalid setup links recover without starting a game", async ({ page }) => {
  await page.goto("/categories/science/grand-expert");
  await expect(page.getByRole("heading", { name: /find that page/ })).toBeVisible();
  await page.goto("/categories/science/sci-general?replay=game-missing");
  await expect(page).toHaveURL(/categories\/science$/);
  for (const query of ["", "bank=sci-general", "bank=sci-general&bank=sci-general", "bank=sci-general&bank=grand-all", "bank=sci-general&bank=bad", "bank=sci-general&bank=sci-biology&bank=sci-physics&bank=sci-chemistry&bank=hist-ancient"]) {
    await page.goto("/categories/grand-tournament/grand-custom?" + query);
    await expect(page.getByRole("button", { name: "Continue to Mode" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Begin Game" })).toHaveCount(0);
  }
  expect((await savedData(page)).sessions).toHaveLength(0);
});

test("Expert Mix scores 900 and replay presents repeats atomically across mixed banks", async ({ page }) => {
  test.setTimeout(540_000);
  await selectTournament(page, "grand-tournament", /Expert Mix/);
  await startSelected(page);
  await expect(page.getByRole("heading", { name: "Expert Mix" })).toBeVisible();
  await expect(page.locator(".play-meta")).toContainText(/Score 0 \/ 900/);
  await expect(page.locator(".difficulty-badge")).toHaveText("hard");
  await preview(page, "05-expert-play");
  const priorIds = await finishGame(page);
  await expect(page.getByText("900", { exact: true })).toBeVisible();
  await expect(page.getByText("out of 900 points")).toBeVisible();
  await preview(page, "06-expert-result");
  await page.getByRole("button", { name: "Play Again" }).click();
  await expect(page.getByRole("heading", { name: "Expert Mix" })).toBeVisible();
  await startSelected(page);
  // The full hard pool lasts exactly 60 games. Every question in game 61 must repeat.
  for (let game = 2; game <= 60; game++) {
    const ids = await finishGame(page);
    expect([...ids].every((id) => !priorIds.has(id))).toBe(true);
    for (const id of ids) priorIds.add(id);
    await page.getByRole("button", { name: "Play Again" }).click();
    await expect(page.getByRole("heading", { name: "Expert Mix" })).toBeVisible();
    await startSelected(page);
  }
  expect(priorIds.size).toBe(1800);
  const finalSession = (await savedData(page)).sessions.find(({ session }) => session.status === "in-progress")!.session;
  expect(finalSession.questions.filter(({ question }) => !priorIds.has(question.id))).toHaveLength(0);
  expect(finalSession.questions.filter(({ question }) => priorIds.has(question.id))).toHaveLength(30);
  expect(new Set([...priorIds, ...finalSession.questions.map(({ question }) => question.id)]).size).toBe(1800);
  expect(await answerUntilFifthRepeat(page, priorIds)).toBe(4);
  await expect(repeatSuggestion(page)).toContainText(/General Science|Biology|Chemistry|Physics|Ancient & Prehistory|Medieval & Early Modern|Modern World|Philippine & Asian History|Logic & Critical Thinking|Ethics & Political Philosophy|Sociology & Anthropology|Psychology & Culture|World Trivia|Geography & Places|Arts & Literature|Pop Culture & Media|Arithmetic & Algebra|Geometry|Statistics & Probability|Problem Solving|Computing|Internet & Cybersecurity|Engineering|Space & Emerging Tech|English Usage|World Literature|Mythology|Rhetoric & Writing|Visual Arts|Music|Film & Theater|Food & Traditions|Global Sports|Olympics|Board & Card Games|Esports & Video Games/);
  await repeatSuggestion(page).getByRole("button", { name: "Dismiss" }).click();
  await expect(repeatSuggestion(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Next Question" }).click();
  await answerCurrent(page);
  await expect(repeatSuggestion(page)).toHaveCount(0);
});

test("Custom Mix enforces the picker limits, supports resume, and restores bank selection on replay", async ({ page }) => {
  await useSparseSports(page);
  test.setTimeout(120_000);
  await page.goto("/categories/grand-tournament");
  await page.getByRole("button", { name: /Custom Mix/ }).click();
  await expect(page.getByRole("button", { name: "Begin Game" })).toHaveCount(0);
  const picker = page.getByRole("group", { name: "Custom Mix banks" });
  const general = picker.getByRole("checkbox", { name: /General Science/ });
  const bio = picker.getByRole("checkbox", { name: /Biology/ });
  const history = picker.getByRole("checkbox", { name: /Ancient & Prehistory/ });
  const physics = picker.getByRole("checkbox", { name: /Physics/ });
  const chemistry = picker.getByRole("checkbox", { name: /Chemistry/ });
  const globalSports = picker.getByRole("checkbox", { name: /Global Sports/ });
  const olympics = picker.getByRole("checkbox", { name: /Olympics/ });
  await expect(picker.getByRole("checkbox")).toHaveCount(36);
  await expect(page.getByRole("button", { name: "Continue to Mode" })).toBeDisabled();
  await globalSports.check();
  await olympics.check();
  await expect(page.getByRole("button", { name: "Continue to Mode" })).toBeDisabled();
  await globalSports.uncheck();
  await olympics.uncheck();
  await chemistry.check();
  await physics.check();
  await expect(page.getByRole("button", { name: "Continue to Mode" })).toBeEnabled();
  await chemistry.uncheck();
  await physics.uncheck();
  await general.check();
  await expect(page.getByRole("button", { name: "Continue to Mode" })).toBeDisabled();
  await bio.check();
  await history.check();
  await physics.check();
  await expect(picker.getByRole("checkbox", { name: /Chemistry/ })).toBeDisabled();
  await physics.uncheck();
  await preview(page, "07-custom-picker");
  await page.getByRole("button", { name: "Continue to Mode" }).click();
  await page.getByRole("radio", { name: /One Piece/ }).check();
  await page.reload();
  await expect(page.getByRole("radio", { name: /One Piece/ })).toBeChecked();
  await page.goBack();
  await expect(history).toBeChecked();
  await page.getByRole("button", { name: "Continue to Mode" }).click();
  await page.getByRole("radio", { name: /One Piece/ }).check();
  await startSelected(page);
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resume Custom Mix" })).toBeVisible();
  await page.getByRole("link", { name: "Resume" }).click();
  await expect(page.getByRole("heading", { name: "Custom Mix" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await preview(page, "08-mobile-dark");
  await finishGame(page);
  await page.reload();
  await expect(page.getByText("out of 600 points")).toBeVisible();
  await page.getByRole("button", { name: "Play Again" }).click();
  await expect(page.getByRole("heading", { name: "Custom Mix" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /One Piece/ })).toBeChecked();
  await page.getByRole("link", { name: "Edit banks" }).click();
  await expect(general).toBeChecked();
  await expect(bio).toBeChecked();
  await expect(history).toBeChecked();
  await expect(physics).not.toBeChecked();
});
