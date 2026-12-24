import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  analyzeReviews,
  buildPulsePoints,
  buildSuggestedReply,
  detectSentiment,
  detectThemes,
  getReviewPulseCopy,
} from "../lib/reviewpulse/engine.js";
import {
  buildReviewPulseJsonLd,
  serializeJsonLd,
} from "../lib/marketing/structured-data.js";
import robots from "../app/robots.js";
import sitemap from "../app/sitemap.js";

const ORIGINAL_SITE_URL = process.env.SITE_URL;

afterEach(() => {
  if (ORIGINAL_SITE_URL === undefined) delete process.env.SITE_URL;
  else process.env.SITE_URL = ORIGINAL_SITE_URL;
});

test("detectSentiment prioritizes explicit 1-5 rating and falls back to multilingual keywords", () => {
  assert.equal(detectSentiment(5, "Attente longue"), "pos");
  assert.equal(detectSentiment(3, "Super accueil"), "neu");
  assert.equal(detectSentiment(2, "Merci"), "neg");
  assert.equal(detectSentiment(null, "Super accueil et produit délicieux"), "pos");
  assert.equal(detectSentiment(null, "Livraison en retard et plat froid"), "neg");
  assert.equal(detectSentiment(null, "يعطيكم الصحة خدمة هايلة"), "pos");
  assert.equal(detectSentiment(null, "طولتو علينا بزاف وعيان"), "neg");
  assert.equal(detectSentiment(null, "Visite normale mardi"), "neu");
});

test("detectThemes identifies service, price, quality, timing and cleanliness", () => {
  const themes = detectThemes(
    "Super accueil, prix correct, produit frais, livraison rapide et salle propre.",
  );
  assert.deepEqual(themes, ["service", "price", "quality", "timing", "cleanliness"]);
});

test("analyzeReviews computes deterministic stats, theme counts and SVG pulse coordinates", () => {
  const rawInput = [
    "5 | Super accueil et service rapide.",
    "2 | Trop d'attente et table sale.",
    "3 | Prix correct sans plus.",
    "Excellent produit frais, merci !",
  ].join("\n");

  const result = analyzeReviews({
    rawInput,
    businessName: "Boulangerie Test",
    locale: "fr",
  });

  assert.equal(result.total, 4);
  assert.deepEqual(result.counts, { pos: 2, neu: 1, neg: 1 });
  assert.equal(result.averageRating, "3.3");
  assert.equal(result.positivePct, 50);
  assert.equal(result.items[0].rating, 5);
  assert.equal(result.items[3].rating, null);
  assert.match(result.items[0].reply, /Boulangerie Test/);
  assert.match(result.items[1].reply, /désolés/i);
  assert.equal(result.pulsePoints, "0,8 200,44 400,25 600,8");
  assert.ok(result.themes.some((t) => t.id === "service" && t.count === 1));
  assert.ok(result.themes.some((t) => t.id === "timing" && t.count === 2));
});

test("buildPulsePoints returns default baseline waveform when empty", () => {
  assert.equal(buildPulsePoints([]), "0,25 200,25 225,25 240,6 258,44 274,25 600,25");
  assert.equal(buildPulsePoints([{ sentiment: "pos" }]), "300,8");
});

test("ReviewPulse copy and suggested replies cover FR, EN, AR and Algerian Darija without Moroccanisms", () => {
  const moroccanPattern = /\b(بزاف مزيان|ديالك|واخا|مزيان|شحال هادا|دابا)\b/;
  for (const locale of ["fr", "en", "ar", "dz"]) {
    const copy = getReviewPulseCopy(locale);
    assert.ok(copy.title.length > 5);
    assert.ok(copy.demoReviews.length >= 5);
    for (const sentiment of ["pos", "neu", "neg"]) {
      const reply = buildSuggestedReply({
        sentiment,
        themes: ["service", "timing"],
        businessName: "DAHKA Test",
        locale,
      });
      assert.ok(reply.includes("DAHKA Test"));
      assert.doesNotMatch(reply, moroccanPattern);
    }
    if (locale === "dz") {
      const allDz = JSON.stringify(copy);
      assert.doesNotMatch(allDz, moroccanPattern);
      assert.match(allDz, /درك|تاوعك|تاعك|يعطيكم الصحة/);
    }
  }
});

test("ReviewPulse JSON-LD exposes factual SoftwareApplication with zero fake ratings or reviews", () => {
  const jsonLd = buildReviewPulseJsonLd({
    siteUrl: "https://boalem.example.com",
    locale: "fr",
  });
  const serialized = serializeJsonLd(jsonLd);
  const appNode = jsonLd["@graph"].find(
    (node) => node["@type"] === "SoftwareApplication",
  );
  assert.ok(appNode);
  assert.equal(appNode.name, "ReviewPulse");
  assert.equal(appNode.isAccessibleForFree, true);
  assert.equal(appNode.offers.price, "0");
  assert.equal(appNode.offers.priceCurrency, "EUR");
  assert.doesNotMatch(serialized, /aggregateRating|ratingValue|reviewCount|"review"/i);
});

test("/reviewpulse is allowed in robots, included in sitemap, and linked from /services to /services#devis", () => {
  process.env.SITE_URL = "https://boalem.example.com";
  const r = robots();
  assert.ok(r.rules[0].allow.includes("/reviewpulse"));

  const urls = sitemap().map((entry) => entry.url);
  assert.ok(urls.includes("https://boalem.example.com/reviewpulse"));

  const servicesSrc = readFileSync(
    new URL("../app/services/page.js", import.meta.url),
    "utf8",
  );
  assert.match(servicesSrc, /href="\/reviewpulse"/);

  const clientSrc = readFileSync(
    new URL("../app/reviewpulse/reviewpulse-client.js", import.meta.url),
    "utf8",
  );
  assert.match(clientSrc, /\/services\?offer=automation&currency=eur#devis/);
  assert.doesNotMatch(clientSrc, /buy\.stripe\.com|sk_live_|sk_test_/);
});
