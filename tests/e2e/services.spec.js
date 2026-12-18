import { expect, test } from "@playwright/test";

test("the services page lists the four offers and the quote section", async ({
  page,
}) => {
  await page.goto("/services");

  await expect(
    page.getByRole("heading", { name: "Faites réaliser votre projet par DAHKA" }),
  ).toBeVisible();
  await expect(page.locator("main.marketing")).toHaveAttribute("lang", /^fr/i);

  for (const name of [
    "Diagnostic technique",
    "Automatisation simple",
    "Site vitrine",
    "Maintenance technique",
  ]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }

  await expect(page.getByRole("heading", { name: "Demander un devis" })).toBeVisible();

  await expect(page.getByRole("link", { name: "Ouvrir dans Gmail" })).toHaveAttribute(
    "href",
    /^https:\/\/mail\.google\.com\/mail\/\?/,
  );
  await expect(page.getByRole("button", { name: "Copier le message" })).toBeVisible();
});

test("the services page follows the stored English locale", async ({ page }) => {
  await page
    .context()
    .addCookies([{ name: "dahka_locale", value: "en", domain: "127.0.0.1", path: "/" }]);
  await page.goto("/services");

  await expect(
    page.getByRole("heading", { name: "Have your project built by DAHKA" }),
  ).toBeVisible();
  await expect(page.locator("main.marketing")).toHaveAttribute("lang", /^en/i);
});
