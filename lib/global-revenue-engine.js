// DAHKA GLOBAL TECHNOLOGY & REVENUE ENGINE — cartographie honnête sur
// preuves datées du 27/12/2026. 15 applications au registre, revenus
// prouvés 0,00 €, 0 vente. Les 8 produits prioritaires sont mappés sur
// l'existant sans doublon ; les 7 capacités IA sont locales/déterministes
// ou préparées, jamais présentées comme autonomes réelles. Aucune
// transaction, aucun prix inventé, aucune prévision présentée comme un fait.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const REVENUE_ENGINE_PATH = "/moteur-revenus-global";
export const REVENUE_ENGINE_ES_PATH = "/es/motor-global-ingresos";
export const REVENUE_ENGINE_PT_PATH = "/pt/motor-global-receitas";

// 8 produits prioritaires, mappés sur l'existant prouvé, sans doublon.
export const ENGINE_PRODUCTS = Object.freeze([
  { id: "repair", status: "proven", path: "/nexus-repair-ai", monetization: "quote" },
  { id: "businessCloud", status: "prepared", path: "/nexus-business-ai", monetization: "quote" },
  { id: "boalemGlobal", status: "prepared", path: "/boalem-ai", monetization: "quote" },
  { id: "apiFactory", status: "prepared", path: "/entreprises", monetization: "usage" },
  { id: "auraCapital", status: "proven", path: "/aura-capital", monetization: "freemium" },
  { id: "dreamingMarketplace", status: "prepared", path: "/dreaming", monetization: "commission" },
  { id: "auraAutomation", status: "prepared", path: "/aura-automation-hub", monetization: "quote" },
  { id: "digitalFactory", status: "prepared", path: "/plateforme-one-universe", monetization: "licence" },
]);

// 7 capacités IA : locales/déterministes prouvées ou préparées.
// Aucune n'est autonome réelle ; aucune ne décide d'une dépense.
export const ENGINE_AI_CAPABILITIES = Object.freeze([
  { id: "marketScanner", status: "prepared", autonomous: false },
  { id: "productBuilder", status: "prepared", autonomous: false },
  { id: "testingEngine", status: "proven", autonomous: false },
  { id: "securityIntelligence", status: "prepared", autonomous: false },
  { id: "acquisitionAi", status: "prepared", autonomous: false },
  { id: "revenueIntelligence", status: "prepared", autonomous: false },
  { id: "expansionAi", status: "prepared", autonomous: false },
]);

// 9 modes de monétisation préparés, aucun prix inventé.
export const ENGINE_MONETIZATION = Object.freeze([
  "freemium", "premium", "business", "enterprise", "paidApi",
  "licences", "whiteLabel", "commissions", "usageBilling",
].map((id) => Object.freeze({ id, status: "prepared", priceCents: null })));

function cleanCents(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.round(number);
}

// Contrôle financier AURA sur données DÉCLARÉES : distingue chiffre
// d'affaires, encaissements, dépenses, remboursements, marge brute,
// bénéfice net, revenus récurrents et prévisions déclarées.
// Ne vérifie rien, n'exécute rien.
export function analyzeDeclaredFinancials(input = {}) {
  const revenueCents = cleanCents(input.revenueCents);
  const collectedCents = cleanCents(input.collectedCents);
  const expensesCents = cleanCents(input.expensesCents);
  const refundsCents = cleanCents(input.refundsCents);
  const recurringCents = cleanCents(input.recurringCents);
  const forecastCents = cleanCents(input.forecastCents);

  const grossMarginCents = revenueCents - refundsCents;
  const netProfitCents = collectedCents - expensesCents - refundsCents;
  const collectionRatePct = revenueCents > 0
    ? Math.round((collectedCents / revenueCents) * 1000) / 10 : null;
  const recurringSharePct = revenueCents > 0
    ? Math.round((recurringCents / revenueCents) * 1000) / 10 : null;
  const forecastGapCents = forecastCents - revenueCents;

  const flags = [];
  if (revenueCents === 0) flags.push("NO_DECLARED_REVENUE");
  if (collectedCents < revenueCents) flags.push("UNPAID_REVENUE");
  if (netProfitCents < 0) flags.push("NEGATIVE_NET_PROFIT");
  if (refundsCents > 0) flags.push("REFUNDS_PRESENT");
  if (forecastCents > 0 && revenueCents === 0) flags.push("FORECAST_WITHOUT_REVENUE");

  return {
    declared: true,
    verified: false,
    executesTransactions: false,
    revenueCents, collectedCents, expensesCents, refundsCents,
    recurringCents, forecastCents, grossMarginCents, netProfitCents,
    collectionRatePct, recurringSharePct, forecastGapCents, flags,
  };
}

// Exemple fictif étiqueté, jamais présenté comme un résultat réel.
export const ENGINE_EXAMPLE_INPUT = Object.freeze({
  revenueCents: 149000,
  collectedCents: 149000,
  expensesCents: 20000,
  refundsCents: 0,
  recurringCents: 2900,
  forecastCents: 300000,
});

export function summarizeRevenueEngine() {
  const count = (items) => {
    const byStatus = { proven: 0, prepared: 0, absent: 0 };
    for (const item of items) byStatus[item.status] += 1;
    return byStatus;
  };
  return {
    products: ENGINE_PRODUCTS.length,
    productsByStatus: count(ENGINE_PRODUCTS),
    aiCapabilities: ENGINE_AI_CAPABILITIES.length,
    aiByStatus: count(ENGINE_AI_CAPABILITIES),
    aiAutonomous: ENGINE_AI_CAPABILITIES.filter((c) => c.autonomous).length,
    monetizationModes: ENGINE_MONETIZATION.length,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    example: analyzeDeclaredFinancials(ENGINE_EXAMPLE_INPUT),
    exampleFictional: true,
  };
}

const names = (repair, businessCloud, boalemGlobal, apiFactory, auraCapital, dreamingMarketplace, auraAutomation, digitalFactory) =>
  ({ repair, businessCloud, boalemGlobal, apiFactory, auraCapital, dreamingMarketplace, auraAutomation, digitalFactory });
const aiNames = (marketScanner, productBuilder, testingEngine, securityIntelligence, acquisitionAi, revenueIntelligence, expansionAi) =>
  ({ marketScanner, productBuilder, testingEngine, securityIntelligence, acquisitionAi, revenueIntelligence, expansionAi });

export const ENGINE_COPY = Object.freeze({
  fr: {
    metaTitle: "Moteur de revenus global DAHKA | DAHKA",
    metaDescription: "8 produits prioritaires, 7 capacités IA honnêtement présentées, monétisation préparée et contrôle financier sur données déclarées. Revenus prouvés : 0,00 €.",
    eyebrow: "GLOBAL TECHNOLOGY & REVENUE ENGINE · État honnête au 27 décembre 2026",
    title: "Construire, tester, sécuriser, commercialiser, mesurer",
    lead: "Le moteur cartographie 8 produits prioritaires sur l'existant prouvé sans doublon, 7 capacités IA locales ou préparées, 9 modes de monétisation préparés et le contrôle financier AURA sur données déclarées. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État du moteur",
    productsLabel: "produits prioritaires", aiLabel: "capacités IA", modesLabel: "modes de monétisation",
    provenLabel: "prouvés", preparedLabel: "préparés", revenueLabel: "revenus prouvés",
    exampleTitle: "Contrôle financier — exemple fictif étiqueté",
    exampleBody: "Chiffre d'affaires fictif 1 490 €, encaissements fictifs 1 490 €, dépenses fictives 200 €, remboursements 0 €, récurrent fictif 29 €, prévision déclarée 3 000 €. Le moteur distingue marge brute, bénéfice net, taux d'encaissement et part récurrente. Ce n'est ni un résultat réel, ni une prévision garantie.",
    productsTitle: "Les 8 produits prioritaires",
    aiTitle: "Les 7 capacités IA",
    aiBody: "Locales et déterministes quand elles sont prouvées, préparées sinon. Aucune n'est autonome réelle, aucune ne décide d'une dépense ni d'un prix.",
    monetizationTitle: "Monétisation préparée",
    monetizationBody: "Freemium, Premium, Business, Enterprise, API payantes, licences, white label, commissions et facturation à l'usage : préparés, aucun prix inventé, activation seulement après validation commerciale et statut de facturation tranché.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian", ctaFlux: "Flux financier", ctaTower: "Tour de contrôle",
    honestTitle: "Ce que le moteur ne fait pas",
    honestBody: "Aucune transaction réelle, aucun revenu inventé, aucune capacité autonome revendiquée, aucun produit déclaré rentable sans preuve. La preuve décisive reste la première vente.",
    footerNote: "Données déclarées étiquetées, aucun revenu promis sur cette page.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉ", prepared: "PRÉPARÉ", absent: "ABSENT" },
    productNames: names("NEXUS REPAIR AI", "NEXUS BUSINESS CLOUD", "BOALEM AI GLOBAL", "GLOBAL API FACTORY", "AURA CAPITAL", "DREAMING MARKETPLACE", "AURA AUTOMATION HUB", "DAHKA DIGITAL FACTORY"),
    aiNames: aiNames("Market Opportunity Scanner", "Autonomous Product Builder (préparé)", "AI Testing Engine", "Security Intelligence", "Customer Acquisition AI", "Revenue Intelligence", "Global Expansion AI"),
  },
  en: {
    metaTitle: "DAHKA Global Revenue Engine | DAHKA",
    metaDescription: "8 priority products, 7 honestly presented AI capabilities, prepared monetisation and financial control on declared data. Proven revenue: €0.00.",
    eyebrow: "GLOBAL TECHNOLOGY & REVENUE ENGINE · Honest state on 27 December 2026",
    title: "Build, test, secure, sell, measure",
    lead: "The engine maps 8 priority products onto proven existing work without duplicates, 7 local or prepared AI capabilities, 9 prepared monetisation modes and AURA financial control on declared data. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Engine state",
    productsLabel: "priority products", aiLabel: "AI capabilities", modesLabel: "monetisation modes",
    provenLabel: "proven", preparedLabel: "prepared", revenueLabel: "proven revenue",
    exampleTitle: "Financial control — labelled fictional example",
    exampleBody: "Fictional revenue €1,490, fictional collections €1,490, fictional expenses €200, refunds €0, fictional recurring €29, declared forecast €3,000. The engine separates gross margin, net profit, collection rate and recurring share. Neither a real result nor a guaranteed forecast.",
    productsTitle: "The 8 priority products",
    aiTitle: "The 7 AI capabilities",
    aiBody: "Local and deterministic when proven, prepared otherwise. None is truly autonomous, none decides spending or pricing.",
    monetizationTitle: "Prepared monetisation",
    monetizationBody: "Freemium, Premium, Business, Enterprise, paid APIs, licences, white label, commissions and usage billing: prepared, no invented price, activation only after commercial validation and settled billing status.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian", ctaFlux: "Financial flow", ctaTower: "Control tower",
    honestTitle: "What the engine does not do",
    honestBody: "No real transaction, no invented revenue, no claimed autonomous capability, no product declared profitable without proof. The decisive proof remains the first sale.",
    footerNote: "Labelled declared data, no revenue promised on this page.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", absent: "ABSENT" },
    productNames: names("NEXUS REPAIR AI", "NEXUS BUSINESS CLOUD", "BOALEM AI GLOBAL", "GLOBAL API FACTORY", "AURA CAPITAL", "DREAMING MARKETPLACE", "AURA AUTOMATION HUB", "DAHKA DIGITAL FACTORY"),
    aiNames: aiNames("Market Opportunity Scanner", "Autonomous Product Builder (prepared)", "AI Testing Engine", "Security Intelligence", "Customer Acquisition AI", "Revenue Intelligence", "Global Expansion AI"),
  },
  ar: {
    metaTitle: "محرك الدخل العالمي DAHKA | DAHKA",
    metaDescription: "8 منتجات ذات أولوية، 7 قدرات ذكاء اصطناعي مقدمة بصدق، تحقيق دخل محضر ومراقبة مالية على بيانات معلنة. الدخل المثبت: 0,00 €.",
    eyebrow: "GLOBAL TECHNOLOGY & REVENUE ENGINE · حالة صادقة في 27 ديسمبر 2026",
    title: "ابنِ، اختبر، أمّن، بِع، قِس",
    lead: "يربط المحرك 8 منتجات ذات أولوية بالموجود المثبت دون تكرار، و7 قدرات ذكاء اصطناعي محلية أو محضرة، و9 طرق تحقيق دخل محضرة، ومراقبة AURA المالية على بيانات معلنة. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة المحرك",
    productsLabel: "منتجات ذات أولوية", aiLabel: "قدرات ذكاء اصطناعي", modesLabel: "طرق تحقيق دخل",
    provenLabel: "مثبتة", preparedLabel: "محضرة", revenueLabel: "دخل مثبت",
    exampleTitle: "المراقبة المالية — مثال خيالي موسوم",
    exampleBody: "رقم أعمال خيالي 1 490 €، تحصيلات خيالية 1 490 €، مصاريف خيالية 200 €، استرجاعات 0 €، متكرر خيالي 29 €، توقع معلن 3 000 €. يميز المحرك الهامش الإجمالي والربح الصافي ونسبة التحصيل وحصة المتكرر. ليست نتيجة حقيقية ولا توقعًا مضمونًا.",
    productsTitle: "المنتجات الثمانية ذات الأولوية",
    aiTitle: "قدرات الذكاء الاصطناعي السبع",
    aiBody: "محلية وحتمية عندما تكون مثبتة، محضرة في غير ذلك. لا واحدة مستقلة حقًا، ولا واحدة تقرر مصروفًا أو سعرًا.",
    monetizationTitle: "تحقيق دخل محضر",
    monetizationBody: "Freemium وPremium وBusiness وEnterprise وواجهات مدفوعة وتراخيص وwhite label وعمولات وفوترة بالاستعمال: محضرة، لا سعر مخترع، التفعيل فقط بعد التحقق التجاري وحسم وضع الفوترة.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian", ctaFlux: "التدفق المالي", ctaTower: "برج التحكم",
    honestTitle: "ما لا يفعله المحرك",
    honestBody: "لا عملية حقيقية، لا دخل مخترع، لا قدرة مستقلة مدعاة، لا منتج معلن مربحًا دون دليل. الدليل الحاسم يبقى أول عملية بيع.",
    footerNote: "بيانات معلنة موسومة، لا دخل موعود في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبت", prepared: "محضر", absent: "غائب" },
    productNames: names("NEXUS REPAIR AI", "NEXUS BUSINESS CLOUD", "BOALEM AI GLOBAL", "GLOBAL API FACTORY", "AURA CAPITAL", "DREAMING MARKETPLACE", "AURA AUTOMATION HUB", "DAHKA DIGITAL FACTORY"),
    aiNames: aiNames("Market Opportunity Scanner", "Autonomous Product Builder (محضر)", "AI Testing Engine", "Security Intelligence", "Customer Acquisition AI", "Revenue Intelligence", "Global Expansion AI"),
  },
  es: {
    metaTitle: "Motor global de ingresos DAHKA | DAHKA",
    metaDescription: "8 productos prioritarios, 7 capacidades de IA presentadas con honestidad, monetización preparada y control financiero sobre datos declarados. Ingresos probados: 0,00 €.",
    eyebrow: "GLOBAL TECHNOLOGY & REVENUE ENGINE · Estado honesto el 27 de diciembre de 2026",
    title: "Construir, probar, asegurar, vender, medir",
    lead: "El motor mapea 8 productos prioritarios sobre lo existente probado sin duplicados, 7 capacidades de IA locales o preparadas, 9 modos de monetización preparados y el control financiero AURA sobre datos declarados. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del motor",
    productsLabel: "productos prioritarios", aiLabel: "capacidades de IA", modesLabel: "modos de monetización",
    provenLabel: "probados", preparedLabel: "preparados", revenueLabel: "ingresos probados",
    exampleTitle: "Control financiero — ejemplo ficticio etiquetado",
    exampleBody: "Facturación ficticia 1 490 €, cobros ficticios 1 490 €, gastos ficticios 200 €, reembolsos 0 €, recurrente ficticio 29 €, previsión declarada 3 000 €. El motor distingue margen bruto, beneficio neto, tasa de cobro y parte recurrente. Ni resultado real ni previsión garantizada.",
    productsTitle: "Los 8 productos prioritarios",
    aiTitle: "Las 7 capacidades de IA",
    aiBody: "Locales y deterministas cuando están probadas, preparadas en caso contrario. Ninguna es realmente autónoma, ninguna decide gasto ni precio.",
    monetizationTitle: "Monetización preparada",
    monetizationBody: "Freemium, Premium, Business, Enterprise, API de pago, licencias, white label, comisiones y facturación por uso: preparados, ningún precio inventado, activación solo tras validación comercial y estado de facturación decidido.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian", ctaFlux: "Flujo financiero", ctaTower: "Torre de control",
    honestTitle: "Lo que el motor no hace",
    honestBody: "Ninguna transacción real, ningún ingreso inventado, ninguna capacidad autónoma reivindicada, ningún producto declarado rentable sin prueba. La prueba decisiva sigue siendo la primera venta.",
    footerNote: "Datos declarados etiquetados, ningún ingreso prometido en esta página.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", absent: "AUSENTE" },
    productNames: names("NEXUS REPAIR AI", "NEXUS BUSINESS CLOUD", "BOALEM AI GLOBAL", "GLOBAL API FACTORY", "AURA CAPITAL", "DREAMING MARKETPLACE", "AURA AUTOMATION HUB", "DAHKA DIGITAL FACTORY"),
    aiNames: aiNames("Market Opportunity Scanner", "Autonomous Product Builder (preparado)", "AI Testing Engine", "Security Intelligence", "Customer Acquisition AI", "Revenue Intelligence", "Global Expansion AI"),
  },
  pt: {
    metaTitle: "Motor global de receitas DAHKA | DAHKA",
    metaDescription: "8 produtos prioritários, 7 capacidades de IA apresentadas com honestidade, monetização preparada e controlo financeiro sobre dados declarados. Receita provada: 0,00 €.",
    eyebrow: "GLOBAL TECHNOLOGY & REVENUE ENGINE · Estado honesto em 27 de dezembro de 2026",
    title: "Construir, testar, proteger, vender, medir",
    lead: "O motor mapeia 8 produtos prioritários sobre o existente provado sem duplicados, 7 capacidades de IA locais ou preparadas, 9 modos de monetização preparados e o controlo financeiro AURA sobre dados declarados. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do motor",
    productsLabel: "produtos prioritários", aiLabel: "capacidades de IA", modesLabel: "modos de monetização",
    provenLabel: "provados", preparedLabel: "preparados", revenueLabel: "receita provada",
    exampleTitle: "Controlo financeiro — exemplo fictício rotulado",
    exampleBody: "Faturação fictícia 1 490 €, cobranças fictícias 1 490 €, despesas fictícias 200 €, reembolsos 0 €, recorrente fictício 29 €, previsão declarada 3 000 €. O motor distingue margem bruta, lucro líquido, taxa de cobrança e parte recorrente. Nem resultado real nem previsão garantida.",
    productsTitle: "Os 8 produtos prioritários",
    aiTitle: "As 7 capacidades de IA",
    aiBody: "Locais e determinísticas quando provadas, preparadas caso contrário. Nenhuma é realmente autónoma, nenhuma decide despesa nem preço.",
    monetizationTitle: "Monetização preparada",
    monetizationBody: "Freemium, Premium, Business, Enterprise, API paga, licenças, white label, comissões e faturação por uso: preparados, nenhum preço inventado, ativação só após validação comercial e estado de faturação decidido.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian", ctaFlux: "Fluxo financeiro", ctaTower: "Torre de controlo",
    honestTitle: "O que o motor não faz",
    honestBody: "Nenhuma transação real, nenhuma receita inventada, nenhuma capacidade autónoma reivindicada, nenhum produto declarado rentável sem prova. A prova decisiva continua a ser a primeira venda.",
    footerNote: "Dados declarados rotulados, nenhuma receita prometida nesta página.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", absent: "AUSENTE" },
    productNames: names("NEXUS REPAIR AI", "NEXUS BUSINESS CLOUD", "BOALEM AI GLOBAL", "GLOBAL API FACTORY", "AURA CAPITAL", "DREAMING MARKETPLACE", "AURA AUTOMATION HUB", "DAHKA DIGITAL FACTORY"),
    aiNames: aiNames("Market Opportunity Scanner", "Autonomous Product Builder (preparado)", "AI Testing Engine", "Security Intelligence", "Customer Acquisition AI", "Revenue Intelligence", "Global Expansion AI"),
  },
});

export function getEngineCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return ENGINE_COPY[locale];
  if (locale === "ar" || locale === "dz") return ENGINE_COPY.ar;
  return ENGINE_COPY.fr;
}
