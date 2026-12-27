// FLUX DAHKA ONE UNIVERSE — chaîne de livraison fournie par
// Noureddine le 27/12/2026, classée sur preuves datées.
// NEXUS CONTROL → inventaire → audit → sauvegarde → corrections
// → tests/sécurité → validation → staging → approbation
// → monétisation internationale → surveillance continue.
// Aucune étape déclarée franchie sans preuve ; revenus 0,00 €.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const FLOW_PATH = "/flux-one-universe";
export const FLOW_ES_PATH = "/es/flujo-one-universe";
export const FLOW_PT_PATH = "/pt/fluxo-one-universe";

const step = (id, status, owner, href = null) =>
  Object.freeze({ id, status, owner, href });

// 11 étapes dans l'ordre exact du flux, statuts sur preuves.
export const FLOW_STEPS = Object.freeze([
  step("nexusControl", "proven", "agent", "/nexus-control-tower"),
  step("inventory", "proven", "agent", "/structure-one-universe"),
  step("audit", "proven", "agent", "/audit-finalisation"),
  step("backup", "prepared", "agent", "/prompt-maitre"),
  step("corrections", "proven", "agent", "/revue-experte-finale"),
  step("testsSecurity", "proven", "agent", "/ingenierie-totale"),
  step("validation", "proven", "agent", "/master-engineering-mission"),
  step("staging", "unknown", "proof"),
  step("approval", "prepared", "owner", "/finition-totale"),
  step("monetization", "blocked", "owner"),
  step("monitoring", "prepared", "proof", "/developper-revenus"),
]);

export function summarizeFlow() {
  const byStatus = { proven: 0, prepared: 0, blocked: 0, unknown: 0 };
  const byOwner = { agent: 0, owner: 0, proof: 0 };
  for (const entry of FLOW_STEPS) {
    byStatus[entry.status] += 1;
    byOwner[entry.owner] += 1;
  }
  const total = FLOW_STEPS.length;
  return {
    steps: total,
    byStatus,
    byOwner,
    linkedSteps: FLOW_STEPS.filter((entry) => entry.href).length,
    // Préparation calculée : prouvé 1, préparé 0,5, inconnu/bloqué 0.
    readinessPct:
      Math.round(((byStatus.proven + byStatus.prepared * 0.5) / total) * 1000) /
      10,
    registryApps: 15,
    inProduction: 1,
    inProgress: 13,
    blockedApps: 1,
    finishedApps: 0,
    checklistProven: 110,
    checklistAbsent: 35,
    checklistToVerify: 65,
    checklistTotal: 210,
    baselineTests: 1189,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
  };
}

// Prochaine porte déterministe dans l'ordre du flux : staging
// d'abord, puis monétisation. Aucun signal ne déclenche envoi,
// facture, paiement, DNS ni déploiement sans autorisation.
export function nextFlowGate(signals = {}) {
  const order = ["staging", "monetization", "approval", "monitoring", "backup"];
  for (const id of order) {
    if (!signals[id]) {
      const entry = FLOW_STEPS.find((item) => item.id === id);
      return { step: id, status: entry.status, owner: entry.owner };
    }
  }
  return { step: null, status: null, owner: null };
}

const copy = (fields) => Object.freeze(fields);

export const FLOW_COPY = Object.freeze({
  fr: copy({
    metaTitle: "Flux DAHKA ONE UNIVERSE | DAHKA",
    metaDescription:
      "11 étapes du flux : 6 prouvées, 3 préparées, 1 inconnue, 1 bloquée. 15 applications, revenus prouvés 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Chaîne de livraison",
    title: "Le flux, de NEXUS CONTROL à la surveillance continue",
    lead: "Onze étapes dans l'ordre fourni : 6 prouvées, 3 préparées, 1 inconnue (staging), 1 bloquée (monétisation). Registre : 15 applications, 1 en production, 13 en cours, 1 bloquée, 0 terminée, 110 critères prouvés sur 210. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État du flux",
    stepsLabel: "étapes",
    readinessLabel: "préparation calculée",
    revenueLabel: "revenus prouvés",
    stepsTitle: "Les 11 étapes, dans l'ordre",
    stepsBody:
      "NEXUS CONTROL, inventaire global, audit automatique, corrections techniques, tests/sécurité et validation sont prouvés. Sauvegarde/branche, approbation production et surveillance continue sont préparées. Le staging reste inconnu et la monétisation internationale bloquée par le statut de facturation et la première vente, sans lien ni promesse.",
    gateTitle: "La porte suivante",
    gateBody:
      "Prouver un staging réel, puis trancher le statut de facturation avant tout encaissement. Aucune modification de production sans autorisation, aucun revenu promis.",
    ctaQuote: "Demander un devis",
    ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle",
    ctaUniverse: "Index des applications",
    honestTitle: "Ce qui reste honnêtement",
    honestBody:
      "La chaîne technique avance, la chaîne commerciale attend sa première preuve : 0,00 € de revenus prouvés. La préparation calculée n'est ni une valorisation ni une promesse de vente.",
    footerNote: "Flux classé sur preuves datées, sans doublon.",
    backHome: "Accueil",
    statuses: {
      proven: "PROUVÉ",
      prepared: "PRÉPARÉ",
      blocked: "BLOQUÉ",
      unknown: "INCONNU",
    },
    steps: {
      nexusControl: "NEXUS CONTROL",
      inventory: "Inventaire global",
      audit: "Audit automatique",
      backup: "Sauvegarde / branche",
      corrections: "Corrections techniques",
      testsSecurity: "Tests / sécurité",
      validation: "Validation",
      staging: "Staging",
      approval: "Approbation production",
      monetization: "Monétisation internationale",
      monitoring: "Surveillance continue",
    },
  }),
  en: copy({
    metaTitle: "DAHKA ONE UNIVERSE flow | DAHKA",
    metaDescription:
      "11 flow steps: 6 proven, 3 prepared, 1 unknown, 1 blocked. 15 applications, proven revenue €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Delivery chain",
    title: "The flow, from NEXUS CONTROL to continuous monitoring",
    lead: "Eleven steps in the order provided: 6 proven, 3 prepared, 1 unknown (staging), 1 blocked (monetization). Registry: 15 applications, 1 in production, 13 in progress, 1 blocked, 0 finished, 110 proven criteria out of 210. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Flow state",
    stepsLabel: "steps",
    readinessLabel: "computed readiness",
    revenueLabel: "proven revenue",
    stepsTitle: "The 11 steps, in order",
    stepsBody:
      "NEXUS CONTROL, global inventory, automatic audit, technical corrections, tests/security and validation are proven. Backup/branch, production approval and continuous monitoring are prepared. Staging remains unknown and international monetization blocked by billing status and the first sale, with no link and no promise.",
    gateTitle: "The next gate",
    gateBody:
      "Prove a real staging environment, then settle the billing status before any collection. No production change without authorization, no revenue promised.",
    ctaQuote: "Request a quote",
    ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower",
    ctaUniverse: "Application index",
    honestTitle: "What honestly remains",
    honestBody:
      "The technical chain moves forward, the commercial chain awaits its first proof: €0.00 proven revenue. Computed readiness is neither a valuation nor a sales promise.",
    footerNote: "Flow classified on dated evidence, without duplication.",
    backHome: "Home",
    statuses: {
      proven: "PROVEN",
      prepared: "PREPARED",
      blocked: "BLOCKED",
      unknown: "UNKNOWN",
    },
    steps: {
      nexusControl: "NEXUS CONTROL",
      inventory: "Global inventory",
      audit: "Automatic audit",
      backup: "Backup / branch",
      corrections: "Technical corrections",
      testsSecurity: "Tests / security",
      validation: "Validation",
      staging: "Staging",
      approval: "Production approval",
      monetization: "International monetization",
      monitoring: "Continuous monitoring",
    },
  }),
  ar: copy({
    metaTitle: "تدفق DAHKA ONE UNIVERSE | DAHKA",
    metaDescription:
      "11 خطوة: 6 مثبتة، 3 محضّرة، 1 مجهولة، 1 محجوبة. 15 تطبيقا، إيرادات مثبتة 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · سلسلة التسليم",
    title: "التدفق، من NEXUS CONTROL إلى المراقبة المستمرة",
    lead: "إحدى عشرة خطوة بالترتيب المقدَّم: 6 مثبتة، 3 محضّرة، 1 مجهولة (staging)، 1 محجوبة (التحقيق المالي). السجل: 15 تطبيقا، 1 في الإنتاج، 13 قيد التقدم، 1 محجوب، 0 منتهٍ، 110 معايير مثبتة من 210. الإيرادات المثبتة: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة التدفق",
    stepsLabel: "خطوة",
    readinessLabel: "الجاهزية المحسوبة",
    revenueLabel: "الإيرادات المثبتة",
    stepsTitle: "الخطوات الإحدى عشرة، بالترتيب",
    stepsBody:
      "NEXUS CONTROL والجرد العام والتدقيق الآلي والتصحيحات التقنية والاختبارات/الأمن والتصديق مثبتة. الحفظ/الفرع وموافقة الإنتاج والمراقبة المستمرة محضّرة. يبقى staging مجهولا والتحقيق المالي الدولي محجوبا بوضع الفوترة وأول عملية بيع، دون رابط أو وعد.",
    gateTitle: "البوابة التالية",
    gateBody:
      "إثبات بيئة staging حقيقية، ثم حسم وضع الفوترة قبل أي تحصيل. لا تعديل للإنتاج دون إذن، ولا إيراد موعود.",
    ctaQuote: "طلب عرض سعر",
    ctaTest: "اختبار Commerce Guardian",
    ctaTower: "برج المراقبة",
    ctaUniverse: "فهرس التطبيقات",
    honestTitle: "ما يبقى بصدق",
    honestBody:
      "السلسلة التقنية تتقدم، والسلسلة التجارية تنتظر أول دليل: 0,00 € إيرادات مثبتة. الجاهزية المحسوبة ليست تقييما ولا وعدا بالبيع.",
    footerNote: "تدفق مصنف على أدلة مؤرخة، دون تكرار.",
    backHome: "الرئيسية",
    statuses: {
      proven: "مثبت",
      prepared: "محضّر",
      blocked: "محجوب",
      unknown: "مجهول",
    },
    steps: {
      nexusControl: "NEXUS CONTROL",
      inventory: "الجرد العام",
      audit: "التدقيق الآلي",
      backup: "الحفظ / الفرع",
      corrections: "التصحيحات التقنية",
      testsSecurity: "الاختبارات / الأمن",
      validation: "التصديق",
      staging: "Staging",
      approval: "موافقة الإنتاج",
      monetization: "التحقيق المالي الدولي",
      monitoring: "المراقبة المستمرة",
    },
  }),
  es: copy({
    metaTitle: "Flujo DAHKA ONE UNIVERSE | DAHKA",
    metaDescription:
      "11 pasos del flujo: 6 probados, 3 preparados, 1 desconocido, 1 bloqueado. 15 aplicaciones, ingresos probados 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Cadena de entrega",
    title: "El flujo, de NEXUS CONTROL a la vigilancia continua",
    lead: "Once pasos en el orden proporcionado: 6 probados, 3 preparados, 1 desconocido (staging), 1 bloqueado (monetización). Registro: 15 aplicaciones, 1 en producción, 13 en curso, 1 bloqueada, 0 terminadas, 110 criterios probados de 210. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del flujo",
    stepsLabel: "pasos",
    readinessLabel: "preparación calculada",
    revenueLabel: "ingresos probados",
    stepsTitle: "Los 11 pasos, en orden",
    stepsBody:
      "NEXUS CONTROL, inventario global, auditoría automática, correcciones técnicas, pruebas/seguridad y validación están probados. Copia/rama, aprobación de producción y vigilancia continua están preparados. Staging sigue desconocido y la monetización internacional bloqueada por el estado de facturación y la primera venta, sin enlace ni promesa.",
    gateTitle: "La siguiente puerta",
    gateBody:
      "Probar un staging real y decidir el estado de facturación antes de cualquier cobro. Ningún cambio de producción sin autorización, ningún ingreso prometido.",
    ctaQuote: "Solicitar presupuesto",
    ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control",
    ctaUniverse: "Índice de aplicaciones",
    honestTitle: "Lo que queda honestamente",
    honestBody:
      "La cadena técnica avanza, la cadena comercial espera su primera prueba: 0,00 € de ingresos probados. La preparación calculada no es una valoración ni una promesa de venta.",
    footerNote: "Flujo clasificado con pruebas fechadas, sin duplicados.",
    backHome: "Inicio",
    statuses: {
      proven: "PROBADO",
      prepared: "PREPARADO",
      blocked: "BLOQUEADO",
      unknown: "DESCONOCIDO",
    },
    steps: {
      nexusControl: "NEXUS CONTROL",
      inventory: "Inventario global",
      audit: "Auditoría automática",
      backup: "Copia / rama",
      corrections: "Correcciones técnicas",
      testsSecurity: "Pruebas / seguridad",
      validation: "Validación",
      staging: "Staging",
      approval: "Aprobación de producción",
      monetization: "Monetización internacional",
      monitoring: "Vigilancia continua",
    },
  }),
  pt: copy({
    metaTitle: "Fluxo DAHKA ONE UNIVERSE | DAHKA",
    metaDescription:
      "11 passos do fluxo: 6 provados, 3 preparados, 1 desconhecido, 1 bloqueado. 15 aplicações, receita provada 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Cadeia de entrega",
    title: "O fluxo, do NEXUS CONTROL à vigilância contínua",
    lead: "Onze passos na ordem fornecida: 6 provados, 3 preparados, 1 desconhecido (staging), 1 bloqueado (monetização). Registo: 15 aplicações, 1 em produção, 13 em curso, 1 bloqueada, 0 terminadas, 110 critérios provados em 210. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do fluxo",
    stepsLabel: "passos",
    readinessLabel: "preparação calculada",
    revenueLabel: "receita provada",
    stepsTitle: "Os 11 passos, por ordem",
    stepsBody:
      "NEXUS CONTROL, inventário global, auditoria automática, correções técnicas, testes/segurança e validação estão provados. Cópia/ramo, aprovação de produção e vigilância contínua estão preparados. Staging continua desconhecido e a monetização internacional bloqueada pelo estado de faturação e pela primeira venda, sem ligação nem promessa.",
    gateTitle: "A porta seguinte",
    gateBody:
      "Provar um staging real e decidir o estado de faturação antes de qualquer cobrança. Nenhuma alteração de produção sem autorização, nenhuma receita prometida.",
    ctaQuote: "Pedir orçamento",
    ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo",
    ctaUniverse: "Índice de aplicações",
    honestTitle: "O que honestamente resta",
    honestBody:
      "A cadeia técnica avança, a cadeia comercial espera a primeira prova: 0,00 € de receita provada. A preparação calculada não é avaliação nem promessa de venda.",
    footerNote: "Fluxo classificado sobre provas datadas, sem duplicados.",
    backHome: "Início",
    statuses: {
      proven: "PROVADO",
      prepared: "PREPARADO",
      blocked: "BLOQUEADO",
      unknown: "DESCONHECIDO",
    },
    steps: {
      nexusControl: "NEXUS CONTROL",
      inventory: "Inventário global",
      audit: "Auditoria automática",
      backup: "Cópia / ramo",
      corrections: "Correções técnicas",
      testsSecurity: "Testes / segurança",
      validation: "Validação",
      staging: "Staging",
      approval: "Aprovação de produção",
      monetization: "Monetização internacional",
      monitoring: "Vigilância contínua",
    },
  }),
});

export function getFlowCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return FLOW_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return FLOW_COPY.ar;
  return FLOW_COPY.fr;
}
