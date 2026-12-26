import { expect, test } from "@playwright/test";

test("the free tools hub lists every calculator", async ({ page }) => {
  await page.goto("/outils");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const cards = page.locator(".tool-card");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0).getByRole("heading", { level: 2 })).toHaveText("MARGE NETTE");
  await expect(cards.nth(1).getByRole("heading", { level: 2 })).toHaveText("TVA CLAIRE");
  await expect(page.locator('a[data-tool="marge"]')).toHaveAttribute("href", "/marge");
  await expect(page.locator('a[data-tool="tva"]')).toHaveAttribute("href", "/tva");
});

test("MARGE NETTE recomputes when a preset is applied", async ({ page }) => {
  await page.goto("/marge");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const headline = page.locator(".mn-headline");
  await expect(headline).toContainText("7,13");
  await page.getByRole("button", { name: "Affiliation seule" }).click();
  await expect(headline).toContainText("11,12");
});

test("TVA CLAIRE converts gross to net and recomputes the invoice", async ({ page }) => {
  await page.goto("/tva");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const gross = page.getByTestId("vt-amount-ttc");
  await expect(gross).toContainText("120,00");
  await expect(page.getByTestId("vt-invoice-total")).toContainText("53,64");

  await page.getByRole("button", { name: "TTC", exact: true }).click();
  await expect(gross).toContainText("100,00");

  const rows = page.locator(".vt-table").first().locator("tbody tr");
  await expect(rows).toHaveCount(2);
  await page.getByRole("button", { name: "Ajouter une ligne" }).click();
  await expect(rows).toHaveCount(3);
});

test("the VAT FAQ is visible and answers are readable", async ({ page }) => {
  await page.goto("/tva");
  const faq = page.locator(".vt-faq");
  await expect(faq).toBeVisible();
  await expect(faq.locator("details")).toHaveCount(6);
  await expect(faq.locator("summary").first()).toContainText("Comment calculer la TVA");
  await expect(faq.locator("details").first()).toContainText(
    "Multipliez le prix HT par le taux",
  );
});

test("ROAS CLAIRE recomputes profit and break-even without VAT", async ({ page }) => {
  await page.goto("/roas");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("rs-roas")).toHaveText("2,75");
  await expect(page.getByTestId("rs-breakeven")).toHaveText("3,05");
  await expect(page.getByTestId("rs-profit")).toContainText("-86,17");

  await page.getByLabel("TVA (%)").fill("0");
  await expect(page.getByTestId("rs-roas")).toHaveText("3,29");
  await expect(page.getByTestId("rs-breakeven")).toHaveText("2,28");
  await expect(page.getByTestId("rs-profit")).toContainText("380,50");
});
