#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import {
  DEFAULT_CURRENCY,
  PRICE_BOOK,
  getPrice,
  normalizeCurrency,
} from "../lib/billing/pricing.js";
import { encodeParams } from "../lib/billing/stripe.js";
import {
  expectedStripeInterval,
  normalizeTaxBehavior,
} from "../lib/billing/stripe-price-check.js";

const API = "https://api.stripe.com";
const PRODUCT_NAME = "DAHKA Pro";
const INTERVALS = ["monthly", "yearly"];

export function priceEnvName(interval, currency, defaultCurrency = DEFAULT_CURRENCY) {
  const base = `STRIPE_PRICE_PRO_${interval.toUpperCase()}`;
  const code = normalizeCurrency(currency) || DEFAULT_CURRENCY;
  const fallback = normalizeCurrency(defaultCurrency) || DEFAULT_CURRENCY;
  return code === fallback ? base : `${base}_${code.toUpperCase()}`;
}

export function findMatchingPrice(
  prices,
  { interval, currency, amount, taxBehavior } = {},
) {
  const expectedTax = normalizeTaxBehavior(taxBehavior);
  return (
    prices.find(
      (price) =>
        price?.active === true &&
        price?.type === "recurring" &&
        price?.currency === currency &&
        price?.unit_amount === amount &&
        price?.recurring?.interval === interval &&
        (!expectedTax || (price?.tax_behavior || "unspecified") === expectedTax),
    ) || null
  );
}

export function buildPriceParams({ productId, interval, currency, amount, taxBehavior }) {
  const tax = normalizeTaxBehavior(taxBehavior);
  return {
    product: productId,
    currency,
    unit_amount: amount,
    nickname: `DAHKA Pro ${interval}`,
    recurring: { interval },
    ...(tax ? { tax_behavior: tax } : {}),
  };
}

async function stripeRequest({ path, method = "GET", params, secretKey }) {
  const headers = { authorization: `Bearer ${secretKey}` };
  if (params) headers["content-type"] = "application/x-www-form-urlencoded";
  const response = await fetch(`${API}${path}`, {
    method,
    headers,
    body: params ? encodeParams(params).toString() : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data?.error?.message || `Stripe request failed (${response.status})`);
  }
  return data;
}

async function findProduct(request, secretKey) {
  const data = await request({
    path: "/v1/products?active=true&limit=100",
    secretKey,
  });
  return (data.data || []).find((product) => product?.name === PRODUCT_NAME) || null;
}

async function listPrices({ request, secretKey, productId }) {
  const data = await request({
    path: `/v1/prices?product=${encodeURIComponent(productId)}&active=true&type=recurring&limit=100`,
    secretKey,
  });
  return data.data || [];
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
      monthlyEnv: priceEnvName("monthly", currency, defaultCurrency),
      yearlyEnv: priceEnvName("yearly", currency, defaultCurrency),
    };
  });
}

export async function runStripeSetup({
  secretKey,
  apply = false,
  currencies,
  defaultCurrency = DEFAULT_CURRENCY,
  taxBehavior: rawTaxBehavior = "",
  env = process.env,
  request = stripeRequest,
  log = console.log,
} = {}) {
  if (!secretKey) throw new Error("STRIPE_SECRET_KEY is required");
  const taxBehavior = normalizeTaxBehavior(rawTaxBehavior);
  const plan = planPrices(currencies, defaultCurrency);
  const label = currencies.map((currency) => currency.toUpperCase()).join(", ");

  log(
    apply
      ? `Stripe setup: apply (${label})`
      : `Stripe setup: dry run (${label}, pass --apply to create)`,
  );
  if (taxBehavior) log(`Tax behavior: ${taxBehavior}`);

  let product = await findProduct(request, secretKey);
  if (!product) {
    if (!apply) {
      log(`Would create product "${PRODUCT_NAME}".`);
      product = { id: "prod_DRY_RUN" };
    } else {
      product = await request({
        path: "/v1/products",
        method: "POST",
        params: { name: PRODUCT_NAME, description: "DAHKA Pro subscription" },
        secretKey,
      });
      log(`Created product ${product.id}.`);
    }
  } else {
    log(`Using product ${product.id}.`);
  }

  const existing =
    product.id === "prod_DRY_RUN"
      ? []
      : await listPrices({ request, secretKey, productId: product.id });
  const output = {};
  for (const entry of plan) {
    for (const interval of INTERVALS) {
      const envName = interval === "monthly" ? entry.monthlyEnv : entry.yearlyEnv;
      const amount = entry[interval];
      const cur = entry.currency.toUpperCase();
      // Stripe's recurring.interval is month|year, never monthly|yearly. Sending
      // the price-book label made Stripe reject the price and never matched an
      // existing one, so a rerun tried to create a duplicate every time.
      const stripeInterval = expectedStripeInterval(interval);
      if (env?.[envName]?.trim()) {
        output[envName] = env[envName].trim();
        log(`${envName} is already set; keeping it.`);
        continue;
      }

      const match = findMatchingPrice(existing, {
        interval: stripeInterval,
        currency: entry.currency,
        amount,
        taxBehavior,
      });
      if (match) {
        output[envName] = match.id;
        log(`Reusing ${cur} ${interval} price ${match.id}.`);
        continue;
      }

      if (!apply) {
        output[envName] = `price_DRY_RUN_${cur}_${interval.toUpperCase()}`;
        log(`Would create ${cur} ${interval} price: ${amount}.`);
        continue;
      }

      const price = await request({
        path: "/v1/prices",
        method: "POST",
        params: buildPriceParams({
          productId: product.id,
          interval: stripeInterval,
          currency: entry.currency,
          amount,
          taxBehavior,
        }),
        secretKey,
      });
      output[envName] = price.id;
      log(`Created ${cur} ${interval} price ${price.id}.`);
    }
  }
  return output;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply");
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim() || "";
  if (!secretKey) throw new Error("STRIPE_SECRET_KEY is required");
  if (secretKey.startsWith("sk_test_")) {
    console.warn("Stripe test key detected: no real payment will be collected.");
  }

  const all = args.has("--all");
  const rawCurrencies = [...args]
    .find((item) => item.startsWith("--currencies="))
    ?.slice("--currencies=".length);
  const singleCurrency = [...args]
    .find((item) => item.startsWith("--currency="))
    ?.slice("--currency=".length);
  const currencies = resolveCurrencies({
    raw: rawCurrencies || singleCurrency,
    all,
    env: process.env,
  });
  const defaultCurrency =
    normalizeCurrency(process.env.BILLING_CURRENCY || DEFAULT_CURRENCY) ||
    DEFAULT_CURRENCY;

  const output = await runStripeSetup({
    secretKey,
    apply,
    currencies,
    defaultCurrency,
    taxBehavior: process.env.STRIPE_TAX_BEHAVIOR,
  });

  console.log("");
  for (const [name, value] of Object.entries(output)) {
    console.log(`${name}=${value}`);
  }
  console.log("");
  console.log("Add these values in Vercel, then run:");
  console.log("  npm run billing:preflight -- --check-provider");
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (invokedDirectly) {
  main().catch((error) => {
    console.error(`Stripe setup failed: ${error.message}`);
    process.exit(1);
  });
}
