#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import {
  DEFAULT_CURRENCY,
  PRICE_BOOK,
  PRICE_BOOK_VERSION,
  getPrice,
  normalizeCurrency,
} from "../lib/billing/pricing.js";
import { polarRequest } from "../lib/billing/polar.js";

const INTERVALS = ["monthly", "yearly"];
const INTERVAL_TO_POLAR = Object.freeze({ monthly: "month", yearly: "year" });
const PRODUCT_PREFIX = "DAHKA Pro";

export function polarEnvName(interval, currency, defaultCurrency = DEFAULT_CURRENCY) {
  const base = `POLAR_PRODUCT_PRO_${interval.toUpperCase()}`;
  const code = normalizeCurrency(currency) || DEFAULT_CURRENCY;
  const fallback = normalizeCurrency(defaultCurrency) || DEFAULT_CURRENCY;
  return code === fallback ? base : `${base}_${code.toUpperCase()}`;
}

export function resolveCurrencies({ raw, all = false, env = process.env } = {}) {
  const source = all
    ? Object.keys(PRICE_BOOK.plans.pro.monthly)
    : String(raw ?? env.BILLING_CURRENCY ?? DEFAULT_CURRENCY)
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
  const out = [];
  for (const item of source) {
    const code = normalizeCurrency(item);
    if (!code) throw new Error(`Unsupported currency: ${item}`);
    if (!out.includes(code)) out.push(code);
  }
  if (out.length === 0) throw new Error("No currencies selected");
  return out;
}

export function planPrices(currencies, defaultCurrency = DEFAULT_CURRENCY) {
  return currencies.map((currency) => {
    const monthly = getPrice("pro", "monthly", currency);
    const yearly = getPrice("pro", "yearly", currency);
    if (!monthly) throw new Error(`No ${currency.toUpperCase()} price for monthly`);
    if (!yearly) throw new Error(`No ${currency.toUpperCase()} price for yearly`);
    return {
      currency,
      monthly,
      yearly,
      monthlyEnv: polarEnvName("monthly", currency, defaultCurrency),
      yearlyEnv: polarEnvName("yearly", currency, defaultCurrency),
    };
  });
}

export function productName(interval, currency) {
  return `${PRODUCT_PREFIX} ${currency.toUpperCase()} ${interval}`;
}

export function buildProductPayload({ interval, currency, amount }) {
  return {
    name: productName(interval, currency),
    description: `DAHKA Pro subscription (${currency.toUpperCase()}, ${interval})`,
    visibility: "public",
    recurring_interval: INTERVAL_TO_POLAR[interval],
    recurring_interval_count: 1,
    prices: [
      {
        amount_type: "fixed",
        price_amount: amount,
        price_currency: currency,
      },
    ],
    metadata: {
      dahka_plan: "pro",
      dahka_interval: interval,
      dahka_currency: currency,
      dahka_price_book: PRICE_BOOK_VERSION,
    },
  };
}

// Offline plan: every product the rollout would create, with the amount in the
// currency's own minor unit, so the owner can review 68 price points before
// holding a Polar token (XOF has no subunit, KWD has three).
export function planPolarProducts(currencies, defaultCurrency = DEFAULT_CURRENCY) {
  const entries = planPrices(currencies, defaultCurrency);
  const plan = [];
  for (const entry of entries) {
    for (const interval of INTERVALS) {
      const amount = entry[interval];
      plan.push({
        envName: interval === "monthly" ? entry.monthlyEnv : entry.yearlyEnv,
        interval,
        currency: entry.currency,
        amount,
        payload: buildProductPayload({ interval, currency: entry.currency, amount }),
      });
    }
  }
  return plan;
}

function metadataMatches(product, { interval, currency }) {
  const metadata = product?.metadata;
  return (
    metadata?.dahka_plan === "pro" &&
    metadata?.dahka_interval === interval &&
    metadata?.dahka_currency === currency
  );
}

export function findMatchingProduct(products, { interval, currency, amount } = {}) {
  const candidates = (products || []).filter(
    (product) => product && product.is_archived !== true,
  );
  const match =
    candidates.find((product) => metadataMatches(product, { interval, currency })) ||
    candidates.find((product) => product.name === productName(interval, currency));
  if (!match) return null;

  const price = (match.prices || []).find(
    (entry) =>
      String(entry?.price_currency || "").toLowerCase() === currency &&
      Number(entry?.price_amount) === amount,
  );
  return { product: match, priceMatches: Boolean(price) };
}

function listProducts(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  return Array.isArray(data?.data) ? data.data : [];
}

export async function runPolarSetup({
  token,
  apiBase,
  apply = false,
  currencies,
  defaultCurrency = DEFAULT_CURRENCY,
  env = process.env,
  request = polarRequest,
  log = console.log,
  failed = [],
} = {}) {
  if (!token) throw new Error("POLAR_ACCESS_TOKEN is required");
  const entries = planPrices(currencies ?? resolveCurrencies({ env }), defaultCurrency);
  const listed = await request({ path: "/v1/products/?limit=100", token, apiBase });
  const existing = listProducts(listed);
  const output = {};

  for (const entry of entries) {
    for (const interval of INTERVALS) {
      const envName = interval === "monthly" ? entry.monthlyEnv : entry.yearlyEnv;
      const amount = entry[interval];
      const currency = entry.currency.toUpperCase();

      if (env?.[envName]?.trim()) {
        output[envName] = env[envName].trim();
        log(`${envName} is already set; keeping it.`);
        continue;
      }

      const found = findMatchingProduct(existing, {
        interval,
        currency: entry.currency,
        amount,
      });
      if (found) {
        output[envName] = found.product.id;
        if (found.priceMatches) {
          log(`Reusing ${currency} ${interval} product ${found.product.id}.`);
        } else {
          log(
            `Reusing ${currency} ${interval} product ${found.product.id} but its price does not match the price book.`,
          );
        }
        continue;
      }

      if (!apply) {
        output[envName] = `prod_DRY_RUN_${currency}_${interval.toUpperCase()}`;
        log(`Would create ${currency} ${interval} product: ${amount}.`);
        continue;
      }

      try {
        const product = await request({
          path: "/v1/products/",
          method: "POST",
          token,
          apiBase,
          body: buildProductPayload({
            interval,
            currency: entry.currency,
            amount,
          }),
        });
        existing.push(product);
        output[envName] = product.id;
        log(`Created ${currency} ${interval} product ${product.id}.`);
      } catch (error) {
        // One unsupported currency must not throw away the currencies that did
        // get created: record it, keep going, and report it at the end.
        const reason = error instanceof Error ? error.message : String(error);
        failed.push({ envName, currency: entry.currency, interval, reason });
        log(`Failed ${currency} ${interval}: ${reason}`);
      }
    }
  }

  return output;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply");
  const planOnly =
    args.has("--plan") || (!apply && !process.env.POLAR_ACCESS_TOKEN?.trim());
  const token = process.env.POLAR_ACCESS_TOKEN?.trim() || "";
  if (apply && !token) throw new Error("POLAR_ACCESS_TOKEN is required");

  const rawCurrencies = [...args]
    .find((item) => item.startsWith("--currencies="))
    ?.slice("--currencies=".length);
  const singleCurrency = [...args]
    .find((item) => item.startsWith("--currency="))
    ?.slice("--currency=".length);
  const currencies = resolveCurrencies({
    raw: rawCurrencies || singleCurrency,
    all: args.has("--all"),
    env: process.env,
  });
  const defaultCurrency =
    normalizeCurrency(process.env.BILLING_CURRENCY || DEFAULT_CURRENCY) ||
    DEFAULT_CURRENCY;
  const label = currencies.map((currency) => currency.toUpperCase()).join(", ");

  if (planOnly) {
    console.log(`Polar setup: offline plan (${label}, no token used)`);
    for (const item of planPolarProducts(currencies, defaultCurrency)) {
      console.log(
        `${item.envName} amount=${item.amount} currency=${item.currency.toUpperCase()} interval=${item.interval}`,
      );
    }
    console.log("");
    console.log(
      "Add POLAR_ACCESS_TOKEN then rerun with --apply to create these products.",
    );
    return;
  }

  console.log(
    apply
      ? `Polar setup: apply (${label})`
      : `Polar setup: dry run (${label}, pass --apply to create)`,
  );
  console.log(`API base: ${process.env.POLAR_API_BASE || "https://api.polar.sh"}`);

  const failed = [];
  const output = await runPolarSetup({
    token,
    apiBase: process.env.POLAR_API_BASE,
    apply,
    currencies,
    defaultCurrency,
    env: process.env,
    failed,
  });

  console.log("");
  for (const [name, value] of Object.entries(output)) {
    console.log(`${name}=${value}`);
  }
  if (failed.length) {
    console.log("");
    console.log(
      `FAILED (${failed.length}) — these currencies were not created; fix the cause and retry just them:`,
    );
    for (const item of failed) {
      console.log(
        `  ${item.envName} (${item.currency.toUpperCase()} ${item.interval}): ${item.reason}`,
      );
    }
  }
  console.log("");
  console.log("Add these values in Vercel, then run:");
  console.log("  npm run billing:preflight -- --check-provider");
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((error) => {
    console.error(`Polar setup failed: ${error.message}`);
    process.exit(1);
  });
}
