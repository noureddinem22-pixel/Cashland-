// Finition totale DAHKA : file de finition par application, sur
// preuves datées du 27/12/2026. 110 critères prouvés, 35 absents,
// 65 à vérifier sur 210 : il reste exactement 100 critères avant
// qu'une application puisse être dite terminée, et aucune ne l'est.
// Chaque critère restant a un responsable : agent, marché ou
// propriétaire. Revenus prouvés : 0,00 €, 0 vente.

import { CONTROL_TOWER_SNAPSHOT } from "./control-tower/snapshot.js";
import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const FINITION_PATH = "/finition-totale";
export const FINITION_ES_PATH = "/es/acabado-total";
export const FINITION_PT_PATH = "/pt/acabamento-total";

const OWNER_BY_NEXT = Object.freeze({
  "first-sale": "market",
  quote: "market",
  decision: "owner",
  blocked: "owner",
  verify: "agent",
  internal: "agent",
});

// File de finition déterministe : applications triées par critères
// restants croissants, l'application bloquée toujours en dernier.
export const FINISHING_QUEUE = Object.freeze(
  CONTROL_TOWER_SNAPSHOT.apps
    .map((app) =>
      Object.freeze({
        id: app.id,
        name: app.name,
        status: app.status,
        path: app.path,
        proven: app.proven,
        absent: app.absent,
        toVerify: app.toVerify,
        remaining: 14 - app.proven,
        next: app.next,
        owner: OWNER_BY_NEXT[app.next],
      }),
    )
    .sort(
      (a, b) =>
        (a.status === "BLOQUÉ") - (b.status === "BLOQUÉ") ||
        a.remaining - b.remaining ||
        b.proven - a.proven ||
        a.id.localeCompare(b.id),
    ),
);

export function summarizeFinition() {
  const byOwner = { agent: 0, market: 0, owner: 0 };
  const remainingByOwner = { agent: 0, market: 0, owner: 0 };
  for (const entry of FINISHING_QUEUE) {
    byOwner[entry.owner] += 1;
    remainingByOwner[entry.owner] += entry.remaining;
  }
  const proven = FINISHING_QUEUE.reduce((s, e) => s + e.proven, 0);
  const total = FINISHING_QUEUE.length * 14;
  return {
    applications: FINISHING_QUEUE.length,
    provenCriteria: proven,
    absentCriteria: FINISHING_QUEUE.reduce((s, e) => s + e.absent, 0),
    toVerifyCriteria: FINISHING_QUEUE.reduce((s, e) => s + e.toVerify, 0),
    remainingCriteria: total - proven,
    totalCriteria: total,
    readinessPct: Math.round((proven / total) * 1000) / 10,
    closestAppId: FINISHING_QUEUE[0].id,
    closestRemaining: FINISHING_QUEUE[0].remaining,
    byOwner,
    remainingByOwner,
    finishedApps: FINISHING_QUEUE.filter((e) => e.remaining === 0).length,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
    gates: [
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstProspectReply", passed: false, owner: "market" },
      { id: "firstSale", passed: false, owner: "market" },
      { id: "monitoringWeek", passed: false, owner: "agent" },
      { id: "workflowsPermission", passed: false, owner: "owner" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
    ],
  };
}

// Prochaine action déterministe de finition : d'abord le statut de
// facturation, puis la première réponse prospect, puis la première
// vente ; ensuite l'application la plus proche de la fin.
export function nextFinitionAction(signals = {}) {
  if (!signals.billingSettled) {
    return { appId: "commerce-guardian", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstProspectReply) {
    return { appId: "commerce-guardian", gate: "firstProspectReply", owner: "market" };
  }
  if (!signals.firstSale) {
    return { appId: "commerce-guardian", gate: "firstSale", owner: "market" };
  }
  if (!signals.monitoringWeek) {
    return { appId: "nexus-control-tower", gate: "monitoringWeek", owner: "agent" };
  }
  return { appId: FINISHING_QUEUE[0].id, gate: null, owner: FINISHING_QUEUE[0].owner };
}

export const FINITION_COPY = Object.freeze({
  fr: {
    metaTitle: "Finition totale par application | DAHKA",
    metaDescription: "15 applications DAHKA, 110 critères prouvés sur 210, 100 restants répartis entre agent, marché et propriétaire. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Finir tout, critère par critère — sur preuves",
    lead: "Quinze applications, 110 critères prouvés, 35 absents et 65 à vérifier sur 210 : il reste exactement 100 critères, et aucune application n'est déclarée terminée. NEXUS REPAIR AI est la plus proche, à 4 critères. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État de la finition",
    appsLabel: "applications", remainingLabel: "critères restants",
    readinessLabel: "préparation calculée", criteriaLabel: "critères prouvés",
    revenueLabel: "revenus prouvés",
    queueTitle: "File de finition, de la plus proche à la bloquée",
    queueBody: "Chaque application garde son statut prouvé, ses critères sur 14 et le responsable de sa prochaine preuve : agent, marché ou propriétaire. CLIC DINO gelée ferme la file, sans lien ni dépense.",
    ownersTitle: "Qui doit prouver quoi",
    ownersBody: "44 critères restants relèvent de l'agent (preuves et fonctions internes), 27 du marché (première vente et premiers devis dès les lots du 28 décembre), 29 du propriétaire (décisions, dont CLIC DINO et AURA).",
    gatesTitle: "Portes avant de dire « terminé »",
    gatesBody: "Trancher le statut de facturation, obtenir la première réponse prospect, prouver la première vente, boucler une semaine de monitoring datée, accorder la permission Workflows, décider du sort de CLIC DINO.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaUniverse: "DAHKA ONE UNIVERSE",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Finir tout ne se déclare pas, ça se prouve : 100 critères restent, 0 application terminée, 0,00 € prouvés, 0 vente. La préparation calculée n'est ni une valorisation ni une promesse de délai.",
    footerNote: "File classée sur preuves datées, sans suppression ni écrasement.",
    backHome: "Accueil", criteriaWord: "critères prouvés", remainingWord: "restants",
    statuses: { "EN PRODUCTION": "EN PRODUCTION", "EN COURS": "EN COURS", "BLOQUÉ": "BLOQUÉ" },
    owners: { agent: "agent", market: "marché", owner: "propriétaire" },
  },
  en: {
    metaTitle: "Total finishing per application | DAHKA",
    metaDescription: "15 DAHKA applications, 110 proven criteria out of 210, 100 remaining split between agent, market and owner. Proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Finish everything, criterion by criterion — on evidence",
    lead: "Fifteen applications, 110 proven criteria, 35 absent and 65 to verify out of 210: exactly 100 criteria remain, and no application is declared finished. NEXUS REPAIR AI is closest, 4 criteria away. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Finishing state",
    appsLabel: "applications", remainingLabel: "criteria remaining",
    readinessLabel: "computed readiness", criteriaLabel: "proven criteria",
    revenueLabel: "proven revenue",
    queueTitle: "Finishing queue, from closest to blocked",
    queueBody: "Each application keeps its proven status, its criteria out of 14 and who owns its next piece of evidence: agent, market or owner. Frozen CLIC DINO closes the queue, with no link and no spend.",
    ownersTitle: "Who must prove what",
    ownersBody: "44 remaining criteria belong to the agent (evidence and internal functions), 27 to the market (first sale and first quotes from the 28 December batches), 29 to the owner (decisions, including CLIC DINO and AURA).",
    gatesTitle: "Gates before saying “finished”",
    gatesBody: "Settle the billing status, win the first prospect reply, prove the first sale, complete a dated monitoring week, grant the Workflows permission, decide CLIC DINO's fate.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaUniverse: "DAHKA ONE UNIVERSE",
    honestTitle: "What honestly remains",
    honestBody: "Finishing everything is not declared, it is proven: 100 criteria remain, 0 applications finished, €0.00 proven, 0 sales. Computed readiness is neither a valuation nor a deadline promise.",
    footerNote: "Queue classified on dated evidence, without deletion or overwrite.",
    backHome: "Home", criteriaWord: "proven criteria", remainingWord: "remaining",
    statuses: { "EN PRODUCTION": "IN PRODUCTION", "EN COURS": "IN PROGRESS", "BLOQUÉ": "BLOCKED" },
    owners: { agent: "agent", market: "market", owner: "owner" },
  },
  ar: {
    metaTitle: "الإنهاء الكلي لكل تطبيق | DAHKA",
    metaDescription: "15 تطبيق DAHKA، 110 معايير مثبتة من 210، و100 متبقية موزعة بين الوكيل والسوق والمالك. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "إنهاء كل شيء، معيارًا بعد معيار — على الأدلة",
    lead: "خمسة عشر تطبيقًا، 110 معايير مثبتة، 35 غائبة و65 تحتاج تحققًا من 210: يتبقى بالضبط 100 معيار، ولا يُعلن أي تطبيق منتهيًا. NEXUS REPAIR AI هو الأقرب، على بعد 4 معايير. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة الإنهاء",
    appsLabel: "تطبيقات", remainingLabel: "معايير متبقية",
    readinessLabel: "جاهزية محسوبة", criteriaLabel: "معايير مثبتة",
    revenueLabel: "دخل مثبت",
    queueTitle: "قائمة الإنهاء، من الأقرب إلى المحجوب",
    queueBody: "كل تطبيق يحتفظ بحالته المثبتة ومعاييره من 14 والمسؤول عن دليله التالي: الوكيل أو السوق أو المالك. CLIC DINO المجمّد يغلق القائمة، دون رابط ولا إنفاق.",
    ownersTitle: "من يجب أن يثبت ماذا",
    ownersBody: "44 معيارًا متبقيًا على الوكيل (أدلة ووظائف داخلية)، و27 على السوق (أول عملية بيع وأول عروض أسعار من دفعات 28 ديسمبر)، و29 على المالك (قرارات، منها CLIC DINO وAURA).",
    gatesTitle: "بوابات قبل قول «انتهى»",
    gatesBody: "حسم وضع الفوترة، الحصول على أول رد من عميل محتمل، إثبات أول عملية بيع، إكمال أسبوع مراقبة مؤرخ، منح إذن Workflows، تقرير مصير CLIC DINO.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج المراقبة", ctaUniverse: "DAHKA ONE UNIVERSE",
    honestTitle: "ما يبقى بصدق",
    honestBody: "إنهاء كل شيء لا يُعلن، بل يُثبت: يتبقى 100 معيار، 0 تطبيقات منتهية، 0,00 € مثبت، 0 مبيعات. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا بموعد.",
    footerNote: "قائمة مصنفة على أدلة مؤرخة، دون حذف أو كتابة فوق.",
    backHome: "الرئيسية", criteriaWord: "معايير مثبتة", remainingWord: "متبقية",
    statuses: { "EN PRODUCTION": "في الإنتاج", "EN COURS": "قيد التطوير", "BLOQUÉ": "محجوب" },
    owners: { agent: "الوكيل", market: "السوق", owner: "المالك" },
  },
  es: {
    metaTitle: "Acabado total por aplicación | DAHKA",
    metaDescription: "15 aplicaciones DAHKA, 110 criterios probados sobre 210, 100 restantes repartidos entre agente, mercado y propietario. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Terminar todo, criterio a criterio — sobre pruebas",
    lead: "Quince aplicaciones, 110 criterios probados, 35 ausentes y 65 por verificar sobre 210: quedan exactamente 100 criterios y ninguna aplicación se declara terminada. NEXUS REPAIR AI es la más cercana, a 4 criterios. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del acabado",
    appsLabel: "aplicaciones", remainingLabel: "criterios restantes",
    readinessLabel: "preparación calculada", criteriaLabel: "criterios probados",
    revenueLabel: "ingresos probados",
    queueTitle: "Cola de acabado, de la más cercana a la bloqueada",
    queueBody: "Cada aplicación mantiene su estado probado, sus criterios sobre 14 y el responsable de su próxima prueba: agente, mercado o propietario. CLIC DINO congelada cierra la cola, sin enlace ni gasto.",
    ownersTitle: "Quién debe probar qué",
    ownersBody: "44 criterios restantes corresponden al agente (pruebas y funciones internas), 27 al mercado (primera venta y primeros presupuestos desde los lotes del 28 de diciembre), 29 al propietario (decisiones, incluidas CLIC DINO y AURA).",
    gatesTitle: "Puertas antes de decir «terminado»",
    gatesBody: "Decidir el estado de facturación, obtener la primera respuesta de un prospecto, probar la primera venta, completar una semana de monitorización fechada, conceder el permiso Workflows, decidir el destino de CLIC DINO.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaUniverse: "DAHKA ONE UNIVERSE",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Terminar todo no se declara, se prueba: quedan 100 criterios, 0 aplicaciones terminadas, 0,00 € probados, 0 ventas. La preparación calculada no es valoración ni promesa de plazo.",
    footerNote: "Cola clasificada sobre pruebas fechadas, sin supresión ni sobrescritura.",
    backHome: "Inicio", criteriaWord: "criterios probados", remainingWord: "restantes",
    statuses: { "EN PRODUCTION": "EN PRODUCCIÓN", "EN COURS": "EN CURSO", "BLOQUÉ": "BLOQUEADA" },
    owners: { agent: "agente", market: "mercado", owner: "propietario" },
  },
  pt: {
    metaTitle: "Acabamento total por aplicação | DAHKA",
    metaDescription: "15 aplicações DAHKA, 110 critérios provados sobre 210, 100 restantes repartidos entre agente, mercado e proprietário. Receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Terminar tudo, critério a critério — sobre provas",
    lead: "Quinze aplicações, 110 critérios provados, 35 ausentes e 65 por verificar sobre 210: restam exatamente 100 critérios e nenhuma aplicação é declarada terminada. NEXUS REPAIR AI é a mais próxima, a 4 critérios. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do acabamento",
    appsLabel: "aplicações", remainingLabel: "critérios restantes",
    readinessLabel: "preparação calculada", criteriaLabel: "critérios provados",
    revenueLabel: "receita provada",
    queueTitle: "Fila de acabamento, da mais próxima à bloqueada",
    queueBody: "Cada aplicação mantém o seu estado provado, os seus critérios sobre 14 e o responsável pela sua próxima prova: agente, mercado ou proprietário. CLIC DINO congelada fecha a fila, sem ligação nem despesa.",
    ownersTitle: "Quem deve provar o quê",
    ownersBody: "44 critérios restantes cabem ao agente (provas e funções internas), 27 ao mercado (primeira venda e primeiros orçamentos desde os lotes de 28 de dezembro), 29 ao proprietário (decisões, incluindo CLIC DINO e AURA).",
    gatesTitle: "Portas antes de dizer «terminado»",
    gatesBody: "Decidir o estado de faturação, obter a primeira resposta de um prospeto, provar a primeira venda, completar uma semana de monitorização datada, conceder a permissão Workflows, decidir o destino de CLIC DINO.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaUniverse: "DAHKA ONE UNIVERSE",
    honestTitle: "O que honestamente resta",
    honestBody: "Terminar tudo não se declara, prova-se: restam 100 critérios, 0 aplicações terminadas, 0,00 € provados, 0 vendas. A preparação calculada não é avaliação nem promessa de prazo.",
    footerNote: "Fila classificada sobre provas datadas, sem supressão nem sobrescrita.",
    backHome: "Início", criteriaWord: "critérios provados", remainingWord: "restantes",
    statuses: { "EN PRODUCTION": "EM PRODUÇÃO", "EN COURS": "EM CURSO", "BLOQUÉ": "BLOQUEADA" },
    owners: { agent: "agente", market: "mercado", owner: "proprietário" },
  },
});

export function getFinitionCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return FINITION_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return FINITION_COPY.ar;
  return FINITION_COPY.fr;
}
