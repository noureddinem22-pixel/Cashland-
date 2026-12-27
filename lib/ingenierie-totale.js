// INGÉNIERIE TOTALE DAHKA — état honnête au 27/12/2026 :
// 15 applications, suite de référence 1 125 tests, revenus
// prouvés 0,00 €, 0 vente, 0 application déclarée terminée.
// Chaque domaine est classé sur preuves, jamais sur intention.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const ENGINEERING_PATH = "/ingenierie-totale";
export const ENGINEERING_ES_PATH = "/es/ingenieria-total";
export const ENGINEERING_PT_PATH = "/pt/engenharia-total";

const domain = (id, status, path, documented, total) =>
  Object.freeze({ id, status, path, documented, total });

// 10 domaines d'ingénierie, sans doublon avec les pages existantes :
// cette page relie les preuves, elle ne les remplace pas.
export const ENGINEERING_DOMAINS = Object.freeze([
  domain("architecture", "confirmed", "/schema-architecture", 4, 4),
  domain("code", "confirmed", "/dahka-one-universe", 4, 4),
  domain("tests", "confirmed", "/audit-finalisation", 4, 4),
  domain("security", "prepared", "/centre-unifie", 2, 4),
  domain("data", "prepared", "/nexus-control-tower", 2, 4),
  domain("deployment", "confirmed", "/developpement-integral", 4, 4),
  domain("observability", "prepared", "/nexus-control-tower", 2, 4),
  domain("accessibility", "prepared", "/finition-experte", 2, 4),
  domain("monetization", "blocked", "/generer-fonds", 1, 4),
  domain("commercial", "prepared", "/systemes-mise-en-oeuvre", 2, 4),
]);

function countByStatus(list) {
  const byStatus = { confirmed: 0, prepared: 0, blocked: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : confirmé = 1, préparé = 0,5, bloqué = 0.
export function engineeringReadiness(list = ENGINEERING_DOMAINS) {
  if (!list.length) return null;
  const points = list.reduce(
    (sum, entry) =>
      sum + (entry.status === "confirmed" ? 1 : entry.status === "prepared" ? 0.5 : 0),
    0,
  );
  return Math.round((points / list.length) * 1000) / 10;
}

export function summarizeEngineering() {
  return {
    domains: ENGINEERING_DOMAINS.length,
    byStatus: countByStatus(ENGINEERING_DOMAINS),
    readinessPct: engineeringReadiness(),
    documentedElements: ENGINEERING_DOMAINS.reduce((sum, e) => sum + e.documented, 0),
    totalElements: ENGINEERING_DOMAINS.reduce((sum, e) => sum + e.total, 0),
    applications: 15,
    inProduction: 1,
    inProgress: 13,
    blockedApps: 1,
    finishedApps: 0,
    checklistProven: 110,
    checklistTotal: 210,
    baselineTests: 1125,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
    gates: [
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstSale", passed: false, owner: "market" },
      { id: "monitoringWeek", passed: false, owner: "proof" },
      { id: "workflowsPermission", passed: false, owner: "owner" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
    ],
  };
}

// Prochaine action déterministe sur signaux déclarés ; aucun signal
// ne déclenche envoi, facture, paiement ou déploiement.
export function nextEngineeringAction(signals = {}) {
  if (!signals.billingSettled) {
    return { domainId: "monetization", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { domainId: "commercial", gate: "firstSale", owner: "market" };
  }
  if (!signals.monitoringWeek) {
    return { domainId: "observability", gate: "monitoringWeek", owner: "proof" };
  }
  return { domainId: "code", gate: null, owner: "agent" };
}

const domainNames = (names) =>
  Object.fromEntries(ENGINEERING_DOMAINS.map((entry, index) => [entry.id, names[index]]));

export const ENGINEERING_COPY = Object.freeze({
  fr: {
    metaTitle: "Ingénierie totale | DAHKA",
    metaDescription: "Dix domaines d'ingénierie DAHKA classés sur preuves. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Ingénierie totale DAHKA",
    lead: "Faire tout comme un ingénieur : architecture, code, tests, sécurité, données, déploiement, observabilité, accessibilité, monétisation et commercial, classés sur preuves datées. Revenus prouvés : 0,00 €, 0 vente, 0 application déclarée terminée.",
    summaryTitle: "État de l'ingénierie",
    domainsLabel: "domaines", readinessLabel: "préparation calculée",
    confirmedLabel: "confirmés", preparedLabel: "préparés", blockedLabel: "bloqué",
    revenueLabel: "revenus prouvés",
    domainsTitle: "Les 10 domaines d'ingénierie",
    methodTitle: "Méthode d'ingénieur",
    methodBody: "Détecter, diagnostiquer, sauvegarder, corriger, tester, valider, documenter la preuve, puis passer au suivant. Architecture, code, tests et déploiement sont confirmés par les livraisons vérifiées ; sécurité, données, observabilité, accessibilité et commercial sont préparés ; la monétisation reste bloquée par le statut de facturation à trancher.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Trancher le statut de facturation, réaliser la première vente dès les lots de prospects du 28 décembre, prouver une semaine de monitoring datée, obtenir la permission Workflows et décider du sort de CLIC DINO.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaSchema: "Schéma d'architecture",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "L'ingénierie ne crée pas de clients : 0,00 € de revenus prouvés, 0 vente, 0 client payant. La préparation calculée n'est ni une valorisation ni une promesse de revenu.",
    footerNote: "Domaines classés sur preuves datées, sans résultat inventé.",
    backHome: "Accueil",
    statuses: { confirmed: "CONFIRMÉ", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    domainNames: domainNames(["Architecture", "Code", "Tests", "Sécurité", "Données", "Déploiement", "Observabilité", "Accessibilité", "Monétisation", "Commercial"]),
  },
  en: {
    metaTitle: "Total engineering | DAHKA",
    metaDescription: "Ten DAHKA engineering domains classified on evidence. Proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "DAHKA total engineering",
    lead: "Doing everything like an engineer: architecture, code, tests, security, data, deployment, observability, accessibility, monetization and commercial, classified on dated evidence. Proven revenue: €0.00, 0 sales, 0 apps declared finished.",
    summaryTitle: "Engineering state",
    domainsLabel: "domains", readinessLabel: "computed readiness",
    confirmedLabel: "confirmed", preparedLabel: "prepared", blockedLabel: "blocked",
    revenueLabel: "proven revenue",
    domainsTitle: "The 10 engineering domains",
    methodTitle: "Engineering method",
    methodBody: "Detect, diagnose, back up, fix, test, validate, document the proof, then move on. Architecture, code, tests and deployment are confirmed by verified deliveries; security, data, observability, accessibility and commercial are prepared; monetization stays blocked by the billing status still to settle.",
    gatesTitle: "Gates to pass",
    gatesBody: "Settle the billing status, make the first sale from the 28 December prospect batches, prove a dated monitoring week, obtain the Workflows permission and decide CLIC DINO's fate.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaSchema: "Architecture diagram",
    honestTitle: "What honestly remains",
    honestBody: "Engineering does not create customers: €0.00 proven revenue, 0 sales, 0 paying customers. Computed readiness is neither a valuation nor a revenue promise.",
    footerNote: "Domains classified on dated evidence, no invented result.",
    backHome: "Home",
    statuses: { confirmed: "CONFIRMED", prepared: "PREPARED", blocked: "BLOCKED" },
    domainNames: domainNames(["Architecture", "Code", "Tests", "Security", "Data", "Deployment", "Observability", "Accessibility", "Monetization", "Commercial"]),
  },
  ar: {
    metaTitle: "الهندسة الكاملة | DAHKA",
    metaDescription: "عشرة مجالات هندسية في DAHKA مصنفة على الأدلة. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "الهندسة الكاملة DAHKA",
    lead: "العمل كمهندس: الهندسة، الكود، الاختبارات، الأمن، البيانات، النشر، المراقبة، إمكانية الوصول، تحقيق الدخل والتجاري، مصنفة على أدلة مؤرخة. الدخل المثبت: 0,00 €، 0 مبيعات، 0 تطبيقات تعلن منتهية.",
    summaryTitle: "حالة الهندسة",
    domainsLabel: "مجالات", readinessLabel: "جاهزية محسوبة",
    confirmedLabel: "مؤكدة", preparedLabel: "محضرة", blockedLabel: "محجوب",
    revenueLabel: "دخل مثبت",
    domainsTitle: "المجالات الهندسية العشرة",
    methodTitle: "طريقة المهندس",
    methodBody: "الكشف، التشخيص، النسخ الاحتياطي، الإصلاح، الاختبار، التحقق، توثيق الدليل، ثم الانتقال للتالي. الهندسة والكود والاختبارات والنشر مؤكدة بالتسليمات المتحقق منها؛ الأمن والبيانات والمراقبة وإمكانية الوصول والتجاري محضرة؛ تحقيق الدخل يبقى محجوبًا بوضع الفوترة الذي يجب حسمه.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، تحقيق أول عملية بيع من دفعات 28 ديسمبر، إثبات أسبوع مراقبة مؤرخ، الحصول على إذن Workflows وحسم مصير CLIC DINO.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaSchema: "مخطط الهندسة",
    honestTitle: "ما يبقى بصدق",
    honestBody: "الهندسة لا تخلق زبائن: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا بالدخل.",
    footerNote: "مجالات مصنفة على أدلة مؤرخة، دون نتيجة مخترعة.",
    backHome: "الرئيسية",
    statuses: { confirmed: "مؤكد", prepared: "محضر", blocked: "محجوب" },
    domainNames: domainNames(["الهندسة", "الكود", "الاختبارات", "الأمن", "البيانات", "النشر", "المراقبة", "إمكانية الوصول", "تحقيق الدخل", "التجاري"]),
  },
  es: {
    metaTitle: "Ingeniería total | DAHKA",
    metaDescription: "Diez dominios de ingeniería DAHKA clasificados sobre pruebas. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Ingeniería total DAHKA",
    lead: "Hacer todo como un ingeniero: arquitectura, código, pruebas, seguridad, datos, despliegue, observabilidad, accesibilidad, monetización y comercial, clasificados sobre pruebas fechadas. Ingresos probados: 0,00 €, 0 ventas, 0 aplicaciones declaradas terminadas.",
    summaryTitle: "Estado de la ingeniería",
    domainsLabel: "dominios", readinessLabel: "preparación calculada",
    confirmedLabel: "confirmados", preparedLabel: "preparados", blockedLabel: "bloqueado",
    revenueLabel: "ingresos probados",
    domainsTitle: "Los 10 dominios de ingeniería",
    methodTitle: "Método de ingeniero",
    methodBody: "Detectar, diagnosticar, respaldar, corregir, probar, validar, documentar la prueba y seguir. Arquitectura, código, pruebas y despliegue están confirmados por entregas verificadas; seguridad, datos, observabilidad, accesibilidad y comercial están preparados; la monetización sigue bloqueada por el estado de facturación por decidir.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Decidir el estado de facturación, lograr la primera venta desde los lotes del 28 de diciembre, probar una semana de monitoreo fechada, obtener el permiso Workflows y decidir el destino de CLIC DINO.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaSchema: "Esquema de arquitectura",
    honestTitle: "Lo que honestamente queda",
    honestBody: "La ingeniería no crea clientes: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago. La preparación calculada no es valoración ni promesa de ingresos.",
    footerNote: "Dominios clasificados sobre pruebas fechadas, sin resultado inventado.",
    backHome: "Inicio",
    statuses: { confirmed: "CONFIRMADO", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    domainNames: domainNames(["Arquitectura", "Código", "Pruebas", "Seguridad", "Datos", "Despliegue", "Observabilidad", "Accesibilidad", "Monetización", "Comercial"]),
  },
  pt: {
    metaTitle: "Engenharia total | DAHKA",
    metaDescription: "Dez domínios de engenharia DAHKA classificados sobre provas. Receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Engenharia total DAHKA",
    lead: "Fazer tudo como um engenheiro: arquitetura, código, testes, segurança, dados, implantação, observabilidade, acessibilidade, monetização e comercial, classificados sobre provas datadas. Receita provada: 0,00 €, 0 vendas, 0 aplicações declaradas terminadas.",
    summaryTitle: "Estado da engenharia",
    domainsLabel: "domínios", readinessLabel: "preparação calculada",
    confirmedLabel: "confirmados", preparedLabel: "preparados", blockedLabel: "bloqueado",
    revenueLabel: "receita provada",
    domainsTitle: "Os 10 domínios de engenharia",
    methodTitle: "Método de engenheiro",
    methodBody: "Detetar, diagnosticar, salvaguardar, corrigir, testar, validar, documentar a prova e avançar. Arquitetura, código, testes e implantação estão confirmados por entregas verificadas; segurança, dados, observabilidade, acessibilidade e comercial estão preparados; a monetização continua bloqueada pelo estado de faturação por decidir.",
    gatesTitle: "Portas por passar",
    gatesBody: "Decidir o estado de faturação, conseguir a primeira venda desde os lotes de 28 de dezembro, provar uma semana de monitorização datada, obter a permissão Workflows e decidir o destino de CLIC DINO.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaSchema: "Esquema de arquitetura",
    honestTitle: "O que honestamente resta",
    honestBody: "A engenharia não cria clientes: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes. A preparação calculada não é avaliação nem promessa de receita.",
    footerNote: "Domínios classificados sobre provas datadas, sem resultado inventado.",
    backHome: "Início",
    statuses: { confirmed: "CONFIRMADO", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    domainNames: domainNames(["Arquitetura", "Código", "Testes", "Segurança", "Dados", "Implantação", "Observabilidade", "Acessibilidade", "Monetização", "Comercial"]),
  },
});

export function getEngineeringCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return ENGINEERING_COPY[locale];
  if (locale === "ar" || locale === "dz") return ENGINEERING_COPY.ar;
  return ENGINEERING_COPY.fr;
}
