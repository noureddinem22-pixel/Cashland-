import { test, expect } from "@playwright/test";

test("the product catalog is not published without a feed", async ({ page }) => {
  const response = await page.goto("/produits");
  expect(response.status()).toBe(404);
  await expect(page.getByRole("heading", { name: /Produits Clic Dino/ })).toHaveCount(0);
});
