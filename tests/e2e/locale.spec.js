import { expect, test } from "@playwright/test";

async function mockBackend(page) {
  await page.route("**/api/health", (route) =>
    route.fulfill({ json: { status: "ok", ready: true } }),
  );
  await page.route("**/api/billing/status", (route) =>
    route.fulfill({ json: { plan: "free", billingEnabled: false } }),
  );
}

test("the locale switcher translates the UI and persists the choice", async ({
  page,
}) => {
  await mockBackend(page);
  await page.goto("/");

  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(
    page.getByRole("heading", { name: "Votre espace DAHKA IA" }),
  ).toBeVisible();

  await page.getByRole("button", { name: "English" }).click();

  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(
    page.getByRole("heading", { name: "Your DAHKA AI workspace" }),
  ).toBeVisible();
  await expect(page.getByLabel("Your message")).toBeVisible();
  await expect(
    page.getByText("Replies are generated in French and Algerian Darija"),
  ).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await page.getByRole("button", { name: "Français" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(
    page.getByRole("heading", { name: "Votre espace DAHKA IA" }),
  ).toBeVisible();
});

test("the switcher offers Spanish and Portuguese interfaces and keeps them", async ({
  page,
}) => {
  await mockBackend(page);
  await page.goto("/");

  await page.getByRole("button", { name: "Español" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { name: "Su espacio DAHKA IA" })).toBeVisible();
  await expect(
    page.getByText(
      "La interfaz está en español; las respuestas del asistente siguen en francés",
    ),
  ).toBeVisible();

  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "es");

  await page.getByRole("button", { name: "Português" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt");
  await expect(
    page.getByRole("heading", { name: "O seu espaço DAHKA IA" }),
  ).toBeVisible();
  await expect(
    page.getByText("as respostas do assistente continuam em francês"),
  ).toBeVisible();
});

test("the affiliate disclosure is public and bilingual", async ({ page }) => {
  await page.goto("/transparence-affiliation");

  await expect(
    page.getByRole("heading", { name: "Transparence affiliation", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByText("Les liens affiliés actifs sont signalés sur la page Produits"),
  ).toBeVisible();

  await page.getByRole("button", { name: "English" }).click();
  await expect(
    page.getByRole("heading", { name: "Affiliate disclosure", level: 1 }),
  ).toBeVisible();
  await expect(
    page.getByText("Active affiliate links are labelled on the Products page"),
  ).toBeVisible();
});

test.describe("pricing follows the stored locale", () => {
  test.use({ locale: "fr-FR" });

  test("the switcher translates pricing and overrides the browser language", async ({
    page,
  }) => {
    await page.goto("/pricing");
    await expect(page.getByText("Choisissez votre formule")).toBeVisible();

    await page.getByRole("button", { name: "English" }).click();

    await expect(page.getByRole("heading", { name: "Choose your plan" })).toBeVisible();
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", /^en/i);
  });

  test("the switcher offers Arabic and renders right-to-left", async ({ page }) => {
    await page.goto("/pricing");

    await page.getByRole("button", { name: "العربية" }).click();

    await expect(page.getByRole("heading", { name: "اختر خطتك" })).toBeVisible();
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", /^ar/i);
    await expect(page.locator("main.pricing")).toHaveAttribute("dir", "rtl");
  });
});
