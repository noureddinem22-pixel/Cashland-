import { expect, test } from "@playwright/test";

test("the free tools hub lists every calculator", async ({ page }) => {
  await page.goto("/outils");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const cards = page.locator(".tool-card");
  await expect(cards).toHaveCount(10);
  await expect(cards.nth(0).getByRole("heading", { level: 2 })).toHaveText("MARGE NETTE");
  await expect(cards.nth(1).getByRole("heading", { level: 2 })).toHaveText("TVA CLAIRE");
  await expect(page.locator('a[data-tool="marge"]')).toHaveAttribute("href", "/marge");
  await expect(page.locator('a[data-tool="tva"]')).toHaveAttribute("href", "/tva");
  await expect(cards.nth(2).getByRole("heading", { level: 2 })).toHaveText("ROAS CLAIRE");
  await expect(cards.nth(3).getByRole("heading", { level: 2 })).toHaveText(
    "NEXUS BUSINESS AI",
  );
  await expect(page.locator('a[data-tool="nexus-business-ai"]')).toHaveAttribute(
    "href",
    "/nexus-business-ai",
  );
  await expect(cards.nth(4).getByRole("heading", { level: 2 })).toHaveText(
    "NEXUS REPAIR AI",
  );
  await expect(page.locator('a[data-tool="nexus-repair-ai"]')).toHaveAttribute(
    "href",
    "/nexus-repair-ai",
  );
  await expect(cards.nth(5).getByRole("heading", { level: 2 })).toHaveText(
    "PRIX DE VENTE",
  );
  await expect(cards.nth(6).getByRole("heading", { level: 2 })).toHaveText(
    "COD RENTABLE",
  );
  await expect(cards.nth(7).getByRole("heading", { level: 2 })).toHaveText(
    "COMMISSION AFFILIATION",
  );
  await expect(page.locator('a[data-tool="cod"]')).toHaveAttribute("href", "/cod");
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

test("NEXUS BUSINESS AI scores a hot lead and updates live", async ({ page }) => {
  await page.goto("/nexus-business-ai");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("nx-score")).toHaveText("51");

  await page.getByLabel("Effectif").fill("300");
  await page.getByLabel("Budget annuel envisagé (EUR)").fill("6000");
  await page.getByRole("button", { name: "Immédiat", exact: true }).click();
  await page.getByLabel("Besoin exprimé").fill("api sso integration support volume");

  await expect(page.getByTestId("nx-score")).toHaveText("100");
  await expect(page.getByTestId("nx-total")).toHaveText("100");
  await expect(page.getByTestId("nx-next-action")).toContainText("appel découverte");
  await expect(page.locator(".nx-tier-badge")).toHaveText("Palier A");
  await expect(page.getByText("Enterprise — sans plafond applicatif")).toBeVisible();

  await page.getByLabel("Entreprise").fill("");
  await expect(page.getByText("Indiquez l'entreprise.")).toBeVisible();
  await expect(page.getByText(/aucun client et aucun prix prouvé/)).toBeVisible();
});

test("NEXUS REPAIR AI triages safety symptoms and stays honest", async ({ page }) => {
  await page.goto("/nexus-repair-ai");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByTestId("rp-cause")).toContainText("Ventilation");
  await expect(page.getByTestId("rp-severity")).toHaveText("Haute");

  await page
    .getByLabel("Symptôme décrit")
    .fill("Odeur de brûlé, fumée et batterie gonflée");
  await expect(page.getByTestId("rp-safety")).toBeVisible();
  await expect(page.getByTestId("rp-cause")).toContainText("Risque sécurité");
  await expect(page.getByTestId("rp-escalate")).toContainText("Escalade");

  await page.getByLabel("Symptôme décrit").fill("Tombé dans l'eau, il ne s'allume plus");
  await expect(page.getByTestId("rp-safety")).toBeVisible();
  await expect(page.getByTestId("rp-cause")).toContainText("Dégât des eaux");

  await expect(page.getByText(/pas une réparation automatique/)).toBeVisible();
  await expect(page.getByText(/aucun client et aucun prix prouvé/)).toBeVisible();

  await page.getByLabel("Symptôme décrit").fill("");
  await expect(
    page.getByText("Décrivez le symptôme (1 000 caractères maximum)."),
  ).toBeVisible();
});

test("FIN-LOG cash-flow simulator recomputes by scenario, honestly labelled", async ({
  page,
}) => {
  await page.goto("/dahka-fin-log");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("body")).toContainText("0,00 €");
  await expect(page.locator(".cf-table tbody tr")).toHaveCount(12);
  const finalCash = page.getByTestId("cf-final-cash");
  const central = await finalCash.textContent();
  await page.getByRole("button", { name: /Prudent/ }).click();
  await expect(finalCash).not.toHaveText(central);
  await expect(page.locator('a[href="/tarifs-commerce-guardian"]')).toBeVisible();
  await expect(page.locator('a[href="/services#devis"]').first()).toBeVisible();
});

test.describe("calculateurs /lib/calc", () => {
  test("PRIX DE VENTE renvoie le prix qui tient la marge visée", async ({ page }) => {
    await page.goto("/prix-de-vente");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('[data-output="priceTtc"]')).toContainText("25,21");
    await page.getByLabel("Marge nette visée (% du prix HT)").fill("40");
    await expect(page.locator('[data-output="priceTtc"]')).not.toContainText("25,21");
  });

  test("COD RENTABLE calcule le profit par colis expédié", async ({ page }) => {
    await page.goto("/cod");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('[data-output="profitPerShipped"]')).toContainText("881");
    await page.getByLabel("Taux de confirmation (%)").fill("30");
    await expect(page.locator(".calc-flags")).toContainText("coûte de l'argent");
  });

  test("COMMISSION AFFILIATION garde la précision du gain par clic", async ({ page }) => {
    await page.goto("/commission-affiliation");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('[data-output="epc"]')).toContainText("0,0559");
    await expect(page.locator('[data-output="clicksForTarget"]')).toContainText("17");
  });
});

test.describe("calculateurs objectif et acquisition", () => {
  test("OBJECTIF CA traduit une cible en visites et en CPC plafond", async ({ page }) => {
    await page.goto("/objectif-ca");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('[data-output="visitorsPerMonth"]')).toContainText("13");
    await expect(page.locator('[data-output="maxCpc"]')).toContainText("0,2205");
    await expect(page.locator(".calc-flags")).toContainText("coûte");
  });

  test("CAC / LTV protège l'acquisition avec la marge, pas le CA", async ({ page }) => {
    await page.goto("/cac-ltv");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator('[data-output="ltv"]')).toContainText("29,40");
    await expect(page.locator('[data-output="ratio"]')).toContainText("2,45");
    await page.getByLabel("Coût d'acquisition d'un client").fill("40");
    await expect(page.locator(".calc-flags")).toContainText("plus qu'il ne rapporte");
  });
});
