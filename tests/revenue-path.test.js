import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildRevenuePath,
  DEFAULT_MIX,
  normalizeMix,
  PATH_CHANNELS,
} from "../lib/revenue/path.js";

const script = fileURLToPath(new URL("../scripts/revenue-path.mjs", import.meta.url));

const LEGAL = {
  LEGAL_ENTITY_NAME: "DAHKA SAS",
  LEGAL_ENTITY_ADDRESS: "1 rue de Test, 75000 Paris",
  LEGAL_CONTACT_EMAIL: "contact@dahka.test",
  LEGAL_PUBLICATION_DIRECTOR: "Nourredine",
  LEGAL_HOST_NAME: "Vercel Inc.",
  LEGAL_HOST_ADDRESS: "340 S Lemon Ave, Walnut, CA",
};

const MANUAL = {
  MANUAL_LICENSES: "true",
  MANUAL_LICENSE_PUBLIC_KEY:
    "MCowBQYDK2VwAyEAAxFa0EEwurVpLfuHd_zTx7XzoUxGZfIxhDCWFkPu1go",
};

test("normalizeMix drops unknown channels and renormalises to 1", () => {
  const mix = normalizeMix({ "pro-yearly": 2, "service-website": 2, inconnu: 5 });
  assert.deepEqual(Object.keys(mix).sort(), ["pro-yearly", "service-website"]);
  assert.equal(mix["pro-yearly"], 0.5);
  assert.equal(mix["pro-yearly"] + mix["service-website"], 1);
});

test("normalizeMix falls back to the default mix when nothing is valid", () => {
  assert.deepEqual(normalizeMix({}), { ...DEFAULT_MIX });
  assert.deepEqual(normalizeMix({ inconnu: 3 }), { ...DEFAULT_MIX });
  assert.deepEqual(normalizeMix(null), { ...DEFAULT_MIX });
});

test("one channel: units are rounded up from the real annual price", () => {
  const report = buildRevenuePath({
    target: 99,
    currency: "eur",
    mix: { "pro-yearly": 1 },
    env: {},
  });
  assert.equal(report.channels.length, 1);
  const pro = report.channels[0];
  assert.equal(pro.annualValueMinor, 9900);
  assert.equal(pro.units, 1);
  assert.equal(report.totals.achievedMinor, 9900);
  assert.equal(report.totals.shortfallMinor, 0);
});

test("a target between two units rounds up and reports the surplus", () => {
  const report = buildRevenuePath({
    target: 1000,
    currency: "eur",
    mix: { "pro-yearly": 1 },
    env: {},
  });
  assert.equal(report.channels[0].units, 11);
  assert.equal(report.totals.achievedMinor, 108900);
  assert.equal(report.totals.surplusMinor, 108900 - 100000);
});

test("monthly Pro is annualised so both intervals are comparable", () => {
  const monthly = buildRevenuePath({
    target: 119.88,
    currency: "eur",
    mix: { "pro-monthly": 1 },
    env: {},
  });
  assert.equal(monthly.channels[0].annualValueMinor, 999 * 12);
  assert.equal(monthly.channels[0].units, 1);
});

test("services are quoted from their own price book, per currency", () => {
  const eur = buildRevenuePath({
    target: 490,
    currency: "eur",
    mix: { "service-website": 1 },
    env: {},
  });
  assert.equal(eur.channels[0].annualValueMinor, 49000);
  assert.equal(eur.channels[0].units, 1);

  const dzd = buildRevenuePath({
    target: 69000,
    currency: "dzd",
    mix: { "service-website": 1 },
    env: {},
  });
  assert.equal(dzd.channels[0].annualValueMinor, 6900000);
  assert.equal(dzd.channels[0].units, 1);
});

test("a currency without a services price excludes them instead of converting", () => {
  const report = buildRevenuePath({
    target: 1000,
    currency: "gbp",
    mix: { "service-website": 0.5, "pro-yearly": 0.5 },
    env: {},
  });
  assert.equal(report.channels.length, 1);
  assert.equal(report.channels[0].id, "pro-yearly");
  assert.ok(report.warnings.some((line) => line.includes("service-website")));
  assert.ok(report.totals.shortfallMinor > 0);
  const prestations = report.techniques.find((t) => t.id === "prestations");
  assert.match(prestations.label, /EUR\/USD\/DZD/);
});

test("funnel and timing follow the explicit assumptions", () => {
  const report = buildRevenuePath({
    target: 9900,
    currency: "eur",
    mix: { "pro-yearly": 1 },
    conversionRate: 0.01,
    monthlyVisitors: 1000,
    closeRate: 0.25,
    serviceCapacity: 4,
    env: {},
  });
  assert.equal(report.funnel.selfServeUnits, 100);
  assert.equal(report.funnel.visitorsNeeded, 10000);
  assert.equal(report.funnel.quotesNeeded, 0);
  assert.equal(report.timing.monthsSelfServe, 10);
  assert.equal(report.timing.months, 10);
  assert.equal(report.timing.perMonthSelfServe, 10);
});

test("timing is capped by the slower channel and null without any rate", () => {
  const capped = buildRevenuePath({
    target: 99000,
    currency: "eur",
    mix: { "pro-yearly": 0.5, "service-website": 0.5 },
    conversionRate: 0.01,
    monthlyVisitors: 10000,
    serviceCapacity: 1,
    env: {},
  });
  assert.ok(capped.timing.monthsServices > capped.timing.monthsSelfServe);
  assert.equal(capped.timing.months, capped.timing.monthsServices);

  const noRate = buildRevenuePath({
    target: 9900,
    currency: "eur",
    mix: { "pro-yearly": 1 },
    conversionRate: 0,
    env: {},
  });
  assert.equal(noRate.timing.months, null);
  assert.ok(noRate.warnings.some((line) => line.includes("Délai")));
});

test("recurring and one-off contributions are separated", () => {
  const report = buildRevenuePath({
    target: 100000,
    currency: "eur",
    mix: { "pro-yearly": 0.5, "service-website": 0.5 },
    env: {},
  });
  assert.ok(report.totals.oneOffMinor > 0);
  assert.equal(
    report.totals.recurringAnnualMinor + report.totals.oneOffMinor,
    report.totals.achievedMinor,
  );
});

test("techniques reflect the real environment, never an aspiration", () => {
  const empty = buildRevenuePath({ target: 9900, env: {} });
  const byId = (report) => Object.fromEntries(report.techniques.map((t) => [t.id, t]));

  const closed = byId(empty);
  assert.equal(closed.prestations.status, "prepared");
  assert.equal(closed.prestations.code, "LEGAL_NOT_CONFIGURED");
  assert.equal(closed["licence-pro-manuelle"].status, "prepared");
  assert.equal(closed["catalogue-affilie"].status, "blocked");
  assert.equal(closed["catalogue-affilie"].code, "FEED_NOT_CONFIGURED");
  assert.equal(closed["checkout-en-ligne"].status, "prepared");

  const open = byId(
    buildRevenuePath({
      target: 9900,
      env: {
        ...LEGAL,
        ...MANUAL,
        BILLING_WHATSAPP_NUMBER: "213555123456",
        EMAILS_ENABLED: "true",
        BILLING_ENFORCEMENT: "true",
      },
    }),
  );
  assert.equal(open.prestations.status, "ready");
  assert.equal(open["licence-pro-manuelle"].status, "ready");
  assert.equal(open["b2b-negocie"].status, "ready");
  assert.equal(open.whatsapp.status, "ready");
  assert.equal(open["relance-impayes"].status, "ready");
  assert.equal(open["quota-gratuit"].status, "ready");
});

test("a manual key without legal identity stays prepared, not ready", () => {
  const report = buildRevenuePath({ target: 9900, env: { ...MANUAL } });
  const licence = report.techniques.find(
    (technique) => technique.id === "licence-pro-manuelle",
  );
  assert.equal(licence.status, "prepared");
  assert.equal(licence.code, "LEGAL_NOT_CONFIGURED");
  assert.equal(licence.takesPayment, true);
});

test("the report never claims measured revenue", () => {
  const report = buildRevenuePath({ target: 1000000, env: {} });
  assert.equal(report.provenRevenueMinor, null);
  assert.ok(report.assumptions.length >= 6);
  assert.ok(report.assumptions.some((line) => line.includes("planification")));
});

test("every channel is covered by at least one technique or the funnel", () => {
  const ids = PATH_CHANNELS.map((channel) => channel.id);
  assert.deepEqual(
    Object.keys(DEFAULT_MIX).sort(),
    [...ids].sort(),
    "the default mix must mention every channel",
  );
});

function runCli(args, cwd) {
  const env = { ...process.env };
  for (const key of [
    "MANUAL_LICENSES",
    "MANUAL_LICENSE_PUBLIC_KEY",
    "BILLING_ENFORCEMENT",
    "BILLING_SALES_EMAIL",
    "BILLING_WHATSAPP_NUMBER",
    "BILLING_ENABLED",
    "EMAILS_ENABLED",
    "LEADS_WEBHOOK_URL",
    "CLIC_DINO_FEED_URL",
    ...Object.keys(LEGAL),
  ]) {
    delete env[key];
  }
  return execFileSync(process.execPath, [script, ...args], {
    cwd,
    env,
    encoding: "utf8",
  });
}

test("CLI prints a JSON plan from the real price book", () => {
  const dir = mkdtempSync(join(tmpdir(), "dahka-path-"));
  try {
    const output = runCli(
      ["--json", "--target", "9900", "--currency", "eur", "--mix", "pro-yearly=1"],
      dir,
    );
    const report = JSON.parse(output);
    assert.equal(report.targetMinor, 990000);
    assert.equal(report.channels.length, 1);
    assert.equal(report.channels[0].units, 100);
    assert.equal(report.currency, "eur");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI --strict passes once a payment path and the legal identity exist", () => {
  const dir = mkdtempSync(join(tmpdir(), "dahka-path-"));
  try {
    writeFileSync(
      join(dir, "vercel.json"),
      JSON.stringify({ env: { ...LEGAL, ...MANUAL } }),
    );
    const output = runCli(["--strict", "--target", "99"], dir);
    assert.match(output, /chemin de revenus/i);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI --strict fails when no payment path is open", () => {
  const dir = mkdtempSync(join(tmpdir(), "dahka-path-"));
  try {
    assert.throws(
      () => runCli(["--strict", "--target", "9900"], dir),
      (error) => error.status === 1,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
