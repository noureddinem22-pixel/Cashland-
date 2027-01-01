import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { getMessages } from "../lib/i18n/messages.js";
import {
  MONEY_PAGE_PATH,
  moneyPageLabel,
  moneyPageLink,
  moneyPageLocale,
} from "../lib/i18n/money-page.js";
import { getTranslatedCluster, localizedPath } from "../lib/i18n/translated-routes.js";

test("the money page exists in every language that owns pricing copy", () => {
  const cluster = getTranslatedCluster(MONEY_PAGE_PATH);
  assert.deepEqual(
    Object.keys(cluster).sort(),
    ["ar", "en", "es", "fr", "pt"],
  );
  for (const locale of Object.keys(cluster)) {
    assert.equal(localizedPath(MONEY_PAGE_PATH, locale), cluster[locale]);
  }
});

test("each locale links its own money page", () => {
  assert.equal(moneyPageLink("fr").href, "/pricing");
  assert.equal(moneyPageLink("en").href, "/en/pricing");
  assert.equal(moneyPageLink("es").href, "/es/precios");
  assert.equal(moneyPageLink("pt").href, "/pt/precos");
  assert.equal(moneyPageLink("ar").href, "/ar/tarifs");
  // Darija has copy but no URL of its own: it reuses the French page in Arabic.
  assert.equal(moneyPageLink("dz").href, "/pricing");
});

test("labels never claim a language the page does not serve", () => {
  assert.equal(moneyPageLink("es").label, "Precios");
  assert.equal(moneyPageLink("pt").label, "Preços");
  for (const locale of ["fr", "en", "ar", "dz"]) {
    assert.equal(moneyPageLabel(locale), getMessages(locale).footer.pricing);
  }
  // Unknown and browser-style values fall back to French instead of inventing a label.
  assert.equal(moneyPageLocale("de-DE"), "fr");
  assert.equal(moneyPageLocale(undefined), "fr");
  assert.equal(moneyPageLink("es-AR").href, "/es/precios");
});

function pagesWithFooter(directory = "app", found = []) {
  for (const entry of readdirSync(join(process.cwd(), directory))) {
    const path = join(directory, entry);
    const absolute = join(process.cwd(), path);
    if (statSync(absolute).isDirectory()) {
      pagesWithFooter(path, found);
    } else if (entry.endsWith(".js")) {
      const source = readFileSync(absolute, "utf8");
      if (source.includes("<footer")) found.push({ path, source });
    }
  }
  return found;
}

test("every footer reaches the money page", () => {
  const missing = pagesWithFooter()
    .filter(
      ({ source }) =>
        !source.includes("PricingFooterLink") && !source.includes('"/pricing'),
    )
    .map(({ path }) => path);
  assert.deepEqual(missing, []);
});
