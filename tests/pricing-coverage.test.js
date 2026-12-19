import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { coverageReport } from "../lib/billing/coverage.js";

const script = fileURLToPath(new URL("../scripts/pricing-coverage.mjs", import.meta.url));

function runCli(cwd) {
  const env = { ...process.env };
  delete env.MANUAL_LICENSES;
  delete env.BILLING_CURRENCY;
  return execFileSync(process.execPath, [script, "--currencies", "eur"], {
    cwd,
    env,
    encoding: "utf8",
  });
}

test("no config: nothing sellable, suggests default un-suffixed keys", () => {
  const r = coverageReport({ env: {}, currencies: ["eur", "usd"] });
  assert.equal(r.summary.sellable, 0);
  assert.equal(r.summary.missing, 2);
  assert.equal(r.summary.coveragePct, 0);
  const eur = r.rows.find((x) => x.currency === "eur");
  assert.equal(eur.sellable, false);
  assert.deepEqual(eur.missingKeys, [
    "STRIPE_PRICE_PRO_MONTHLY",
    "STRIPE_PRICE_PRO_YEARLY",
  ]);
  const usd = r.rows.find((x) => x.currency === "usd");
  assert.deepEqual(usd.missingKeys, [
    "STRIPE_PRICE_PRO_MONTHLY_USD",
    "STRIPE_PRICE_PRO_YEARLY_USD",
  ]);
});

test("default currency sellable from un-suffixed key, yearly still missing", () => {
  const r = coverageReport({
    env: { STRIPE_PRICE_PRO_MONTHLY: "price_x" },
    currencies: ["eur"],
  });
  const eur = r.rows[0];
  assert.equal(eur.sellableMonthly, true);
  assert.equal(eur.sellableYearly, false);
  assert.equal(eur.sellable, true);
  assert.deepEqual(eur.missingKeys, ["STRIPE_PRICE_PRO_YEARLY"]);
});

test("non-default currency needs its suffixed key", () => {
  const r = coverageReport({
    env: { STRIPE_PRICE_PRO_YEARLY_USD: "price_usd_y" },
    currencies: ["usd", "gbp"],
  });
  const usd = r.rows.find((x) => x.currency === "usd");
  assert.equal(usd.sellable, true);
  assert.deepEqual(usd.missingKeys, ["STRIPE_PRICE_PRO_MONTHLY_USD"]);
  const gbp = r.rows.find((x) => x.currency === "gbp");
  assert.equal(gbp.sellable, false);
  assert.equal(r.summary.sellable, 1);
  assert.equal(r.summary.coveragePct, 50);
});

test("polar uses POLAR_PRODUCT prefix and its own default key", () => {
  const r = coverageReport({
    env: { POLAR_PRODUCT_PRO_MONTHLY: "prod_1" },
    provider: "polar",
    currencies: ["eur"],
  });
  assert.equal(r.provider, "polar");
  assert.equal(r.rows[0].sellable, true);
  assert.deepEqual(r.rows[0].missingKeys, ["POLAR_PRODUCT_PRO_YEARLY"]);
});

test("BILLING_CURRENCY moves the default and its un-suffixed key", () => {
  const r = coverageReport({
    env: { BILLING_CURRENCY: "usd", STRIPE_PRICE_PRO_MONTHLY: "price_usd" },
    currencies: ["usd", "eur"],
  });
  assert.equal(r.defaultCurrency, "usd");
  const usd = r.rows.find((x) => x.currency === "usd");
  assert.equal(usd.sellable, true);
  const eur = r.rows.find((x) => x.currency === "eur");
  assert.equal(eur.sellable, false);
  assert.deepEqual(eur.missingKeys, [
    "STRIPE_PRICE_PRO_MONTHLY_EUR",
    "STRIPE_PRICE_PRO_YEARLY_EUR",
  ]);
});

test("manual keys are sellable in every price-book currency", () => {
  const off = coverageReport({ env: {}, currencies: ["eur", "usd"] });
  assert.equal(off.summary.manualEnabled, false);
  assert.equal(off.summary.manualSellable, 2);
  assert.equal(off.rows.find((x) => x.currency === "usd").manualSellable, true);

  const on = coverageReport({
    env: { MANUAL_LICENSES: "true" },
    currencies: ["eur", "usd"],
  });
  assert.equal(on.summary.manualEnabled, true);
  assert.equal(on.summary.sellable, 0);
  assert.equal(on.summary.manualSellable, 2);
});

test("CLI reports manual keys enabled when vercel.json carries MANUAL_LICENSES", () => {
  const dir = mkdtempSync(join(tmpdir(), "pricing-coverage-"));
  try {
    writeFileSync(
      join(dir, "vercel.json"),
      JSON.stringify({ env: { MANUAL_LICENSES: "true" } }),
    );
    const output = runCli(dir);
    assert.match(output, /Config: process\.env \+ vercel\.json \(1 variable\)/);
    assert.match(
      output,
      /Manual key: 1\/1 currencies at the price-book amount, enabled\./,
    );
    assert.doesNotMatch(output, /disabled \(set MANUAL_LICENSES=true\)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI stays disabled when no vercel.json config is present", () => {
  const dir = mkdtempSync(join(tmpdir(), "pricing-coverage-"));
  try {
    const output = runCli(dir);
    assert.doesNotMatch(output, /Config: process\.env \+/);
    assert.match(output, /disabled \(set MANUAL_LICENSES=true\)/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
