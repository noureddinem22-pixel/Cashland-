import { expect, test } from "@playwright/test";

// Google wastes crawl budget on a soft 404 and indexes a dead end. The status
// code and the noindex tag are the two things a crawler reads first.
test("an unknown path is a real 404, noindexed, with a way back", async ({ page }) => {
  const response = await page.goto("/cette-page-n-existe-pas");
  expect(response?.status()).toBe(404);
  const robotsTags = await page
    .locator('meta[name="robots"]')
    .evaluateAll((tags) => tags.map((tag) => tag.getAttribute("content") || ""));
  expect(robotsTags.length).toBeGreaterThan(0);
  for (const content of robotsTags) expect(content).toContain("noindex");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Cette page n'existe pas",
  );
  await expect(page.getByRole("link", { name: "Retour à l'accueil" })).toHaveAttribute(
    "href",
    "/",
  );
});
