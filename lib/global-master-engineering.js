// GLOBAL MASTER ENGINEERING MISSION DAHKA ONE UNIVERSE — cartographie
// prouvée des 40 systèmes demandés, preuves datées du 27/12/2026 :
// 15 applications au registre, suite 1 079 tests, revenus prouvés
// 0,00 €, 0 vente. Statuts honnêtes : proven (en production ou testé),
// prepared (construit ou documenté, non activé), blocked (décision ou
// gel du propriétaire), absent (aucune preuve). Aucun système inventé,
// aucun chiffre d'affaires inventé, aucune réussite déclarée sans preuve.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const GME_PATH = "/ingenierie-globale";
export const GME_ES_PATH = "/es/ingenieria-global";
export const GME_PT_PATH = "/pt/engenharia-global";

// Les 40 systèmes de la mission, mappés sur l'existant prouvé, sans doublon.
export const GME_SYSTEMS = Object.freeze([
  { id: "advancedAi", status: "prepared", branch: "dahkaAi", path: "/dahka-ai" },
  { id: "autonomousAgents", status: "prepared", branch: "dahkaAi", path: "/nexus-control-tower" },
  { id: "searchEngine", status: "proven", branch: "dahkaSearch", path: "/dreaming" },
  { id: "webCrawlIndex", status: "absent", branch: "dahkaSearch", path: "/ingenierie-globale" },
  { id: "knowledgeGraph", status: "absent", branch: "dahkaSearch", path: "/ingenierie-globale" },
  { id: "vectorSearch", status: "absent", branch: "dahkaSearch", path: "/ingenierie-globale" },
  { id: "distributedCompute", status: "absent", branch: "dahkaCloud", path: "/ingenierie-globale" },
  { id: "cloudInfra", status: "proven", branch: "dahkaCloud", path: "/plateforme-one-universe" },
  { id: "distributedStorage", status: "prepared", branch: "dahkaCloud", path: "/infrastructure-revenus" },
  { id: "dataProcessing", status: "proven", branch: "businessCloud", path: "/commerce-guardian" },
  { id: "realtimeAnalytics", status: "prepared", branch: "controlTower", path: "/nexus-control-tower" },
  { id: "cybersecurity", status: "prepared", branch: "engineering", path: "/trust-passport" },
  { id: "devopsAutomation", status: "proven", branch: "engineering", path: "/nexus-control-tower" },
  { id: "appMonitoring", status: "prepared", branch: "controlTower", path: "/nexus-control-tower" },
  { id: "aiSoftwareDev", status: "prepared", branch: "engineering", path: "/nexus-control-tower" },
  { id: "autoRepair", status: "prepared", branch: "engineering", path: "/nexus-repair-ai" },
  { id: "saasPlatforms", status: "prepared", branch: "businessCloud", path: "/tarifs-commerce-guardian" },
  { id: "microSaas", status: "proven", branch: "businessCloud", path: "/commerce-guardian" },
  { id: "marketplace", status: "prepared", branch: "dreaming", path: "/dahka-exchange" },
  { id: "sellableApis", status: "prepared", branch: "businessCloud", path: "/entreprises" },
  { id: "digitalAds", status: "prepared", branch: "businessCloud", path: "/generer-fonds" },
  { id: "affiliation", status: "prepared", branch: "businessCloud", path: "/affiliation" },
  { id: "ecommerce", status: "blocked", branch: "clicDino", path: "/dahka-one-universe" },
  { id: "subscriptions", status: "prepared", branch: "auraCapital", path: "/tarifs-commerce-guardian" },
  { id: "intlBilling", status: "blocked", branch: "auraCapital", path: "/flux-financier" },
  { id: "payments", status: "prepared", branch: "auraCapital", path: "/flux-financier" },
  { id: "salesManagement", status: "prepared", branch: "businessCloud", path: "/partenaires" },
  { id: "b2bProspecting", status: "prepared", branch: "businessCloud", path: "/systemes-mise-en-oeuvre" },
  { id: "intlSeo", status: "proven", branch: "businessCloud", path: "/guides" },
  { id: "contentGeneration", status: "prepared", branch: "dahkaAi", path: "/boalem-ai" },
  { id: "proAutomation", status: "prepared", branch: "auraAutomation", path: "/aura-automation-hub" },
  { id: "businessIntelligence", status: "prepared", branch: "businessCloud", path: "/nexus-business-ai" },
  { id: "financialAnalysis", status: "proven", branch: "auraCapital", path: "/aura-capital" },
  { id: "capitalManagement", status: "prepared", branch: "auraCapital", path: "/aura-capital" },
  { id: "treasury", status: "prepared", branch: "auraCapital", path: "/dahka-fin-log" },
  { id: "investmentAnalysis", status: "prepared", branch: "auraCapital", path: "/aura-capital" },
  { id: "riskManagement", status: "prepared", branch: "auraCapital", path: "/trust-passport" },
  { id: "financialForecasts", status: "prepared", branch: "auraCapital", path: "/dahka-fin-log" },
  { id: "intlDistribution", status: "proven", branch: "dreaming", path: "/revenus-international" },
  { id: "acquisitionRetention", status: "prepared", branch: "businessCloud", path: "/badge-dahka-score" },
]);

// Les 12 branches d'architecture de la mission.
export const GME_BRANCHES = Object.freeze([
  "controlTower", "engineering", "dahkaAi", "dahkaSearch", "dahkaCloud",
  "businessCloud", "dreaming", "auraAutomation", "auraCapital", "clicDino",
  "boalem", "dzirigpt",
]);

// Les 9 phases de la mission, état honnête au 27/12/2026.
export const GME_PHASES = Object.freeze([
  { id: "audit", status: "proven" },
  { id: "backupRepair", status: "proven" },
  { id: "build", status: "prepared" },
  { id: "autonomousIntel", status: "prepared" },
  { id: "monetization", status: "prepared" },
  { id: "intlExpansion", status: "prepared" },
  { id: "validation", status: "proven" },
  { id: "commercialization", status: "blocked" },
  { id: "delivery", status: "prepared" },
]);

const STATUS_WEIGHT = { proven: 100, prepared: 50, blocked: 10, absent: 0 };

function cleanCount(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.floor(number);
}

// Évaluation d'expansion sur signaux DÉCLARÉS : elle ordonne les portes
// à franchir, ne déploie rien, ne facture rien, ne promet aucun résultat.
export function assessExpansion(input = {}) {
  const replies = cleanCount(input.replies);
  const sales = cleanCount(input.sales);
  const subscribers = cleanCount(input.subscribers);
  const billingReady = input.billingReady === true;
  const adsenseApproved = input.adsenseApproved === true;

  const stage =
    subscribers > 0 ? "expand"
    : sales > 0 ? "retain"
    : replies > 0 ? "sell"
    : "prove";

  const actions = [];
  if (!billingReady) actions.push({ id: "settleBilling", owner: "owner", priority: 1 });
  if (stage === "prove") actions.push({ id: "earnFirstReply", owner: "agent", priority: 1 });
  if (stage === "sell") actions.push({ id: "closeFirstSale", owner: "agent", priority: 1 });
  if (stage === "retain") actions.push({ id: "convertToSubscription", owner: "agent", priority: 1 });
  if (stage === "expand") actions.push({ id: "openNextCircle", owner: "agent", priority: 2 });
  if (!adsenseApproved) actions.push({ id: "finishAdsense", owner: "owner", priority: 2 });
  actions.push({ id: "keepProving", owner: "agent", priority: 3 });
  actions.sort((a, b) => a.priority - b.priority);

  const flags = [];
  if (!billingReady) flags.push("BILLING_NOT_SETTLED");
  if (sales > 0 && !billingReady) flags.push("SALE_WITHOUT_BILLING");
  if (subscribers > 0) flags.push("RECURRING_REVENUE_DECLARED");

  return {
    declared: true,
    verified: false,
    deploysAnything: false,
    chargesMoney: false,
    stage, replies, sales, subscribers, billingReady, adsenseApproved,
    actions, flags,
    gates: [
      { id: "firstReply", passed: replies > 0 },
      { id: "billingSettled", passed: billingReady },
      { id: "firstSale", passed: sales > 0 },
      { id: "firstSubscriber", passed: subscribers > 0 },
      { id: "adsenseApproved", passed: adsenseApproved },
    ],
  };
}

// Exemple fictif étiqueté : 3 réponses, 0 vente, rien d'approuvé.
export const GME_EXAMPLE_INPUT = Object.freeze({
  replies: 3, sales: 0, subscribers: 0, billingReady: false, adsenseApproved: false,
});

export function summarizeGlobalMaster() {
  const byStatus = { proven: 0, prepared: 0, blocked: 0, absent: 0 };
  let weighted = 0;
  for (const system of GME_SYSTEMS) {
    byStatus[system.status] += 1;
    weighted += STATUS_WEIGHT[system.status];
  }
  const phasesByStatus = { proven: 0, prepared: 0, blocked: 0, absent: 0 };
  for (const phase of GME_PHASES) phasesByStatus[phase.status] += 1;
  return {
    systems: GME_SYSTEMS.length,
    byStatus,
    branches: GME_BRANCHES.length,
    phases: GME_PHASES.length,
    phasesByStatus,
    readinessPct: Math.round((weighted / GME_SYSTEMS.length) * 10) / 10,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    example: assessExpansion(GME_EXAMPLE_INPUT),
    exampleFictional: true,
  };
}

const SYSTEM_IDS = GME_SYSTEMS.map((system) => system.id);
const names = (list) => Object.fromEntries(SYSTEM_IDS.map((id, i) => [id, list[i]]));
const branchNames = (list) => Object.fromEntries(GME_BRANCHES.map((id, i) => [id, list[i]]));
const phaseNames = (list) => Object.fromEntries(GME_PHASES.map((phase, i) => [phase.id, list[i]]));

export const GME_COPY = Object.freeze({
  fr: {
    metaTitle: "Ingénierie globale DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "40 systèmes cartographiés sur preuves : prouvés, préparés, bloqués, absents. 12 branches, 9 phases. Revenus prouvés : 0,00 €.",
    eyebrow: "GLOBAL MASTER ENGINEERING · État honnête au 27 décembre 2026",
    title: "40 systèmes, une seule tour de contrôle",
    lead: "Cartographie prouvée des 40 systèmes de la mission, sans doublon ni invention : ce qui est en production, ce qui est préparé, ce qui est bloqué et ce qui n'existe pas encore. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État de l'écosystème",
    systemsLabel: "systèmes", provenLabel: "prouvés", preparedLabel: "préparés",
    blockedLabel: "bloqués", absentLabel: "absents", readinessLabel: "préparation pondérée",
    revenueLabel: "revenus prouvés",
    exampleTitle: "Évaluation d'expansion — exemple fictif étiqueté",
    exampleBody: "Exemple fictif : 3 réponses déclarées, 0 vente, facturation non tranchée, AdSense non approuvé. Étape calculée : vendre, avec la porte facturation à franchir par le propriétaire avant tout encaissement. Ni résultat réel, ni promesse.",
    systemsTitle: "Les 40 systèmes",
    branchesTitle: "Les 12 branches d'architecture",
    phasesTitle: "Les 9 phases",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaEngine: "Moteur de revenus", ctaTower: "Tour de contrôle",
    honestTitle: "Ce que cette page ne prétend pas",
    honestBody: "Aucun système absent n'est présenté comme existant, aucun agent autonome n'est déclaré actif, aucun chiffre d'affaires n'est inventé. L'expansion internationale attend la première vente prouvée du cercle francophone.",
    footerNote: "Statuts sur preuves datées, aucun résultat promis sur cette page.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉ", prepared: "PRÉPARÉ", blocked: "BLOQUÉ", absent: "ABSENT" },
    systemNames: names(["Intelligence artificielle avancée", "Agents IA autonomes", "Moteur de recherche", "Exploration et indexation Web", "Graphe de connaissances", "Recherche vectorielle", "Calcul distribué", "Infrastructure cloud", "Stockage distribué", "Traitement de données", "Analyse en temps réel", "Cybersécurité", "Automatisation DevOps", "Surveillance des applications", "Développement logiciel IA", "Réparation automatique", "Plateformes SaaS", "Micro-SaaS", "Marketplace", "API commercialisables", "Publicité numérique", "Affiliation", "Commerce électronique", "Gestion des abonnements", "Facturation internationale", "Paiements", "Gestion commerciale", "Prospection B2B", "SEO international", "Génération de contenu", "Automatisation professionnelle", "Intelligence économique", "Analyse financière", "Gestion du capital", "Gestion de trésorerie", "Analyse des investissements", "Gestion des risques", "Prévisions financières", "Distribution internationale", "Acquisition et fidélisation"]),
    branchNames: branchNames(["NEXUS CONTROL TOWER", "NEXUS ENGINEERING", "DAHKA AI", "DAHKA SEARCH", "DAHKA CLOUD", "NEXUS BUSINESS CLOUD", "DREAMING", "AURA AUTOMATION HUB", "AURA CAPITAL", "CLIC DINO", "BOALEM AI", "DZIRIGPT INFINITY"]),
    phaseNames: phaseNames(["Audit total", "Sauvegarde et réparation", "Construction", "Intelligence autonome", "Monétisation", "Expansion internationale", "Validation", "Commercialisation", "Livraison"]),
  },
  en: {
    metaTitle: "DAHKA ONE UNIVERSE Global Engineering | DAHKA",
    metaDescription: "40 systems mapped on proof: proven, prepared, blocked, absent. 12 branches, 9 phases. Proven revenue: €0.00.",
    eyebrow: "GLOBAL MASTER ENGINEERING · Honest state on 27 December 2026",
    title: "40 systems, one control tower",
    lead: "Proven map of the mission's 40 systems, no duplicates, no invention: what is in production, what is prepared, what is blocked and what does not exist yet. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Ecosystem state",
    systemsLabel: "systems", provenLabel: "proven", preparedLabel: "prepared",
    blockedLabel: "blocked", absentLabel: "absent", readinessLabel: "weighted readiness",
    revenueLabel: "proven revenue",
    exampleTitle: "Expansion assessment — labelled fictional example",
    exampleBody: "Fictional example: 3 declared replies, 0 sales, billing not settled, AdSense not approved. Computed stage: sell, with the billing gate for the owner before any collection. Neither a real result nor a promise.",
    systemsTitle: "The 40 systems",
    branchesTitle: "The 12 architecture branches",
    phasesTitle: "The 9 phases",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaEngine: "Revenue engine", ctaTower: "Control tower",
    honestTitle: "What this page does not claim",
    honestBody: "No absent system is presented as existing, no autonomous agent is declared active, no revenue is invented. International expansion waits for the first proven sale in the francophone circle.",
    footerNote: "Statuses on dated proof, no result promised on this page.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", blocked: "BLOCKED", absent: "ABSENT" },
    systemNames: names(["Advanced artificial intelligence", "Autonomous AI agents", "Search engine", "Web crawling and indexing", "Knowledge graph", "Vector search", "Distributed computing", "Cloud infrastructure", "Distributed storage", "Data processing", "Real-time analytics", "Cybersecurity", "DevOps automation", "Application monitoring", "AI software development", "Automatic repair", "SaaS platforms", "Micro-SaaS", "Marketplace", "Sellable APIs", "Digital advertising", "Affiliation", "E-commerce", "Subscription management", "International billing", "Payments", "Sales management", "B2B prospecting", "International SEO", "Content generation", "Professional automation", "Business intelligence", "Financial analysis", "Capital management", "Treasury management", "Investment analysis", "Risk management", "Financial forecasts", "International distribution", "Acquisition and retention"]),
    branchNames: branchNames(["NEXUS CONTROL TOWER", "NEXUS ENGINEERING", "DAHKA AI", "DAHKA SEARCH", "DAHKA CLOUD", "NEXUS BUSINESS CLOUD", "DREAMING", "AURA AUTOMATION HUB", "AURA CAPITAL", "CLIC DINO", "BOALEM AI", "DZIRIGPT INFINITY"]),
    phaseNames: phaseNames(["Total audit", "Backup and repair", "Build", "Autonomous intelligence", "Monetization", "International expansion", "Validation", "Commercialization", "Delivery"]),
  },
  ar: {
    metaTitle: "الهندسة العالمية DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "40 نظامًا مرسومة على الأدلة: مثبتة، محضرة، محجوبة، غائبة. 12 فرعًا، 9 مراحل. الدخل المثبت: 0,00 €.",
    eyebrow: "الهندسة العالمية الرئيسية · حالة صادقة في 27 ديسمبر 2026",
    title: "40 نظامًا، برج تحكم واحد",
    lead: "خريطة مثبتة لأنظمة المهمة الأربعين، دون تكرار أو اختراع: ما هو في الإنتاج، وما هو محضر، وما هو محجوب، وما لا يوجد بعد. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة النظام البيئي",
    systemsLabel: "أنظمة", provenLabel: "مثبتة", preparedLabel: "محضرة",
    blockedLabel: "محجوبة", absentLabel: "غائبة", readinessLabel: "جاهزية مرجحة",
    revenueLabel: "دخل مثبت",
    exampleTitle: "تقييم التوسع — مثال خيالي موسوم",
    exampleBody: "مثال خيالي: 3 ردود معلنة، 0 مبيعات، فوترة غير محسومة، AdSense غير معتمد. المرحلة المحسوبة: البيع، مع بوابة فوترة يعبرها المالك قبل أي تحصيل. ليست نتيجة حقيقية ولا وعدًا.",
    systemsTitle: "الأنظمة الأربعون",
    branchesTitle: "فروع الهندسة الاثنا عشر",
    phasesTitle: "المراحل التسع",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaEngine: "محرك الدخل", ctaTower: "برج التحكم",
    honestTitle: "ما لا تدعيه هذه الصفحة",
    honestBody: "لا نظام غائب يُقدَّم كموجود، لا وكيل مستقل يُعلن نشطًا، لا دخل مخترع. التوسع الدولي ينتظر أول بيع مثبت في الدائرة الفرنكوفونية.",
    footerNote: "حالات على أدلة مؤرخة، لا نتيجة موعودة في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبت", prepared: "محضر", blocked: "محجوب", absent: "غائب" },
    systemNames: names(["ذكاء اصطناعي متقدم", "وكلاء ذكاء مستقلون", "محرك بحث", "استكشاف وفهرسة الويب", "رسم المعرفة", "بحث متجهي", "حوسبة موزعة", "بنية سحابية", "تخزين موزع", "معالجة البيانات", "تحليل فوري", "أمن سيبراني", "أتمتة DevOps", "مراقبة التطبيقات", "تطوير برمجيات بالذكاء", "إصلاح تلقائي", "منصات SaaS", "Micro-SaaS", "سوق", "واجهات قابلة للبيع", "إعلان رقمي", "تسويق بالعمولة", "تجارة إلكترونية", "إدارة الاشتراكات", "فوترة دولية", "مدفوعات", "إدارة تجارية", "استقطاب B2B", "SEO دولي", "توليد المحتوى", "أتمتة مهنية", "ذكاء اقتصادي", "تحليل مالي", "إدارة رأس المال", "إدارة الخزينة", "تحليل الاستثمارات", "إدارة المخاطر", "توقعات مالية", "توزيع دولي", "اكتساب واحتفاظ"]),
    branchNames: branchNames(["NEXUS CONTROL TOWER", "NEXUS ENGINEERING", "DAHKA AI", "DAHKA SEARCH", "DAHKA CLOUD", "NEXUS BUSINESS CLOUD", "DREAMING", "AURA AUTOMATION HUB", "AURA CAPITAL", "CLIC DINO", "BOALEM AI", "DZIRIGPT INFINITY"]),
    phaseNames: phaseNames(["تدقيق شامل", "حفظ وإصلاح", "بناء", "ذكاء مستقل", "تحقيق الدخل", "توسع دولي", "تحقق", "تسويق تجاري", "تسليم"]),
  },
  es: {
    metaTitle: "Ingeniería global DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "40 sistemas mapeados sobre pruebas: probados, preparados, bloqueados, ausentes. 12 ramas, 9 fases. Ingresos probados: 0,00 €.",
    eyebrow: "GLOBAL MASTER ENGINEERING · Estado honesto el 27 de diciembre de 2026",
    title: "40 sistemas, una sola torre de control",
    lead: "Mapa probado de los 40 sistemas de la misión, sin duplicados ni invención: lo que está en producción, lo preparado, lo bloqueado y lo que aún no existe. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del ecosistema",
    systemsLabel: "sistemas", provenLabel: "probados", preparedLabel: "preparados",
    blockedLabel: "bloqueados", absentLabel: "ausentes", readinessLabel: "preparación ponderada",
    revenueLabel: "ingresos probados",
    exampleTitle: "Evaluación de expansión — ejemplo ficticio etiquetado",
    exampleBody: "Ejemplo ficticio: 3 respuestas declaradas, 0 ventas, facturación sin decidir, AdSense no aprobado. Etapa calculada: vender, con la puerta de facturación para el propietario antes de cualquier cobro. Ni resultado real ni promesa.",
    systemsTitle: "Los 40 sistemas",
    branchesTitle: "Las 12 ramas de arquitectura",
    phasesTitle: "Las 9 fases",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaEngine: "Motor de ingresos", ctaTower: "Torre de control",
    honestTitle: "Lo que esta página no pretende",
    honestBody: "Ningún sistema ausente se presenta como existente, ningún agente autónomo se declara activo, ningún ingreso se inventa. La expansión internacional espera la primera venta probada del círculo francófono.",
    footerNote: "Estados sobre pruebas fechadas, ningún resultado prometido en esta página.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", blocked: "BLOQUEADO", absent: "AUSENTE" },
    systemNames: names(["Inteligencia artificial avanzada", "Agentes IA autónomos", "Motor de búsqueda", "Exploración e indexación web", "Grafo de conocimiento", "Búsqueda vectorial", "Cálculo distribuido", "Infraestructura cloud", "Almacenamiento distribuido", "Tratamiento de datos", "Análisis en tiempo real", "Ciberseguridad", "Automatización DevOps", "Supervisión de aplicaciones", "Desarrollo de software IA", "Reparación automática", "Plataformas SaaS", "Micro-SaaS", "Marketplace", "API comercializables", "Publicidad digital", "Afiliación", "Comercio electrónico", "Gestión de suscripciones", "Facturación internacional", "Pagos", "Gestión comercial", "Prospección B2B", "SEO internacional", "Generación de contenido", "Automatización profesional", "Inteligencia económica", "Análisis financiero", "Gestión del capital", "Gestión de tesorería", "Análisis de inversiones", "Gestión de riesgos", "Previsiones financieras", "Distribución internacional", "Adquisición y fidelización"]),
    branchNames: branchNames(["NEXUS CONTROL TOWER", "NEXUS ENGINEERING", "DAHKA AI", "DAHKA SEARCH", "DAHKA CLOUD", "NEXUS BUSINESS CLOUD", "DREAMING", "AURA AUTOMATION HUB", "AURA CAPITAL", "CLIC DINO", "BOALEM AI", "DZIRIGPT INFINITY"]),
    phaseNames: phaseNames(["Auditoría total", "Copia y reparación", "Construcción", "Inteligencia autónoma", "Monetización", "Expansión internacional", "Validación", "Comercialización", "Entrega"]),
  },
  pt: {
    metaTitle: "Engenharia global DAHKA ONE UNIVERSE | DAHKA",
    metaDescription: "40 sistemas mapeados sobre provas: provados, preparados, bloqueados, ausentes. 12 ramos, 9 fases. Receita provada: 0,00 €.",
    eyebrow: "GLOBAL MASTER ENGINEERING · Estado honesto em 27 de dezembro de 2026",
    title: "40 sistemas, uma só torre de controlo",
    lead: "Mapa provado dos 40 sistemas da missão, sem duplicados nem invenção: o que está em produção, o preparado, o bloqueado e o que ainda não existe. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do ecossistema",
    systemsLabel: "sistemas", provenLabel: "provados", preparedLabel: "preparados",
    blockedLabel: "bloqueados", absentLabel: "ausentes", readinessLabel: "preparação ponderada",
    revenueLabel: "receita provada",
    exampleTitle: "Avaliação de expansão — exemplo fictício rotulado",
    exampleBody: "Exemplo fictício: 3 respostas declaradas, 0 vendas, faturação por decidir, AdSense não aprovado. Etapa calculada: vender, com a porta de faturação para o proprietário antes de qualquer cobrança. Nem resultado real nem promessa.",
    systemsTitle: "Os 40 sistemas",
    branchesTitle: "Os 12 ramos de arquitetura",
    phasesTitle: "As 9 fases",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaEngine: "Motor de receitas", ctaTower: "Torre de controlo",
    honestTitle: "O que esta página não pretende",
    honestBody: "Nenhum sistema ausente é apresentado como existente, nenhum agente autónomo é declarado ativo, nenhuma receita é inventada. A expansão internacional espera a primeira venda provada do círculo francófono.",
    footerNote: "Estados sobre provas datadas, nenhum resultado prometido nesta página.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", blocked: "BLOQUEADO", absent: "AUSENTE" },
    systemNames: names(["Inteligência artificial avançada", "Agentes IA autónomos", "Motor de pesquisa", "Exploração e indexação web", "Grafo de conhecimento", "Pesquisa vetorial", "Cálculo distribuído", "Infraestrutura cloud", "Armazenamento distribuído", "Tratamento de dados", "Análise em tempo real", "Cibersegurança", "Automatização DevOps", "Supervisão de aplicações", "Desenvolvimento de software IA", "Reparação automática", "Plataformas SaaS", "Micro-SaaS", "Marketplace", "API comercializáveis", "Publicidade digital", "Afiliação", "Comércio eletrónico", "Gestão de subscrições", "Faturação internacional", "Pagamentos", "Gestão comercial", "Prospeção B2B", "SEO internacional", "Geração de conteúdo", "Automatização profissional", "Inteligência económica", "Análise financeira", "Gestão do capital", "Gestão de tesouraria", "Análise de investimentos", "Gestão de riscos", "Previsões financeiras", "Distribuição internacional", "Aquisição e fidelização"]),
    branchNames: branchNames(["NEXUS CONTROL TOWER", "NEXUS ENGINEERING", "DAHKA AI", "DAHKA SEARCH", "DAHKA CLOUD", "NEXUS BUSINESS CLOUD", "DREAMING", "AURA AUTOMATION HUB", "AURA CAPITAL", "CLIC DINO", "BOALEM AI", "DZIRIGPT INFINITY"]),
    phaseNames: phaseNames(["Auditoria total", "Cópia e reparação", "Construção", "Inteligência autónoma", "Monetização", "Expansão internacional", "Validação", "Comercialização", "Entrega"]),
  },
});

export function getGmeCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return GME_COPY[locale];
  if (locale === "ar" || locale === "dz") return GME_COPY.ar;
  return GME_COPY.fr;
}
