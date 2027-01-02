import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// Google's accessibility guidance and WCAG 2.2 AA are the same bar. axe covers
// what a static check cannot see: contrast, landmarks, ARIA, label-in-name.
const PAGES = [
  { path: "/", name: "accueil" },
  { path: "/pricing", name: "tarifs" },
  { path: "/outils", name: "outils" },
  { path: "/tva", name: "tva" },
  { path: "/apps", name: "applications" },
  { path: "/boalem", name: "boalem" },
  { path: "/services", name: "services" },
  { path: "/es/precios", name: "tarifs ES" },
  { path: "/pt/precos", name: "tarifs PT" },
  { path: "/es/servicios", name: "services ES" },
  { path: "/pt/servicos", name: "services PT" },
  { path: "/cette-page-n-existe-pas", name: "page introuvable" },
];

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

for (const page of PAGES) {
  test(`${page.name} has no serious accessibility violation`, async ({ page: view }) => {
    await view.goto(page.path);
    await expect(view.getByRole("heading", { level: 1 })).toBeVisible();

    const { violations } = await new AxeBuilder({ page: view }).withTags(TAGS).analyze();

    const blocking = violations.filter((violation) =>
      ["critical", "serious"].includes(violation.impact),
    );

    expect(
      blocking.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target.join(" ")).slice(0, 3),
      })),
    ).toEqual([]);
  });
}

test("the locale switcher keeps its visible text in the accessible name", async ({
  page,
}) => {
  await page.goto("/pricing");
  const button = page.locator(".locale-switcher button").first();
  const visible = (await button.innerText()).trim();
  const accessible = await button.getAttribute("aria-label");
  expect(accessible).toContain(visible);
});
