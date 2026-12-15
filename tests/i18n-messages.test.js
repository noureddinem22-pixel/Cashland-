import test from "node:test";
import assert from "node:assert/strict";
import {
  LOCALE_COOKIE,
  SUPPORTED_LOCALES,
  localeCookie,
  normalizeLocale,
} from "../lib/i18n/locales.js";
import {
  MESSAGES,
  flattenKeys,
  getMessages,
  mergeMessages,
} from "../lib/i18n/messages.js";

test("supported locales are French and English, French by default", () => {
  assert.deepEqual([...SUPPORTED_LOCALES], ["fr", "en"]);
  assert.equal(normalizeLocale(undefined), "fr");
  assert.equal(normalizeLocale(""), "fr");
});

test("locale tags are normalized to a supported base language", () => {
  assert.equal(normalizeLocale("EN"), "en");
  assert.equal(normalizeLocale("en-US"), "en");
  assert.equal(normalizeLocale("fr_FR"), "fr");
  assert.equal(normalizeLocale("de-DE"), "fr");
  assert.equal(normalizeLocale("  en-GB  "), "en");
});

test("locale cookie is scoped, persistent and optionally secure", () => {
  assert.equal(
    localeCookie("en"),
    `${LOCALE_COOKIE}=en; Path=/; Max-Age=31536000; SameSite=Lax`,
  );
  assert.match(localeCookie("en", { secure: true }), /; Secure$/);
  assert.match(localeCookie("de"), /=fr;/);
});

test("both locales expose the same keys", () => {
  const frKeys = flattenKeys(MESSAGES.fr).sort();
  const enKeys = flattenKeys(MESSAGES.en).sort();
  assert.deepEqual(enKeys, frKeys);
});

test("no message is an empty string", () => {
  for (const locale of SUPPORTED_LOCALES) {
    for (const key of flattenKeys(MESSAGES[locale])) {
      const value = key.split(".").reduce((node, part) => node[part], MESSAGES[locale]);
      if (typeof value === "string") {
        assert.notEqual(value.trim(), "", `${locale}.${key} is empty`);
      }
    }
  }
});

test("unknown locales fall back to French", () => {
  assert.equal(getMessages("de").hero.title, MESSAGES.fr.hero.title);
  assert.equal(getMessages("en").hero.title, MESSAGES.en.hero.title);
});

test("missing translations fall back to French instead of undefined", () => {
  const merged = mergeMessages({ a: { b: "fr-b", c: "fr-c" } }, { a: { b: "en-b" } });
  assert.deepEqual(merged, { a: { b: "en-b", c: "fr-c" } });
});

test("English copy does not claim English model replies", () => {
  const en = MESSAGES.en;
  assert.match(en.hero.notice, /French and Algerian Darija/);
  assert.match(en.meta.description, /French and Algerian Darija/);
  assert.doesNotMatch(en.hero.subtitle, /English/);
});

test("affiliate disclosure explains how active links are labelled", () => {
  for (const locale of SUPPORTED_LOCALES) {
    const body = MESSAGES[locale].affiliate.sections.map((s) => s.body).join(" ");
    assert.match(
      body,
      /Active affiliate links are labelled on the Products page|Les liens affiliés actifs sont signalés sur la page Produits/,
    );
  }
});
