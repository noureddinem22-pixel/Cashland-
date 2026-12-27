// DAHKA GLOBAL TECHNOLOGY GROUP — organisation totale cartographiée sur
// preuves datées du 27/12/2026 : 15 applications au registre, revenus
// prouvés 0,00 €, 0 vente, 0 client payant. Une direction est une fonction
// documentée, pas une équipe salariée ; un agent spécialisé n'est pas
// autonome tant que la preuve manque. Rien ici n'envoie, ne facture,
// ne dépense ni ne promet un résultat.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const ORG_PATH = "/organisation-totale";
export const ORG_ES_PATH = "/es/organizacion-total";
export const ORG_PT_PATH = "/pt/organizacao-total";

const item = (id, status, path = null) => Object.freeze({ id, status, path });

// 20 directions : fonction prouvée, préparée, bloquée ou absente.
export const ORG_DIRECTIONS = Object.freeze([
  item("general", "prepared", "/nexus-control-tower"),
  item("engineering", "proven", "/systemes-mise-en-oeuvre"),
  item("research", "prepared", "/dahka-ai"),
  item("ai", "prepared", "/dahka-ai"),
  item("searchData", "prepared", "/guides"),
  item("cloud", "proven", "/plateforme-one-universe"),
  item("cybersecurity", "prepared", "/nexus-control-tower"),
  item("product", "proven", "/commerce-guardian"),
  item("commerce", "prepared", "/services"),
  item("marketing", "prepared", "/partenaires"),
  item("advertising", "blocked", "/affiliation"),
  item("marketplace", "prepared", "/dahka-exchange"),
  item("finance", "prepared", "/aura-capital"),
  item("capital", "prepared", "/aura-capital"),
  item("legal", "blocked", "/flux-financier"),
  item("hr", "absent"),
  item("support", "prepared", "/boalem-ai"),
  item("quality", "proven", "/nexus-control-tower"),
  item("operations", "proven", "/nexus-control-tower"),
  item("international", "prepared", "/revenus-international"),
]);

// 15 plateformes mappées sur l'existant, sans doublon ni invention.
export const ORG_PLATFORMS = Object.freeze([
  item("controlTower", "proven", "/nexus-control-tower"),
  item("engineeringAi", "prepared", "/systemes-mise-en-oeuvre"),
  item("dahkaSearch", "prepared", "/guides"),
  item("dahkaAi", "proven", "/dahka-ai"),
  item("dahkaCloud", "prepared", "/plateforme-one-universe"),
  item("dahkaDeveloper", "prepared", "/entreprises"),
  item("businessCloud", "prepared", "/nexus-business-ai"),
  item("repairAi", "proven", "/nexus-repair-ai"),
  item("boalemAi", "proven", "/boalem-ai"),
  item("dzirigpt", "prepared", "/dzirigpt-infinity"),
  item("auraAutomation", "prepared", "/aura-automation-hub"),
  item("auraCapital", "prepared", "/aura-capital"),
  item("dreaming", "prepared", "/dreaming"),
  item("dahkaAds", "blocked", "/affiliation"),
  item("clicDino", "blocked", "/apps/clic-dino"),
]);

// 15 moteurs commerciaux : offre prouvée, préparée, bloquée ou absente.
export const ORG_COMMERCIAL = Object.freeze([
  item("saas", "prepared", "/tarifs-commerce-guardian"),
  item("microSaas", "proven", "/commerce-guardian"),
  item("api", "prepared", "/entreprises"),
  item("aiAgents", "prepared", "/dahka-ai"),
  item("cloud", "prepared", "/plateforme-one-universe"),
  item("licences", "prepared", "/pricing"),
  item("whiteLabel", "absent"),
  item("marketplace", "prepared", "/dahka-exchange"),
  item("affiliation", "prepared", "/affiliation"),
  item("advertising", "blocked", "/affiliation"),
  item("automation", "prepared", "/aura-automation-hub"),
  item("digitalProducts", "proven", "/proofflow"),
  item("training", "absent"),
  item("b2bServices", "proven", "/services"),
  item("internationalDistribution", "prepared", "/revenus-international"),
]);

// 10 systèmes financiers centralisés dans AURA CAPITAL, données déclarées.
export const ORG_FINANCIAL = Object.freeze([
  item("realRevenue", "proven", "/aura-capital"),
  item("expenses", "prepared", "/aura-capital"),
  item("treasury", "prepared", "/aura-capital"),
  item("profits", "prepared", "/flux-financier"),
  item("subscriptions", "prepared", "/tarifs-commerce-guardian"),
  item("billing", "blocked", "/flux-financier"),
  item("margins", "proven", "/marge"),
  item("operatingCosts", "prepared", "/aura-capital"),
  item("forecasts", "prepared", "/flux-financier"),
  item("profitabilityByProduct", "prepared", "/moteur-revenus-global"),
]);

// 7 agents spécialisés : 0 autonome prouvé, présentés honnêtement.
export const ORG_AGENTS = Object.freeze([
  item("research", "prepared"),
  item("engineering", "prepared"),
  item("repair", "prepared"),
  item("tests", "proven"),
  item("security", "prepared"),
  item("commercial", "prepared"),
  item("financial", "prepared"),
]);

// Méthode obligatoire en 15 étapes, dans l'ordre.
export const ORG_METHOD = Object.freeze([
  "inventory", "access", "backup", "branches", "repair",
  "develop", "test", "secure", "document", "validate",
  "commercialize", "measureProfitability", "prepareDeploy",
  "deployAuthorized", "monitorImprove",
]);

// Indicateurs suivis : valeur prouvée ou null honnête, jamais inventée.
export const ORG_INDICATORS = Object.freeze([
  Object.freeze({ id: "functionalApps", value: 14, of: 15 }),
  Object.freeze({ id: "testsPassed", value: 1091 }),
  Object.freeze({ id: "availability", value: null }),
  Object.freeze({ id: "vulnerabilities", value: 0 }),
  Object.freeze({ id: "technicalCosts", value: 0 }),
  Object.freeze({ id: "payingCustomers", value: 0 }),
  Object.freeze({ id: "collectedRevenueCents", value: PROVEN_REVENUE_CENTS }),
  Object.freeze({ id: "mrrCents", value: 0 }),
  Object.freeze({ id: "arrCents", value: 0 }),
  Object.freeze({ id: "grossMargin", value: null }),
  Object.freeze({ id: "netProfit", value: null }),
  Object.freeze({ id: "acquisitionCost", value: null }),
  Object.freeze({ id: "retention", value: null }),
]);

function countByStatus(list) {
  const byStatus = { proven: 0, prepared: 0, blocked: 0, absent: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation organisationnelle déterministe : prouvé = 1, préparé = 0,5,
// bloqué ou absent = 0. Ce n'est ni une valorisation ni une promesse.
export function readinessScore(list) {
  if (!list.length) return null;
  const points = list.reduce(
    (sum, entry) =>
      sum + (entry.status === "proven" ? 1 : entry.status === "prepared" ? 0.5 : 0),
    0,
  );
  return Math.round((points / list.length) * 1000) / 10;
}

export function summarizeOrganization() {
  const groups = {
    directions: ORG_DIRECTIONS,
    platforms: ORG_PLATFORMS,
    commercial: ORG_COMMERCIAL,
    financial: ORG_FINANCIAL,
    agents: ORG_AGENTS,
  };
  const summary = {};
  for (const [name, list] of Object.entries(groups)) {
    summary[name] = {
      total: list.length,
      byStatus: countByStatus(list),
      readinessPct: readinessScore(list),
    };
  }
  const all = Object.values(groups).flat();
  return {
    ...summary,
    mappedTotal: all.length,
    mappedByStatus: countByStatus(all),
    readinessPct: readinessScore(all),
    methodSteps: ORG_METHOD.length,
    indicators: ORG_INDICATORS.length,
    autonomousAgentsProven: 0,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
    gates: [
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstReply", passed: false, owner: "market" },
      { id: "firstSale", passed: false, owner: "market" },
      { id: "adsApproved", passed: false, owner: "owner" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
    ],
  };
}

const directionNames = (names) =>
  Object.fromEntries(ORG_DIRECTIONS.map((entry, index) => [entry.id, names[index]]));

export const ORG_PLATFORM_NAMES = Object.freeze({
  controlTower: "NEXUS CONTROL TOWER",
  engineeringAi: "NEXUS ENGINEERING AI",
  dahkaSearch: "DAHKA SEARCH",
  dahkaAi: "DAHKA AI",
  dahkaCloud: "DAHKA CLOUD",
  dahkaDeveloper: "DAHKA DEVELOPER",
  businessCloud: "NEXUS BUSINESS CLOUD",
  repairAi: "NEXUS REPAIR AI",
  boalemAi: "BOALEM AI",
  dzirigpt: "DZIRIGPT INFINITY",
  auraAutomation: "AURA AUTOMATION HUB",
  auraCapital: "AURA CAPITAL",
  dreaming: "DREAMING MARKETPLACE",
  dahkaAds: "DAHKA ADS",
  clicDino: "CLIC DINO",
});

export const ORG_COPY = Object.freeze({
  fr: {
    metaTitle: "Organisation totale DAHKA | DAHKA",
    metaDescription: "20 directions, 15 plateformes, moteurs commerciaux et financiers cartographiés sur preuves. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA GLOBAL TECHNOLOGY GROUP · État honnête au 27 décembre 2026",
    title: "Une organisation, cartographiée sur preuves",
    lead: "Vingt directions, quinze plateformes, quinze moteurs commerciaux, dix systèmes financiers AURA et sept agents spécialisés, chacun prouvé, préparé, bloqué ou absent. Une direction est une fonction documentée, pas une équipe salariée. Revenus prouvés : 0,00 €, 0 vente, 0 client payant.",
    summaryTitle: "État de l'organisation",
    mappedLabel: "éléments cartographiés", readinessLabel: "préparation calculée",
    provenLabel: "prouvés", preparedLabel: "préparés", blockedLabel: "bloqués", absentLabel: "absents",
    revenueLabel: "revenus prouvés",
    directionsTitle: "Les 20 directions",
    platformsTitle: "Les 15 plateformes",
    methodTitle: "Méthode obligatoire en 15 étapes",
    methodBody: "Inventorier, vérifier les accès, sauvegarder, brancher, réparer, développer, tester, sécuriser, documenter, valider, commercialiser, mesurer la rentabilité, préparer le déploiement, déployer après autorisation, surveiller et améliorer. Aucune étape sautée, aucun déploiement sans autorisation.",
    indicatorsTitle: "Indicateurs suivis",
    indicatorsBody: "Applications fonctionnelles 14/15, tests réussis, vulnérabilités connues 0, coûts techniques 0 €, clients payants 0, revenus encaissés 0,00 €, MRR et ARR 0. Disponibilité, marge brute, bénéfice net, coût d'acquisition et fidélisation : non mesurés, affichés comme tels, jamais inventés.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Statut de facturation à trancher, première réponse prospect, première vente, approbation publicitaire et décision CLIC DINO. Tant qu'elles ne sont pas franchies sur preuves, l'organisation reste en préparation commerciale.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaAura: "AURA CAPITAL",
    honestTitle: "Ce que cette organisation n'est pas encore",
    honestBody: "Pas d'équipes salariées, pas d'agents autonomes prouvés, pas de chiffre d'affaires, pas de transaction réelle sans autorisation, aucune suppression de projet, aucun secret exposé. La préparation calculée n'est ni une valorisation ni une promesse de revenu.",
    footerNote: "Cartographie sur preuves datées, aucun résultat promis sur cette page.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉ", prepared: "PRÉPARÉ", blocked: "BLOQUÉ", absent: "ABSENT" },
    directionNames: directionNames([
      "Direction générale", "Ingénierie", "Recherche et innovation",
      "Intelligence artificielle", "Recherche et données", "Cloud",
      "Cybersécurité", "Développement produit", "Commerce", "Marketing",
      "Publicité", "Marketplace", "Finance", "Capital",
      "Juridique et conformité", "Ressources humaines", "Assistance client",
      "Qualité", "Exploitation", "Expansion internationale",
    ]),
  },
  en: {
    metaTitle: "DAHKA Total Organization | DAHKA",
    metaDescription: "20 departments, 15 platforms, commercial and financial engines mapped on evidence. Proven revenue: €0.00.",
    eyebrow: "DAHKA GLOBAL TECHNOLOGY GROUP · Honest state on 27 December 2026",
    title: "One organization, mapped on evidence",
    lead: "Twenty departments, fifteen platforms, fifteen commercial engines, ten AURA financial systems and seven specialized agents, each proven, prepared, blocked or absent. A department is a documented function, not a salaried team. Proven revenue: €0.00, 0 sales, 0 paying customers.",
    summaryTitle: "Organization state",
    mappedLabel: "mapped items", readinessLabel: "computed readiness",
    provenLabel: "proven", preparedLabel: "prepared", blockedLabel: "blocked", absentLabel: "absent",
    revenueLabel: "proven revenue",
    directionsTitle: "The 20 departments",
    platformsTitle: "The 15 platforms",
    methodTitle: "Mandatory 15-step method",
    methodBody: "Inventory, verify access, back up, branch, repair, develop, test, secure, document, validate, commercialize, measure profitability, prepare deployment, deploy after authorization, monitor and improve. No skipped step, no deployment without authorization.",
    indicatorsTitle: "Tracked indicators",
    indicatorsBody: "Functional apps 14/15, passing tests, known vulnerabilities 0, technical costs €0, paying customers 0, collected revenue €0.00, MRR and ARR 0. Availability, gross margin, net profit, acquisition cost and retention: unmeasured, shown as such, never invented.",
    gatesTitle: "Gates to pass",
    gatesBody: "Billing status to settle, first prospect reply, first sale, advertising approval and the CLIC DINO decision. Until they pass on evidence, the organization stays in commercial preparation.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaAura: "AURA CAPITAL",
    honestTitle: "What this organization is not yet",
    honestBody: "No salaried teams, no proven autonomous agents, no revenue, no real transaction without authorization, no project deletion, no exposed secret. Computed readiness is neither a valuation nor a revenue promise.",
    footerNote: "Evidence-dated mapping, no result promised on this page.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", blocked: "BLOCKED", absent: "ABSENT" },
    directionNames: directionNames([
      "General management", "Engineering", "Research and innovation",
      "Artificial intelligence", "Search and data", "Cloud",
      "Cybersecurity", "Product development", "Commerce", "Marketing",
      "Advertising", "Marketplace", "Finance", "Capital",
      "Legal and compliance", "Human resources", "Customer support",
      "Quality", "Operations", "International expansion",
    ]),
  },
  ar: {
    metaTitle: "التنظيم الكلي DAHKA | DAHKA",
    metaDescription: "20 إدارة، 15 منصة، محركات تجارية ومالية مرسومة على الأدلة. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA GLOBAL TECHNOLOGY GROUP · حالة صادقة في 27 ديسمبر 2026",
    title: "تنظيم واحد، مرسوم على الأدلة",
    lead: "عشرون إدارة، خمس عشرة منصة، خمسة عشر محركًا تجاريًا، عشرة أنظمة مالية AURA وسبعة وكلاء متخصصين، كل منها مثبت أو محضر أو محجوب أو غائب. الإدارة وظيفة موثقة لا فريق بأجر. الدخل المثبت: 0,00 €، 0 مبيعات، 0 زبائن دافعين.",
    summaryTitle: "حالة التنظيم",
    mappedLabel: "عنصرًا مرسومًا", readinessLabel: "جاهزية محسوبة",
    provenLabel: "مثبتة", preparedLabel: "محضرة", blockedLabel: "محجوبة", absentLabel: "غائبة",
    revenueLabel: "دخل مثبت",
    directionsTitle: "الإدارات العشرون",
    platformsTitle: "المنصات الخمس عشرة",
    methodTitle: "طريقة إلزامية في 15 خطوة",
    methodBody: "الجرد، التحقق من الوصول، النسخ الاحتياطي، الفروع، الإصلاح، التطوير، الاختبار، التأمين، التوثيق، التحقق، التسويق، قياس الربحية، تحضير النشر، النشر بعد الإذن، المراقبة والتحسين. لا خطوة متخطاة ولا نشر دون إذن.",
    indicatorsTitle: "المؤشرات المتتبعة",
    indicatorsBody: "تطبيقات عاملة 14/15، اختبارات ناجحة، ثغرات معروفة 0، تكاليف تقنية 0 €، زبائن دافعون 0، دخل محصل 0,00 €. التوفر والهامش والربح الصافي وتكلفة الاكتساب والاحتفاظ: غير مقاسة، تعرض كما هي ولا تخترع أبدًا.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، أول رد من زبون محتمل، أول عملية بيع، موافقة الإعلانات وقرار CLIC DINO. حتى تعبر بالأدلة يبقى التنظيم في التحضير التجاري.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaAura: "AURA CAPITAL",
    honestTitle: "ما لم يصبحه هذا التنظيم بعد",
    honestBody: "لا فرق بأجر، لا وكلاء مستقلون مثبتون، لا رقم أعمال، لا معاملة حقيقية دون إذن، لا حذف مشروع، لا سر مكشوف. الجاهزية المحسوبة ليست تقييمًا ولا وعد دخل.",
    footerNote: "رسم على أدلة مؤرخة، لا نتيجة موعودة في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبت", prepared: "محضر", blocked: "محجوب", absent: "غائب" },
    directionNames: directionNames([
      "الإدارة العامة", "الهندسة", "البحث والابتكار",
      "الذكاء الاصطناعي", "البحث والبيانات", "السحابة",
      "الأمن السيبراني", "تطوير المنتج", "التجارة", "التسويق",
      "الإعلانات", "السوق", "المالية", "رأس المال",
      "القانون والامتثال", "الموارد البشرية", "دعم الزبائن",
      "الجودة", "التشغيل", "التوسع الدولي",
    ]),
  },
  es: {
    metaTitle: "Organización total DAHKA | DAHKA",
    metaDescription: "20 direcciones, 15 plataformas, motores comerciales y financieros mapeados sobre pruebas. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA GLOBAL TECHNOLOGY GROUP · Estado honesto el 27 de diciembre de 2026",
    title: "Una organización, mapeada sobre pruebas",
    lead: "Veinte direcciones, quince plataformas, quince motores comerciales, diez sistemas financieros AURA y siete agentes especializados, cada uno probado, preparado, bloqueado o ausente. Una dirección es una función documentada, no un equipo asalariado. Ingresos probados: 0,00 €, 0 ventas, 0 clientes de pago.",
    summaryTitle: "Estado de la organización",
    mappedLabel: "elementos mapeados", readinessLabel: "preparación calculada",
    provenLabel: "probados", preparedLabel: "preparados", blockedLabel: "bloqueados", absentLabel: "ausentes",
    revenueLabel: "ingresos probados",
    directionsTitle: "Las 20 direcciones",
    platformsTitle: "Las 15 plataformas",
    methodTitle: "Método obligatorio en 15 pasos",
    methodBody: "Inventariar, verificar accesos, respaldar, ramificar, reparar, desarrollar, probar, asegurar, documentar, validar, comercializar, medir rentabilidad, preparar despliegue, desplegar tras autorización, vigilar y mejorar. Ningún paso saltado, ningún despliegue sin autorización.",
    indicatorsTitle: "Indicadores seguidos",
    indicatorsBody: "Aplicaciones funcionales 14/15, pruebas superadas, vulnerabilidades conocidas 0, costes técnicos 0 €, clientes de pago 0, ingresos cobrados 0,00 €, MRR y ARR 0. Disponibilidad, margen bruto, beneficio neto, coste de adquisición y retención: sin medir, mostrados como tales, nunca inventados.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Estado de facturación por decidir, primera respuesta de prospecto, primera venta, aprobación publicitaria y decisión CLIC DINO. Hasta pasarlas con pruebas, la organización sigue en preparación comercial.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaAura: "AURA CAPITAL",
    honestTitle: "Lo que esta organización aún no es",
    honestBody: "Sin equipos asalariados, sin agentes autónomos probados, sin facturación, sin transacción real sin autorización, sin borrado de proyectos, sin secretos expuestos. La preparación calculada no es valoración ni promesa de ingresos.",
    footerNote: "Mapeo sobre pruebas fechadas, ningún resultado prometido en esta página.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", blocked: "BLOQUEADO", absent: "AUSENTE" },
    directionNames: directionNames([
      "Dirección general", "Ingeniería", "Investigación e innovación",
      "Inteligencia artificial", "Búsqueda y datos", "Nube",
      "Ciberseguridad", "Desarrollo de producto", "Comercio", "Marketing",
      "Publicidad", "Marketplace", "Finanzas", "Capital",
      "Legal y cumplimiento", "Recursos humanos", "Atención al cliente",
      "Calidad", "Operaciones", "Expansión internacional",
    ]),
  },
  pt: {
    metaTitle: "Organização total DAHKA | DAHKA",
    metaDescription: "20 direções, 15 plataformas, motores comerciais e financeiros mapeados sobre provas. Receita provada: 0,00 €.",
    eyebrow: "DAHKA GLOBAL TECHNOLOGY GROUP · Estado honesto em 27 de dezembro de 2026",
    title: "Uma organização, mapeada sobre provas",
    lead: "Vinte direções, quinze plataformas, quinze motores comerciais, dez sistemas financeiros AURA e sete agentes especializados, cada um provado, preparado, bloqueado ou ausente. Uma direção é uma função documentada, não uma equipa assalariada. Receita provada: 0,00 €, 0 vendas, 0 clientes pagantes.",
    summaryTitle: "Estado da organização",
    mappedLabel: "elementos mapeados", readinessLabel: "preparação calculada",
    provenLabel: "provados", preparedLabel: "preparados", blockedLabel: "bloqueados", absentLabel: "ausentes",
    revenueLabel: "receita provada",
    directionsTitle: "As 20 direções",
    platformsTitle: "As 15 plataformas",
    methodTitle: "Método obrigatório em 15 passos",
    methodBody: "Inventariar, verificar acessos, salvaguardar, ramificar, reparar, desenvolver, testar, proteger, documentar, validar, comercializar, medir rentabilidade, preparar implantação, implantar após autorização, vigiar e melhorar. Nenhum passo saltado, nenhuma implantação sem autorização.",
    indicatorsTitle: "Indicadores seguidos",
    indicatorsBody: "Aplicações funcionais 14/15, testes aprovados, vulnerabilidades conhecidas 0, custos técnicos 0 €, clientes pagantes 0, receita cobrada 0,00 €, MRR e ARR 0. Disponibilidade, margem bruta, lucro líquido, custo de aquisição e retenção: não medidos, mostrados como tal, nunca inventados.",
    gatesTitle: "Portas por passar",
    gatesBody: "Estado de faturação por decidir, primeira resposta de prospeto, primeira venda, aprovação publicitária e decisão CLIC DINO. Até passarem com provas, a organização continua em preparação comercial.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaAura: "AURA CAPITAL",
    honestTitle: "O que esta organização ainda não é",
    honestBody: "Sem equipas assalariadas, sem agentes autónomos provados, sem faturação, sem transação real sem autorização, sem eliminação de projetos, sem segredos expostos. A preparação calculada não é avaliação nem promessa de receita.",
    footerNote: "Mapeamento sobre provas datadas, nenhum resultado prometido nesta página.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", blocked: "BLOQUEADO", absent: "AUSENTE" },
    directionNames: directionNames([
      "Direção geral", "Engenharia", "Investigação e inovação",
      "Inteligência artificial", "Pesquisa e dados", "Nuvem",
      "Cibersegurança", "Desenvolvimento de produto", "Comércio", "Marketing",
      "Publicidade", "Marketplace", "Finanças", "Capital",
      "Jurídico e conformidade", "Recursos humanos", "Apoio ao cliente",
      "Qualidade", "Operações", "Expansão internacional",
    ]),
  },
});

export function getOrgCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return ORG_COPY[locale];
  if (locale === "ar" || locale === "dz") return ORG_COPY.ar;
  return ORG_COPY.fr;
}
