// NEXUS CONTROL TOWER — supervision réelle.
//
// Le tableau de bord historique affiche un instantané daté du registre. Ce
// module répond à l'autre question : « est-ce que ça marche maintenant ? ».
// Il ne calcule rien à partir d'un fichier figé ; il agrège des mesures datées
// (santé du Worker, sonde d'inférence authentifiée, configuration réellement
// lue dans l'environnement) et laisse « unknown » tout ce qui n'a pas été
// mesuré. Un contrôle vert ici ne prouve jamais un revenu : il prouve qu'un
// composant répond à l'instant T.
//
// Pur : aucune E/S, aucun accès réseau, aucune valeur secrète recopiée.

import { revenueReadiness } from "../revenue/readiness.js";
import { getEmailConfig } from "../email/config.js";
import { getUsageStoreConfig } from "../billing/usage-store.js";
import { isAccountsEnabled } from "../accounts/flags.js";

export const SUPERVISION_PATH = "/api/control-tower/supervision";

export const CHECK_STATUS = Object.freeze({
  OK: "ok",
  DEGRADED: "degraded",
  FAIL: "fail",
  UNKNOWN: "unknown",
});

export const VERDICT = Object.freeze({
  HEALTHY: "healthy",
  DEGRADED: "degraded",
  BROKEN: "broken",
  UNVERIFIED: "unverified",
});

// A blocking check failing means the service itself is down. Commercial gaps
// (identity, payment, lead capture) are reported apart, in `revenueBlocked`:
// the site can serve pages while being unable to take a single euro, and
// collapsing both into one word hides one of them.
const BLOCKING_CHECKS = new Set(["worker_reachable", "inference_engine", "inference_proven"]);

const REVENUE_CRITICAL_CHECKS = ["legal_identity", "lead_capture", "payment_path"];

const MIN_CRON_SECRET_LENGTH = 16;

function check(id, { status, evidence, nextAction = null, owner = "owner" }) {
  return { id, status, evidence, nextAction, owner };
}

function workerCheck(status, evidence, nextAction) {
  return check("worker_reachable", {
    status,
    evidence,
    nextAction,
    owner: "owner",
  });
}

// `workerHealth` is the JSON body of `GET <worker>/health`, or null when the
// call failed. `chatProbe` is the cached result of an unauthenticated real
// round-trip; `inferenceProbe` is the authenticated deep probe, or null when
// nobody asked for one.
function buildChecks({
  readiness,
  workerHealth,
  chatProbe,
  inferenceProbe,
  emailConfig,
  usageStore,
  accountsEnabled,
  networkAttempted = true,
  env,
}) {
  const checks = [];
  const health = workerHealth && typeof workerHealth === "object" ? workerHealth : null;

  checks.push(
    health
      ? workerCheck(
          CHECK_STATUS.OK,
          "GET <worker>/health a répondu 200.",
          null,
        )
      : !networkAttempted
        ? workerCheck(
            CHECK_STATUS.UNKNOWN,
            "Non mesuré : aucun contrôle réseau lancé (audit hors ligne).",
            "Lancer GET /api/control-tower/supervision ou npm run verify:prod.",
          )
        : workerCheck(
            CHECK_STATUS.FAIL,
            "Worker /health injoignable (échec réseau ou délai dépassé).",
            "Vérifier le déploiement Cloudflare du Worker et DAHKA_WORKER_URL.",
          ),
  );

  // A declared binding is not a measurement: on 31/12/2026 the Worker announced
  // `aiBinding: configured` while every chat answered 503. The engine is only OK
  // when a real round-trip succeeded, and a declaration alone stays degraded.
  const binding = health ? String(health.aiBinding || "") : "";
  const engineStatus = chatProbe
    ? chatProbe.ok
      ? CHECK_STATUS.OK
      : CHECK_STATUS.FAIL
    : !health
      ? CHECK_STATUS.UNKNOWN
      : binding === "configured"
        ? CHECK_STATUS.DEGRADED
        : CHECK_STATUS.FAIL;
  const engineEvidence = chatProbe
    ? chatProbe.ok
      ? `Aller-retour réel réussi en ${chatProbe.latencyMs} ms${chatProbe.cached ? " (mesure en cache)" : ""}.`
      : `Aller-retour réel en échec : HTTP ${chatProbe.status || "réseau"} (${chatProbe.code}) en ${chatProbe.latencyMs} ms.`
    : !health
      ? "Non mesuré : Worker /health injoignable."
      : binding === "configured"
        ? "Le Worker déclare son binding IA configuré, mais aucun aller-retour n'a été mesuré."
        : "Le Worker ne déclare pas de binding IA configuré.";
  checks.push(
    check("inference_engine", {
      status: engineStatus,
      evidence: engineEvidence,
      nextAction:
        engineStatus === CHECK_STATUS.OK
          ? null
          : "Vérifier le Worker Cloudflare (quota Workers AI, identifiant du modèle) : docs/INCIDENT-2026-12-31-moteur-IA.md.",
      owner: "owner",
    }),
  );

  // Le point aveugle de l'incident du 31/12/2026 : /health expose
  // `inference: not_probed` et personne ne sondait le modèle. Ici, l'absence de
  // sonde reste « unknown », jamais un vert.
  const probeStatus = !inferenceProbe
    ? CHECK_STATUS.UNKNOWN
    : inferenceProbe.ok
      ? CHECK_STATUS.OK
      : CHECK_STATUS.FAIL;
  const probeEvidence = !inferenceProbe
    ? "Non prouvée : aucune sonde d'inférence authentifiée n'a été lancée."
    : inferenceProbe.ok
      ? `Aller-retour d'inférence réussi en ${inferenceProbe.latencyMs} ms.`
      : `Aller-retour d'inférence en échec (${inferenceProbe.code || "UPSTREAM_ERROR"}).`;
  checks.push(
    check("inference_proven", {
      status: probeStatus,
      evidence: probeEvidence,
      nextAction:
        probeStatus === CHECK_STATUS.OK
          ? null
          : "Lancer la sonde authentifiée : GET /api/control-tower/supervision?probe=inference avec un jeton admin.",
      owner: "owner",
    }),
  );

  const limiter = health ? String(health.chatLimiter || "") : "";
  checks.push(
    check("rate_limiter", {
      status: !health ? CHECK_STATUS.UNKNOWN : limiter === "configured" ? CHECK_STATUS.OK : CHECK_STATUS.DEGRADED,
      evidence: !health
        ? "Non mesuré : Worker /health injoignable."
        : limiter === "configured"
          ? "Le Worker déclare son limiteur de débit configuré."
          : "Le Worker ne déclare pas de limiteur de débit.",
      nextAction:
        !health || limiter === "configured"
          ? null
          : "Configurer le limiteur du Worker avant toute montée en charge.",
      owner: "owner",
    }),
  );

  checks.push(
    check("legal_identity", {
      status: readiness.legal.ready ? CHECK_STATUS.OK : CHECK_STATUS.FAIL,
      evidence: `${readiness.legal.present}/${readiness.legal.required} valeurs légales configurées.`,
      nextAction: readiness.legal.ready
        ? null
        : "Poser les six LEGAL_* ensemble, puis relancer npm run check:env.",
      owner: "owner",
    }),
  );

  const paymentStatus = readiness.payment.checkoutReady
    ? CHECK_STATUS.OK
    : readiness.payment.manualReady
      ? CHECK_STATUS.DEGRADED
      : CHECK_STATUS.FAIL;
  checks.push(
    check("payment_path", {
      status: paymentStatus,
      evidence: readiness.payment.checkoutReady
        ? `Encaissement en ligne actif (${readiness.provider}).`
        : readiness.payment.manualReady
          ? "Licence manuelle active ; aucun paiement en ligne."
          : "Aucune voie de paiement active.",
      nextAction:
        paymentStatus === CHECK_STATUS.OK
          ? null
          : readiness.payment.manualReady
            ? "Ouvrir le paiement en ligne : npm run billing:rollout -- --provider polar --apply."
            : "Configurer une licence manuelle ou un prix fournisseur.",
      owner: "owner",
    }),
  );

  checks.push(
    check("lead_capture", {
      status: readiness.b2b.leadsWebhook && readiness.legal.ready ? CHECK_STATUS.OK : CHECK_STATUS.FAIL,
      evidence: readiness.b2b.leadsWebhook
        ? `Webhook de leads configuré ; identité légale ${readiness.legal.ready ? "posée" : "incomplète"}.`
        : "Aucun webhook de leads : les demandes de devis sont refusées.",
      nextAction:
        readiness.b2b.leadsWebhook && readiness.legal.ready
          ? null
          : "Définir LEADS_WEBHOOK_URL et les six LEGAL_* pour accepter un devis.",
      owner: "owner",
    }),
  );

  checks.push(
    check("retention_emails", {
      status: emailConfig.configured ? CHECK_STATUS.OK : CHECK_STATUS.DEGRADED,
      evidence: emailConfig.configured
        ? "E-mails transactionnels configurés (accueil, relance, winback)."
        : "E-mails transactionnels éteints : aucune relance ni winback.",
      nextAction: emailConfig.configured
        ? null
        : "Définir EMAILS_ENABLED=true, EMAIL_WEBHOOK_URL et EMAIL_FROM.",
      owner: "owner",
    }),
  );

  checks.push(
    check("usage_store", {
      status: usageStore.configured ? CHECK_STATUS.OK : CHECK_STATUS.DEGRADED,
      evidence: usageStore.configured
        ? "Compteur d'usage Pro persistant (Upstash)."
        : "Sans Upstash, le plafond Pro dégrade en ouvert.",
      nextAction: usageStore.configured
        ? null
        : "Définir UPSTASH_REDIS_REST_URL et UPSTASH_REDIS_REST_TOKEN.",
      owner: "owner",
    }),
  );

  checks.push(
    check("accounts_store", {
      status: accountsEnabled ? CHECK_STATUS.OK : CHECK_STATUS.DEGRADED,
      evidence: accountsEnabled
        ? "Persistance des comptes active."
        : "Sans base de comptes, les webhooks restent une piste d'audit.",
      nextAction: accountsEnabled
        ? null
        : "Définir ACCOUNTS_ENABLED=true et DATABASE_URL.",
      owner: "owner",
    }),
  );

  const cronSecretOk = String(env.CRON_SECRET || "").trim().length >= MIN_CRON_SECRET_LENGTH;
  const dunningReady = cronSecretOk && accountsEnabled && emailConfig.configured;
  checks.push(
    check("dunning_cron", {
      status: dunningReady ? CHECK_STATUS.OK : CHECK_STATUS.DEGRADED,
      evidence: dunningReady
        ? "Relance des impayés opérationnelle."
        : "Relance des impayés inactive (secret, base ou e-mails manquants).",
      nextAction: dunningReady
        ? null
        : "Réunir CRON_SECRET (16+), ACCOUNTS_ENABLED, DATABASE_URL et les trois variables EMAIL_*.",
      owner: "owner",
    }),
  );

  return checks;
}

function verdictOf(checks) {
  const failed = checks.filter((entry) => entry.status === CHECK_STATUS.FAIL);
  if (failed.some((entry) => BLOCKING_CHECKS.has(entry.id))) return VERDICT.BROKEN;
  // Proven inference outranks a config gap: "degraded" would let a dead model
  // hide behind a missing webhook, which is how the 31/12 incident stayed green.
  const unproven = checks.some(
    (entry) => entry.id === "inference_proven" && entry.status === CHECK_STATUS.UNKNOWN,
  );
  if (unproven) return VERDICT.UNVERIFIED;
  if (failed.length > 0) return VERDICT.DEGRADED;
  if (checks.some((entry) => entry.status === CHECK_STATUS.DEGRADED)) return VERDICT.DEGRADED;
  if (checks.some((entry) => entry.status === CHECK_STATUS.UNKNOWN)) return VERDICT.UNVERIFIED;
  return VERDICT.HEALTHY;
}

export function summarizeSupervision({
  env = process.env,
  workerHealth = null,
  chatProbe = null,
  inferenceProbe = null,
  networkAttempted = true,
  now = () => new Date().toISOString(),
} = {}) {
  const readiness = revenueReadiness({ env });
  const checks = buildChecks({
    readiness,
    workerHealth,
    chatProbe,
    inferenceProbe,
    emailConfig: getEmailConfig(env),
    usageStore: getUsageStoreConfig(env),
    accountsEnabled: isAccountsEnabled(env),
    networkAttempted,
    env,
  });
  const count = (status) => checks.filter((entry) => entry.status === status).length;
  return {
    measuredAt: typeof now === "function" ? now() : now,
    verdict: verdictOf(checks),
    revenueBlocked: REVENUE_CRITICAL_CHECKS.filter(
      (id) => checks.find((entry) => entry.id === id)?.status === CHECK_STATUS.FAIL,
    ),
    proofGaps: checks
      .filter((entry) => entry.status === CHECK_STATUS.UNKNOWN)
      .map((entry) => entry.id),
    probes: {
      workerHealth: Boolean(workerHealth),
      engine: !chatProbe ? "not_run" : chatProbe.ok ? "ok" : "fail",
      inference: !inferenceProbe ? "not_run" : inferenceProbe.ok ? "ok" : "fail",
    },
    summary: {
      total: checks.length,
      ok: count(CHECK_STATUS.OK),
      degraded: count(CHECK_STATUS.DEGRADED),
      fail: count(CHECK_STATUS.FAIL),
      unknown: count(CHECK_STATUS.UNKNOWN),
    },
    checks,
  };
}
