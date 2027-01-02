import { cues, observeSounds } from "./audio-probe";
import { expect, test, type Page } from "@playwright/test";
import { installStorageTestModule } from "./persistence-helpers";
import { finalFeedback } from "./result-fixture";

async function finish(page: Page, correct: number, repeats = false) {
  await observeSounds(page);
  await page.goto("/");
  await installStorageTestModule(page);
  await page.evaluate(async (backup) => {
    localStorage.setItem("mind-olympiad-advancement", "manual");
    await window.__storageTest.restoreBackup(0, backup);
  }, finalFeedback(correct, repeats));
  await page.goto("/play?session=game-award");
  await page.getByRole("button", { name: "See Results" }).press("Enter");
  await expect(page.locator(".result-container")).toBeVisible();
}

for (const [correct, tier, count] of [
  [0, "subdued", 0], [15, "laurel", 8], [20, "bronze", 18],
  [24, "silver", 32], [28, "trophy", 55], [30, "perfect", 80],
] as const) {
  test("fresh award and finite ceremony for " + tier, async ({ page }) => {
    await finish(page, correct);
    await expect(page.locator(".award-stage")).toHaveAttribute("data-tier", tier);
    const effect = page.locator(".celebration");
    await expect(effect).toHaveAttribute("aria-hidden", "true");
    await expect(effect).toHaveCSS("pointer-events", "none");
    await expect(effect.locator("i")).toHaveCount(count);
    await expect.poll(() => cues(page)).toEqual([tier === "perfect" ? "perfect" : tier === "trophy" ? "olympian" : "complete"]);
    await expect(page.locator(".result-stats dd")).toHaveText([
      correct + " / 30", Math.round(correct / 30 * 100) + "%", String(Math.max(0, 29 - correct)), correct === 30 ? "0" : "1", String(correct),
    ]);
    if (tier === "perfect") {
      await expect(page.getByText(/Perfect Game/)).toBeVisible();
      const playAgain = page.getByRole("button", { name: "Play Again" });
      await expect(playAgain.locator("svg")).toHaveCount(0);
      await playAgain.press("Enter");
      await expect(page).toHaveURL(/categories\/sports-games\/sport-global\?replay=game-award/);
    } else {
      await expect(effect).toHaveCount(0);
    }
  });
}

test("motion changes, dismissal, history and browser navigation never replay the award", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await finish(page, 30, true);
  const effect = page.locator(".celebration");
  await expect(effect.locator("i")).toHaveCount(40);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(effect).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference", colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: "Dismiss" }).click();
  await expect(page.locator(".result-suggestion")).toHaveCount(0);
  const checkStatic = async () => {
    await expect(page.locator(".award-caption")).toContainText("Perfect Game");
    await expect(effect).toHaveCount(0);
  };
  await checkStatic();
  expect(await cues(page)).toEqual(["perfect"]);
  await page.locator(".result-actions").getByText("Main Menu").click();
  await expect(page).toHaveURL(/\/$/);
  await page.goBack();
  await checkStatic();
  expect((await cues(page)).filter((cue) => cue === "perfect")).toHaveLength(1);
  await page.reload();
  await checkStatic();
  expect(await cues(page)).toEqual([]);
  await page.goto("/history");
  await page.getByRole("link", { name: "View Results" }).click();
  await checkStatic();
  expect(await cues(page)).toEqual(["button-press"]);
  await page.goto("/result?session=game-award");
  await checkStatic();
  expect(await cues(page)).toEqual([]);
});

test("reduced motion and blocked artwork preserve readable results at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/art/awards/trophy.webp", (route) => route.abort());
  await finish(page, 30);
  await expect(page.locator(".award-caption")).toContainText("Perfect Game");
  await expect.poll(() => cues(page)).toEqual(["perfect"]);
  await expect(page.getByRole("progressbar", { name: "Mastery" })).toHaveAttribute("aria-valuenow", "100");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.locator(".result-container > .eyebrow").evaluate((element) => { element.textContent = "LongName".repeat(30); });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expect(page.locator(".celebration")).toHaveCount(0);
  await page.getByRole("link", { name: "Generate Question Pack" }).press("Enter");
  await expect(page).toHaveURL(/expand\?bank=sport-global/);
});
