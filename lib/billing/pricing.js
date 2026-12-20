import { formatMoney } from "./format.js";

export const PRICE_BOOK_VERSION = "2026-12-13";
export const DEFAULT_CURRENCY = "eur";
export const DEFAULT_COUNTRY = "FR";
export const DEFAULT_LOCALE = "fr-FR";
export const CURRENCY_COOKIE = "dahka_currency";

const CURRENCY_DECIMALS = Object.freeze({
  eur: 2,
  usd: 2,
  gbp: 2,
  chf: 2,
  cad: 2,
  aud: 2,
  nzd: 2,
  aed: 2,
  sar: 2,
  qar: 2,
  kwd: 3,
  bhd: 3,
  omr: 3,
  jod: 3,
  tnd: 3,
  mad: 2,
  dzd: 2,
  egp: 2,
  inr: 2,
  pkr: 2,
  brl: 2,
  mxn: 2,
  zar: 2,
  ngn: 2,
  kes: 2,
  xof: 0,
  try: 2,
  pln: 2,
  sek: 2,
  dkk: 2,
  nok: 2,
  czk: 2,
  huf: 2,
  ron: 2,
});

const CURRENCY_LOCALES = Object.freeze({
  eur: "fr-FR",
  usd: "en-US",
  gbp: "en-GB",
  chf: "de-CH",
  cad: "en-CA",
  aud: "en-AU",
  nzd: "en-NZ",
  aed: "ar-AE",
  sar: "ar-SA",
  qar: "ar-QA",
  kwd: "ar-KW",
  bhd: "ar-BH",
  omr: "ar-OM",
  jod: "ar-JO",
  tnd: "fr-TN",
  mad: "fr-MA",
  dzd: "fr-DZ",
  egp: "ar-EG",
  inr: "en-IN",
  pkr: "en-PK",
  brl: "pt-BR",
  mxn: "es-MX",
  zar: "en-ZA",
  ngn: "en-NG",
  kes: "en-KE",
  xof: "fr-CI",
  try: "tr-TR",
  pln: "pl-PL",
  sek: "sv-SE",
  dkk: "da-DK",
  nok: "nb-NO",
  czk: "cs-CZ",
  huf: "hu-HU",
  ron: "ro-RO",
});

const COUNTRY_CURRENCY = Object.freeze({
  FR: "eur",
  BE: "eur",
  LU: "eur",
  DE: "eur",
  AT: "eur",
  ES: "eur",
  IT: "eur",
  NL: "eur",
  PT: "eur",
  IE: "eur",
  FI: "eur",
  GR: "eur",
  SK: "eur",
  SI: "eur",
  EE: "eur",
  LV: "eur",
  LT: "eur",
  MT: "eur",
  CY: "eur",
  HR: "eur",
  BG: "eur",
  RO: "ron",
  CZ: "czk",
  HU: "huf",
  PL: "pln",
  SE: "sek",
  DK: "dkk",
  NO: "nok",
  GB: "gbp",
  CH: "chf",
  US: "usd",
  CA: "cad",
  AU: "aud",
  NZ: "nzd",
  AE: "aed",
  SA: "sar",
  QA: "qar",
  KW: "kwd",
  BH: "bhd",
  OM: "omr",
  JO: "jod",
  TN: "tnd",
  MA: "mad",
  DZ: "dzd",
  EG: "egp",
  IN: "inr",
  PK: "pkr",
  BR: "brl",
  MX: "mxn",
  ZA: "zar",
  NG: "ngn",
  KE: "kes",
  CI: "xof",
  SN: "xof",
  CM: "xof",
  TR: "try",
});

const COUNTRY_LOCALE = Object.freeze({
  FR: "fr-FR",
  BE: "fr-BE",
  LU: "fr-LU",
  DE: "de-DE",
  AT: "de-AT",
  ES: "es-ES",
  IT: "it-IT",
  NL: "nl-NL",
  PT: "pt-PT",
  IE: "en-IE",
  FI: "fi-FI",
  GR: "el-GR",
  SK: "sk-SK",
  SI: "sl-SI",
  EE: "et-EE",
  LV: "lv-LV",
  LT: "lt-LT",
  MT: "mt-MT",
  CY: "el-CY",
  HR: "hr-HR",
  BG: "bg-BG",
  RO: "ro-RO",
  CZ: "cs-CZ",
  HU: "hu-HU",
  PL: "pl-PL",
  SE: "sv-SE",
  DK: "da-DK",
  NO: "nb-NO",
  GB: "en-GB",
  CH: "de-CH",
  US: "en-US",
  CA: "en-CA",
  AU: "en-AU",
  NZ: "en-NZ",
  AE: "ar-AE",
  SA: "ar-SA",
  QA: "ar-QA",
  KW: "ar-KW",
  BH: "ar-BH",
  OM: "ar-OM",
  JO: "ar-JO",
  TN: "fr-TN",
  MA: "fr-MA",
  DZ: "fr-DZ",
  EG: "ar-EG",
  IN: "en-IN",
  PK: "en-PK",
  BR: "pt-BR",
  MX: "es-MX",
  ZA: "en-ZA",
  NG: "en-NG",
  KE: "en-KE",
  CI: "fr-CI",
  SN: "fr-SN",
  CM: "fr-CM",
  TR: "tr-TR",
});

const COUNTRY_REGION = Object.freeze({
  FR: "eu",
  BE: "eu",
  LU: "eu",
  DE: "eu",
  AT: "eu",
  ES: "eu",
  IT: "eu",
  NL: "eu",
  PT: "eu",
  IE: "eu",
  FI: "eu",
  GR: "eu",
  SK: "eu",
  SI: "eu",
  EE: "eu",
  LV: "eu",
  LT: "eu",
  MT: "eu",
  CY: "eu",
  HR: "eu",
  BG: "eu",
  RO: "eu",
  CZ: "eu",
  HU: "eu",
  PL: "eu",
  SE: "eu",
  DK: "eu",
  GB: "europe-non-eu",
  CH: "europe-non-eu",
  NO: "europe-non-eu",
  US: "north-america",
  CA: "north-america",
  AU: "oceania",
  NZ: "oceania",
  AE: "gulf",
  SA: "gulf",
  QA: "gulf",
  KW: "gulf",
  BH: "gulf",
  OM: "gulf",
  JO: "gulf",
  TN: "north-africa",
  MA: "north-africa",
  DZ: "north-africa",
  EG: "north-africa",
  ZA: "africa",
  NG: "africa",
  KE: "africa",
  CI: "africa",
  SN: "africa",
  CM: "africa",
  IN: "south-asia",
  PK: "south-asia",
  BR: "latam",
  MX: "latam",
  TR: "turkiye",
});

export const PRICE_BOOK = Object.freeze({
  version: PRICE_BOOK_VERSION,
  defaultCurrency: DEFAULT_CURRENCY,
  plans: Object.freeze({
    pro: Object.freeze({
      monthly: Object.freeze({
        eur: 999,
        usd: 1099,
        gbp: 899,
        chf: 999,
        cad: 1499,
        aud: 1699,
        nzd: 1799,
        aed: 3999,
        sar: 3999,
        qar: 3999,
        kwd: 3500,
        bhd: 4500,
        omr: 4500,
        jod: 7999,
        tnd: 29999,
        mad: 9900,
        dzd: 149900,
        egp: 49900,
        inr: 49900,
        pkr: 249900,
        brl: 4990,
        mxn: 19900,
        zar: 14900,
        ngn: 990000,
        kes: 100000,
        xof: 6500,
        try: 14900,
        pln: 3999,
        sek: 10900,
        dkk: 6900,
        nok: 10900,
        czk: 24900,
        huf: 399000,
        ron: 4999,
      }),
      yearly: Object.freeze({
        eur: 9900,
        usd: 10900,
        gbp: 8900,
        chf: 9900,
        cad: 14900,
        aud: 16900,
        nzd: 17900,
        aed: 39900,
        sar: 39900,
        qar: 39900,
        kwd: 35000,
        bhd: 45000,
        omr: 45000,
        jod: 79900,
        tnd: 299990,
        mad: 99000,
        dzd: 1499000,
        egp: 499000,
        inr: 499900,
        pkr: 2499000,
        brl: 49900,
        mxn: 199900,
        zar: 149000,
        ngn: 9900000,
        kes: 1000000,
        xof: 65000,
        try: 149000,
        pln: 39900,
        sek: 109000,
        dkk: 69000,
        nok: 109000,
        czk: 249000,
        huf: 3990000,
        ron: 49990,
      }),
    }),
  }),
});

function headerValue(headers, name) {
  if (!headers) return "";
  if (typeof headers.get === "function") return headers.get(name) || "";
  const key = Object.keys(headers).find(
    (candidate) => candidate.toLowerCase() === name.toLowerCase()
  );
  return key ? String(headers[key] ?? "") : "";
}

export function normalizeCountry(value) {
  const country = String(value || "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(country) ? country : null;
}

export function normalizeCurrency(value) {
  const currency = String(value || "").trim().toLowerCase();
  return Object.hasOwn(CURRENCY_DECIMALS, currency) ? currency : null;
}

export function detectCountry(headers, fallback = DEFAULT_COUNTRY) {
  for (const name of [
    "cf-ipcountry",
    "x-vercel-ip-country",
    "x-country-code",
    "x-geo-country",
  ]) {
    const country = normalizeCountry(headerValue(headers, name));
    if (country && country !== "XX" && country !== "T1") return country;
  }

  const language = headerValue(headers, "accept-language");
  const region = /(?:^|,)\s*[a-zA-Z]{2,3}-([a-zA-Z]{2})\b/
    .exec(language)?.[1]
    ?.toUpperCase();
  if (region && COUNTRY_CURRENCY[region]) return region;
  return fallback;
}

export function detectLocale(
  headers,
  country = DEFAULT_COUNTRY,
  fallback = DEFAULT_LOCALE,
) {
  const language = headerValue(headers, "accept-language")
    .split(",")[0]
    .trim()
    .toLowerCase()
    .split("-")[0];
  const countryLocale = COUNTRY_LOCALE[country];
  if (!language) return fallback;

  if (language === "ar") {
    return countryLocale?.startsWith("ar-") ? countryLocale : "ar";
  }
  if (language === "en") {
    return countryLocale?.startsWith("en-") ? countryLocale : "en";
  }
  if (language === "fr") {
    return countryLocale?.startsWith("fr-") ? countryLocale : "fr-FR";
  }
  return countryLocale || fallback;
}

export function readCurrencyPreference(cookies) {
  if (!cookies) return null;
  let value = null;

  if (typeof cookies === "string") {
    const match = new RegExp(`(?:^|;\\s*)${CURRENCY_COOKIE}=([^;]+)`).exec(
      cookies
    );
    value = match?.[1] || null;
  } else if (typeof cookies.get === "function") {
    const stored = cookies.get(CURRENCY_COOKIE);
    value = typeof stored === "string" ? stored : stored?.value || null;
  } else if (typeof cookies === "object") {
    value = cookies[CURRENCY_COOKIE] || null;
  }

  if (typeof value !== "string") return null;
  try {
    return normalizeCurrency(decodeURIComponent(value));
  } catch {
    return null;
  }
}

export function getPrice(plan, interval, currency) {
  const code = normalizeCurrency(currency);
  if (!code) return null;
  const amount = PRICE_BOOK.plans?.[plan]?.[interval]?.[code];
  return Number.isInteger(amount) && amount > 0 ? amount : null;
}

function configuredId(
  env,
  prefix,
  plan,
  interval,
  currency,
  defaultCurrency
) {
  const fallback = normalizeCurrency(defaultCurrency) || DEFAULT_CURRENCY;
  const code = normalizeCurrency(currency) || fallback;
  const planKey = String(plan).toUpperCase();
  const intervalKey = String(interval).toUpperCase();
  const currencyKey = code.toUpperCase();
  const specific = env?.[
    `${prefix}_${planKey}_${intervalKey}_${currencyKey}`
  ]?.trim();
  if (specific) return specific;

  if (code === fallback) {
    return env?.[`${prefix}_${planKey}_${intervalKey}`]?.trim() || "";
  }
  return "";
}

export function getConfiguredPriceId(
  env,
  plan = "pro",
  interval = "monthly",
  currency = DEFAULT_CURRENCY,
  defaultCurrency = DEFAULT_CURRENCY
) {
  return configuredId(
    env,
    "STRIPE_PRICE",
    plan,
    interval,
    currency,
    defaultCurrency
  );
}

export function getConfiguredProductId(
  env,
  plan = "pro",
  interval = "monthly",
  currency = DEFAULT_CURRENCY,
  defaultCurrency = DEFAULT_CURRENCY
) {
  return configuredId(
    env,
    "POLAR_PRODUCT",
    plan,
    interval,
    currency,
    defaultCurrency
  );
}

// Billing readiness must not depend on the default currency alone. An owner can
// launch in USD while BILLING_CURRENCY stays EUR, and the checkout for a US
// visitor is still valid. Scans every price-book currency for the interval.
export function hasConfiguredPrice(
  env,
  provider = "stripe",
  interval = "monthly",
  plan = "pro"
) {
  const resolve =
    provider === "polar" ? getConfiguredProductId : getConfiguredPriceId;
  const defaultCurrency =
    normalizeCurrency(env?.BILLING_CURRENCY) || DEFAULT_CURRENCY;
  for (const currency of Object.keys(PRICE_BOOK.plans?.[plan]?.monthly || {})) {
    if (resolve(env, plan, interval, currency, defaultCurrency)) return true;
  }
  return Boolean(resolve(env, plan, interval, defaultCurrency, defaultCurrency));
}

// Enumerates every configured provider ID with the currency it must be charged
// in, so a multi-currency launch verifies all of them, not just the default one.
export function listConfiguredPrices(env, provider = "stripe", plan = "pro") {
  const resolve =
    provider === "polar" ? getConfiguredProductId : getConfiguredPriceId;
  const defaultCurrency =
    normalizeCurrency(env?.BILLING_CURRENCY) || DEFAULT_CURRENCY;
  const bookCurrencies = Object.keys(PRICE_BOOK.plans?.[plan]?.monthly || {});
  const seen = new Set();
  const entries = [];
  for (const interval of ["monthly", "yearly"]) {
    for (const currency of [...bookCurrencies, defaultCurrency]) {
      const priceId = resolve(env, plan, interval, currency, defaultCurrency);
      const key = `${interval}:${currency}`;
      if (!priceId || seen.has(key)) continue;
      seen.add(key);
      entries.push({ plan, interval, currency, priceId });
    }
  }
  return entries;
}

export function resolvePricingContext({
  headers,
  cookies,
  env = process.env,
  plan = "pro",
  interval = "monthly",
  requestedCurrency,
  country,
  locale,
  provider = "stripe",
} = {}) {
  const fallbackCountry =
    normalizeCountry(env.BILLING_DEFAULT_COUNTRY) || DEFAULT_COUNTRY;
  const fallbackLocale = env.BILLING_DEFAULT_LOCALE || DEFAULT_LOCALE;
  const resolvedCountry =
    normalizeCountry(country) || detectCountry(headers, fallbackCountry);
  const preferredCurrency =
    normalizeCurrency(requestedCurrency) ||
    readCurrencyPreference(cookies) ||
    COUNTRY_CURRENCY[resolvedCountry] ||
    DEFAULT_CURRENCY;
  const resolvedLocale =
    locale || detectLocale(headers, resolvedCountry, fallbackLocale);
  const defaultCurrency =
    normalizeCurrency(env.BILLING_CURRENCY) || DEFAULT_CURRENCY;

  const resolveId =
    provider === "polar" ? getConfiguredProductId : getConfiguredPriceId;
  const localPriceId = resolveId(
    env,
    plan,
    interval,
    preferredCurrency,
    defaultCurrency
  );
  const defaultPriceId = resolveId(
    env,
    plan,
    interval,
    defaultCurrency,
    defaultCurrency
  );
  const chargeCurrency = localPriceId
    ? preferredCurrency
    : defaultPriceId
      ? defaultCurrency
      : preferredCurrency;
  const priceId = localPriceId || defaultPriceId;
  const amountOverride =
    plan === "pro" && chargeCurrency === defaultCurrency
      ? Number.parseInt(
          env[`BILLING_PRO_${String(interval).toUpperCase()}_AMOUNT`] || "",
          10,
        )
      : NaN;
  const amount =
    Number.isInteger(amountOverride) && amountOverride > 0
      ? amountOverride
      : getPrice(plan, interval, chargeCurrency) || 0;

  return {
    country: resolvedCountry,
    region: COUNTRY_REGION[resolvedCountry] || "other",
    locale: resolvedLocale,
    currency: preferredCurrency,
    chargeCurrency,
    amount,
    formatted: amount ? formatMoney(amount, chargeCurrency, resolvedLocale) : "",
    priceId,
    checkoutAvailable: Boolean(priceId),
    fallback: Boolean(priceId) && chargeCurrency !== preferredCurrency,
    plan,
    interval,
  };
}

export function annualSavingPercent({
  monthlyAmount,
  yearlyAmount,
  monthlyCurrency,
  yearlyCurrency,
} = {}) {
  if (!monthlyCurrency || monthlyCurrency !== yearlyCurrency) return 0;
  if (!(monthlyAmount > 0) || !(yearlyAmount > 0)) return 0;
  const fullYear = monthlyAmount * 12;
  if (yearlyAmount >= fullYear) return 0;
  return Math.round((1 - yearlyAmount / fullYear) * 100);
}

export function listDisplayCurrencies() {
  return Object.keys(CURRENCY_DECIMALS).sort((a, b) => {
    if (a === DEFAULT_CURRENCY) return -1;
    if (b === DEFAULT_CURRENCY) return 1;
    return a.localeCompare(b);
  });
}

export function currencyLocale(currency) {
  return CURRENCY_LOCALES[String(currency).toLowerCase()] || DEFAULT_LOCALE;
}

export function validatePriceBook(book = PRICE_BOOK) {
  const errors = [];
  for (const [plan, intervals] of Object.entries(book.plans || {})) {
    for (const [interval, prices] of Object.entries(intervals)) {
      for (const [currency, amount] of Object.entries(prices)) {
        if (!Object.hasOwn(CURRENCY_DECIMALS, currency)) {
          errors.push(`${plan}.${interval}: unknown currency ${currency}`);
        }
        if (!Number.isInteger(amount) || amount <= 0) {
          errors.push(`${plan}.${interval}.${currency}: invalid amount`);
        }
      }
    }
    const monthly = intervals.monthly || {};
    const yearly = intervals.yearly || {};
    for (const currency of Object.keys(monthly)) {
      if (!Object.hasOwn(yearly, currency)) {
        errors.push(`${plan}: missing yearly price for ${currency}`);
        continue;
      }
      if (yearly[currency] >= monthly[currency] * 12) {
        errors.push(`${plan}.${currency}: yearly price is not discounted`);
      }
    }
    for (const currency of Object.keys(yearly)) {
      if (!Object.hasOwn(monthly, currency)) {
        errors.push(`${plan}: missing monthly price for ${currency}`);
      }
    }
  }

  for (const [country, currency] of Object.entries(COUNTRY_CURRENCY)) {
    if (!Object.hasOwn(CURRENCY_DECIMALS, currency)) {
      errors.push(`${country}: unknown currency ${currency}`);
    }
  }

  return { ok: errors.length === 0, errors };
}
