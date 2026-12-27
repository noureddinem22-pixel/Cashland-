// CONSTRUIRE DAHKA ONE UNIVERSE — méthode obligatoire en 9 étapes,
// cartographiée sur preuves datées du 27/12/2026 : 15 applications au
// registre (1 en production, 13 en cours, 1 bloquée), revenus prouvés
// 0,00 €, 0 vente. Aucune application n'est déclarée terminée sans
// preuve technique vérifiable. Rien ici n'envoie, ne facture, ne
// dépense, ne supprime ni ne promet un résultat.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const BUILD_PATH = "/construire-one-universe";
export const BUILD_ES_PATH = "/es/construir-one-universe";
export const BUILD_PT_PATH = "/pt/construir-one-universe";

const step = (id, status, items, documented, path) =>
  Object.freeze({ id, status, items, documented, path });

// 9 étapes obligatoires, dans l'ordre, avec éléments documentés.
export const BUILD_STEPS = Object.freeze([
  step("inventory", "proven", 6, 5, "/nexus-control-tower"),
  step("audit", "proven", 5, 4, "/ingenierie-globale"),
  step("backup", "proven", 4, 4, "/systemes-mise-en-oeuvre"),
  step("repair", "proven", 5, 4, "/nexus-repair-ai"),
  step("develop", "prepared", 5, 3, "/plateforme-one-universe"),
  step("testSecure", "proven", 7, 5, "/nexus-control-tower"),
  step("monetize", "blocked", 7, 2, "/flux-financier"),
  step("validate", "proven", 5, 5, "/organisation-totale"),
  step("deploy", "prepared", 4, 3, "/dahka-one-universe"),
]);

function countByStatus(list) {
  const byStatus = { proven: 0, prepared: 0, blocked: 0, absent: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : prouvé = 1, préparé = 0,5, bloqué = 0.
// Ce n'est ni une valorisation ni une promesse de revenu.
export function buildReadiness(list = BUILD_STEPS) {
  if (!list.length) return null;
  const points = list.reduce(
    (sum, entry) =>
      sum + (entry.status === "proven" ? 1 : entry.status === "prepared" ? 0.5 : 0),
    0,
  );
  return Math.round((points / list.length) * 1000) / 10;
}

export function summarizeBuild() {
  return {
    steps: BUILD_STEPS.length,
    byStatus: countByStatus(BUILD_STEPS),
    readinessPct: buildReadiness(),
    itemsTotal: BUILD_STEPS.reduce((sum, entry) => sum + entry.items, 0),
    itemsDocumented: BUILD_STEPS.reduce(
      (sum, entry) => sum + entry.documented,
      0,
    ),
    applications: 15,
    inProduction: 1,
    inProgress: 13,
    blockedApps: 1,
    finishedApps: 0,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
    gates: [
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstReply", passed: false, owner: "market" },
      { id: "firstSale", passed: false, owner: "market" },
      { id: "workflowsPermission", passed: false, owner: "owner" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
    ],
  };
}

// Étape courante déterministe sur signaux déclarés : la monétisation
// reste bloquée tant que facturation et première vente ne sont pas
// prouvées ; aucun signal ne déclenche envoi, facture ou déploiement.
export function currentBuildStep(signals = {}) {
  if (!signals.billingSettled) {
    return { stepId: "monetize", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { stepId: "monetize", gate: "firstSale", owner: "market" };
  }
  if (!signals.deployAuthorized) {
    return { stepId: "deploy", gate: "deployAuthorized", owner: "owner" };
  }
  return { stepId: "develop", gate: null, owner: "agent" };
}

const stepNames = (names) =>
  Object.fromEntries(BUILD_STEPS.map((entry, index) => [entry.id, names[index]]));

export const BUILD_COPY = Object.freeze({
  fr: {
    metaTitle: "Construire DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "Méthode obligatoire en 9 étapes, cartographiée sur preuves. Revenus prouvés : 0,00 €, aucune application déclarée terminée sans preuve.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Construire, étape par étape, sur preuves",
    lead: "Neuf étapes obligatoires : inventorier, auditer, sauvegarder, réparer, développer, tester et sécuriser, monétiser, valider, déployer. Quinze applications au registre, une en production, treize en cours, une bloquée, zéro déclarée terminée sans preuve. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État de la construction",
    stepsLabel: "étapes", readinessLabel: "préparation calculée",
    provenLabel: "prouvées", preparedLabel: "préparées", blockedLabel: "bloquées",
    itemsLabel: "éléments documentés", revenueLabel: "revenus prouvés",
    stepsTitle: "Les 9 étapes obligatoires",
    methodTitle: "La règle",
    methodBody: "Ne jamais déclarer une application terminée sans preuve technique vérifiable. Ne jamais inventer résultats, revenus ou déploiements. Aucune suppression de projet ni de donnée, aucun écrasement, aucun paiement, DNS ou production sans autorisation.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Statut de facturation à trancher, première réponse prospect, première vente, permission Workflows GitHub et décision CLIC DINO. La monétisation reste bloquée tant que ces portes ne sont pas franchies sur preuves.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaOrg: "Organisation totale",
    honestTitle: "Ce que DAHKA n'est pas encore",
    honestBody: "Pas encore un groupe rentable : 0,00 € de revenus prouvés, 0 vente, 0 client payant. La préparation calculée n'est ni une valorisation ni une promesse. Chaque déploiement exige une autorisation explicite.",
    footerNote: "Cartographie sur preuves datées, aucun résultat promis sur cette page.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉE", prepared: "PRÉPARÉE", blocked: "BLOQUÉE", absent: "ABSENTE" },
    stepNames: stepNames(["Inventorier", "Auditer", "Sauvegarder", "Réparer", "Développer", "Tester et sécuriser", "Monétiser", "Valider", "Déployer"]),
  },
  en: {
    metaTitle: "Build DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "Mandatory 9-step method mapped on evidence. Proven revenue: €0.00, no app declared finished without proof.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Build, step by step, on evidence",
    lead: "Nine mandatory steps: inventory, audit, back up, repair, develop, test and secure, monetize, validate, deploy. Fifteen registered apps, one in production, thirteen in progress, one blocked, zero declared finished without proof. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Build state",
    stepsLabel: "steps", readinessLabel: "computed readiness",
    provenLabel: "proven", preparedLabel: "prepared", blockedLabel: "blocked",
    itemsLabel: "documented items", revenueLabel: "proven revenue",
    stepsTitle: "The 9 mandatory steps",
    methodTitle: "The rule",
    methodBody: "Never declare an app finished without verifiable technical proof. Never invent results, revenue or deployments. No project or data deletion, no overwrite, no payment, DNS or production change without authorization.",
    gatesTitle: "Gates to pass",
    gatesBody: "Billing status to settle, first prospect reply, first sale, GitHub Workflows permission and the CLIC DINO decision. Monetization stays blocked until these gates pass on evidence.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaOrg: "Total organization",
    honestTitle: "What DAHKA is not yet",
    honestBody: "Not yet a profitable group: €0.00 proven revenue, 0 sales, 0 paying customers. Computed readiness is neither a valuation nor a promise. Every deployment requires explicit authorization.",
    footerNote: "Evidence-dated mapping, no result promised on this page.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", blocked: "BLOCKED", absent: "ABSENT" },
    stepNames: stepNames(["Inventory", "Audit", "Back up", "Repair", "Develop", "Test and secure", "Monetize", "Validate", "Deploy"]),
  },
  ar: {
    metaTitle: "بناء DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "طريقة إلزامية في 9 خطوات مرسومة على الأدلة. الدخل المثبت: 0,00 €، لا تطبيق يعلن منتهيًا دون دليل.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "البناء خطوة بخطوة على الأدلة",
    lead: "تسع خطوات إلزامية: الجرد، التدقيق، النسخ الاحتياطي، الإصلاح، التطوير، الاختبار والتأمين، تحقيق الدخل، التحقق، النشر. خمسة عشر تطبيقًا مسجلًا، واحد في الإنتاج، ثلاثة عشر قيد العمل، واحد محجوب، صفر يعلن منتهيًا دون دليل. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة البناء",
    stepsLabel: "خطوات", readinessLabel: "جاهزية محسوبة",
    provenLabel: "مثبتة", preparedLabel: "محضرة", blockedLabel: "محجوبة",
    itemsLabel: "عنصرًا موثقًا", revenueLabel: "دخل مثبت",
    stepsTitle: "الخطوات التسع الإلزامية",
    methodTitle: "القاعدة",
    methodBody: "لا تعلن أبدًا تطبيقًا منتهيًا دون دليل تقني قابل للتحقق. لا تخترع أبدًا نتائج أو دخلًا أو نشرات. لا حذف مشروع أو بيانات، لا كتابة فوق، لا دفع أو DNS أو إنتاج دون إذن.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، أول رد من زبون محتمل، أول عملية بيع، إذن Workflows في GitHub وقرار CLIC DINO. يبقى تحقيق الدخل محجوبًا حتى تعبر هذه البوابات بالأدلة.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaOrg: "التنظيم الكلي",
    honestTitle: "ما لم تصبحه DAHKA بعد",
    honestBody: "ليست بعد مجموعة رابحة: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا. كل نشر يتطلب إذنًا صريحًا.",
    footerNote: "رسم على أدلة مؤرخة، لا نتيجة موعودة في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبتة", prepared: "محضرة", blocked: "محجوبة", absent: "غائبة" },
    stepNames: stepNames(["الجرد", "التدقيق", "النسخ الاحتياطي", "الإصلاح", "التطوير", "الاختبار والتأمين", "تحقيق الدخل", "التحقق", "النشر"]),
  },
  es: {
    metaTitle: "Construir DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "Método obligatorio en 9 pasos mapeado sobre pruebas. Ingresos probados: 0,00 €, ninguna app declarada terminada sin prueba.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Construir, paso a paso, sobre pruebas",
    lead: "Nueve pasos obligatorios: inventariar, auditar, respaldar, reparar, desarrollar, probar y asegurar, monetizar, validar, desplegar. Quince aplicaciones registradas, una en producción, trece en curso, una bloqueada, cero declaradas terminadas sin prueba. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado de la construcción",
    stepsLabel: "pasos", readinessLabel: "preparación calculada",
    provenLabel: "probados", preparedLabel: "preparados", blockedLabel: "bloqueados",
    itemsLabel: "elementos documentados", revenueLabel: "ingresos probados",
    stepsTitle: "Los 9 pasos obligatorios",
    methodTitle: "La regla",
    methodBody: "Nunca declarar una aplicación terminada sin prueba técnica verificable. Nunca inventar resultados, ingresos o despliegues. Sin borrado de proyectos ni datos, sin sobrescritura, sin pago, DNS ni producción sin autorización.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Estado de facturación por decidir, primera respuesta de prospecto, primera venta, permiso Workflows de GitHub y decisión CLIC DINO. La monetización sigue bloqueada hasta pasar estas puertas con pruebas.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaOrg: "Organización total",
    honestTitle: "Lo que DAHKA aún no es",
    honestBody: "Aún no un grupo rentable: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago. La preparación calculada no es valoración ni promesa. Cada despliegue exige autorización explícita.",
    footerNote: "Mapeo sobre pruebas fechadas, ningún resultado prometido en esta página.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", blocked: "BLOQUEADO", absent: "AUSENTE" },
    stepNames: stepNames(["Inventariar", "Auditar", "Respaldar", "Reparar", "Desarrollar", "Probar y asegurar", "Monetizar", "Validar", "Desplegar"]),
  },
  pt: {
    metaTitle: "Construir DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "Método obrigatório em 9 passos mapeado sobre provas. Receita provada: 0,00 €, nenhuma app declarada terminada sem prova.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Construir, passo a passo, sobre provas",
    lead: "Nove passos obrigatórios: inventariar, auditar, salvaguardar, reparar, desenvolver, testar e proteger, monetizar, validar, implantar. Quinze aplicações registadas, uma em produção, treze em curso, uma bloqueada, zero declaradas terminadas sem prova. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado da construção",
    stepsLabel: "passos", readinessLabel: "preparação calculada",
    provenLabel: "provados", preparedLabel: "preparados", blockedLabel: "bloqueados",
    itemsLabel: "elementos documentados", revenueLabel: "receita provada",
    stepsTitle: "Os 9 passos obrigatórios",
    methodTitle: "A regra",
    methodBody: "Nunca declarar uma aplicação terminada sem prova técnica verificável. Nunca inventar resultados, receita ou implantações. Sem eliminação de projetos nem dados, sem sobrescrita, sem pagamento, DNS nem produção sem autorização.",
    gatesTitle: "Portas por passar",
    gatesBody: "Estado de faturação por decidir, primeira resposta de prospeto, primeira venda, permissão Workflows do GitHub e decisão CLIC DINO. A monetização continua bloqueada até estas portas passarem com provas.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaOrg: "Organização total",
    honestTitle: "O que a DAHKA ainda não é",
    honestBody: "Ainda não um grupo rentável: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes. A preparação calculada não é avaliação nem promessa. Cada implantação exige autorização explícita.",
    footerNote: "Mapeamento sobre provas datadas, nenhum resultado prometido nesta página.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", blocked: "BLOQUEADO", absent: "AUSENTE" },
    stepNames: stepNames(["Inventariar", "Auditar", "Salvaguardar", "Reparar", "Desenvolver", "Testar e proteger", "Monetizar", "Validar", "Implantar"]),
  },
});

export function getBuildCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return BUILD_COPY[locale];
  if (locale === "ar" || locale === "dz") return BUILD_COPY.ar;
  return BUILD_COPY.fr;
}
