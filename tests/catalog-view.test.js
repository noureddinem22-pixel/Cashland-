import test from "node:test";
import assert from "node:assert/strict";
import {
  catalogOutboundUrl,
  catalogPriceLabel,
} from "../lib/catalog/view.js";

test("catalog prices are formatted in the active locale", () => {
  const fr = catalogPriceLabel(12.5, "EUR", "fr");
  const en = catalogPriceLabel(12.5, "EUR", "en");
  assert.match(fr, /12,50/);
  assert.match(fr, /€/);
  assert.match(en, /12\.50/);
  assert.match(en, /€/);
});

test("catalog prices fall back to a plain amount for invalid currencies", () => {
  assert.equal(catalogPriceLabel(9, "NOT_A_CURRENCY", "fr"), "");
  assert.equal(catalogPriceLabel(9, "eur", "fr").includes("€"), true);
  assert.equal(catalogPriceLabel(null, "EUR", "fr"), "");
  assert.equal(catalogPriceLabel("", "EUR", "fr"), "");
});

test("catalog outbound links require an affiliate URL", () => {
  assert.equal(
    catalogOutboundUrl({ affiliateUrl: "https://shop.test/p/1?utm_source=dahka" }),
    "https://shop.test/p/1?utm_source=dahka",
  );
  assert.equal(catalogOutboundUrl({ affiliateUrl: null }), null);
  assert.equal(catalogOutboundUrl({ affiliateUrl: "http://shop.test/p/1" }), null);
  assert.equal(catalogOutboundUrl({}), null);
});
