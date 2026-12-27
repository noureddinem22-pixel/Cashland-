// Systèmes de mise en œuvre DAHKA — exécution déterministe sur signaux
// DÉCLARÉS, preuves datées du 27/12/2026 : 15 applications, revenus
// prouvés 0,00 €, 0 vente. Le planificateur ne contacte personne,
// n'envoie rien, ne facture rien et ne promet aucun résultat : il ordonne
// les prochains gestes et nomme les portes de preuve à franchir.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const IMPL_PATH = "/systemes-mise-en-oeuvre";
export const IMPL_ES_PATH = "/es/sistemas-implementacion";
export const IMPL_PT_PATH = "/pt/sistemas-implementacao";

// 8 systèmes d'exécution, mappés sur l'existant prouvé, sans doublon.
export const IMPL_SYSTEMS = Object.freeze([
  { id: "prospection", status: "prepared", path: "/partenaires", owner: "agent" },
  { id: "demo", status: "proven", path: "/commerce-guardian#exemple-rapport", owner: "agent" },
  { id: "quote", status: "prepared", path: "/services?offer=commerce-guardian#devis", owner: "agent" },
  { id: "billing", status: "blocked", path: "/flux-financier", owner: "owner" },
  { id: "delivery", status: "prepared", path: "/commerce-guardian", owner: "agent" },
  { id: "subscription", status: "prepared", path: "/tarifs-commerce-guardian", owner: "agent" },
  { id: "funds", status: "prepared", path: "/generer-fonds", owner: "owner" },
  { id: "measurement", status: "proven", path: "/nexus-control-tower", owner: "agent" },
]);

// Cadence hebdomadaire de mise en œuvre, gestes gratuits uniquement.
export const IMPL_CADENCE = Object.freeze([
  { id: "monday", minutes: 90 },
  { id: "tuesday", minutes: 90 },
  { id: "wednesday", minutes: 90 },
  { id: "thursday", minutes: 90 },
  { id: "friday", minutes: 60 },
]);

function cleanCount(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.floor(number);
}

function rate(numerator, denominator) {
  if (!denominator) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}

// Plan d'exécution sur signaux déclarés. Étapes bornées, actions
// ordonnées par proximité de la première vente, portes explicites.
export function planExecution(input = {}) {
  const contacted = cleanCount(input.contacted);
  const replies = Math.min(cleanCount(input.replies), contacted || cleanCount(input.replies));
  const demos = cleanCount(input.demos);
  const quotes = cleanCount(input.quotes);
  const sales = cleanCount(input.sales);
  const billingReady = input.billingReady === true;

  const stage =
    sales > 0 ? "deliver"
    : quotes > 0 ? "close"
    : demos > 0 ? "quote"
    : replies > 0 ? "demo"
    : contacted > 0 ? "followUp"
    : "launch";

  const actions = [];
  if (!billingReady) actions.push({ id: "settleBilling", owner: "owner", priority: 1 });
  if (stage === "launch") actions.push({ id: "sendFirstBatch", owner: "agent", priority: 1 });
  if (stage === "followUp") actions.push({ id: "followUpSilent", owner: "agent", priority: 2 });
  if (stage === "demo") actions.push({ id: "bookDemos", owner: "agent", priority: 1 });
  if (stage === "quote") actions.push({ id: "sendQuotes", owner: "agent", priority: 1 });
  if (stage === "close") actions.push({ id: "closeQuotes", owner: "agent", priority: 1 });
  if (stage === "deliver") actions.push({ id: "deliverAndUpsell", owner: "agent", priority: 1 });
  actions.push({ id: "measureWeekly", owner: "agent", priority: 3 });
  actions.sort((a, b) => a.priority - b.priority);

  const flags = [];
  if (!billingReady) flags.push("BILLING_NOT_SETTLED");
  if (contacted >= 100 && replies === 0) flags.push("NO_REPLY_AFTER_100");
  if (quotes > 0 && sales === 0 && !billingReady) flags.push("QUOTE_WITHOUT_BILLING");
  if (sales > 0) flags.push("FIRST_SALE_PROVEN_DECLARED");

  return {
    declared: true,
    verified: false,
    sendsMessages: false,
    chargesMoney: false,
    stage,
    contacted, replies, demos, quotes, sales, billingReady,
    replyRatePct: rate(replies, contacted),
    demoRatePct: rate(demos, replies),
    quoteRatePct: rate(quotes, demos),
    saleRatePct: rate(sales, quotes),
    actions,
    flags,
    gates: [
      { id: "firstReply", passed: replies > 0 },
      { id: "firstDemo", passed: demos > 0 },
      { id: "firstQuote", passed: quotes > 0 },
      { id: "billingSettled", passed: billingReady },
      { id: "firstSale", passed: sales > 0 },
    ],
  };
}

// Exemple fictif étiqueté : 25 contacts, 3 réponses, 2 démos, 1 devis.
export const IMPL_EXAMPLE_INPUT = Object.freeze({
  contacted: 25, replies: 3, demos: 2, quotes: 1, sales: 0, billingReady: false,
});

export function summarizeImplementation() {
  const byStatus = { proven: 0, prepared: 0, blocked: 0 };
  for (const system of IMPL_SYSTEMS) byStatus[system.status] += 1;
  return {
    systems: IMPL_SYSTEMS.length,
    byStatus,
    cadenceDays: IMPL_CADENCE.length,
    cadenceMinutesPerWeek: IMPL_CADENCE.reduce((sum, day) => sum + day.minutes, 0),
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    example: planExecution(IMPL_EXAMPLE_INPUT),
    exampleFictional: true,
  };
}

const names = (prospection, demo, quote, billing, delivery, subscription, funds, measurement) =>
  ({ prospection, demo, quote, billing, delivery, subscription, funds, measurement });

export const IMPL_COPY = Object.freeze({
  fr: {
    metaTitle: "Systèmes de mise en œuvre DAHKA | DAHKA",
    metaDescription: "8 systèmes d'exécution, cadence hebdomadaire gratuite, planificateur déterministe sur signaux déclarés et portes de preuve. Revenus prouvés : 0,00 €.",
    eyebrow: "SYSTÈMES DE MISE EN ŒUVRE · État honnête au 27 décembre 2026",
    title: "Mettre en œuvre, mesurer, franchir les portes",
    lead: "Huit systèmes d'exécution mappés sur l'existant prouvé : prospection, démo, devis, facturation, livraison, abonnement, fonds et mesure. Le planificateur ordonne les prochains gestes sur signaux déclarés, sans rien envoyer ni facturer. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État de la mise en œuvre",
    systemsLabel: "systèmes", provenLabel: "prouvés", preparedLabel: "préparés", blockedLabel: "bloqué",
    cadenceLabel: "minutes par semaine, gestes gratuits", revenueLabel: "revenus prouvés",
    exampleTitle: "Planificateur — exemple fictif étiqueté",
    exampleBody: "Exemple fictif : 25 contacts, 3 réponses, 2 démos, 1 devis, 0 vente, facturation non tranchée. Étape calculée : conclure le devis, avec la porte facturation à franchir par le propriétaire avant tout encaissement. Ce n'est ni un résultat réel, ni une promesse.",
    systemsTitle: "Les 8 systèmes d'exécution",
    cadenceTitle: "Cadence hebdomadaire",
    cadenceBody: "Lundi à jeudi environ 1 h 30 par jour : réponses d'abord, envois ensuite, tableau à jour le jour même. Vendredi 1 h : bilan hebdomadaire sur preuves, funnel et fonds. Aucune dépense avant conversion organique prouvée.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian", ctaEngine: "Moteur de revenus", ctaTower: "Tour de contrôle",
    honestTitle: "Ce que ces systèmes ne font pas",
    honestBody: "Aucun envoi automatique non validé, aucune facturation réelle, aucun revenu inventé, aucune porte déclarée franchie sans preuve. La facturation reste bloquée jusqu'à la décision du propriétaire.",
    footerNote: "Signaux déclarés étiquetés, aucun résultat promis sur cette page.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉ", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    systemNames: names("Prospection", "Démo", "Devis", "Facturation", "Livraison", "Abonnement", "Fonds récupérables", "Mesure"),
  },
  en: {
    metaTitle: "DAHKA Implementation Systems | DAHKA",
    metaDescription: "8 execution systems, free weekly cadence, deterministic planner on declared signals and proof gates. Proven revenue: €0.00.",
    eyebrow: "IMPLEMENTATION SYSTEMS · Honest state on 27 December 2026",
    title: "Implement, measure, pass the gates",
    lead: "Eight execution systems mapped onto proven existing work: prospecting, demo, quote, billing, delivery, subscription, funds and measurement. The planner orders next steps on declared signals, sending and charging nothing. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Implementation state",
    systemsLabel: "systems", provenLabel: "proven", preparedLabel: "prepared", blockedLabel: "blocked",
    cadenceLabel: "minutes per week, free steps", revenueLabel: "proven revenue",
    exampleTitle: "Planner — labelled fictional example",
    exampleBody: "Fictional example: 25 contacts, 3 replies, 2 demos, 1 quote, 0 sales, billing not settled. Computed stage: close the quote, with the billing gate for the owner to pass before any collection. Neither a real result nor a promise.",
    systemsTitle: "The 8 execution systems",
    cadenceTitle: "Weekly cadence",
    cadenceBody: "Monday to Thursday about 90 minutes a day: replies first, sends next, tracker updated the same day. Friday 60 minutes: weekly proof review, funnel and funds. No spending before proven organic conversion.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian", ctaEngine: "Revenue engine", ctaTower: "Control tower",
    honestTitle: "What these systems do not do",
    honestBody: "No unvalidated automatic sending, no real billing, no invented revenue, no gate declared passed without proof. Billing stays blocked until the owner's decision.",
    footerNote: "Labelled declared signals, no result promised on this page.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", blocked: "BLOCKED" },
    systemNames: names("Prospecting", "Demo", "Quote", "Billing", "Delivery", "Subscription", "Recoverable funds", "Measurement"),
  },
  ar: {
    metaTitle: "أنظمة التنفيذ DAHKA | DAHKA",
    metaDescription: "8 أنظمة تنفيذ، إيقاع أسبوعي مجاني، مخطط حتمي على إشارات معلنة وبوابات دليل. الدخل المثبت: 0,00 €.",
    eyebrow: "أنظمة التنفيذ · حالة صادقة في 27 ديسمبر 2026",
    title: "نفّذ، قِس، اعبر البوابات",
    lead: "ثمانية أنظمة تنفيذ مرتبطة بالموجود المثبت: الاستقطاب، العرض، عرض السعر، الفوترة، التسليم، الاشتراك، الأموال والقياس. يرتب المخطط الخطوات التالية على إشارات معلنة دون إرسال أو فوترة. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة التنفيذ",
    systemsLabel: "أنظمة", provenLabel: "مثبتة", preparedLabel: "محضرة", blockedLabel: "محجوب",
    cadenceLabel: "دقيقة في الأسبوع، خطوات مجانية", revenueLabel: "دخل مثبت",
    exampleTitle: "المخطط — مثال خيالي موسوم",
    exampleBody: "مثال خيالي: 25 اتصالًا، 3 ردود، عرضان، عرض سعر واحد، 0 مبيعات، فوترة غير محسومة. المرحلة المحسوبة: إغلاق عرض السعر، مع بوابة فوترة يعبرها المالك قبل أي تحصيل. ليست نتيجة حقيقية ولا وعدًا.",
    systemsTitle: "أنظمة التنفيذ الثمانية",
    cadenceTitle: "الإيقاع الأسبوعي",
    cadenceBody: "من الاثنين إلى الخميس حوالي 90 دقيقة يوميًا: الردود أولًا، الإرسال بعدها، الجدول محدث في نفس اليوم. الجمعة 60 دقيقة: مراجعة أسبوعية على الأدلة. لا مصروف قبل تحويل عضوي مثبت.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian", ctaEngine: "محرك الدخل", ctaTower: "برج التحكم",
    honestTitle: "ما لا تفعله هذه الأنظمة",
    honestBody: "لا إرسال تلقائي غير مصادق، لا فوترة حقيقية، لا دخل مخترع، لا بوابة معلنة معبورة دون دليل. تبقى الفوترة محجوبة حتى قرار المالك.",
    footerNote: "إشارات معلنة موسومة، لا نتيجة موعودة في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبت", prepared: "محضر", blocked: "محجوب" },
    systemNames: names("الاستقطاب", "العرض", "عرض السعر", "الفوترة", "التسليم", "الاشتراك", "الأموال القابلة للاسترجاع", "القياس"),
  },
  es: {
    metaTitle: "Sistemas de implementación DAHKA | DAHKA",
    metaDescription: "8 sistemas de ejecución, cadencia semanal gratuita, planificador determinista sobre señales declaradas y puertas de prueba. Ingresos probados: 0,00 €.",
    eyebrow: "SISTEMAS DE IMPLEMENTACIÓN · Estado honesto el 27 de diciembre de 2026",
    title: "Implementar, medir, pasar las puertas",
    lead: "Ocho sistemas de ejecución mapeados sobre lo existente probado: prospección, demo, presupuesto, facturación, entrega, suscripción, fondos y medición. El planificador ordena los próximos pasos sobre señales declaradas, sin enviar ni cobrar nada. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado de la implementación",
    systemsLabel: "sistemas", provenLabel: "probados", preparedLabel: "preparados", blockedLabel: "bloqueado",
    cadenceLabel: "minutos por semana, pasos gratuitos", revenueLabel: "ingresos probados",
    exampleTitle: "Planificador — ejemplo ficticio etiquetado",
    exampleBody: "Ejemplo ficticio: 25 contactos, 3 respuestas, 2 demos, 1 presupuesto, 0 ventas, facturación sin decidir. Etapa calculada: cerrar el presupuesto, con la puerta de facturación para el propietario antes de cualquier cobro. Ni resultado real ni promesa.",
    systemsTitle: "Los 8 sistemas de ejecución",
    cadenceTitle: "Cadencia semanal",
    cadenceBody: "De lunes a jueves unos 90 minutos al día: respuestas primero, envíos después, tabla al día el mismo día. Viernes 60 minutos: revisión semanal sobre pruebas. Ningún gasto antes de conversión orgánica probada.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian", ctaEngine: "Motor de ingresos", ctaTower: "Torre de control",
    honestTitle: "Lo que estos sistemas no hacen",
    honestBody: "Ningún envío automático no validado, ninguna facturación real, ningún ingreso inventado, ninguna puerta declarada pasada sin prueba. La facturación sigue bloqueada hasta la decisión del propietario.",
    footerNote: "Señales declaradas etiquetadas, ningún resultado prometido en esta página.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    systemNames: names("Prospección", "Demo", "Presupuesto", "Facturación", "Entrega", "Suscripción", "Fondos recuperables", "Medición"),
  },
  pt: {
    metaTitle: "Sistemas de implementação DAHKA | DAHKA",
    metaDescription: "8 sistemas de execução, cadência semanal gratuita, planificador determinístico sobre sinais declarados e portas de prova. Receita provada: 0,00 €.",
    eyebrow: "SISTEMAS DE IMPLEMENTAÇÃO · Estado honesto em 27 de dezembro de 2026",
    title: "Implementar, medir, passar as portas",
    lead: "Oito sistemas de execução mapeados sobre o existente provado: prospeção, demo, orçamento, faturação, entrega, subscrição, fundos e medição. O planificador ordena os próximos passos sobre sinais declarados, sem enviar nem cobrar nada. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado da implementação",
    systemsLabel: "sistemas", provenLabel: "provados", preparedLabel: "preparados", blockedLabel: "bloqueado",
    cadenceLabel: "minutos por semana, passos gratuitos", revenueLabel: "receita provada",
    exampleTitle: "Planificador — exemplo fictício rotulado",
    exampleBody: "Exemplo fictício: 25 contactos, 3 respostas, 2 demos, 1 orçamento, 0 vendas, faturação por decidir. Etapa calculada: fechar o orçamento, com a porta de faturação para o proprietário antes de qualquer cobrança. Nem resultado real nem promessa.",
    systemsTitle: "Os 8 sistemas de execução",
    cadenceTitle: "Cadência semanal",
    cadenceBody: "De segunda a quinta cerca de 90 minutos por dia: respostas primeiro, envios depois, tabela atualizada no mesmo dia. Sexta 60 minutos: revisão semanal sobre provas. Nenhuma despesa antes de conversão orgânica provada.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian", ctaEngine: "Motor de receitas", ctaTower: "Torre de controlo",
    honestTitle: "O que estes sistemas não fazem",
    honestBody: "Nenhum envio automático não validado, nenhuma faturação real, nenhuma receita inventada, nenhuma porta declarada passada sem prova. A faturação continua bloqueada até à decisão do proprietário.",
    footerNote: "Sinais declarados rotulados, nenhum resultado prometido nesta página.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    systemNames: names("Prospeção", "Demo", "Orçamento", "Faturação", "Entrega", "Subscrição", "Fundos recuperáveis", "Medição"),
  },
});

export function getImplCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return IMPL_COPY[locale];
  if (locale === "ar" || locale === "dz") return IMPL_COPY.ar;
  return IMPL_COPY.fr;
}
