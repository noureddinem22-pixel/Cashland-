#!/usr/bin/env node
import { pathToFileURL } from "node:url";
import { DEFAULT_CURRENCY, getPrice, normalizeCurrency } from "../lib/billing/pricing.js";
import { encodeParams } from "../lib/billing/stripe.js";

const API = "https://api.stripe.com";
const PRODUCT_NAME = "DAHKA Pro";
const INTERVALS = ["monthly", "yearly"];

export function priceEnvName(interval, currency, defaultCurrency = DEFAULT_CURRENCY) {
  const base = `STRIPE_PRICE_PRO_${interval.toUpperCase()}`;
  const code = normalizeCurrency(currency) || DEFAULT_CURRENCY;
  const fallback = normalizeCurrency(defaultCurrency) || DEFAULT_CURRENCY;
  return code === fallback ? base : `${base}_${code.toUpperCase()}`;
}

export function findMatchingPrice(prices, { interval, currency, amount } = {}) {
  return (
    prices.find(
      (price) =>
        price?.active === true &&
        price?.type === "recurring" &&
        price?.currency === currency &&
        price?.unit_amount === amount &&
        price?.recurring?.interval === interval,
    ) || null
  );
}

export function buildPriceParams({ productId, interval, currency, amount }) {
  return {
    product: productId,
    currency,
    unit_amount: amount,
    nickname: `DAHKA Pro ${interval}`,
    recurring: { interval },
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

async function findProduct(secretKey) {
  const data = await stripeRequest({
    path: "/v1/products?active=true&limit=100",
    secretKey,
  });
  return (data.data || []).find((product) => product?.name === PRODUCT_NAME) || null;
}

async function listPrices({ secretKey, productId }) {
  const data = await stripeRequest({
    path: `/v1/prices?product=${encodeURIComponent(productId)}&active=true&type=recurring&limit=100`,
    secretKey,
  });
  return data.data || [];
}

function parseCurrency(args, env) {
  const arg = args.find((item) => item.startsWith("--currency="));
  const raw = arg ? arg.slice("--currency=".length) : env.BILLING_CURRENCY;
  const currency = normalizeCurrency(raw || DEFAULT_CURRENCY);
  if (!currency) throw new Error(`Unsupported currency: ${raw}`);
  return currency;
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const apply = args.has("--apply");
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim() || "";
  if (!secretKey) throw new Error("STRIPE_SECRET_KEY is required");
  if (secretKey.startsWith("sk_test_")) {
    console.warn("Stripe test key detected: no real payment will be collected.");
  }

  const currency = parseCurrency([...args], process.env);
  const defaultCurrency =
    normalizeCurrency(process.env.BILLING_CURRENCY || DEFAULT_CURRENCY) ||
    DEFAULT_CURRENCY;
  const amounts = Object.fromEntries(
    INTERVALS.map((interval) => [interval, getPrice("pro", interval, currency)]),
  );
  for (const interval of INTERVALS) {
    if (!amounts[interval]) {
      throw new Error(`No ${currency.toUpperCase()} price for ${interval}`);
    }
  }

  console.log(
    apply
      ? `Stripe setup: apply (${currency.toUpperCase()})`
      : `Stripe setup: dry run (${currency.toUpperCase()}, pass --apply to create)`,
  );

  let product = await findProduct(secretKey);
  if (!product) {
    if (!apply) {
      console.log(`Would create product "${PRODUCT_NAME}".`);
      product = { id: "prod_DRY_RUN" };
    } else {
      product = await stripeRequest({
        path: "/v1/products",
        method: "POST",
        params: { name: PRODUCT_NAME, description: "DAHKA Pro subscription" },
        secretKey,
      });
      console.log(`Created product ${product.id}.`);
    }
  } else {
    console.log(`Using product ${product.id}.`);
  }

  const existing =
    product.id === "prod_DRY_RUN"
      ? []
      : await listPrices({ secretKey, productId: product.id });
  const output = {};
  for (const interval of INTERVALS) {
    const envName = priceEnvName(interval, currency, defaultCurrency);
    if (process.env[envName]?.trim()) {
      output[envName] = process.env[envName].trim();
      console.log(`${envName} is already set; keeping it.`);
      continue;
    }

    const amount = amounts[interval];
    const match = findMatchingPrice(existing, {
      interval,
      currency,
      amount,
    });
    if (match) {
      output[envName] = match.id;
      console.log(`Reusing ${interval} price ${match.id}.`);
      continue;
    }

    if (!apply) {
      output[envName] = `price_DRY_RUN_${interval.toUpperCase()}`;
      console.log(`Would create ${interval} price: ${amount} ${currency.toUpperCase()}.`);
      continue;
    }

    const price = await stripeRequest({
      path: "/v1/prices",
      method: "POST",
      params: buildPriceParams({
        productId: product.id,
        interval,
        currency,
        amount,
      }),
      secretKey,
    });
    output[envName] = price.id;
    console.log(`Created ${interval} price ${price.id}.`);
  }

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
