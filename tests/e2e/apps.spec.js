import { expect, test } from "@playwright/test";

test("the applications hub lists the twelve products", async ({ page }) => {
  await page.goto("/apps");

  await expect(
    page.getByRole("heading", { name: "Applications DAHKA ONE", level: 1 }),
  ).toBeVisible();
  await expect(page.locator(".app-card")).toHaveCount(12);
});

test("DREAMING runs and exports a CSV deliverable", async ({ page }) => {
  await page.goto("/apps/dreaming");
  await expect(page.locator(".app-workspace")).toBeVisible();

  await page.getByRole("button", { name: "Exécuter" }).click();
  await expect(page.locator(".app-result-block")).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Télécharger CSV" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^dahka-dreaming-\d{8}-\d{6}\.csv$/);
});
