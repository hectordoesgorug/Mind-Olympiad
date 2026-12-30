import type { Page } from "@playwright/test";

// Scope the sparse corpus to this page's dev-server JSON modules. Keep one
// easy record in Board & Card Games so the subject is partially populated.
export async function useSparseSports(page: Page) {
  await page.route(/native_(global-sports|olympics|board-card-games|esports-video-games)_v1_json_.*\.js/, async (route) => {
    const response = await route.fetch();
    const source = await response.text();
    const body = source.replace(/module\.exports = JSON\.parse\(.*\);/, (assignment) =>
      assignment + "\nmodule.exports.questions = module.exports.questions.slice(0, module.exports.subcategoryIds[0] === 'sport-board' ? 1 : 0);"
    );
    if (body === source) throw new Error("Expected a native pack module");
    await route.fulfill({ response, body });
  });
}
