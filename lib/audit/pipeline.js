// Audit d'ingénierie exécutable — les neuf étapes demandées, calculées, jamais
// déclarées. Chaque étape agrège soit des portes réellement exécutées (tests,
// build, audits) transmises par le script, soit des moteurs purs déjà en place
// (readiness, marchés, entité Google, supervision, flux financier). Rien n'est
// inventé : une porte non mesurée reste `unknown`, un revenu prouvé reste 0.
//
// Pur : aucune E/S, aucun réseau, aucun secret recopié. Le script
// scripts/audit-complete.mjs exécute les commandes et passe leurs résultats ici.

import { revenueReadiness } from "../revenue/readiness.js";
import { buildFinancialFlow } from "../revenue/flow.js";
import { planMarketLaunch } from "../billing/markets.js";
import { buildGoogleEntity } from "../control-tower/google-entity.js";
import { summarizeSupervision } from "../control-tower/supervision.js";
import { summarizeControlTower } from "../control-tower/engine.js";

export const STAGE_STATUS = Object.freeze({
  PASS: "pass",
  FAIL: "fail",
  BLOCKED: "blocked",
  ACTION: "action",
  UNKNOWN: "unknown",
});

export const STAGE_OWNERS = Object.freeze(["agent", "owner", "market"]);

// Les neuf étapes de la mission, dans l'ordre d'exécution.
export const AUDIT_STAGES = Object.freeze([
  "audit",
  "inventory",
  "p0",
  "services",
  "tests",
  "security",
  "preprod",
  "deploy",
  "supervision",
]);

const TITLES = Object.freeze({
  audit: "AUDIT COMPLET",
  inventory: "SAUVEGARDE ET INVENTAIRE",
  p0: "CORRECTION DES ERREURS P0",
  services: "CONFIGURATION DES SERVICES",
  tests: "TESTS UNITAIRES ET INTÉGRATION",
  security: "TESTS DE SÉCURITÉ",
  preprod: "VALIDATION PRÉPRODUCTION",
  deploy: "DÉPLOIEMENT CONTRÔLÉ",
  supervision: "SUPERVISION ET MONÉTISATION",
});

// Une porte = un fait mesuré (booléen) ou non mesuré (undefined).
// `fail` seulement pour un défaut de code ; une lacune de configuration
// propriétaire devient `blocked`, jamais `fail`.
function gate(id, value, { owner = "agent", detail = "" } = {}) {
  return {
    id,
    measured: typeof value === "boolean",
    passed: value === true,
    owner,
    detail,
  };
}

function stage(id, { owner, status, evidence, nextAction, gates }) {
  return {
    id,
    order: AUDIT_STAGES.indexOf(id) + 1,
    title: TITLES[id],
    owner,
    status,
    evidence,
    nextAction,
    gates,
  };
}

// Toutes les portes requises vraies → pass ; une seule fausse → fail ;
// aucune mesurée → unknown ; sinon action (mesure incomplète).
function worstOf(gates, { failOnFalse = true } = {}) {
  const measured = gates.filter((entry) => entry.measured);
  if (measured.length === 0) return STAGE_STATUS.UNKNOWN;
  if (failOnFalse && measured.some((entry) => !entry.passed)) return STAGE_STATUS.FAIL;
  if (measured.length < gates.length) return STAGE_STATUS.ACTION;
  return STAGE_STATUS.PASS;
}

export function buildAuditPipeline({ gates = {}, env = process.env, now } = {}) {
  const generatedAt =
    now === undefined
      ? new Date().toISOString()
      : typeof now === "function"
        ? now()
        : now;

  const readiness = revenueReadiness({ env });
  const flow = buildFinancialFlow({ env, provider: readiness.provider });
  const markets = planMarketLaunch({ env, provider: readiness.provider });
  const google = buildGoogleEntity({ env });
  // Configuration seule : aucune sonde réseau n'est lancée ici, donc les
  // contrôles Worker restent `unknown` — un audit ne ment pas sur ce qu'il n'a
  // pas mesuré.
  const supervision = summarizeSupervision({ env, networkAttempted: false, now: () => generatedAt });
  const tower = summarizeControlTower();

  const aud = (id, owner = "agent", detail = "") =>
    gate(id, gates[id], { owner, detail });

  // 1. AUDIT COMPLET — les gardes statiques du dépôt.
  const auditGates = [
    aud("seo", "agent", "npm run seo:audit"),
    aud("tools", "agent", "npm run tools:audit"),
    aud("repo", "agent", "npm run audit:repo"),
    aud("apps", "agent", "npm run apps:audit"),
  ];
  const audit = stage("audit", {
    owner: "agent",
    status: worstOf(auditGates),
    evidence: `${auditGates.filter((entry) => entry.passed).length}/${auditGates.length} gardes statiques conformes`,
    nextAction:
      worstOf(auditGates) === STAGE_STATUS.FAIL
        ? "Corriger la garde statique en échec (npm run seo:audit | tools:audit | audit:repo | apps:audit)."
        : worstOf(auditGates) === STAGE_STATUS.UNKNOWN
          ? "Exécuter npm run audit:complete pour mesurer les gardes."
          : "Aucune action : les gardes statiques sont conformes.",
    gates: auditGates,
  });

  // 2. SAUVEGARDE ET INVENTAIRE — instantané recalculé + sauvegarde base si mesurée.
  const inventoryGates = [
    gate("snapshot", Boolean(tower && Array.isArray(tower.apps)), {
      owner: "agent",
      detail: "instantané registre recalculé",
    }),
    aud("backup", "owner", "npm run backup:verify (nécessite DATABASE_URL)"),
  ];
  const inventoryStatus =
    inventoryGates[0].passed === false
      ? STAGE_STATUS.FAIL
      : inventoryGates[1].measured
        ? inventoryGates[1].passed
          ? STAGE_STATUS.PASS
          : STAGE_STATUS.FAIL
        : STAGE_STATUS.ACTION;
  const inventory = stage("inventory", {
    owner: "owner",
    status: inventoryStatus,
    evidence: `${tower.applications} applications, ${tower.criteria.proven}/${tower.criteria.total} critères prouvés, revenus prouvés ${tower.provenRevenueEur} EUR`,
    nextAction:
      inventoryGates[1].measured && inventoryGates[1].passed
        ? "Sauvegarde base vérifiée."
        : "Fournir DATABASE_URL puis exécuter npm run backup:verify pour prouver la sauvegarde.",
    gates: inventoryGates,
  });

  // 3. CORRECTION DES ERREURS P0 — la vérité du code : tests, lint, build.
  const p0Gates = [
    aud("tests", "agent", "npm test"),
    aud("lint", "agent", "npm run lint"),
    aud("build", "agent", "npm run build"),
  ];
  const p0Status = worstOf(p0Gates);
  const p0 = stage("p0", {
    owner: "agent",
    status: p0Status,
    evidence:
      p0Status === STAGE_STATUS.FAIL
        ? `défaut de code : ${p0Gates
            .filter((entry) => entry.measured && !entry.passed)
            .map((entry) => entry.id)
            .join(", ")}`
        : p0Status === STAGE_STATUS.PASS
          ? "aucun défaut P0 : tests, lint et build verts"
          : "preuves de code incomplètes",
    nextAction:
      p0Status === STAGE_STATUS.FAIL
        ? "Corriger le défaut, puis relancer npm run audit:complete."
        : p0Status === STAGE_STATUS.PASS
          ? "Aucune erreur P0 ouverte."
          : "Exécuter npm test, npm run lint et npm run build.",
    gates: p0Gates,
  });

  // 4. CONFIGURATION DES SERVICES — ce que le propriétaire doit renseigner.
  const serviceGates = [
    gate("legal_identity", readiness.legal.ready, {
      owner: "owner",
      detail: `${readiness.legal.present}/${readiness.legal.required} LEGAL_*`,
    }),
    gate(
      "payment_channel",
      readiness.payment.checkoutReady || readiness.payment.manualReady,
      { owner: "owner", detail: "identifiant fournisseur ou licence manuelle" },
    ),
    gate("lead_capture", readiness.b2b?.leadsWebhook === true, {
      owner: "owner",
      detail: "LEADS_WEBHOOK_URL",
    }),
    gate("retention_emails", readiness.retention?.emailsEnabled === true, {
      owner: "owner",
      detail: "EMAILS_ENABLED + webhook + expéditeur",
    }),
  ];
  const serviceBlocked = !serviceGates[0].passed || !serviceGates[1].passed;
  const services = stage("services", {
    owner: "owner",
    status: serviceBlocked
      ? STAGE_STATUS.BLOCKED
      : serviceGates.every((entry) => entry.passed)
        ? STAGE_STATUS.PASS
        : STAGE_STATUS.ACTION,
    evidence: `${serviceGates.filter((entry) => entry.passed).length}/${serviceGates.length} services configurés (identité légale, paiement, devis, e-mails)`,
    nextAction: serviceBlocked
      ? "Renseigner les six LEGAL_* et un canal de paiement (npm run check:env, npm run payment:links)."
      : "Compléter les services restants pour la relance et la capture de devis.",
    gates: serviceGates,
  });

  // 5. TESTS UNITAIRES ET INTÉGRATION.
  const testGates = [
    aud("tests", "agent", "npm test"),
    aud("integration", "owner", "npm run test:rls (nécessite DATABASE_URL)"),
    aud("e2e", "agent", "npm run test:e2e"),
  ];
  const testStatus =
    testGates[0].measured && !testGates[0].passed
      ? STAGE_STATUS.FAIL
      : testGates[0].measured
        ? STAGE_STATUS.PASS
        : STAGE_STATUS.UNKNOWN;
  const tests = stage("tests", {
    owner: "agent",
    status: testStatus,
    evidence:
      testStatus === STAGE_STATUS.PASS
        ? `tests unitaires verts${testGates[1].measured ? ", intégration mesurée" : ", intégration non exécutée"}${testGates[2].measured ? ", e2e mesuré" : ", e2e non exécuté"}`
        : testStatus === STAGE_STATUS.FAIL
          ? "tests unitaires en échec"
          : "tests unitaires non mesurés",
    nextAction:
      testStatus === STAGE_STATUS.FAIL
        ? "Corriger les tests en échec avant tout déploiement."
        : testGates[1].measured && testGates[2].measured
          ? "Suite complète mesurée."
          : "Exécuter npm run test:rls et npm run test:e2e pour compléter la preuve.",
    gates: testGates,
  });

  // 6. TESTS DE SÉCURITÉ — scan de secrets et audit de dépôt.
  const securityGates = [
    aud("secrets", "agent", "npm run scan:secrets"),
    aud("repo", "agent", "npm run audit:repo"),
  ];
  const securityStatus = worstOf(securityGates);
  const security = stage("security", {
    owner: "agent",
    status: securityStatus,
    evidence:
      securityStatus === STAGE_STATUS.PASS
        ? "aucun secret codé en dur, gardes de dépôt conformes"
        : securityStatus === STAGE_STATUS.FAIL
          ? "secret ou garde de dépôt en échec"
          : "contrôles de sécurité non mesurés",
    nextAction:
      securityStatus === STAGE_STATUS.FAIL
        ? "Retirer le secret ou corriger la garde, puis relancer."
        : "Exécuter npm run scan:secrets et npm run audit:repo.",
    gates: securityGates,
  });

  // 7. VALIDATION PRÉPRODUCTION — build, SEO, environnement.
  const preprodGates = [
    aud("build", "agent", "npm run build"),
    aud("seo", "agent", "npm run seo:audit"),
    aud("env", "owner", "npm run check:env"),
  ];
  const preprodFail = preprodGates.some(
    (entry) => entry.measured && !entry.passed && entry.id !== "env",
  );
  const preprodEnvFail = preprodGates[2].measured && !preprodGates[2].passed;
  const preprodStatus = preprodFail
    ? STAGE_STATUS.FAIL
    : preprodEnvFail
      ? STAGE_STATUS.BLOCKED
      : worstOf(preprodGates);
  const preprod = stage("preprod", {
    owner: preprodEnvFail ? "owner" : "agent",
    status: preprodStatus,
    evidence: `entité Google ${google.ok}/${google.total} conforme(s), build/SEO/env ${preprodGates.filter((entry) => entry.passed).length}/${preprodGates.length}`,
    nextAction:
      preprodStatus === STAGE_STATUS.BLOCKED
        ? "Corriger la configuration d'environnement (npm run check:env)."
        : preprodStatus === STAGE_STATUS.FAIL
          ? "Corriger le build ou l'audit SEO."
          : "Préproduction validée : déploiement contrôlé possible.",
    gates: preprodGates,
  });

  // 8. DÉPLOIEMENT CONTRÔLÉ — jamais automatique ; preuve de production si fournie.
  const deployGates = [aud("deployed", "owner", "npm run verify:prod")];
  const deployStatus = deployGates[0].measured
    ? deployGates[0].passed
      ? STAGE_STATUS.PASS
      : STAGE_STATUS.FAIL
    : STAGE_STATUS.ACTION;
  const deploy = stage("deploy", {
    owner: "owner",
    status: deployStatus,
    evidence:
      deployStatus === STAGE_STATUS.PASS
        ? "production vérifiée (verify:prod)"
        : "aucun déploiement automatique : push et verify:prod restent une décision explicite",
    nextAction:
      deployStatus === STAGE_STATUS.PASS
        ? "Production vérifiée."
        : "Après accord explicite : pousser, puis npm run verify:prod -- --expect-commit <sha>.",
    gates: deployGates,
  });

  // 9. SUPERVISION ET MONÉTISATION — état réel, revenus prouvés 0.
  const monetisationGates = [
    gate("legal_identity", readiness.legal.ready, {
      owner: "owner",
      detail: "identité légale",
    }),
    gate(
      "payment_channel",
      readiness.payment.checkoutReady || readiness.payment.manualReady,
      { owner: "owner", detail: "canal de paiement" },
    ),
    gate("chargeable_market", markets.summary.chargeable > 0, {
      owner: "owner",
      detail: `${markets.summary.chargeable}/${markets.summary.total} devises encaissables`,
    }),
  ];
  const monetisationBlocked = monetisationGates.some((entry) => !entry.passed);
  const supervisionStage = stage("supervision", {
    owner: "owner",
    status: monetisationBlocked
      ? STAGE_STATUS.BLOCKED
      : supervision.verdict === "broken"
        ? STAGE_STATUS.FAIL
        : supervision.verdict === "healthy"
          ? STAGE_STATUS.PASS
          : STAGE_STATUS.ACTION,
    evidence: `supervision ${supervision.verdict} ; ${markets.summary.chargeable}/${markets.summary.total} devises encaissables (paiement ${markets.summary.checkout}, manuel ${markets.summary.manual}) ; revenus prouvés ${flow.summary.provenRevenueCents} centimes`,
    nextAction: monetisationBlocked
      ? markets.firstMarket?.nextAction ||
        "Configurer l'identité légale et un canal de paiement pour encaisser."
      : supervision.verdict === "broken"
        ? "Rétablir le Worker ou le moteur d'inférence (voir /api/control-tower/supervision)."
        : "Supervision saine ; prouver une première vente avant d'annoncer un revenu.",
    gates: monetisationGates,
  });

  const stages = [
    audit,
    inventory,
    p0,
    services,
    tests,
    security,
    preprod,
    deploy,
    supervisionStage,
  ];
  const byStatus = stages.reduce(
    (acc, entry) => {
      acc[entry.status] += 1;
      return acc;
    },
    { pass: 0, fail: 0, blocked: 0, action: 0, unknown: 0 },
  );

  const verdict =
    byStatus.fail > 0
      ? "broken"
      : byStatus.blocked > 0
        ? "blocked"
        : byStatus.action > 0
          ? "action"
          : "healthy";

  return {
    generatedAt,
    provider: readiness.provider,
    stages,
    byStatus,
    verdict,
    provenRevenueCents: flow.summary.provenRevenueCents,
    monetisation: {
      currencies: markets.summary.total,
      chargeable: markets.summary.chargeable,
      checkout: markets.summary.checkout,
      manual: markets.summary.manual,
      prepared: markets.summary.prepared,
      blocked: markets.summary.blocked,
      strictReady: markets.summary.strictReady,
      firstMarket: markets.firstMarket,
    },
    google: {
      ok: google.ok,
      total: google.total,
      blockers: google.blockers.map((entry) => entry.code),
    },
    supervision: {
      verdict: supervision.verdict,
      revenueBlocked: supervision.revenueBlocked,
      proofGaps: supervision.proofGaps,
    },
    inventory: { applications: tower.applications, criteria: tower.criteria },
  };
}

// Code de sortie : 1 seulement sur un défaut de code (fail). `strict` ajoute les
// blocages propriétaire, pour servir de porte de lancement sans confondre un
// défaut avec une configuration manquante.
export function auditExitCode(result, { strict = false } = {}) {
  if (!result || !result.byStatus) return 2;
  if (result.byStatus.fail > 0) return 1;
  if (strict && result.byStatus.blocked > 0) return 1;
  return 0;
}
