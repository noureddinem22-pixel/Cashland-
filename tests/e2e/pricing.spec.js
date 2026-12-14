import { expect, test } from "@playwright/test";

test.describe("french pricing", () => {
  test.use({ locale: "fr-FR" });

  test("declares the language of its content", async ({ page }) => {
    await page.goto("/pricing");

    await expect(
      page.getByRole("heading", { name: "Choisissez votre formule" }),
    ).toBeVisible();
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", /^fr/i);
  });
});

test.describe("english pricing", () => {
  test.use({ locale: "en-US" });

  test("declares the language of its content", async ({ page }) => {
    await page.goto("/pricing");

    await expect(page.getByRole("heading", { name: "Choose your plan" })).toBeVisible();
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", /^en/i);
  });
});
