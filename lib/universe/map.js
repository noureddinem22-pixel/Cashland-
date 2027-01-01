import { getWorkerConfig } from "../config.js";
import { summarizeControlTower } from "../control-tower/engine.js";
import { buildFinancialFlow } from "../revenue/flow.js";
import { revenueReadiness } from "../revenue/readiness.js";

// The universe map renders the DAHKA ONE UNIVERSE blueprint as a graph. Every
// node reads a real engine and prints what that engine actually measured. MRR
// and ARR are marked "not measurable" while no subscription ledger exists:
// the map never invents a recurring revenue it cannot prove.

export const UNIVERSE_STATUS = Object.freeze({
  READY: "ready",
  DEGRADED: "degraded",
  BLOCKED: "blocked",
  UNKNOWN: "unknown",
});

export const UNIVERSE_NODE_IDS = Object.freeze([
  "universe",
  "tower",
  "dahka_ai",
  "boalem_ai",
  "aura_capital",
  "commercial",
  "payments",
  "licences",
  "affiliations",
  "revenue",
  "mrr_arr",
  "dashboard",
]);

const LAYER = Object.freeze({
  universe: 1,
  tower: 2,
  ai: 3,
  commercial: 4,
  channel: 5,
  revenue: 6,
  mrr: 7,
  dashboard: 8,
});

const EDGES = Object.freeze([
  ["universe", "tower"],
  ["tower", "dahka_ai"],
  ["tower", "boalem_ai"],
  ["tower", "aura_capital"],
  ["dahka_ai", "commercial"],
  ["boalem_ai", "commercial"],
  ["aura_capital", "commercial"],
  ["commercial", "payments"],
  ["commercial", "licences"],
  ["commercial", "affiliations"],
  ["payments", "revenue"],
  ["licences", "revenue"],
  ["affiliations", "revenue"],
  ["revenue", "mrr_arr"],
  ["mrr_arr", "dashboard"],
]);

function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return "worker non configuré";
  }
}

function worstOf(statuses) {
  const rank = {
    [UNIVERSE_STATUS.READY]: 0,
    [UNIVERSE_STATUS.DEGRADED]: 1,
    [UNIVERSE_STATUS.UNKNOWN]: 2,
    [UNIVERSE_STATUS.BLOCKED]: 3,
  };
  return statuses.reduce(
    (worst, status) => (rank[status] > rank[worst] ? status : worst),
    UNIVERSE_STATUS.READY,
  );
}

export function buildUniverseMap({
  env = process.env,
  keyState = null,
  inferenceProbe = null,
  now = () => new Date().toISOString(),
} = {}) {
  const readiness = revenueReadiness({ env, keyState });
  const flow = buildFinancialFlow({ env, keyState });
  const registry = summarizeControlTower();
  const worker = getWorkerConfig(env);

  const node = (
    id,
    layer,
    status,
    evidence,
    { owner = "agent", href = null, nextAction = null } = {},
  ) => ({ id, layer, status, evidence, owner, href, nextAction });

  const paymentsStatus = readiness.payment.checkoutReady
    ? UNIVERSE_STATUS.READY
    : readiness.payment.manualReady
      ? UNIVERSE_STATUS.DEGRADED
      : UNIVERSE_STATUS.BLOCKED;
  const payments = node(
    "payments",
    LAYER.channel,
    paymentsStatus,
    readiness.payment.checkoutReady
      ? "checkout en ligne configuré"
      : readiness.payment.manualReady
        ? "checkout en ligne fermé, licence manuelle disponible"
        : "aucun canal de paiement configuré",
    {
      owner:
        readiness.payment.checkoutReady || readiness.payment.manualReady
          ? "agent"
          : "owner",
      href: "/pricing",
      nextAction:
        paymentsStatus === UNIVERSE_STATUS.BLOCKED
          ? "Configurer un canal : MANUAL_ORDER_URL, BILLING_SALES_EMAIL ou un fournisseur."
          : null,
    },
  );

  let licencesStatus;
  let licencesEvidence;
  if (!readiness.payment.manualReady) {
    licencesStatus = UNIVERSE_STATUS.BLOCKED;
    licencesEvidence = "canal manuel non configuré";
  } else if (keyState) {
    licencesStatus = keyState.matches ? UNIVERSE_STATUS.READY : UNIVERSE_STATUS.BLOCKED;
    licencesEvidence = keyState.matches
      ? "clé d'émission vérifiée hors ligne"
      : `clé d'émission inutilisable (${keyState.code})`;
  } else {
    // The server never holds the offline key, so it cannot claim the path is
    // ready to issue; a CLI passes keyState to turn this into a real verdict.
    licencesStatus = UNIVERSE_STATUS.DEGRADED;
    licencesEvidence = "canal manuel prêt, clé d'émission non vérifiable côté serveur";
  }
  const licences = node("licences", LAYER.channel, licencesStatus, licencesEvidence, {
    owner: "owner",
    href: "/pricing#license",
    nextAction:
      licencesStatus === UNIVERSE_STATUS.BLOCKED
        ? "Restaurer ou roter la clé Ed25519 hors ligne (npm run license:keygen)."
        : null,
  });

  const affiliations = node(
    "affiliations",
    LAYER.channel,
    readiness.affiliate.feedConfigured ? UNIVERSE_STATUS.READY : UNIVERSE_STATUS.DEGRADED,
    readiness.affiliate.feedConfigured
      ? "flux affilié configuré"
      : "flux affilié absent (CLIC_DINO_FEED_URL)",
    {
      owner: readiness.affiliate.feedConfigured ? "agent" : "owner",
      href: "/produits",
      nextAction: readiness.affiliate.feedConfigured
        ? null
        : "Fournir CLIC_DINO_FEED_URL et un programme partenaire signé.",
    },
  );

  const channels = [payments, licences, affiliations];
  const readyChannels = channels.filter(
    (entry) => entry.status === UNIVERSE_STATUS.READY,
  ).length;
  const commercialStatus =
    readyChannels === channels.length
      ? UNIVERSE_STATUS.READY
      : channels.every((entry) => entry.status === UNIVERSE_STATUS.BLOCKED)
        ? UNIVERSE_STATUS.BLOCKED
        : UNIVERSE_STATUS.DEGRADED;
  const commercial = node(
    "commercial",
    LAYER.commercial,
    commercialStatus,
    `${readyChannels}/3 canaux prêts`,
    { href: "/pricing" },
  );

  const revenueStatus =
    flow.summary.sellableCurrencies > 0 ? UNIVERSE_STATUS.READY : UNIVERSE_STATUS.BLOCKED;
  const revenue = node(
    "revenue",
    LAYER.revenue,
    revenueStatus,
    `${flow.summary.sellableCurrencies}/${flow.summary.totalCurrencies} devises encaissables, revenus prouvés 0`,
    {
      owner: revenueStatus === UNIVERSE_STATUS.READY ? "agent" : "owner",
      href: "/flux-financier",
      nextAction:
        revenueStatus === UNIVERSE_STATUS.READY
          ? null
          : "Ouvrir un canal de paiement et renseigner l'identité légale.",
    },
  );

  let aiStatus;
  let aiEvidence;
  if (inferenceProbe && typeof inferenceProbe.ok === "boolean") {
    aiStatus = inferenceProbe.ok ? UNIVERSE_STATUS.READY : UNIVERSE_STATUS.BLOCKED;
    aiEvidence = inferenceProbe.ok
      ? `inférence mesurée (${inferenceProbe.latencyMs ?? "?"} ms)`
      : `inférence en échec (${inferenceProbe.code ?? "UPSTREAM"})`;
  } else {
    aiStatus = UNIVERSE_STATUS.UNKNOWN;
    aiEvidence = `Worker ${hostOf(worker.url)} configuré, inférence non mesurée`;
  }
  const dahkaAi = node("dahka_ai", LAYER.ai, aiStatus, aiEvidence, { href: "/" });

  const boalem = node(
    "boalem_ai",
    LAYER.ai,
    UNIVERSE_STATUS.READY,
    "déterministe : langue/intent → brief, sans LLM",
    { href: "/boalem-ai" },
  );

  const aura = node(
    "aura_capital",
    LAYER.ai,
    UNIVERSE_STATUS.DEGRADED,
    "dryRun : aucune exécution live branchée",
    { href: "/aura-automation-hub" },
  );

  const tower = node(
    "tower",
    LAYER.tower,
    UNIVERSE_STATUS.READY,
    `registre ${registry.criteria.proven}/${registry.criteria.total} critères prouvés`,
    { href: "/nexus-control-tower" },
  );

  const mrr = node(
    "mrr_arr",
    LAYER.mrr,
    UNIVERSE_STATUS.UNKNOWN,
    "non mesurable : aucun registre d'abonnements",
    {
      owner: "owner",
      nextAction: "Brancher un registre d'abonnements pour mesurer MRR/ARR.",
    },
  );

  const dashboard = node(
    "dashboard",
    LAYER.dashboard,
    UNIVERSE_STATUS.READY,
    "tour de contrôle et supervision",
    { href: "/nexus-control-tower" },
  );

  const core = [tower, dahkaAi, boalem, aura, commercial, revenue];
  const coreReady = core.filter((entry) => entry.status === UNIVERSE_STATUS.READY).length;
  const universe = node(
    "universe",
    LAYER.universe,
    core.every((entry) => entry.status === UNIVERSE_STATUS.READY)
      ? UNIVERSE_STATUS.READY
      : UNIVERSE_STATUS.DEGRADED,
    `monétisation : ${revenue.status} ; ${coreReady}/${core.length} nœuds prêts`,
    { href: "/" },
  );

  const nodes = [
    universe,
    tower,
    dahkaAi,
    boalem,
    aura,
    commercial,
    payments,
    licences,
    affiliations,
    revenue,
    mrr,
    dashboard,
  ];

  const byStatus = { ready: 0, degraded: 0, blocked: 0, unknown: 0 };
  for (const entry of nodes) byStatus[entry.status] += 1;

  return {
    generatedAt: typeof now === "function" ? now() : now,
    provider: flow.provider,
    nodes,
    edges: EDGES.map(([from, to]) => ({ from, to })),
    summary: {
      nodes: nodes.length,
      byStatus,
      ready: byStatus.ready,
      monetizable: flow.summary.sellableCurrencies > 0,
      sellableCurrencies: flow.summary.sellableCurrencies,
      totalCurrencies: flow.summary.totalCurrencies,
      provenRevenueCents: 0,
      mrrMeasurable: false,
      revenueBlockers: flow.blockers.map((blocker) => blocker.code),
      worst: worstOf(nodes.map((entry) => entry.status)),
    },
  };
}

export function universeCopy(locale = "fr") {
  const key = ["fr", "en", "ar"].includes(locale)
    ? locale
    : locale === "dz"
      ? "ar"
      : "fr";
  const labels = {
    universe: {
      fr: "DAHKA ONE UNIVERSE",
      en: "DAHKA ONE UNIVERSE",
      ar: "DAHKA ONE UNIVERSE",
    },
    tower: {
      fr: "NEXUS CONTROL TOWER",
      en: "NEXUS CONTROL TOWER",
      ar: "NEXUS CONTROL TOWER",
    },
    dahka_ai: { fr: "DAHKA AI", en: "DAHKA AI", ar: "DAHKA AI" },
    boalem_ai: { fr: "BOALEM AI", en: "BOALEM AI", ar: "BOALEM AI" },
    aura_capital: { fr: "AURA CAPITAL", en: "AURA CAPITAL", ar: "AURA CAPITAL" },
    commercial: {
      fr: "MOTEUR COMMERCIAL",
      en: "COMMERCIAL ENGINE",
      ar: "المحرك التجاري",
    },
    payments: { fr: "Paiements", en: "Payments", ar: "المدفوعات" },
    licences: { fr: "Licences", en: "Licenses", ar: "التراخيص" },
    affiliations: { fr: "Affiliations", en: "Affiliates", ar: "الشراكات" },
    revenue: { fr: "MOTEUR DE REVENUS", en: "REVENUE ENGINE", ar: "محرك الإيرادات" },
    mrr_arr: { fr: "MRR / ARR", en: "MRR / ARR", ar: "MRR / ARR" },
    dashboard: { fr: "TABLEAU DE BORD", en: "DASHBOARD", ar: "لوحة القيادة" },
  };
  const status = {
    ready: { fr: "prêt", en: "ready", ar: "جاهز" },
    degraded: { fr: "dégradé", en: "degraded", ar: "متدهور" },
    blocked: { fr: "bloqué", en: "blocked", ar: "محجوب" },
    unknown: { fr: "non mesuré", en: "unmeasured", ar: "غير مقاس" },
  };
  const owner = {
    agent: { fr: "ingénieur", en: "engineer", ar: "مهندس" },
    owner: { fr: "propriétaire", en: "owner", ar: "المالك" },
  };
  const title = { fr: "Carte de l'univers", en: "Universe map", ar: "خريطة الكون" };
  const lead = {
    fr: "Chaque nœud lit un moteur réel. MRR et ARR restent non mesurables tant qu'aucun registre d'abonnements n'existe : la carte n'invente aucun revenu.",
    en: "Every node reads a real engine. MRR and ARR stay unmeasurable until a subscription ledger exists: the map invents no revenue.",
    ar: "كل عقدة تقرأ محركًا حقيقيًا. يبقى MRR و ARR غير قابلين للقياس حتى يوجد سجل اشتراكات: الخريطة لا تختلق أي إيراد.",
  };
  return {
    title: title[key],
    lead: lead[key],
    labels: Object.fromEntries(
      Object.entries(labels).map(([id, values]) => [id, values[key]]),
    ),
    status: Object.fromEntries(
      Object.entries(status).map(([id, values]) => [id, values[key]]),
    ),
    owner: Object.fromEntries(
      Object.entries(owner).map(([id, values]) => [id, values[key]]),
    ),
  };
}
