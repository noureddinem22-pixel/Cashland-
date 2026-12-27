// Systèmes IA très développés et commercialisation industrielle et
// internationale DAHKA, demandés le 27/12/2026. IA honnêtement
// présentée : moteurs locaux déterministes prouvés, génération par
// modèle absente, aucune autonomie inventée. Commercialisation
// cartographiée sur les canaux et cercles existants, sans doublon.
// Revenus prouvés : 0,00 €, aucun revenu promis.

import { FLUX_CHANNELS, PROVEN_REVENUE_CENTS } from "./flux-financier.js";
import { INTL_CIRCLES } from "./revenus-international.js";

export const AI_COMMERCE_PATH = "/systemes-ia-commercialisation";
export const AI_COMMERCE_ES_PATH = "/es/sistemas-ia-comercializacion";
export const AI_COMMERCE_PT_PATH = "/pt/sistemas-ia-comercializacao";

const system = (id, status, path) => Object.freeze({ id, status, path });

// 10 systèmes IA classés sur preuves datées du 27/12/2026.
export const AI_SYSTEMS = Object.freeze([
  system("dahkaAi", "confirmed", "/dahka-ai"),
  system("guardianEngine", "confirmed", "/commerce-guardian"),
  system("businessAi", "confirmed", "/nexus-business-ai"),
  system("repairAi", "confirmed", "/nexus-repair-ai"),
  system("boalemAi", "prepared", "/boalem-ai"),
  system("dzirigpt", "prepared", "/dzirigpt-infinity"),
  system("specializedAgents", "prepared", "/centre-unifie"),
  system("apiFactory", "prepared", "/entreprises"),
  system("vectorSearch", "toVerify", null),
  system("autonomousAgents", "toVerify", null),
]);

export const AI_CHANNELS = FLUX_CHANNELS;
export const AI_CIRCLES = INTL_CIRCLES;

function countBy(list, key, statuses) {
  const by = Object.fromEntries(statuses.map((s) => [s, 0]));
  for (const entry of list) by[entry[key]] += 1;
  return by;
}

// Préparation déterministe : confirmé = 1, préparé = 0,5,
// à vérifier = 0,25, bloqué = 0. Ni valorisation ni promesse.
export function aiCommerceReadiness(list = AI_SYSTEMS) {
  if (!list.length) return null;
  const points = list.reduce(
    (sum, entry) =>
      sum +
      (entry.status === "confirmed"
        ? 1
        : entry.status === "prepared"
          ? 0.5
          : entry.status === "toVerify"
            ? 0.25
            : 0),
    0,
  );
  return Math.round((points / list.length) * 1000) / 10;
}

export function summarizeAiCommerce() {
  return {
    systems: AI_SYSTEMS.length,
    byStatus: countBy(AI_SYSTEMS, "status", [
      "confirmed",
      "toVerify",
      "prepared",
      "blocked",
    ]),
    readinessPct: aiCommerceReadiness(),
    linkedSystems: AI_SYSTEMS.filter((e) => e.path).length,
    modelGeneration: false,
    autonomousAgentsProven: 0,
    channels: AI_CHANNELS.length,
    channelsByReadiness: countBy(AI_CHANNELS, "readiness", [
      "ready",
      "prepared",
      "external",
    ]),
    circles: AI_CIRCLES.length,
    activeCircles: AI_CIRCLES.filter((e) => e.status === "active").length,
    preparedCircles: AI_CIRCLES.filter((e) => e.status === "prepared").length,
    circleAssets: AI_CIRCLES.reduce((sum, e) => sum + e.assets.length, 0),
    circleGates: AI_CIRCLES.reduce((sum, e) => sum + e.gates.length, 0),
    applications: 15,
    finishedApps: 0,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
    gates: [
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstReply", passed: false, owner: "market" },
      { id: "firstSale", passed: false, owner: "market" },
      { id: "nativeReview", passed: false, owner: "proof" },
      { id: "paymentByCountry", passed: false, owner: "owner" },
    ],
  };
}

// Prochaine action déterministe sur signaux déclarés : vendre d'abord
// dans le cercle actif, élargir seulement sur preuves. N'envoie rien,
// ne facture rien, ne promet aucun revenu.
export function nextAiCommerceAction(signals = {}) {
  if (!signals.billingSettled) {
    return { systemId: "guardianEngine", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstReply) {
    return { systemId: "guardianEngine", gate: "firstReply", owner: "market" };
  }
  if (!signals.firstSale) {
    return { systemId: "repairAi", gate: "firstSale", owner: "market" };
  }
  if (!signals.nativeReview) {
    return { systemId: "boalemAi", gate: "nativeReview", owner: "proof" };
  }
  if (!signals.paymentByCountry) {
    return { systemId: "apiFactory", gate: "paymentByCountry", owner: "owner" };
  }
  return { systemId: "specializedAgents", gate: null, owner: "agent" };
}

const systemNames = (names) =>
  Object.fromEntries(AI_SYSTEMS.map((entry, index) => [entry.id, names[index]]));
const channelNames = (names) =>
  Object.fromEntries(AI_CHANNELS.map((entry, index) => [entry.id, names[index]]));
const circleNames = (names) =>
  Object.fromEntries(AI_CIRCLES.map((entry, index) => [entry.id, names[index]]));

export const AI_COMMERCE_COPY = Object.freeze({
  fr: {
    metaTitle: "Systèmes IA et commercialisation internationale | DAHKA",
    metaDescription: "10 systèmes IA DAHKA classés sur preuves, 7 canaux de commercialisation et 5 cercles internationaux. IA locale déterministe, revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Systèmes IA et commercialisation internationale — sur preuves",
    lead: "Dix systèmes IA classés honnêtement : moteurs locaux déterministes prouvés, génération par modèle absente, aucun agent autonome prouvé. Sept canaux de commercialisation et cinq cercles internationaux, un seul actif. Revenus prouvés : 0,00 €, 0 vente, aucun revenu promis.",
    summaryTitle: "État des systèmes IA",
    systemsLabel: "systèmes IA", channelsLabel: "canaux", circlesLabel: "cercles",
    readinessLabel: "préparation calculée", confirmedLabel: "confirmés",
    preparedLabel: "préparés", toVerifyLabel: "à vérifier", blockedLabel: "bloqué",
    revenueLabel: "revenus prouvés", assetsLabel: "actifs en ligne",
    systemsTitle: "Les 10 systèmes IA",
    systemsBody: "Chaque système garde son statut prouvé. BOALEM et DZIRIGPT restent préparés tant que la génération par modèle est absente ; recherche vectorielle et agents autonomes restent à vérifier, sans lien et jamais déclarés existants.",
    channelsTitle: "Canaux de commercialisation",
    channelsBody: "Pilote 149 € et ProofFlow 49 € prêts sur devis, abonnements 9/19/29 € préparés, affiliation et Exchange préparés, AdSense et fonds récupérables en attente externe. Aucun prix inventé, aucun encaissement sans statut de facturation tranché.",
    circlesTitle: "Cercles internationaux",
    circlesBody: "Un cercle actif francophone, quatre préparés. Aucun élargissement avant la première vente du cercle actif ; chaque cercle avance sur ses portes de preuve.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Trancher le statut de facturation, obtenir la première réponse puis la première vente dès les lots du 28 décembre, faire relire les traductions et prouver l'encaissement par pays.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaAi: "DAHKA AI", ctaIntl: "Revenus internationaux",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Des systèmes IA déterministes ne sont pas une autonomie : 0,00 € de revenus prouvés, 0 vente, 0 client payant, 0 agent autonome prouvé. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Systèmes classés sur preuves datées, sans suppression ni écrasement.",
    backHome: "Accueil",
    statuses: { confirmed: "CONFIRMÉ", toVerify: "À VÉRIFIER", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    readiness: { ready: "prêt", prepared: "préparé", external: "en attente externe" },
    circleStatuses: { active: "actif", prepared: "préparé" },
    systemNames: systemNames(["DAHKA AI local", "Moteur Commerce Guardian", "NEXUS BUSINESS AI", "NEXUS REPAIR AI", "BOALEM AI", "DZIRIGPT INFINITY", "Agents spécialisés", "API à commercialiser", "Recherche vectorielle", "Agents autonomes"]),
    channelNames: channelNames(["Pilote 149 €", "Fonds récupérables", "ProofFlow 49 €", "Abonnements 9/19/29 €", "AdSense", "Affiliation", "DAHKA Exchange"]),
    circleNames: circleNames(["Francophone", "Maghreb", "Anglophone", "Hispanophone", "Lusophone"]),
  },
  en: {
    metaTitle: "AI systems and international commercialization | DAHKA",
    metaDescription: "10 DAHKA AI systems classified on evidence, 7 commercialization channels and 5 international circles. Local deterministic AI, proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "AI systems and international commercialization — on evidence",
    lead: "Ten AI systems honestly classified: proven local deterministic engines, model generation absent, no proven autonomous agent. Seven commercialization channels and five international circles, only one active. Proven revenue: €0.00, 0 sales, no revenue promised.",
    summaryTitle: "AI systems state",
    systemsLabel: "AI systems", channelsLabel: "channels", circlesLabel: "circles",
    readinessLabel: "computed readiness", confirmedLabel: "confirmed",
    preparedLabel: "prepared", toVerifyLabel: "to verify", blockedLabel: "blocked",
    revenueLabel: "proven revenue", assetsLabel: "assets online",
    systemsTitle: "The 10 AI systems",
    systemsBody: "Each system keeps its proven status. BOALEM and DZIRIGPT stay prepared while model generation is absent; vector search and autonomous agents stay to verify, without a link and never declared existing.",
    channelsTitle: "Commercialization channels",
    channelsBody: "€149 pilot and €49 ProofFlow ready on quote, €9/19/29 subscriptions prepared, affiliation and Exchange prepared, AdSense and recoverable funds externally pending. No invented price, no collection without a settled billing status.",
    circlesTitle: "International circles",
    circlesBody: "One active French-speaking circle, four prepared. No expansion before the first sale in the active circle; each circle advances on its evidence gates.",
    gatesTitle: "Gates to pass",
    gatesBody: "Settle the billing status, get the first reply then the first sale from the 28 December batches, have translations reviewed and prove payment by country.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaAi: "DAHKA AI", ctaIntl: "International revenue",
    honestTitle: "What honestly remains",
    honestBody: "Deterministic AI systems are not autonomy: €0.00 proven revenue, 0 sales, 0 paying customers, 0 proven autonomous agents. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Systems classified on dated evidence, without deletion or overwrite.",
    backHome: "Home",
    statuses: { confirmed: "CONFIRMED", toVerify: "TO VERIFY", prepared: "PREPARED", blocked: "BLOCKED" },
    readiness: { ready: "ready", prepared: "prepared", external: "externally pending" },
    circleStatuses: { active: "active", prepared: "prepared" },
    systemNames: systemNames(["Local DAHKA AI", "Commerce Guardian engine", "NEXUS BUSINESS AI", "NEXUS REPAIR AI", "BOALEM AI", "DZIRIGPT INFINITY", "Specialized agents", "APIs to commercialize", "Vector search", "Autonomous agents"]),
    channelNames: channelNames(["€149 pilot", "Recoverable funds", "€49 ProofFlow", "€9/19/29 subscriptions", "AdSense", "Affiliation", "DAHKA Exchange"]),
    circleNames: circleNames(["French-speaking", "Maghreb", "English-speaking", "Spanish-speaking", "Portuguese-speaking"]),
  },
  ar: {
    metaTitle: "أنظمة الذكاء الاصطناعي والتسويق الدولي | DAHKA",
    metaDescription: "10 أنظمة ذكاء اصطناعي DAHKA مصنفة على الأدلة، 7 قنوات تسويق و5 دوائر دولية. ذكاء محلي حتمي، الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "أنظمة الذكاء الاصطناعي والتسويق الدولي — على الأدلة",
    lead: "عشرة أنظمة ذكاء اصطناعي مصنفة بصدق: محركات محلية حتمية مثبتة، توليد النموذج غائب، لا وكيل مستقل مثبت. سبع قنوات تسويق وخمس دوائر دولية، واحدة نشطة فقط. الدخل المثبت: 0,00 €، 0 مبيعات، لا دخل موعود.",
    summaryTitle: "حالة أنظمة الذكاء الاصطناعي",
    systemsLabel: "أنظمة ذكاء اصطناعي", channelsLabel: "قنوات", circlesLabel: "دوائر",
    readinessLabel: "جاهزية محسوبة", confirmedLabel: "مؤكدة",
    preparedLabel: "محضرة", toVerifyLabel: "للتحقق", blockedLabel: "محجوب",
    revenueLabel: "دخل مثبت", assetsLabel: "أصول على الإنترنت",
    systemsTitle: "أنظمة الذكاء الاصطناعي العشرة",
    systemsBody: "كل نظام يحتفظ بحالته المثبتة. BOALEM وDZIRIGPT يبقيان محضرين ما دام توليد النموذج غائبًا؛ البحث المتجهي والوكلاء المستقلون يبقيان للتحقق، دون رابط ولا يعلنان موجودين أبدًا.",
    channelsTitle: "قنوات التسويق",
    channelsBody: "تجريبي 149 € وProofFlow 49 € جاهزان بعرض سعر، اشتراكات 9/19/29 € محضرة، الانتساب وExchange محضران، AdSense والأموال القابلة للاسترجاع في انتظار خارجي. لا سعر مخترع، لا تحصيل دون حسم وضع الفوترة.",
    circlesTitle: "الدوائر الدولية",
    circlesBody: "دائرة فرنكوفونية نشطة واحدة، وأربع محضرة. لا توسع قبل أول عملية بيع في الدائرة النشطة؛ كل دائرة تتقدم على بوابات أدلتها.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، الحصول على أول رد ثم أول عملية بيع من دفعات 28 ديسمبر، مراجعة الترجمات وإثبات التحصيل حسب البلد.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaAi: "DAHKA AI", ctaIntl: "الدخل الدولي",
    honestTitle: "ما يبقى بصدق",
    honestBody: "أنظمة الذكاء الحتمية ليست استقلالية: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين، 0 وكلاء مستقلين مثبتين. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "أنظمة مصنفة على أدلة مؤرخة، دون حذف أو كتابة فوق.",
    backHome: "الرئيسية",
    statuses: { confirmed: "مؤكد", toVerify: "للتحقق", prepared: "محضر", blocked: "محجوب" },
    readiness: { ready: "جاهز", prepared: "محضر", external: "في انتظار خارجي" },
    circleStatuses: { active: "نشطة", prepared: "محضرة" },
    systemNames: systemNames(["DAHKA AI المحلي", "محرك Commerce Guardian", "NEXUS BUSINESS AI", "NEXUS REPAIR AI", "BOALEM AI", "DZIRIGPT INFINITY", "وكلاء متخصصون", "واجهات للتسويق", "بحث متجهي", "وكلاء مستقلون"]),
    channelNames: channelNames(["تجريبي 149 €", "أموال قابلة للاسترجاع", "ProofFlow 49 €", "اشتراكات 9/19/29 €", "AdSense", "الانتساب", "DAHKA Exchange"]),
    circleNames: circleNames(["فرنكوفونية", "المغرب العربي", "ناطقة بالإنجليزية", "ناطقة بالإسبانية", "ناطقة بالبرتغالية"]),
  },
  es: {
    metaTitle: "Sistemas de IA y comercialización internacional | DAHKA",
    metaDescription: "10 sistemas de IA DAHKA clasificados sobre pruebas, 7 canales de comercialización y 5 círculos internacionales. IA local determinista, ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Sistemas de IA y comercialización internacional — sobre pruebas",
    lead: "Diez sistemas de IA clasificados honestamente: motores locales deterministas probados, generación por modelo ausente, ningún agente autónomo probado. Siete canales de comercialización y cinco círculos internacionales, solo uno activo. Ingresos probados: 0,00 €, 0 ventas, ningún ingreso prometido.",
    summaryTitle: "Estado de los sistemas de IA",
    systemsLabel: "sistemas de IA", channelsLabel: "canales", circlesLabel: "círculos",
    readinessLabel: "preparación calculada", confirmedLabel: "confirmados",
    preparedLabel: "preparados", toVerifyLabel: "por verificar", blockedLabel: "bloqueado",
    revenueLabel: "ingresos probados", assetsLabel: "activos en línea",
    systemsTitle: "Los 10 sistemas de IA",
    systemsBody: "Cada sistema mantiene su estado probado. BOALEM y DZIRIGPT siguen preparados mientras la generación por modelo esté ausente; búsqueda vectorial y agentes autónomos quedan por verificar, sin enlace y nunca declarados existentes.",
    channelsTitle: "Canales de comercialización",
    channelsBody: "Piloto 149 € y ProofFlow 49 € listos con presupuesto, suscripciones 9/19/29 € preparadas, afiliación y Exchange preparados, AdSense y fondos recuperables en espera externa. Ningún precio inventado, ningún cobro sin estado de facturación decidido.",
    circlesTitle: "Círculos internacionales",
    circlesBody: "Un círculo francófono activo, cuatro preparados. Ninguna expansión antes de la primera venta del círculo activo; cada círculo avanza sobre sus puertas de prueba.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Decidir el estado de facturación, lograr la primera respuesta y la primera venta desde los lotes del 28 de diciembre, revisar las traducciones y probar el cobro por país.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaAi: "DAHKA AI", ctaIntl: "Ingresos internacionales",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Los sistemas de IA deterministas no son autonomía: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago, 0 agentes autónomos probados. La preparación calculada no es valoración ni promesa.",
    footerNote: "Sistemas clasificados sobre pruebas fechadas, sin supresión ni sobrescritura.",
    backHome: "Inicio",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    readiness: { ready: "listo", prepared: "preparado", external: "en espera externa" },
    circleStatuses: { active: "activo", prepared: "preparado" },
    systemNames: systemNames(["DAHKA AI local", "Motor Commerce Guardian", "NEXUS BUSINESS AI", "NEXUS REPAIR AI", "BOALEM AI", "DZIRIGPT INFINITY", "Agentes especializados", "API por comercializar", "Búsqueda vectorial", "Agentes autónomos"]),
    channelNames: channelNames(["Piloto 149 €", "Fondos recuperables", "ProofFlow 49 €", "Suscripciones 9/19/29 €", "AdSense", "Afiliación", "DAHKA Exchange"]),
    circleNames: circleNames(["Francófono", "Magreb", "Anglófono", "Hispanófono", "Lusófono"]),
  },
  pt: {
    metaTitle: "Sistemas de IA e comercialização internacional | DAHKA",
    metaDescription: "10 sistemas de IA DAHKA classificados sobre provas, 7 canais de comercialização e 5 círculos internacionais. IA local determinista, receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Sistemas de IA e comercialização internacional — sobre provas",
    lead: "Dez sistemas de IA classificados honestamente: motores locais deterministas provados, geração por modelo ausente, nenhum agente autónomo provado. Sete canais de comercialização e cinco círculos internacionais, só um ativo. Receita provada: 0,00 €, 0 vendas, nenhuma receita prometida.",
    summaryTitle: "Estado dos sistemas de IA",
    systemsLabel: "sistemas de IA", channelsLabel: "canais", circlesLabel: "círculos",
    readinessLabel: "preparação calculada", confirmedLabel: "confirmados",
    preparedLabel: "preparados", toVerifyLabel: "por verificar", blockedLabel: "bloqueado",
    revenueLabel: "receita provada", assetsLabel: "ativos em linha",
    systemsTitle: "Os 10 sistemas de IA",
    systemsBody: "Cada sistema mantém o seu estado provado. BOALEM e DZIRIGPT continuam preparados enquanto a geração por modelo estiver ausente; pesquisa vetorial e agentes autónomos ficam por verificar, sem ligação e nunca declarados existentes.",
    channelsTitle: "Canais de comercialização",
    channelsBody: "Piloto 149 € e ProofFlow 49 € prontos com orçamento, subscrições 9/19/29 € preparadas, afiliação e Exchange preparados, AdSense e fundos recuperáveis em espera externa. Nenhum preço inventado, nenhuma cobrança sem estado de faturação decidido.",
    circlesTitle: "Círculos internacionais",
    circlesBody: "Um círculo francófono ativo, quatro preparados. Nenhuma expansão antes da primeira venda do círculo ativo; cada círculo avança sobre as suas portas de prova.",
    gatesTitle: "Portas por passar",
    gatesBody: "Decidir o estado de faturação, conseguir a primeira resposta e a primeira venda desde os lotes de 28 de dezembro, rever as traduções e provar a cobrança por país.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaAi: "DAHKA AI", ctaIntl: "Receitas internacionais",
    honestTitle: "O que honestamente resta",
    honestBody: "Sistemas de IA deterministas não são autonomia: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes, 0 agentes autónomos provados. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Sistemas classificados sobre provas datadas, sem supressão nem sobrescrita.",
    backHome: "Início",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    readiness: { ready: "pronto", prepared: "preparado", external: "em espera externa" },
    circleStatuses: { active: "ativo", prepared: "preparado" },
    systemNames: systemNames(["DAHKA AI local", "Motor Commerce Guardian", "NEXUS BUSINESS AI", "NEXUS REPAIR AI", "BOALEM AI", "DZIRIGPT INFINITY", "Agentes especializados", "API por comercializar", "Pesquisa vetorial", "Agentes autónomos"]),
    channelNames: channelNames(["Piloto 149 €", "Fundos recuperáveis", "ProofFlow 49 €", "Subscrições 9/19/29 €", "AdSense", "Afiliação", "DAHKA Exchange"]),
    circleNames: circleNames(["Francófono", "Magrebe", "Anglófono", "Hispanófono", "Lusófono"]),
  },
});

export function getAiCommerceCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return AI_COMMERCE_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return AI_COMMERCE_COPY.ar;
  return AI_COMMERCE_COPY.fr;
}
