import test from "node:test";
import assert from "node:assert/strict";
import { MESSAGES, getMessages } from "../lib/i18n/messages.js";
import {
  MARKETING_PAGES,
  MARKETING_SLUGS,
  getMarketingPage,
} from "../lib/marketing/pages.js";
import {
  buildFaqJsonLd,
  buildHomeJsonLd,
  buildMarketingJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import { PRICING_MESSAGES } from "../lib/billing/messages.js";

const LOCALES = ["fr", "en"];

test("marketing registry exposes unique, stable slugs", () => {
  assert.deepEqual(MARKETING_SLUGS, [
    "assistant-darija",
    "chatbot-francais",
    "chatbot-entreprise",
    "alternative-chatgpt",
  ]);
  assert.equal(new Set(MARKETING_SLUGS).size, MARKETING_SLUGS.length);
  for (const entry of MARKETING_PAGES) {
    const page = getMarketingPage(MESSAGES.fr, entry.key);
    assert.equal(page.slug, entry.slug);
    assert.equal(page.key, entry.key);
  }
});

test("every marketing page is complete in French and English", () => {
  for (const locale of LOCALES) {
    const messages = getMessages(locale);
    for (const entry of MARKETING_PAGES) {
      const page = getMarketingPage(messages, entry.key);
      assert.ok(page.metaTitle.length > 20, `${locale}.${entry.key}.metaTitle`);
      assert.ok(
        page.metaDescription.length > 60,
        `${locale}.${entry.key}.metaDescription`,
      );
      assert.ok(page.title.length > 10, `${locale}.${entry.key}.title`);
      assert.ok(page.intro.length > 40, `${locale}.${entry.key}.intro`);
      assert.ok(page.highlights.length >= 4, `${locale}.${entry.key}.highlights`);
      assert.ok(page.sections.length >= 4, `${locale}.${entry.key}.sections`);
      assert.ok(page.faq.length >= 5, `${locale}.${entry.key}.faq`);
      assert.ok(page.ctaLabel.length > 3, `${locale}.${entry.key}.ctaLabel`);
      assert.ok(page.ctaHref.startsWith("/pricing"), `${locale}.${entry.key}.ctaHref`);
      assert.ok(page.ctaNote.length > 3, `${locale}.${entry.key}.ctaNote`);
      for (const section of page.sections) {
        assert.ok(section.heading.length > 3);
        assert.ok(section.body.length > 40);
      }
      for (const item of page.faq) {
        assert.ok(item.question.length > 8);
        assert.ok(item.answer.length >= 3);
      }
    }
  }
});

test("marketing pages do not disclaim the language the model actually answers", () => {
  for (const entry of MARKETING_PAGES) {
    assert.equal(getMarketingPage(MESSAGES.en, entry.key).notice, null);
    assert.equal(getMarketingPage(MESSAGES.fr, entry.key).notice, null);
  }
  const en = getMarketingPage(MESSAGES.en, "assistantDarija");
  assert.match(en.intro, /in your language/);
  const body = MESSAGES.en.marketing.pages.assistantDarija.sections
    .map((section) => section.body)
    .join(" ");
  assert.doesNotMatch(body, /does not reply in English/);
  assert.match(body, /language of your last message/);
});

test("home JSON-LD exposes the site, organization and app", () => {
  const jsonLd = buildHomeJsonLd({ siteUrl: "https://dahka.test" });
  const types = jsonLd["@graph"].map((node) => node["@type"]);
  assert.deepEqual(types, ["WebSite", "Organization", "SoftwareApplication"]);
  assert.equal(jsonLd["@graph"][0].url, "https://dahka.test/");
  assert.deepEqual(jsonLd["@graph"][0].inLanguage, ["fr-FR", "en", "ar"]);
  assert.equal(jsonLd["@graph"][0].publisher["@id"], "https://dahka.test/#organization");
});

test("marketing JSON-LD exposes WebPage, app, FAQ and breadcrumb data", () => {
  const page = getMarketingPage(MESSAGES.fr, "assistantDarija");
  const jsonLd = buildMarketingJsonLd({
    page,
    locale: "fr",
    siteUrl: "https://dahka.test",
  });
  const types = jsonLd["@graph"].map((node) => node["@type"]);
  assert.deepEqual(types, [
    "WebPage",
    "SoftwareApplication",
    "FAQPage",
    "BreadcrumbList",
  ]);
  const faq = jsonLd["@graph"].find((node) => node["@type"] === "FAQPage");
  assert.equal(faq.mainEntity.length, page.faq.length);
  assert.equal(faq.mainEntity[0].name, page.faq[0].question);
  assert.equal(faq.mainEntity[0].acceptedAnswer.text, page.faq[0].answer);
  assert.equal(jsonLd["@graph"][0].url, "https://dahka.test/assistant-darija");
});

test("JSON-LD serialization escapes HTML openers", () => {
  const serialized = serializeJsonLd({
    "@type": "Thing",
    name: "</script><script>alert(1)</script>",
  });
  assert.equal(serialized.includes("</script>"), false);
  assert.match(serialized, /\\u003c\/script>/);
});

test("pricing FAQ is localized, complete and uses runtime placeholders", () => {
  for (const locale of Object.keys(PRICING_MESSAGES)) {
    const faq = PRICING_MESSAGES[locale].faq;
    assert.equal(faq.items.length, 8, `${locale} FAQ item count`);
    for (const item of faq.items) {
      assert.ok(item.question.trim().length > 5);
      assert.ok(item.answer.trim().length > 10);
    }
    const answers = faq.items.map((item) => item.answer).join(" ");
    assert.match(answers, /\{proDaily\}/);
    assert.match(answers, /\{freeDaily\}/);
    assert.match(answers, /\{trial\}/);
  }
});

test("pricing FAQ JSON-LD is valid FAQPage data", () => {
  const items = PRICING_MESSAGES.fr.faq.items;
  const jsonLd = buildFaqJsonLd({
    items,
    path: "/pricing",
    siteUrl: "https://dahka.test",
  });
  assert.equal(jsonLd["@type"], "FAQPage");
  assert.equal(jsonLd["@id"], "https://dahka.test/pricing#faq");
  assert.equal(jsonLd.mainEntity.length, items.length);
  assert.equal(jsonLd.mainEntity[1].acceptedAnswer.text, items[1].answer);
});
