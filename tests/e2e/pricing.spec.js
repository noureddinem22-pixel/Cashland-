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

test.describe("market pricing link", () => {
  test.use({ locale: "fr-FR" });

  test("selects the currency from the query parameter", async ({ page }) => {
    await page.goto("/pricing?currency=aed");

    await expect(page.getByLabel("Devise")).toHaveValue("aed");
    await expect(page.locator("#pro")).toContainText("AED");

    // The free plan must show a localized zero in the visitor's currency, not a
    // bare "0" placeholder.
    const freePrice = page.locator(".plan").first().locator(".price");
    await expect(freePrice).toContainText("AED");
    await expect(freePrice).not.toHaveText("0");

    await page.getByLabel("Devise").selectOption("usd");
    await expect(page).toHaveURL(/currency=usd/);
    await expect(page.getByLabel("Devise")).toHaveValue("usd");
  });
});

test.describe("manual license order", () => {
  test.use({ locale: "fr-FR" });

  test("leads with the annual price and activates a key", async ({ page }) => {
    const events = [];
    await page.addInitScript(() => {
      try {
        Object.defineProperty(Navigator.prototype, "sendBeacon", {
          value: undefined,
          configurable: true,
        });
      } catch {
        // The fetch fallback below is enough if the prototype is locked.
      }
    });
    await page.route("**/api/billing/status", (route) =>
      route.fulfill({ json: { plan: "free" } }),
    );
    await page.route("**/api/billing/activate", (route) =>
      route.fulfill({
        json: { plan: "pro", interval: "manual", status: "active" },
      }),
    );
    await page.route("**/api/events", async (route) => {
      events.push(route.request().postDataJSON());
      await route.fulfill({ json: { recorded: false } });
    });

    await page.goto("/pricing");

    await expect(page.getByRole("heading", { name: "Comment commander" })).toBeVisible();
    await expect(page.getByText("instructions de paiement")).toBeVisible();

    const pro = page.locator("#pro");
    await expect(pro.getByText("par an")).toBeVisible();
    const order = pro.getByRole("link", { name: "Commander une licence" });
    await expect(order).toHaveAttribute("href", /^mailto:sales@dahka\.test/);
    await expect(order).toHaveAttribute("href", /Annuelle/);

    await expect(pro.getByRole("link", { name: "Ouvrir dans Gmail" })).toHaveAttribute(
      "href",
      /^https:\/\/mail\.google\.com\/mail\/\?/,
    );

    await expect(
      pro.getByRole("link", { name: "Commander sur WhatsApp" }),
    ).toHaveAttribute("href", /^https:\/\/wa\.me\/213555123456\?text=/);

    const copyOrder = pro.getByRole("button", { name: "Copier la commande" });
    await expect(copyOrder).toBeVisible();
    await copyOrder.click();
    await expect(pro.getByRole("button", { name: "Commande copiée" })).toBeVisible();
    await expect
      .poll(() => events.find((event) => event.name === "order_intent"))
      .toEqual({
        name: "order_intent",
        props: {
          channel: "copy",
          from: "pricing_pro",
          interval: "yearly",
          currency: "eur",
        },
        path: "/pricing",
      });

    const panel = page.locator("#license");
    await panel.getByLabel("Clé d'activation").fill("DAHKA2-e2e");
    await panel.getByRole("button", { name: "Activer" }).click();
    await expect(panel.getByText("Abonnement activé sur cet appareil.")).toBeVisible();

    await expect
      .poll(() => events.find((event) => event.name === "license_activated"))
      .toEqual({
        name: "license_activated",
        props: { plan: "pro", interval: "manual" },
        path: "/pricing",
      });

    await expect
      .poll(() => events.find((event) => event.name === "pricing_view"))
      .toBeTruthy();
    const pricingView = events.find((event) => event.name === "pricing_view");
    expect(pricingView.props.manual_available).toBe(true);
    expect(pricingView.props.checkout_available).toBe(false);
  });
});

test.describe("access recovery", () => {
  test.use({ locale: "fr-FR" });

  test("explains why a link cannot be used", async ({ page }) => {
    await page.goto("/pricing?recovery=invalid");

    await expect(
      page.getByText("Ce lien n'est plus valable. Demandez-en un nouveau."),
    ).toBeVisible();
  });

  test("asks for the purchase e-mail and confirms without naming the account", async ({
    page,
  }) => {
    let sent = null;
    await page.route("**/api/billing/recover", async (route) => {
      sent = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "accepted" }),
      });
    });

    await page.goto("/pricing");
    await page.getByRole("button", { name: "Recevoir un lien par e-mail" }).click();
    await page.getByLabel("Adresse e-mail de l'achat").fill("buyer@example.test");
    await page.getByRole("button", { name: "Envoyer le lien" }).click();

    await expect(page.getByText(/un lien vient d'être envoyé/)).toBeVisible();
    expect(sent?.email).toBe("buyer@example.test");
  });

  test("falls back to support when recovery is not configured", async ({ page }) => {
    await page.route("**/api/billing/recover", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ code: "RECOVERY_NOT_CONFIGURED" }),
      }),
    );

    await page.goto("/pricing");
    await page.getByRole("button", { name: "Recevoir un lien par e-mail" }).click();
    await page.getByLabel("Adresse e-mail de l'achat").fill("buyer@example.test");
    await page.getByRole("button", { name: "Envoyer le lien" }).click();

    await expect(
      page.getByText(/La récupération automatique n'est pas disponible/),
    ).toBeVisible();
  });
});

test.describe("localized Commerce Guardian pricing pages", () => {
  const cases = [
    {
      path: "/es/precios-commerce-guardian",
      lang: /^es/i,
      heading: "Precios en euros (EUR)",
    },
    {
      path: "/pt/precos-commerce-guardian",
      lang: /^pt/i,
      heading: "Preços em euros (EUR)",
    },
    {
      path: "/tarifs-commerce-guardian",
      lang: /^fr/i,
      heading: "Tarifs Commerce Guardian",
    },
  ];

  for (const { path, lang, heading } of cases) {
    test(`${path} exposes exactly one h1 in its own language`, async ({ page }) => {
      await page.goto(path);

      // A dedicated ES/PT route previously rendered no h1 at all and started
      // at h2, breaking the heading hierarchy (WCAG 1.3.1).
      const h1s = page.locator("h1");
      await expect(h1s).toHaveCount(1);
      await expect(h1s.first()).toHaveText(heading);
      await expect(page.locator("main.marketing")).toHaveAttribute("lang", lang);
      await expect(page.locator(".eyebrow")).toContainText("euros (EUR)");
    });
  }
});

test.describe("spanish pricing", () => {
  test.use({ locale: "es-ES" });

  test("keeps its canonical on the URL that serves it", async ({ page }) => {
    await page.goto("/pricing");

    await expect(page.getByRole("heading", { name: "Elige tu plan" })).toBeVisible();
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", "es");
    // The copy follows the browser, the canonical follows the URL: the indexable
    // Spanish page is /es/precios, never /pricing.
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      /\/pricing$/,
    );
  });
});

test.describe("localized money pages", () => {
  test("the Arabic URL beats the French locale cookie", async ({ page, context }) => {
    await context.addCookies([
      { name: "dahka_locale", value: "fr", domain: "127.0.0.1", path: "/" },
    ]);
    await page.goto("/ar/tarifs?currency=aed");

    const heading = page.getByRole("heading", { name: "اختر خطتك" });
    await expect(heading).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", "ar");
    await expect(page.locator("main.pricing")).toHaveAttribute("dir", "rtl");
    // The Arabic copy prints the localized currency symbol, so the requested
    // code is asserted on the selector and the amount on the Pro card.
    await expect(page.locator("select").first()).toHaveValue("aed");
    await expect(page.locator("#pro")).toContainText("399");
  });

  test("the English URL beats the French locale cookie", async ({ page, context }) => {
    await context.addCookies([
      { name: "dahka_locale", value: "fr", domain: "127.0.0.1", path: "/" },
    ]);
    await page.goto("/en/pricing?currency=usd");

    const heading = page.getByRole("heading", { name: "Choose your plan" });
    await expect(heading).toBeVisible();
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", "en");
    await expect(page.locator("select").first()).toHaveValue("usd");
    await expect(page.locator("#pro")).toContainText("109");
  });

  test("the Spanish URL serves Spanish copy on a local price", async ({ page }) => {
    await page.goto("/es/precios?currency=eur");

    const heading = page.getByRole("heading", { name: "Elige tu plan" });
    await expect(heading).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", "es");
    await expect(page.locator("select").first()).toHaveValue("eur");
    await expect(page.locator("#pro")).toContainText("9,99");
  });

  test("the Portuguese URL serves Portuguese copy on a local price", async ({ page }) => {
    await page.goto("/pt/precos?currency=eur");

    const heading = page.getByRole("heading", { name: "Escolha o seu plano" });
    await expect(heading).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("lang", "pt");
    await expect(page.locator("main.pricing")).toHaveAttribute("lang", "pt");
  });

  test("a market visitor gets an order channel", async ({ page }) => {
    await page.goto("/ar/tarifs?currency=aed");

    // A price with no way to pay is not a funnel.
    const order = page.locator('#pro a[href^="mailto:sales@dahka.test"]');
    await expect(order).toBeVisible();
  });

  test("the switcher reaches the Spanish and Portuguese money pages", async ({
    page,
  }) => {
    await page.goto("/es/precios");
    await page.getByRole("button", { name: /PT/ }).click();

    await expect(page).toHaveURL(/\/pt\/precos$/);
    await expect(
      page.getByRole("heading", { name: "Escolha o seu plano" }),
    ).toBeVisible();
  });

  test("the switcher leads to the sibling URL", async ({ page }) => {
    await page.goto("/ar/tarifs");
    await page.getByRole("button", { name: /FR/ }).click();

    await expect(page).toHaveURL(/\/pricing$/);
    const heading = page.getByRole("heading", {
      name: "Choisissez votre formule",
    });
    await expect(heading).toBeVisible();
  });
});
