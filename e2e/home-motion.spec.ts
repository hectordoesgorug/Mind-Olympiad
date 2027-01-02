import { expect, test } from "@playwright/test";

test("Home animates the Hall and distinct controls with bounded pointer motion", async ({ page }, info) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "no-preference" });
  const requests = new Set<string>();
  const hydrationErrors: string[] = [];
  page.on("request", request => { const url = new URL(request.url()); if (url.pathname.startsWith("/art/") || url.pathname.startsWith("/audio/")) requests.add(url.pathname); });
  page.on("console", message => { if (message.type() === "error" && /hydration|script tag/i.test(message.text())) hydrationErrors.push(message.text()); });
  await page.goto("/");
  const hero = page.locator(".welcome-section");
  const camera = page.locator(".hall-camera");
  const cta = page.getByRole("link", { name: "New Game" });
  await expect(cta).toBeVisible();
  await expect(cta.locator("svg")).toHaveCount(1);
  await expect(page.getByText(/Replay Intro|Pause Effects/)).toHaveCount(0);
  expect(await cta.evaluate(element => {
    const r = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  })).toBe(true);
  await expect(camera).toHaveCSS("animation-name", "hall-camera-drift");
  await expect(page.locator(".hall-star")).toHaveCSS("animation-name", "hall-star-pulse");
  await expect(page.locator(".hall-flame")).toHaveCount(2);
  await expect(page.locator(".hall-dust")).toHaveCount(14);
  await expect(page.locator(".hall-border-shine")).toHaveCSS("animation-name", "hall-border-glint");
  expect(await cta.evaluate(element => getComputedStyle(element, "::after").animationName)).toBe("hall-cta-glint");
  const dimensions = await hero.evaluate(el => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight]);
  await page.screenshot({ path: info.outputPath("home-dark-desktop-first.png"), fullPage: true, style: "nextjs-portal { visibility: hidden !important; }" });
  const before = await camera.evaluate(el => getComputedStyle(el).transform);
  await expect.poll(() => camera.evaluate(el => getComputedStyle(el).transform)).not.toBe(before);
  expect(await hero.evaluate(el => [(el as HTMLElement).offsetWidth, (el as HTMLElement).offsetHeight])).toEqual(dimensions);

  const bounds = (await hero.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width * 0.9, bounds.y + bounds.height * 0.8);
  const motion = page.locator(".hall-parallax");
  await expect.poll(() => motion.evaluate(el => parseFloat((el as HTMLElement).style.getPropertyValue("--hall-x")))).toBeGreaterThan(0);
  const [x, y] = await motion.evaluate(el => ["--hall-x", "--hall-y"].map(name => parseFloat((el as HTMLElement).style.getPropertyValue(name))));
  expect(Math.abs(x)).toBeLessThanOrEqual(5);
  expect(Math.abs(y)).toBeLessThanOrEqual(3);
  const history = page.getByRole("link", { name: "History" });
  await history.hover();
  await expect.poll(() => history.locator("svg path").last().evaluate(el => getComputedStyle(el).transform)).not.toBe("none");
  await expect.poll(() => motion.evaluate(el => (el as HTMLElement).style.getPropertyValue("--hall-x"))).toBe("");
  const settings = page.getByRole("link", { name: "Settings" });
  await settings.hover();
  await expect.poll(() => settings.locator("svg").evaluate(el => getComputedStyle(el).transform)).not.toBe("none");
  const about = page.getByRole("link", { name: "About" });
  await about.focus();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(about).toBeFocused();
  await expect.poll(() => about.locator("svg").evaluate(el => getComputedStyle(el).transform)).not.toBe("none");

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(camera).toHaveCSS("animation-play-state", "paused");
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "hidden");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(camera).toHaveCSS("animation-play-state", "running");
  await page.screenshot({ path: info.outputPath("home-dark-desktop-motion.png"), fullPage: true, style: "nextjs-portal { visibility: hidden !important; }" });
  expect([...requests].sort()).toEqual(["/art/backgrounds/navy.webp", "/art/lobby/hall.webp"]);
  expect(hydrationErrors).toEqual([]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(camera).toHaveCSS("animation-name", "none");
  await cta.hover();
  await expect(cta).toHaveCSS("transform", "none");
  await cta.click();
  await expect(page).toHaveURL(/\/categories$/);
  await page.goBack();
  await expect(cta).toBeVisible();
});

for (const [width, theme] of [[320, "light"], [390, "dark"], [406, "light"]] as const) {
  test("Home touch layout " + width + " " + theme, async ({ browser }, info) => {
    const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, colorScheme: theme });
    const page = await context.newPage();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(page.getByRole("heading", { name: "Welcome, Champion!" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator(".hall-camera")).toHaveCSS("animation-name", "hall-camera-drift");
    await expect(page.locator(".hall-parallax")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
    await page.screenshot({ path: info.outputPath("home-" + width + "-" + theme + ".png"), fullPage: true, style: "nextjs-portal { visibility: hidden !important; }" });
    await page.getByRole("link", { name: "New Game" }).tap();
    await expect(page).toHaveURL(/\/categories$/);
    await context.close();
  });
}
