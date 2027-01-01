import test from "node:test";
import assert from "node:assert/strict";
import {
  LOCALE_COOKIE,
  SUPPORTED_LOCALES,
  localeButtonLabel,
  localeCookie,
  applyLocaleCookie,
  normalizeLocale,
  getLocaleDirection,
} from "../lib/i18n/locales.js";
import {
  MESSAGES,
  flattenKeys,
  getMessages,
  mergeMessages,
} from "../lib/i18n/messages.js";

test("supported locales are French, English, Spanish, Portuguese, Arabic and Darija, French by default", () => {
  assert.deepEqual([...SUPPORTED_LOCALES], ["fr", "en", "es", "pt", "ar", "dz"]);
  assert.equal(normalizeLocale(undefined), "fr");
  assert.equal(normalizeLocale(""), "fr");
});

test("Arabic locales are RTL and preserve their base", () => {
  assert.equal(normalizeLocale("ar"), "ar");
  assert.equal(normalizeLocale("dz-DZ"), "dz");
  assert.equal(getLocaleDirection("ar"), "rtl");
  assert.equal(getLocaleDirection("dz"), "rtl");
  assert.equal(getLocaleDirection("fr"), "ltr");
});

test("locale tags are normalized to a supported base language", () => {
  assert.equal(normalizeLocale("EN"), "en");
  assert.equal(normalizeLocale("en-US"), "en");
  assert.equal(normalizeLocale("fr_FR"), "fr");
  assert.equal(normalizeLocale("de-DE"), "fr");
  assert.equal(normalizeLocale("  en-GB  "), "en");
});

test("the locale badge keeps its visible text in the accessible name", () => {
  // WCAG 2.5.3: voice control must be able to say what the user sees.
  assert.equal(localeButtonLabel("FR", "Français"), "FR — Français");
  assert.equal(localeButtonLabel("EN", "English"), "EN — English");
  assert.equal(localeButtonLabel("العربية", "العربية"), "العربية");
  assert.equal(
    localeButtonLabel("دارجة DZ", "الدارجة الجزائرية"),
    "دارجة DZ — الدارجة الجزائرية",
  );
  assert.equal(localeButtonLabel("FR", ""), "FR");
  assert.equal(localeButtonLabel("", "Français"), "Français");
  assert.equal(localeButtonLabel(undefined, undefined), "");
});

test("locale cookie is scoped, persistent and optionally secure", () => {
  assert.equal(
    localeCookie("en"),
    `${LOCALE_COOKIE}=en; Path=/; Max-Age=31536000; SameSite=Lax`,
  );
  assert.match(localeCookie("en", { secure: true }), /; Secure$/);
  assert.match(localeCookie("de"), /=fr;/);
});

test("applyLocaleCookie writes the cookie on the client and is a no-op without a document", () => {
  const savedDocument = globalThis.document;
  const savedWindow = globalThis.window;
  const writes = [];
  try {
    delete globalThis.document;
    assert.doesNotThrow(() => applyLocaleCookie("en"));

    globalThis.document = {
      get cookie() {
        return "";
      },
      set cookie(value) {
        writes.push(value);
      },
    };
    globalThis.window = { location: { protocol: "https:" } };
    applyLocaleCookie("ar");

    assert.equal(writes.length, 1);
    assert.match(writes[0], new RegExp(`^${LOCALE_COOKIE}=ar;`));
    assert.match(writes[0], /; Secure$/);
  } finally {
    if (savedDocument === undefined) delete globalThis.document;
    else globalThis.document = savedDocument;
    if (savedWindow === undefined) delete globalThis.window;
    else globalThis.window = savedWindow;
  }
});

test("Darija copy contains Algerian vocabulary and no Moroccan markers", () => {
  const text = JSON.stringify(MESSAGES.dz);
  for (const word of [
    "مرحبا بيك",
    "واش",
    "بزاف",
    "كاين",
    "درك",
    "خدمة",
    "خلاص",
    "دينار جزائري",
  ])
    assert.match(text, new RegExp(word));
  for (const word of ["دابا", "زوين", "مزيان", "كيداير"])
    assert.doesNotMatch(text, new RegExp(word));
});

test("every locale exposes the same keys", () => {
  const frKeys = flattenKeys(MESSAGES.fr).sort();
  const enKeys = flattenKeys(MESSAGES.en).sort();
  assert.deepEqual(enKeys, frKeys);
  assert.deepEqual(flattenKeys(MESSAGES.ar).sort(), frKeys);
  assert.deepEqual(flattenKeys(MESSAGES.dz).sort(), frKeys);
  assert.deepEqual(flattenKeys(MESSAGES.es).sort(), frKeys);
  assert.deepEqual(flattenKeys(MESSAGES.pt).sort(), frKeys);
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

test("every locale advertises the reply languages the model really answers", () => {
  // Measured in production by `verify:prod` (es/pt/en round-trips): the model
  // replies in the language of the last message. Copy used to understate that,
  // telling English visitors the assistant only answered in French and Darija.
  for (const locale of SUPPORTED_LOCALES) {
    const copy = MESSAGES[locale];
    assert.equal(copy.hero.notice, null, `${locale} must not disclaim its own language`);
    assert.match(copy.chat.greeting, /dar\w*a|الدارجة|دارجة/i, `${locale}.chat.greeting`);
    assert.match(
      copy.meta.description,
      /dar\w*a|الدارجة|دارجة/i,
      `${locale}.meta.description`,
    );
  }
  assert.match(MESSAGES.en.chat.greeting, /English/);
  assert.match(MESSAGES.es.chat.greeting, /español/);
  assert.match(MESSAGES.pt.chat.greeting, /português/);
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
