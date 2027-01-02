import { expect, test } from "@playwright/test";

const mainCategories = [
  "Science", "History", "Philosophy & Society", "General Knowledge", "Mathematics",
  "Technology", "Language & Literature", "Arts & Culture", "Sports & Games", "Grand Tournament",
];

const categoryRoutes = [
  ["science", ["General Science", "Biology", "Chemistry", "Physics", "Tournament"]],
  ["history", ["Ancient & Prehistory", "Medieval & Early Modern", "Modern World", "Philippine & Asian History", "Tournament"]],
  ["philosophy-society", ["Logic & Critical Thinking", "Ethics & Political Philosophy", "Sociology & Anthropology", "Psychology & Culture", "Tournament"]],
  ["general-knowledge", ["World Trivia", "Geography & Places", "Arts & Literature", "Pop Culture & Media", "Tournament"]],
  ["mathematics", ["Arithmetic & Algebra", "Geometry", "Statistics & Probability", "Problem Solving", "Tournament"]],
  ["technology", ["Computing", "Internet & Cybersecurity", "Engineering", "Space & Emerging Tech", "Tournament"]],
  ["language-literature", ["English Usage", "World Literature", "Mythology", "Rhetoric & Writing", "Tournament"]],
  ["arts-culture", ["Visual Arts", "Music", "Film & Theater", "Food & Traditions", "Tournament"]],
  ["sports-games", ["Global Sports", "Olympics", "Board & Card Games", "Esports & Video Games", "Tournament"]],
  ["grand-tournament", ["All Categories", "Science vs Humanities", "Lightning Mix", "Expert Mix", "Custom Mix"]],
] as const;

test("main menu branding and all four destinations are real", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Mind Olympiad — Trivia Championship");
  await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
  await expect(page.getByRole("link", { name: /New Game/ })).toHaveAttribute("href", "/categories");
  await expect(page.getByRole("link", { name: /History/ })).toHaveAttribute("href", "/history");
  await expect(page.getByRole("link", { name: /Settings/ })).toHaveAttribute("href", "/settings");
  await expect(page.getByRole("link", { name: /About/ })).toHaveAttribute("href", "/about");
  await page.getByRole("link", { name: /New Game/ }).click();
  await expect(page).toHaveURL(/\/categories$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await page.getByRole("link", { name: /History/ }).click();
  await expect(page.getByRole("heading", { name: "No saved games yet" })).toBeVisible();
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await page.getByRole("link", { name: /Settings/ }).click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await page.getByRole("link", { name: /About/ }).click();
  await expect(page.getByRole("heading", { name: "About Mind Olympiad" })).toBeVisible();
  await expect(page.getByText(/5,400 native questions/)).toBeVisible();
});

test("ten canonical categories and all ordered child collections are directly navigable", async ({ page }) => {
  await page.goto("/categories");
  const links = page.getByRole("navigation", { name: "Main categories" }).getByRole("link");
  await expect(links).toHaveCount(10);
  await expect(page.locator(".category-card svg")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Begin Game" })).toHaveCount(0);
  const labels = await links.locator("strong").allTextContents();
  expect(labels).toEqual(mainCategories);

  for (const [index, [slug]] of categoryRoutes.entries()) {
    const medal = links.nth(index).locator(".medallion");
    await expect(medal).toHaveAttribute("aria-hidden", "true");
    await expect(medal).toHaveCSS("background-image", new RegExp("/art/categories/" + slug + "\\.webp"));
  }

  for (const [slug, children] of categoryRoutes) {
    await page.goto(`/categories/${slug}`);
    const childCards = page.getByRole("region", { name: "Game selection" });
    await expect(childCards.locator(".subcategory-card")).toHaveCount(5);
    await expect(page.locator(".lobby-title .medallion")).toHaveCSS("background-image", new RegExp("/art/categories/" + slug + "\\.webp"));
    const childLabels = await childCards.locator(".subcategory-copy strong").allTextContents();
    expect(childLabels).toEqual(children);
    await expect(page.getByRole("button", { name: "Begin Game" })).toHaveCount(0);
    await expect(childCards.locator(".medallion[aria-hidden=true]")).toHaveCount(5);
    await childCards.getByRole("link").first().click();
    await expect(page.getByRole("radiogroup", { name: "Game mode" }).getByRole("radio")).toHaveCount(4);
    await expect(page.getByRole("button", { name: "Begin Game" })).toBeVisible();
  }

  await page.goto("/categories/science");
  await page.getByRole("link", { name: "All categories", exact: true }).click();
  await expect(page).toHaveURL(/\/categories$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/categories\/science$/);
  await page.goto("/categories/not-a-category");
  await expect(page.getByRole("heading", { name: "We couldn’t find that page." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Return to the main menu" })).toHaveAttribute("href", "/");
});

test("appearance preference persists and System tracks operating-system changes", async ({ page }) => {
  const hydrationErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && /hydration|script tag/i.test(message.text())) hydrationErrors.push(message.text());
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/settings");
  await expect(page.locator("html")).toHaveAttribute("data-appearance", "system");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: /Light/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-appearance", "light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: /Dark/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

  await page.goto("/settings");
  await page.getByRole("button", { name: /System/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-appearance", "system");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.getByRole("button", { name: /System/ })).toHaveAttribute("aria-pressed", "true");
  expect(hydrationErrors).toEqual([]);
});

test("appearance remains usable when browser storage is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Storage.prototype, "getItem", { value: () => { throw new Error("storage blocked"); } });
    Object.defineProperty(Storage.prototype, "setItem", { value: () => { throw new Error("storage blocked"); } });
  });
  await page.goto("/settings");
  await page.getByRole("button", { name: /Dark/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("button", { name: /Dark/ })).toHaveAttribute("aria-pressed", "true");
});

test("responsive layouts stay within viewport in Light and Dark at every requested width", async ({ page }) => {
  await page.goto("/settings");
  for (const theme of ["Light", "Dark"]) {
    await page.goto("/settings");
    await page.getByRole("button", { name: new RegExp(theme) }).click();
    await page.goto("/categories");
    for (const width of [320, 390, 406, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      const columns = await page.locator(".category-grid").evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length);
      expect(columns).toBe(width < 940 ? 2 : 5);
    }
  }
});

test("reduced motion keeps menu cards stationary and disables smooth scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const card = page.getByRole("link", { name: /New Game/ });
  await card.hover();
  await expect(card).toHaveCSS("transform", "none");
  await expect(card).toHaveCSS("transition-duration", "0s");
  await expect(page.locator("html")).toHaveCSS("scroll-behavior", "auto");
});

test("skip navigation and main controls have visible keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect.poll(() => skip.evaluate((element) => getComputedStyle(element).outlineWidth)).toBe("3px");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "OLYMPIAD main menu" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/categories$/);
});

test("artwork failure preserves mobile navigation, play and exact recovery", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.route("**/art/**/*.webp", (route) => route.abort());
  await page.goto("/");
  const start = page.getByRole("link", { name: "New Game" });
  await expect(start).toBeInViewport({ ratio: 1 });
  await start.click();
  await page.getByRole("link", { name: "Science", exact: true }).click();
  await page.getByRole("link", { name: /General Science/ }).click();
  await page.getByRole("button", { name: "Begin Game" }).click();
  const prompt = await page.locator("#question-prompt").innerText();
  await expect(page.locator(".play-context .medallion")).toHaveCSS("background-image", /science\.webp/);
  await page.getByRole("link", { name: "Main menu", exact: true }).click();
  const resume = page.getByRole("link", { name: "Resume", exact: true });
  await expect(resume).toBeInViewport({ ratio: 1 });
  await resume.click();
  await expect(page.locator("#question-prompt")).toHaveText(prompt);
  await expect(page.locator(".answer-choice").first()).toBeEnabled();
});
