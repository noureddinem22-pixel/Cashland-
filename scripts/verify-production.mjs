#!/usr/bin/env node
import { identifyReplyLanguage } from "../lib/ai/eval/reply-language.js";
import {
  INTL_VERIFY_CURRENCIES,
  checkIntlPricing,
} from "../lib/billing/intl-pricing-verify.js";
import { checkControlTower } from "../lib/control-tower/verify.js";

const args = process.argv.slice(2);

function argument(name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : fallback;
}

const baseUrl = argument(
  "--base-url",
  process.env.SMOKE_BASE_URL || "https://dahka-chatbot-repaired.vercel.app",
).replace(/\/$/, "");
const expectedCommit = argument("--expect-commit", process.env.EXPECT_COMMIT || "");
const timeoutMs = Number(argument("--timeout", "30000"));
// A green run must never mean "the prices are right and the product is dead".
// The round-trip is the only check that proves the engine answers, so it is on
// by default; --no-chat exists for a deliberately partial audit.
const withChat = !args.includes("--no-chat");
const allowStale = args.includes("--allow-stale");

const results = [];
const warnings = [];

function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${detail}`);
}

// A warning reports a degraded but deployable state: it never fails a release.
function warn(name, detail) {
  warnings.push({ name, detail });
  console.log(`WARN  ${name}: ${detail}`);
}

async function request(pathname, options = {}) {
  const response = await fetch(`${baseUrl}${pathname}`, {
    ...options,
    signal: AbortSignal.timeout(timeoutMs),
  });
  const text = await response.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = null;
  }
  return { status: response.status, headers: response.headers, text, data };
}

const health = await request("/api/health");
record(
  "santé",
  health.status === 200 && health.data?.ready === true,
  `HTTP ${health.status}, ready=${health.data?.ready}`,
);
record(
  "environnement",
  health.data?.environment === "production",
  String(health.data?.environment ?? "inconnu"),
);
record(
  "worker",
  health.data?.engineConfigured === true && health.data?.rateLimiterConfigured === true,
  `engine=${health.data?.engine ?? "inconnu"}, limiter=${health.data?.rateLimiterConfigured}`,
);

if (expectedCommit) {
  const actual = health.data?.commit ?? "";
  const matches = actual === expectedCommit || actual.startsWith(expectedCommit);
  if (matches) {
    record("commit déployé", true, actual);
  } else if (allowStale) {
    console.log(
      `WARN  commit déployé: ${actual || "inconnu"} (attendu ${expectedCommit}, écart toléré)`,
    );
  } else {
    record("commit déployé", false, `${actual || "inconnu"} (attendu ${expectedCommit})`);
  }
}

const home = await request("/");
const csp = home.headers.get("content-security-policy") || "";
record(
  "CSP",
  csp.includes("default-src 'self'") && csp.includes("frame-ancestors 'none'"),
  csp ? "présente" : "absente",
);
record(
  "nosniff",
  home.headers.get("x-content-type-options") === "nosniff",
  home.headers.get("x-content-type-options") ?? "absent",
);
record(
  "x-powered-by",
  home.headers.get("x-powered-by") === null,
  home.headers.get("x-powered-by") ?? "absent",
);
record("accueil", home.status === 200, `HTTP ${home.status}`);

const homeEn = await request("/", { headers: { cookie: "dahka_locale=en" } });
record(
  "interface EN",
  homeEn.status === 200 &&
    homeEn.text.includes('lang="en"') &&
    homeEn.text.includes("Your DAHKA AI workspace"),
  `HTTP ${homeEn.status}, lang=${homeEn.text.includes('lang="en"') ? "en" : "autre"}`,
);

const disclosure = await request("/transparence-affiliation");
record(
  "transparence affiliation",
  disclosure.status === 200 &&
    disclosure.text.includes("Transparence affiliation") &&
    disclosure.text.includes("aucun lien ne peut être suivi"),
  `HTTP ${disclosure.status}`,
);

const catalog = await request("/api/catalog");
record(
  "catalogue",
  catalog.status === 200 &&
    typeof catalog.data?.configured === "boolean" &&
    catalog.headers.get("cache-control") === "no-store",
  `HTTP ${catalog.status}, configured=${catalog.data?.configured ?? "inconnu"}`,
);

const robots = await request("/robots.txt");
const robotsIndexable =
  robots.status === 200 &&
  /Allow:\s*\//.test(robots.text) &&
  /Disallow:\s*\/api\//.test(robots.text) &&
  !/^Disallow:\s*\/\s*$/m.test(robots.text) &&
  /Sitemap:\s*https:\/\//.test(robots.text);
record("robots.txt", robotsIndexable, `HTTP ${robots.status}`);

const sitemap = await request("/sitemap.xml");
record(
  "sitemap.xml",
  sitemap.status === 200 &&
    sitemap.text.includes("/pricing") &&
    sitemap.text.includes("/transparence-affiliation") &&
    sitemap.text.includes("/es/precios") &&
    sitemap.text.includes("/pt/precos") &&
    sitemap.text.includes("/es/servicios") &&
    sitemap.text.includes("/pt/servicos"),
  `HTTP ${sitemap.status}`,
);

// Pricing follows the geo/locale detection, so pin the language with the cookie
// instead of assuming the verifier's IP geolocates to France.
const pricing = await request("/pricing", { headers: { cookie: "dahka_locale=fr" } });
record(
  "tarifs FR",
  pricing.status === 200 &&
    pricing.text.includes("Gratuit") &&
    pricing.text.includes("Choisissez votre formule"),
  `HTTP ${pricing.status}`,
);

const pricingEn = await request("/pricing", { headers: { cookie: "dahka_locale=en" } });
record(
  "tarifs EN",
  pricingEn.status === 200 && pricingEn.text.includes("Choose your plan"),
  `HTTP ${pricingEn.status}`,
);

const pricingAr = await request("/pricing", { headers: { cookie: "dahka_locale=ar" } });
record(
  "tarifs AR",
  pricingAr.status === 200 &&
    pricingAr.text.includes('lang="ar"') &&
    pricingAr.text.includes('dir="rtl"') &&
    pricingAr.text.includes("اختر خطتك"),
  `HTTP ${pricingAr.status}, dir=${pricingAr.text.includes('dir="rtl"') ? "rtl" : "autre"}`,
);

const INTL_PAGES = [
  { path: "/es/precios", lang: "es", marker: "Elige tu plan", cta: "Pedir una licencia" },
  {
    path: "/pt/precos",
    lang: "pt",
    marker: "Escolha o seu plano",
    cta: "Encomendar uma licença",
  },
  {
    path: "/es/servicios",
    lang: "es",
    marker: "Encargue su proyecto a DAHKA",
    money: "/es/precios",
  },
  {
    path: "/pt/servicos",
    lang: "pt",
    marker: "Encomende o seu projeto à DAHKA",
    money: "/pt/precos",
  },
];

for (const page of INTL_PAGES) {
  const response = await request(page.path);
  const text = response.text;
  const actionable = text.includes(page.cta) || text.includes(`href="${page.money}"`);
  record(
    page.path,
    response.status === 200 &&
      text.includes(`lang="${page.lang}"`) &&
      text.includes(page.marker) &&
      actionable,
    response.status === 200
      ? `lang=${text.includes(`lang="${page.lang}"`) ? page.lang : "autre"}, action=${actionable ? "ok" : "absente"}`
      : `HTTP ${response.status}`,
  );
  record(
    `${page.path} canonical`,
    response.status === 200 &&
      text.includes(`rel="canonical" href="`) &&
      text.includes(page.path),
    text.includes(page.path) ? "auto-référent" : "absent ou étranger",
  );
}

for (const currency of INTL_VERIFY_CURRENCIES) {
  const page = await request(`/pricing?currency=${currency}`, {
    headers: { cookie: "dahka_locale=fr" },
  });
  const check = checkIntlPricing(currency, page.status === 200 ? page.text : "");
  record(
    `tarifs ${check.currency}`,
    page.status === 200 && check.ok,
    page.status === 200
      ? check.ok
        ? `prix local ${check.currency}`
        : check.errors.join(",")
      : `HTTP ${page.status}`,
  );
}

// Each language sells in its own market: the price a Spanish or Portuguese
// visitor is charged has to be published in the structured data of that page.
const INTL_MARKETS = [
  { path: "/es/precios", currency: "MXN" },
  { path: "/es/precios", currency: "USD" },
  { path: "/pt/precos", currency: "BRL" },
  { path: "/pt/precos", currency: "EUR" },
];

for (const market of INTL_MARKETS) {
  const page = await request(`${market.path}?currency=${market.currency}`);
  const check = checkIntlPricing(market.currency, page.status === 200 ? page.text : "");
  record(
    `${market.path} ${check.currency}`,
    page.status === 200 && check.ok,
    page.status === 200
      ? check.ok
        ? `prix local ${check.currency}`
        : check.errors.join(",")
      : `HTTP ${page.status}`,
  );
}

const tower = await request("/api/control-tower");
const towerCheck = checkControlTower(tower.status === 200 ? tower.data : null);
record(
  "tour de contrôle",
  tower.status === 200 && towerCheck.ok,
  tower.status === 200
    ? towerCheck.ok
      ? `entité ${tower.data.google.ok}/${tower.data.google.total}, marchés prêts ${tower.data.markets.summary.strictReady}/${tower.data.markets.summary.total}`
      : towerCheck.errors.join(",")
    : `HTTP ${tower.status}`,
);

if (health.data?.billing && health.data.billing.enforcement === false) {
  warn(
    "tunnel de conversion",
    "quota gratuit inactif: l'invite de quota ne s'affiche jamais ; la relance du chat et les CTA statiques mènent toujours à Pro",
  );
}

// Une base configurée n'est pas une base joignable. La sonde répond à la seule
// question utile ; un échec est un avertissement (configuration propriétaire),
// jamais un échec de déploiement.
const database = await request("/api/health?db=1");
const databaseState = database.data?.subsystems?.database ?? null;
if (!databaseState) {
  warn("base de données", "sonde absente du déploiement (mise à jour non déployée)");
} else if (databaseState.reachable === true) {
  record(
    "base de données",
    true,
    `joignable via ${databaseState.source} en ${databaseState.durationMs} ms`,
  );
  // The counters are what make the sold quotas real; the migration is reported,
  // not assumed.
  if (databaseState.countersReady === false) {
    warn(
      "compteurs de quota",
      "migration 0012 non appliquée : quota Pro et métrage API dégradent ouvert (npm run db:doctor -- --apply)",
    );
  }
} else {
  warn(
    "base de données",
    databaseState.configured
      ? `configurée mais injoignable (${databaseState.code}${databaseState.sqlState ? ` ${databaseState.sqlState}` : ""}) : comptes, registre et mesure d'acquisition restent fermés`
      : "non configurée : comptes, registre et mesure d'acquisition restent fermés",
  );
}

const billing = await request("/api/billing/status");
record(
  "facturation",
  billing.status === 200 &&
    (billing.data?.plan === "free" || billing.data?.plan === "pro"),
  `HTTP ${billing.status}, plan=${billing.data?.plan ?? "inconnu"}`,
);

if (withChat) {
  const chat = await request("/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", origin: baseUrl },
    body: JSON.stringify({
      messages: [{ role: "user", content: "Réponds uniquement: SMOKE_OK" }],
    }),
  });
  const reply = chat.data?.reply;
  // A reduced-mode answer keeps the visitor in the funnel, but the model is dead:
  // it must stay red here, otherwise the smoke test would declare a working chat
  // that only replays product facts.
  record(
    "chat",
    chat.status === 200 &&
      typeof reply === "string" &&
      reply.trim().length > 0 &&
      !chat.data?.degraded,
    `HTTP ${chat.status}, réponse=${(reply ?? "").slice(0, 40)}${
      chat.data?.code ? `, code=${chat.data.code}` : ""
    }${
      chat.data?.degraded
        ? " — mode réduit (moteur IA indisponible): vérifier le Worker et sa clé Workers AI, ou poser AI_GATEWAY_GOOGLE_API_KEY"
        : ""
    }`,
  );

  // The copy promises replies in the visitor's language. A promise is only worth
  // what the live model actually does, so measure it here instead of trusting it.
  const REPLY_PROBES = [
    { locale: "en", text: "Hello, in one short sentence: what is DAHKA?" },
    { locale: "es", text: "Hola, en una frase corta: ¿qué es DAHKA?" },
    { locale: "pt", text: "Olá, numa frase curta: o que é a DAHKA?" },
  ];
  for (const probe of REPLY_PROBES) {
    const answer = await request("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json", origin: baseUrl },
      body: JSON.stringify({
        messages: [{ role: "user", content: probe.text }],
        locale: probe.locale,
      }),
    });
    const text = answer.data?.reply ?? "";
    const detected = identifyReplyLanguage(text).language;
    const reduced = answer.data?.degraded === true;
    record(
      `chat ${probe.locale}`,
      answer.status === 200 && detected === probe.locale && !reduced,
      answer.status !== 200
        ? `HTTP ${answer.status}`
        : reduced
          ? `mode réduit en ${detected || "?"} — la langue n'est pas prouvée par un modèle`
          : `réponse en ${detected || "?"}`,
    );
  }
}

const failed = results.filter((result) => !result.ok);
console.log(
  `\n${results.length - failed.length}/${results.length} contrôles réussis sur ${baseUrl}`,
);
if (warnings.length)
  console.log(`${warnings.length} avertissement(s) à corriger côté configuration`);
if (failed.length) process.exit(1);
