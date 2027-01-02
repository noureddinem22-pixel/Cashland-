// Modèle commercial déclaratif d'une application : ce qu'elle vend, dans quelle
// unité de valeur, et par quels canaux. Aucun prix n'est écrit ici : un canal
// « devis » emprunte les prix réels de `lib/services/offers.js`, un canal « API »
// emprunte les quotas réels de `lib/api-products/registry.js`.
//
// Séparé de `monetization.js` pour que la page publique `/apps` puisse lire le
// modèle sans charger la base, les compteurs ni le flux financier.

export const APP_CHANNELS = Object.freeze(["quote", "usage", "commission"]);

export const APP_CHANNEL_STATUS = Object.freeze({
  LIVE: "live",
  // Une base configurée qui ne répond pas n'est pas une base : le canal reste
  // déclaré, mais il ne peut authentifier aucune clé d'API.
  DEGRADED: "degraded",
  PREPARED: "prepared",
});

// Un canal bloqué n'a qu'un code de blocage, et chaque code n'a qu'une action
// propriétaire. Un blocage sans prochaine étape ne sert à rien à l'opérateur.
export const CHANNEL_BLOCKER = Object.freeze({
  quote: Object.freeze({
    leads: "LEADS_NOT_CONFIGURED",
    legal: "LEGAL_NOT_CONFIGURED",
  }),
  usage: Object.freeze({
    store: "ACCOUNTS_NOT_CONFIGURED",
    unreachable: "ACCOUNTS_UNREACHABLE",
  }),
  commission: Object.freeze({ feed: "AFFILIATE_FEED_NOT_CONFIGURED" }),
});

export const CHANNEL_NEXT_ACTION = Object.freeze({
  LEADS_NOT_CONFIGURED:
    "Renseigner LEADS_WEBHOOK_URL pour que la demande de devis de cette application entre dans le pipeline.",
  LEGAL_NOT_CONFIGURED:
    "Renseigner les six valeurs LEGAL_* ensemble avant de collecter une demande de devis.",
  ACCOUNTS_NOT_CONFIGURED:
    "Renseigner DATABASE_URL ou POSTGRES_URL : sans base, aucune clé d'API ne peut être authentifiée ni comptée.",
  ACCOUNTS_UNREACHABLE:
    "La base est configurée mais ne répond pas (voir GET /api/health?db=1) : rétablir la connexion avant d'annoncer l'API comme vendable.",
  AFFILIATE_FEED_NOT_CONFIGURED:
    "Renseigner CLIC_DINO_FEED_URL pour publier le catalogue affilié et ouvrir la commission.",
});

function countOf(value) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? Math.trunc(number) : null;
}

// Une application sans compteur naturel facture le dossier qu'elle traite.
function oneRecord(result) {
  return result && typeof result === "object" && !Array.isArray(result) ? 1 : null;
}

const model = (channels, valueUnit, measure, offer = null) =>
  Object.freeze({ channels: Object.freeze(channels), valueUnit, measure, offer });

// L'unité de valeur est lue dans la sortie réelle du moteur : la facturation à
// l'usage ne peut donc pas annoncer un volume que l'application ne calcule pas.
export const APP_REVENUE_MODELS = Object.freeze({
  "clic-dino": model(["commission", "usage"], "product", (r) => countOf(r?.count)),
  "nexus-business-ai": model(["quote", "usage"], "lead", oneRecord, "commerce-guardian"),
  "nexus-repair-ai": model(["quote", "usage"], "diagnostic", oneRecord, "diagnostic"),
  "boalem-ai": model(["quote", "usage"], "brief", oneRecord, "automation"),
  "dzirigpt-infinity": model(
    ["usage"],
    "conversation",
    (r) => (Array.isArray(r?.messages) ? r.messages.length : null),
  ),
  "aura-automation-hub": model(
    ["quote", "usage"],
    "automation_step",
    (r) => countOf(r?.stepCount),
    "automation",
  ),
  "dahka-os": model(["usage"], "monitored_app", (r) => countOf(r?.counts?.total)),
  dreaming: model(["usage"], "document", (r) => countOf(r?.total)),
  "dahka-fin-log": model(["usage"], "invoice", (r) => countOf(r?.invoiceCount)),
  innovatepro: model(
    ["quote", "usage"],
    "idea",
    (r) => countOf(r?.ideaCount) ?? (r?.score === undefined ? null : 1),
    "diagnostic",
  ),
  proofflow: model(
    ["quote", "usage"],
    "proof",
    (r) => (Array.isArray(r?.required) ? r.required.length : null),
    "diagnostic",
  ),
  projectflow: model(["quote", "usage"], "task", (r) => countOf(r?.taskCount), "maintenance"),
});

export function getAppRevenueModel(slug) {
  return APP_REVENUE_MODELS[slug] || null;
}

// Volume facturable d'un résultat déjà calculé, ou null quand la sortie ne
// permet pas de le prouver. Jamais un nombre inventé.
export function appValueUnits(slug, result) {
  const entry = getAppRevenueModel(slug);
  if (!entry) return null;
  try {
    return entry.measure(result);
  } catch {
    return null;
  }
}
