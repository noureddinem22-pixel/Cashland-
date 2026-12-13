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
