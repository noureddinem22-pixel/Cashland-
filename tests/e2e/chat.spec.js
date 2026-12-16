import { expect, test } from "@playwright/test";

test("chat sends a message and renders the mocked reply", async ({ page }) => {
  let payload;

  await page.route("**/api/health", (route) =>
    route.fulfill({ json: { status: "ok", ready: true } }),
  );
  await page.route("**/api/billing/status", (route) =>
    route.fulfill({ json: { plan: "free", billingEnabled: false } }),
  );
  await page.route("**/api/chat", async (route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({ json: { reply: "E2E_OK" } });
  });

  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Votre espace DAHKA IA" }),
  ).toBeVisible();

  await page.getByLabel("Votre message").fill("Bonjour DAHKA");
  await page.getByRole("button", { name: "Envoyer" }).click();

  await expect(page.getByText("E2E_OK")).toBeVisible();
  expect(payload.messages.at(-1)).toEqual({
    role: "user",
    content: "Bonjour DAHKA",
  });
});

test("quota errors offer a measured upgrade path", async ({ page }) => {
  await page.route("**/api/health", (route) =>
    route.fulfill({ json: { status: "ok", ready: true } }),
  );
  await page.route("**/api/billing/status", (route) =>
    route.fulfill({ json: { plan: "free", billingEnabled: false } }),
  );
  await page.route("**/api/events", (route) =>
    route.fulfill({ json: { recorded: false } }),
  );
  await page.route("**/api/chat", (route) =>
    route.fulfill({
      status: 429,
      json: { code: "QUOTA_EXCEEDED", limit: 5 },
    }),
  );

  await page.goto("/");
  await page.getByLabel("Votre message").fill("Bonjour DAHKA");
  await page.getByRole("button", { name: "Envoyer" }).click();

  await expect(page.getByText("Votre quota gratuit du jour est atteint")).toBeVisible();
  const upgrade = page.getByRole("link", { name: "Voir les offres Pro" });
  await expect(upgrade).toBeVisible();
  await expect(upgrade).toHaveAttribute("href", "/pricing#pro");
});

test("home exposes an above-the-fold Pro path", async ({ page }) => {
  await page.route("**/api/health", (route) =>
    route.fulfill({ json: { status: "ok", ready: true } }),
  );
  await page.route("**/api/billing/status", (route) =>
    route.fulfill({ json: { plan: "free", billingEnabled: false } }),
  );
  await page.route("**/api/events", (route) =>
    route.fulfill({ json: { recorded: false } }),
  );

  await page.goto("/");
  const cta = page.getByRole("link", { name: "Passer à Pro" });
  await expect(cta).toBeVisible();
  await expect(cta).toHaveAttribute("href", "/pricing#pro");
});

test("free visitors get a dismissible Pro nudge after a few messages", async ({
  page,
}) => {
  await page.route("**/api/health", (route) =>
    route.fulfill({ json: { status: "ok", ready: true } }),
  );
  await page.route("**/api/billing/status", (route) =>
    route.fulfill({ json: { plan: "free", billingEnabled: false } }),
  );
  await page.route("**/api/events", (route) =>
    route.fulfill({ json: { recorded: false } }),
  );
  await page.route("**/api/chat", (route) =>
    route.fulfill({ json: { reply: "E2E_OK" } }),
  );

  await page.goto("/");
  const nudge = page.getByText(/Le plan Pro vous donne une clé d'activation/);
  await expect(nudge).toHaveCount(0);

  for (let index = 1; index <= 3; index += 1) {
    await page.getByLabel("Votre message").fill(`Message ${index}`);
    await page.getByRole("button", { name: "Envoyer" }).click();
    await expect(page.getByText("E2E_OK")).toHaveCount(index);
  }

  await expect(nudge).toBeVisible();
  const cta = page.getByRole("link", { name: "Voir les offres Pro" });
  await expect(cta).toHaveAttribute("href", "/pricing#pro");

  await page.getByRole("button", { name: "Masquer" }).click();
  await expect(nudge).toHaveCount(0);
});

test("layout has no horizontal overflow and keeps the composer visible", async ({
  page,
}) => {
  await page.route("**/api/health", (route) =>
    route.fulfill({ json: { status: "ok", ready: true } }),
  );
  await page.route("**/api/billing/status", (route) =>
    route.fulfill({ json: { plan: "free", billingEnabled: false } }),
  );

  await page.goto("/");
  await expect(page.getByLabel("Votre message")).toBeVisible();
  await expect(page.getByRole("button", { name: "Envoyer" })).toBeVisible();

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});
