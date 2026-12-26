import { expect, test } from "@playwright/test";

test("home page presents the application identity without horizontal overflow", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("OLYMPIAD — Trivia Championship");
  await expect(page.getByRole("heading", { name: "OLYMPIAD" })).toBeVisible();
  await expect(page.getByText("Mind Olympiad", { exact: true })).toBeVisible();
  await expect(page.getByText("Trivia Championship", { exact: true })).toBeVisible();

  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
      .toBe(true);
  }
});

