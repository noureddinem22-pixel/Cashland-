import test from "node:test";
import assert from "node:assert/strict";
import {
  RULE_WEIGHTS,
  analyzeCatalogue,
  getRuleMeta,
  scoreLabel,
} from "../lib/commerce-guardian/engine.js";
import {
  CSV_TEMPLATE,
  detectDelimiter,
  mapHeaders,
  parseCatalogueCsv,
  parseNumber,
} from "../lib/commerce-guardian/csv.js";
import { getGuardianCopy } from "../lib/commerce-guardian/copy.js";

function cleanProduct(overrides = {}) {
  return {
    title: "Chaise en bois massif",
    description:
      "Chaise en hêtre massif, assise confortable et finition naturelle pour la salle à manger.",
    status: "active",
    type: "Mobilier",
    category: "Chaises",
    handle: "chaise-bois",
    seoTitle: "Chaise bois massif",
    seoDescription: "Chaise en hêtre massif",
    images: ["https://example.com/chaise.jpg"],
    variants: [
      {
        sku: "CHA-001",
        price: 89.9,
        compareAtPrice: 119.9,
        inventory: 14,
        inventoryTracked: true,
        barcode: "3701234567890",
        weight: 4.2,
        options: ["Naturel"],
      },
    ],
    ...overrides,
  };
}

test("rule weights sum to 100 and every rule has FR/EN copy", () => {
  assert.equal(
    Object.values(RULE_WEIGHTS).reduce((sum, weight) => sum + weight, 0),
    100,
  );
  for (const ruleId of Object.keys(RULE_WEIGHTS)) {
    for (const locale of ["fr", "en"]) {
      const meta = getRuleMeta(ruleId, locale);
      assert.ok(meta.name.length > 0, `${ruleId} ${locale} name`);
      assert.ok(meta.message.length > 10, `${ruleId} ${locale} message`);
      assert.ok(meta.action.length > 5, `${ruleId} ${locale} action`);
    }
  }
  assert.deepEqual(Object.keys(getGuardianCopy("fr")).sort(), Object.keys(getGuardianCopy("en")).sort());
});

test("golden: clean catalogue scores 100 with no findings", () => {
  const report = analyzeCatalogue([cleanProduct()]);
  assert.equal(report.score, 100);
  assert.equal(report.label, "Excellent");
  assert.equal(report.findings.length, 0);
  assert.equal(report.analyzedProducts, 1);
});

test("golden: catastrophic catalogue triggers the critical rules and a low score", () => {
  const report = analyzeCatalogue([
    {
      title: "Lampe",
      description: "",
      status: "active",
      type: "",
      category: "",
      handle: "",
      seoTitle: "",
      seoDescription: "",
      images: [],
      variants: [
        {
          sku: "",
          price: 0,
          compareAtPrice: null,
          inventory: -3,
          inventoryTracked: true,
          barcode: "",
          weight: null,
          options: [],
        },
      ],
    },
  ]);
  const rules = new Set(report.findings.map((finding) => finding.ruleId));
  for (const ruleId of ["R01", "R03", "R05", "R06", "R07", "R08", "R09", "R10", "R11", "R12", "R14"])
    assert.ok(rules.has(ruleId), ruleId);
  assert.ok(report.score < 50, `score ${report.score}`);
  assert.equal(report.label, "Critique");
  assert.ok(report.counts.critical >= 3);
});

test("duplicate SKU and barcode are detected across products (case-insensitive)", () => {
  const report = analyzeCatalogue([
    cleanProduct(),
    cleanProduct({
      title: "Table basse ronde en chêne",
      handle: "table-basse",
      variants: [
        {
          sku: " cha-001 ",
          price: 149,
          compareAtPrice: 129,
          inventory: 5,
          inventoryTracked: true,
          barcode: "3701234567890",
          weight: 8,
          options: ["Chêne"],
        },
      ],
    }),
  ]);
  const byRule = (ruleId) => report.findings.filter((finding) => finding.ruleId === ruleId);
  assert.equal(byRule("R02").length, 2);
  assert.equal(byRule("R04").length, 1);
  assert.equal(byRule("R11").length, 2);
  assert.ok(byRule("R11").every((finding) => finding.severity === "major"));
});

test("score guardrail: Excellent is forbidden while a critical issue remains", () => {
  assert.equal(scoreLabel(95, true, "fr"), "Bon");
  assert.equal(scoreLabel(95, false, "fr"), "Excellent");
  const products = Array.from({ length: 100 }, (_, index) =>
    cleanProduct({
      title: `Produit catalogue numéro ${index}`,
      handle: `produit-${index}`,
      variants: [
        {
          sku: index === 0 ? "" : `SKU-${index}`,
          price: 10,
          compareAtPrice: null,
          inventory: 5,
          inventoryTracked: true,
          barcode: `3700000000${String(index).padStart(3, "0")}`,
          weight: 1,
          options: [],
        },
      ],
    }),
  );
  const report = analyzeCatalogue(products);
  assert.ok(report.score >= 90, `score ${report.score}`);
  assert.notEqual(report.label, "Excellent");
  assert.equal(report.counts.critical, 1);
});

test("drafts are skipped and do not pollute the score", () => {
  const report = analyzeCatalogue([
    cleanProduct(),
    cleanProduct({ title: "Brouillon", status: "draft", images: [], description: "" }),
  ]);
  assert.equal(report.analyzedProducts, 1);
  assert.equal(report.skippedDrafts, 1);
  assert.equal(report.score, 100);
});

test("CSV: Shopify EN export groups variants and images by handle", () => {
  const csv = [
    "Handle,Title,Body (HTML),Type,Status,Image Src,Variant SKU,Variant Price,Variant Inventory Qty,Variant Barcode,Variant Grams,Option1 Value",
    'chaise,Chaise en bois massif,"Description assez longue pour passer le contrôle qualité du catalogue.",Mobilier,active,https://example.com/1.jpg,CHA-001,89.90,14,3701234567890,4200,Naturel',
    "chaise,,,,,,CHA-002,94.90,3,3701234567891,4300,Noir",
    "chaise,,,,,https://example.com/2.jpg,,,,,,",
  ].join("\n");
  const parsed = parseCatalogueCsv(csv);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.products.length, 1);
  assert.equal(parsed.products[0].variants.length, 2);
  assert.equal(parsed.products[0].images.length, 2);
  assert.equal(parsed.products[0].variants[0].weight, 4.2);
});

test("CSV: French semicolon export with decimal commas", () => {
  const csv = [
    "Titre;Référence;Prix;Stock;Code-barres;Poids",
    "Chaise en bois massif;CHA-001;89,90;14;3701234567890;4,2",
  ].join("\n");
  assert.equal(detectDelimiter(csv.split("\n")[0]), ";");
  const parsed = parseCatalogueCsv(csv);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.products[0].variants[0].price, 89.9);
  assert.equal(parsed.products[0].variants[0].inventory, 14);
});

test("CSV: quoted cells, rejected rows and explicit errors", () => {
  const parsed = parseCatalogueCsv('Title,Variant SKU,Type\n"Chaise, grande",CHA-001,Mobilier\n,,Mobilier');
  assert.equal(parsed.ok, true);
  assert.equal(parsed.products[0].title, "Chaise, grande");
  assert.equal(parsed.rowsRejected, 1);

  assert.equal(parseCatalogueCsv("").code, "CSV_EMPTY");
  assert.equal(parseCatalogueCsv("Foo,Bar\n1,2").code, "CSV_MISSING_COLUMNS");
  assert.equal(
    parseCatalogueCsv("Title,Variant SKU\n" + "Produit,SKU-1\n".repeat(3), { maxRows: 2 }).code,
    "CSV_TOO_MANY_ROWS",
  );
  assert.equal(parseCatalogueCsv(CSV_TEMPLATE).ok, true);
});

test("parseNumber handles FR and EN formats", () => {
  assert.equal(parseNumber("1 234,56 €"), 1234.56);
  assert.equal(parseNumber("1,234.56"), 1234.56);
  assert.equal(parseNumber("89,90"), 89.9);
  assert.equal(parseNumber(""), null);
  assert.equal(parseNumber("abc"), null);
  assert.deepEqual(Object.keys(mapHeaders(["Title", "Variant SKU"])).sort(), ["sku", "title"]);
});

import { readFileSync } from "node:fs";
import {
  EXAMPLE_REPORT_HREF,
  PILOT_HREF,
  buildExampleReport,
} from "../lib/commerce-guardian/example.js";
import sitemap from "../app/sitemap.js";
import robots from "../app/robots.js";

test("public example report is complete without import and shareable by anchor", () => {
  const fr = buildExampleReport("fr");
  const en = buildExampleReport("en");
  assert.equal(fr.analyzedProducts, 3);
  assert.ok(fr.findings.length >= 10);
  assert.ok(fr.counts.critical > 0);
  assert.ok(fr.topFixes.length > 0);
  assert.equal(en.score, fr.score);
  assert.equal(EXAMPLE_REPORT_HREF, "/commerce-guardian#exemple-rapport");
  assert.equal(PILOT_HREF, "/services?offer=commerce-guardian#devis");
  for (const locale of ["fr", "en"]) {
    const copy = getGuardianCopy(locale);
    assert.match(copy.pilotCta, /149/);
    assert.ok(copy.exampleTitle.length > 10);
    assert.ok(copy.contactDetail.length > 40);
  }
});

test("guardian page is indexable, in sitemap/robots, with pilot CTA and no hidden collection", () => {
  const page = readFileSync(new URL("../app/commerce-guardian/page.js", import.meta.url), "utf8");
  const client = readFileSync(
    new URL("../app/commerce-guardian/guardian-client.js", import.meta.url),
    "utf8",
  );
  assert.match(page, /robots: \{ index: true, follow: true \}/);
  assert.doesNotMatch(page, /index: false/);
  assert.match(page, /id="exemple-rapport"/);
  assert.match(page, /PILOT_HREF/);
  assert.match(client, /PILOT_HREF/);
  assert.doesNotMatch(page + client, /\/api\/leads|type="email"|name="email"/);
  assert.ok(sitemap().some((entry) => entry.url.endsWith("/commerce-guardian")));
  assert.ok(robots().rules[0].allow.includes("/commerce-guardian"));
});

test("international: AR copy parity, RTL locales, EUR offer and trust sections", () => {
  const fr = Object.keys(getGuardianCopy("fr")).sort();
  assert.deepEqual(Object.keys(getGuardianCopy("ar")).sort(), fr);
  assert.deepEqual(Object.keys(getGuardianCopy("dz")).sort(), fr);
  for (const ruleId of Object.keys(RULE_WEIGHTS)) {
    const meta = getRuleMeta(ruleId, "ar");
    assert.ok(meta.name.length > 0, `${ruleId} ar name`);
    assert.ok(meta.message.length > 10, `${ruleId} ar message`);
    assert.ok(meta.action.length > 5, `${ruleId} ar action`);
  }
  assert.equal(scoreLabel(95, false, "ar"), "ممتاز");
  assert.equal(scoreLabel(95, true, "ar"), "جيد");
  for (const locale of ["fr", "en", "ar"]) {
    const copy = getGuardianCopy(locale);
    assert.match(copy.offerPilotTitle, /149/);
    assert.match(copy.offerSubTitle, /9/);
    assert.match(copy.offerSubTitle, /19/);
    assert.match(copy.offerSubTitle, /29/);
    assert.match(copy.offerTitle, /EUR/);
    assert.ok(copy.trustBody.length > 40);
    assert.ok(copy.trustPending.length > 40);
  }
  const page = readFileSync(new URL("../app/commerce-guardian/page.js", import.meta.url), "utf8");
  assert.match(page, /id="guardian-offer"/);
  assert.match(page, /id="guardian-trust"/);
  assert.match(page, /getLocaleDirection\(locale\)/);
});

test("objections FAQ: six honest answers in five locales, no invented customer", () => {
  const fr = Object.keys(getGuardianCopy("fr")).sort();
  for (const locale of ["en", "ar", "dz", "es", "pt"]) {
    assert.deepEqual(Object.keys(getGuardianCopy(locale)).sort(), fr, locale);
  }
  for (const locale of ["fr", "en", "ar", "es", "pt"]) {
    const copy = getGuardianCopy(locale);
    assert.ok(copy.faqTitle.length > 5, locale);
    assert.equal(copy.faq.length, 6, locale);
    for (const item of copy.faq) {
      assert.ok(item.q.length > 5, `${locale} q`);
      assert.ok(item.a.length > 40, `${locale} a`);
    }
    const all = JSON.stringify(copy.faq);
    assert.match(all, /149/, locale);
    assert.match(all, /9/, locale);
    assert.match(all, /19/, locale);
    assert.match(all, /29/, locale);
    assert.doesNotMatch(all, /témoignage de|testimonial from|★★★★★|5\/5|100 % de clients/i, locale);
  }
  const frFaq = JSON.stringify(getGuardianCopy("fr").faq);
  assert.match(frFaq, /aucun client revendiqué/);
  assert.match(frFaq, /aucune vente/);
  assert.match(frFaq, /3 jours ouvrés/);
  assert.match(frFaq, /optionnelle/);
  const page = readFileSync(new URL("../app/commerce-guardian/page.js", import.meta.url), "utf8");
  assert.match(page, /id="guardian-faq"/);
  assert.match(page, /copy\.faq\.map/);
});
