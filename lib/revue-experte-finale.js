// REVUE EXPERTE FINALE — clôture du 27/12/2026 sur preuves.
// 12 points de contrôle : ce qui est prouvé, préparé ou bloqué
// avant le premier lot de prospects du 28/12/2026. Aucune
// application déclarée terminée, aucun revenu inventé : 0,00 €.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const REVIEW_PATH = "/revue-experte-finale";
export const REVIEW_ES_PATH = "/es/revision-experta-final";
export const REVIEW_PT_PATH = "/pt/revisao-especialista-final";

const checkpoint = (id, status, owner, href = null) =>
  Object.freeze({ id, status, owner, href });

// 12 points de contrôle de clôture, statuts sur preuves datées.
export const REVIEW_CHECKPOINTS = Object.freeze([
  checkpoint("production", "proven", "agent", "/prompt-maitre"),
  checkpoint("tests", "proven", "agent", "/nexus-control-tower"),
  checkpoint("registry", "proven", "agent", "/dahka-one-universe"),
  checkpoint("security", "prepared", "agent", "/ingenierie-totale"),
  checkpoint("languages", "prepared", "proof", "/revenus-international"),
  checkpoint("prospects", "prepared", "market", "/developper-revenus"),
  checkpoint("funds", "prepared", "owner", "/generer-fonds"),
  checkpoint("adsense", "prepared", "owner", "/affiliation"),
  checkpoint("billing", "blocked", "owner"),
  checkpoint("firstSale", "blocked", "market"),
  checkpoint("workflows", "blocked", "owner"),
  checkpoint("clicDino", "blocked", "owner"),
]);

export function summarizeReview() {
  const byStatus = { proven: 0, prepared: 0, blocked: 0 };
  const byOwner = { agent: 0, market: 0, owner: 0, proof: 0 };
  for (const entry of REVIEW_CHECKPOINTS) {
    byStatus[entry.status] += 1;
    byOwner[entry.owner] += 1;
  }
  const total = REVIEW_CHECKPOINTS.length;
  return {
    checkpoints: total,
    byStatus,
    byOwner,
    linkedCheckpoints: REVIEW_CHECKPOINTS.filter((entry) => entry.href).length,
    // Préparation calculée : prouvé 1, préparé 0,5, bloqué 0.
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
    baselineTests: 1185,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
  };
}

// Prochaine action déterministe : facturation d'abord, puis
// première vente, puis les décisions du propriétaire. Aucun
// signal ne déclenche envoi, facture, paiement ni déploiement.
export function nextReviewAction(signals = {}) {
  const order = ["billing", "firstSale", "workflows", "clicDino"];
  for (const id of order) {
    if (!signals[id]) {
      const entry = REVIEW_CHECKPOINTS.find((item) => item.id === id);
      return { checkpoint: id, status: entry.status, owner: entry.owner };
    }
  }
  return { checkpoint: null, status: null, owner: null };
}

const copy = (fields) => Object.freeze(fields);

export const REVIEW_COPY = Object.freeze({
  fr: copy({
    metaTitle: "Revue experte finale du 27 décembre | DAHKA",
    metaDescription:
      "12 points de contrôle : 3 prouvés, 5 préparés, 4 bloqués. 15 applications, revenus prouvés 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Clôture du 27 décembre 2026",
    title: "Revue experte finale — prêt pour demain, sans rien inventer",
    lead: "Douze points de contrôle avant le premier lot de prospects du 28 décembre : 3 prouvés, 5 préparés, 4 bloqués. Registre : 15 applications, 1 en production, 13 en cours, 1 bloquée, 0 terminée, 110 critères prouvés sur 210. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État de la clôture",
    checkpointsLabel: "points de contrôle",
    readinessLabel: "préparation calculée",
    revenueLabel: "revenus prouvés",
    checkpointsTitle: "Les 12 points de contrôle",
    checkpointsBody:
      "Production, tests et registre sont prouvés. Sécurité, langues, prospects, fonds et AdSense sont préparés. Facturation, première vente, permission Workflows et CLIC DINO restent bloqués, sans lien ni promesse.",
    tomorrowTitle: "Demain, 28 décembre",
    tomorrowBody:
      "Briefing du matin, premier lot de 5 prospects marchands après vérification des réponses, puis revue hebdomadaire : production, CI, réponses et fonds. Aucun envoi avant l'heure programmée, aucun encaissement sans statut de facturation tranché.",
    ctaQuote: "Demander un devis",
    ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle",
    ctaUniverse: "Index des applications",
    honestTitle: "Ce qui reste honnêtement",
    honestBody:
      "Le produit est prêt, le marché n'a pas encore répondu : 0,00 € de revenus prouvés. La préparation calculée n'est ni une valorisation ni une promesse de vente.",
    footerNote: "Revue classée sur preuves datées, sans doublon.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉ", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    checkpoints: {
      production: "Production vérifiée",
      tests: "Suite de tests",
      registry: "Registre des applications",
      security: "Sécurité",
      languages: "Langues et relecture native",
      prospects: "25 prospects en 5 lots",
      funds: "Fonds récupérables à vérifier",
      adsense: "AdSense à valider",
      billing: "Statut de facturation",
      firstSale: "Première vente",
      workflows: "Permission GitHub Workflows",
      clicDino: "Décision CLIC DINO",
    },
  }),
  en: copy({
    metaTitle: "Final expert review, 27 December | DAHKA",
    metaDescription:
      "12 checkpoints: 3 proven, 5 prepared, 4 blocked. 15 applications, proven revenue €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Closing review, 27 December 2026",
    title: "Final expert review — ready for tomorrow, nothing invented",
    lead: "Twelve checkpoints before the first prospect batch on 28 December: 3 proven, 5 prepared, 4 blocked. Registry: 15 applications, 1 in production, 13 in progress, 1 blocked, 0 finished, 110 proven criteria out of 210. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Closing state",
    checkpointsLabel: "checkpoints",
    readinessLabel: "computed readiness",
    revenueLabel: "proven revenue",
    checkpointsTitle: "The 12 checkpoints",
    checkpointsBody:
      "Production, tests and registry are proven. Security, languages, prospects, funds and AdSense are prepared. Billing, first sale, Workflows permission and CLIC DINO remain blocked, with no link and no promise.",
    tomorrowTitle: "Tomorrow, 28 December",
    tomorrowBody:
      "Morning briefing, first batch of 5 merchant prospects after checking replies, then the weekly review: production, CI, replies and funds. No sending before the scheduled time, no collection without a settled billing status.",
    ctaQuote: "Request a quote",
    ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower",
    ctaUniverse: "Application index",
    honestTitle: "What honestly remains",
    honestBody:
      "The product is ready, the market has not answered yet: €0.00 proven revenue. Computed readiness is neither a valuation nor a sales promise.",
    footerNote: "Review classified on dated evidence, without duplication.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", blocked: "BLOCKED" },
    checkpoints: {
      production: "Verified production",
      tests: "Test suite",
      registry: "Application registry",
      security: "Security",
      languages: "Languages and native review",
      prospects: "25 prospects in 5 batches",
      funds: "Recoverable funds to verify",
      adsense: "AdSense to validate",
      billing: "Billing status",
      firstSale: "First sale",
      workflows: "GitHub Workflows permission",
      clicDino: "CLIC DINO decision",
    },
  }),
  ar: copy({
    metaTitle: "المراجعة الخبيرة النهائية 27 ديسمبر | DAHKA",
    metaDescription:
      "12 نقطة مراقبة: 3 مثبتة، 5 محضّرة، 4 محجوبة. 15 تطبيقا، إيرادات مثبتة 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · إغلاق 27 ديسمبر 2026",
    title: "المراجعة الخبيرة النهائية — جاهز للغد دون اختراع",
    lead: "اثنتا عشرة نقطة مراقبة قبل أول دفعة آفاق في 28 ديسمبر: 3 مثبتة، 5 محضّرة، 4 محجوبة. السجل: 15 تطبيقا، 1 في الإنتاج، 13 قيد التقدم، 1 محجوب، 0 منتهٍ، 110 معايير مثبتة من 210. الإيرادات المثبتة: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة الإغلاق",
    checkpointsLabel: "نقطة مراقبة",
    readinessLabel: "الجاهزية المحسوبة",
    revenueLabel: "الإيرادات المثبتة",
    checkpointsTitle: "نقاط المراقبة الاثنتا عشرة",
    checkpointsBody:
      "الإنتاج والاختبارات والسجل مثبتة. الأمن واللغات والآفاق والأموال وAdSense محضّرة. الفوترة وأول عملية بيع وإذن Workflows وCLIC DINO ما تزال محجوبة، دون رابط أو وعد.",
    tomorrowTitle: "غدا، 28 ديسمبر",
    tomorrowBody:
      "إحاطة الصباح، أول دفعة من 5 تجار بعد التحقق من الردود، ثم المراجعة الأسبوعية: الإنتاج وCI والردود والأموال. لا إرسال قبل الوقت المبرمج، ولا تحصيل دون حسم وضع الفوترة.",
    ctaQuote: "طلب عرض سعر",
    ctaTest: "اختبار Commerce Guardian",
    ctaTower: "برج المراقبة",
    ctaUniverse: "فهرس التطبيقات",
    honestTitle: "ما يبقى بصدق",
    honestBody:
      "المنتج جاهز والسوق لم يرد بعد: 0,00 € إيرادات مثبتة. الجاهزية المحسوبة ليست تقييما ولا وعدا بالبيع.",
    footerNote: "مراجعة مصنفة على أدلة مؤرخة، دون تكرار.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبت", prepared: "محضّر", blocked: "محجوب" },
    checkpoints: {
      production: "الإنتاج المتحقق منه",
      tests: "مجموعة الاختبارات",
      registry: "سجل التطبيقات",
      security: "الأمن",
      languages: "اللغات ومراجعة الناطق الأصلي",
      prospects: "25 أفقا في 5 دفعات",
      funds: "أموال قابلة للاسترجاع للتحقق",
      adsense: "AdSense للتصديق",
      billing: "وضع الفوترة",
      firstSale: "أول عملية بيع",
      workflows: "إذن GitHub Workflows",
      clicDino: "قرار CLIC DINO",
    },
  }),
  es: copy({
    metaTitle: "Revisión experta final del 27 de diciembre | DAHKA",
    metaDescription:
      "12 puntos de control: 3 probados, 5 preparados, 4 bloqueados. 15 aplicaciones, ingresos probados 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Cierre del 27 de diciembre de 2026",
    title: "Revisión experta final — listo para mañana, sin inventar nada",
    lead: "Doce puntos de control antes del primer lote de prospectos del 28 de diciembre: 3 probados, 5 preparados, 4 bloqueados. Registro: 15 aplicaciones, 1 en producción, 13 en curso, 1 bloqueada, 0 terminadas, 110 criterios probados de 210. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del cierre",
    checkpointsLabel: "puntos de control",
    readinessLabel: "preparación calculada",
    revenueLabel: "ingresos probados",
    checkpointsTitle: "Los 12 puntos de control",
    checkpointsBody:
      "Producción, pruebas y registro están probados. Seguridad, idiomas, prospectos, fondos y AdSense están preparados. Facturación, primera venta, permiso Workflows y CLIC DINO siguen bloqueados, sin enlace ni promesa.",
    tomorrowTitle: "Mañana, 28 de diciembre",
    tomorrowBody:
      "Informe de la mañana, primer lote de 5 comerciantes tras verificar respuestas y revisión semanal: producción, CI, respuestas y fondos. Ningún envío antes de la hora programada, ningún cobro sin estado de facturación decidido.",
    ctaQuote: "Solicitar presupuesto",
    ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control",
    ctaUniverse: "Índice de aplicaciones",
    honestTitle: "Lo que queda honestamente",
    honestBody:
      "El producto está listo, el mercado aún no ha respondido: 0,00 € de ingresos probados. La preparación calculada no es una valoración ni una promesa de venta.",
    footerNote: "Revisión clasificada con pruebas fechadas, sin duplicados.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    checkpoints: {
      production: "Producción verificada",
      tests: "Suite de pruebas",
      registry: "Registro de aplicaciones",
      security: "Seguridad",
      languages: "Idiomas y revisión nativa",
      prospects: "25 prospectos en 5 lotes",
      funds: "Fondos recuperables por verificar",
      adsense: "AdSense por validar",
      billing: "Estado de facturación",
      firstSale: "Primera venta",
      workflows: "Permiso GitHub Workflows",
      clicDino: "Decisión CLIC DINO",
    },
  }),
  pt: copy({
    metaTitle: "Revisão especialista final de 27 de dezembro | DAHKA",
    metaDescription:
      "12 pontos de controlo: 3 provados, 5 preparados, 4 bloqueados. 15 aplicações, receita provada 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Fecho de 27 de dezembro de 2026",
    title: "Revisão especialista final — pronto para amanhã, sem inventar",
    lead: "Doze pontos de controlo antes do primeiro lote de prospetos de 28 de dezembro: 3 provados, 5 preparados, 4 bloqueados. Registo: 15 aplicações, 1 em produção, 13 em curso, 1 bloqueada, 0 terminadas, 110 critérios provados em 210. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do fecho",
    checkpointsLabel: "pontos de controlo",
    readinessLabel: "preparação calculada",
    revenueLabel: "receita provada",
    checkpointsTitle: "Os 12 pontos de controlo",
    checkpointsBody:
      "Produção, testes e registo estão provados. Segurança, línguas, prospetos, fundos e AdSense estão preparados. Faturação, primeira venda, permissão Workflows e CLIC DINO continuam bloqueados, sem ligação nem promessa.",
    tomorrowTitle: "Amanhã, 28 de dezembro",
    tomorrowBody:
      "Briefing da manhã, primeiro lote de 5 comerciantes após verificar respostas e revisão semanal: produção, CI, respostas e fundos. Nenhum envio antes da hora programada, nenhuma cobrança sem estado de faturação decidido.",
    ctaQuote: "Pedir orçamento",
    ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo",
    ctaUniverse: "Índice de aplicações",
    honestTitle: "O que honestamente resta",
    honestBody:
      "O produto está pronto, o mercado ainda não respondeu: 0,00 € de receita provada. A preparação calculada não é avaliação nem promessa de venda.",
    footerNote: "Revisão classificada sobre provas datadas, sem duplicados.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    checkpoints: {
      production: "Produção verificada",
      tests: "Suite de testes",
      registry: "Registo de aplicações",
      security: "Segurança",
      languages: "Línguas e revisão nativa",
      prospects: "25 prospetos em 5 lotes",
      funds: "Fundos recuperáveis a verificar",
      adsense: "AdSense a validar",
      billing: "Estado de faturação",
      firstSale: "Primeira venda",
      workflows: "Permissão GitHub Workflows",
      clicDino: "Decisão CLIC DINO",
    },
  }),
});

export function getReviewCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return REVIEW_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return REVIEW_COPY.ar;
  return REVIEW_COPY.fr;
}
