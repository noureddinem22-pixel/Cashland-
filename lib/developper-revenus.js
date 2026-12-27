// Développement des revenus DAHKA — tous les moyens prouvables,
// sans doublon : les 7 canaux du flux financier et les 5 cercles
// internationaux existants sont réutilisés tels quels, jamais
// recréés. Revenus prouvés au 27/12/2026 : 0,00 €, 0 vente,
// 0 client payant. Aucun montant, aucun délai, aucun encaissement
// n'est promis : chaque levier nomme son déclencheur et sa preuve.

import { FLUX_CHANNELS, PROVEN_REVENUE_CENTS, summarizeFlux } from "./flux-financier.js";
import { INTL_CIRCLES, summarizeIntl } from "./revenus-international.js";

export const REVENUS_PATH = "/developper-revenus";
export const REVENUS_ES_PATH = "/es/desarrollar-ingresos";
export const REVENUS_PT_PATH = "/pt/desenvolver-receitas";

// Prospection prouvée : 25 prospects éligibles, 5 lots de 5 e-mails
// programmés du 28/12/2026 au 04/01/2027, marchands d'abord,
// 0 réponse retrouvée à ce jour. Aucun envoi encore effectué.
export const PROSPECT_PLAN = Object.freeze({
  eligibleProspects: 25,
  merchants: 11,
  agencies: 14,
  batches: 5,
  perBatch: 5,
  repliesProven: 0,
  sentProven: 0,
});

// File d'exécution déterministe : l'ordre est celui des preuves,
// jamais un calendrier promis. Chaque étape a un responsable et
// la preuve qui la fera passer de « préparée » à « prouvée ».
export const REVENUE_STEPS = Object.freeze([
  Object.freeze({
    id: "billing",
    owner: "owner",
    channel: "pilot",
    signal: "billingSettled",
  }),
  Object.freeze({
    id: "prospectBatches",
    owner: "agent",
    channel: "pilot",
    signal: "batchesSent",
  }),
  Object.freeze({
    id: "firstReply",
    owner: "market",
    channel: "pilot",
    signal: "firstReply",
  }),
  Object.freeze({
    id: "firstQuote",
    owner: "market",
    channel: "pilot",
    signal: "firstQuote",
  }),
  Object.freeze({
    id: "firstSale",
    owner: "market",
    channel: "pilot",
    signal: "firstSale",
  }),
  Object.freeze({
    id: "firstSubscription",
    owner: "market",
    channel: "subscriptions",
    signal: "firstSubscription",
  }),
  Object.freeze({
    id: "recoverableCheck",
    owner: "owner",
    channel: "recoverable",
    signal: "recoverableChecked",
  }),
  Object.freeze({
    id: "adsenseReview",
    owner: "third_party",
    channel: "adsense",
    signal: "adsenseApproved",
  }),
  Object.freeze({
    id: "affiliationTerms",
    owner: "owner",
    channel: "affiliation",
    signal: "affiliationSigned",
  }),
  Object.freeze({
    id: "exchangeConsent",
    owner: "market",
    channel: "exchange",
    signal: "exchangeConsent",
  }),
]);

export function summarizeRevenueDevelopment() {
  const flux = summarizeFlux();
  const intl = summarizeIntl();
  // Préparation calculée, jamais une valorisation : un canal prêt
  // vaut 1, préparé 0,5, externe 0 ; un cercle actif vaut 1,
  // préparé 0,5. Moyenne des deux lectures existantes.
  const channelScore =
    (flux.byReadiness.ready + flux.byReadiness.prepared * 0.5) / flux.totalChannels;
  const circleScore =
    (intl.byStatus.active + intl.byStatus.prepared * 0.5) / intl.totalCircles;
  return {
    channels: flux.totalChannels,
    byReadiness: flux.byReadiness,
    byOwner: flux.byOwner,
    triggerQueue: flux.triggerQueue,
    tierPricesEur: flux.tierPricesEur,
    circles: intl.totalCircles,
    circlesByStatus: intl.byStatus,
    circleAssets: intl.totalAssets,
    circleGates: intl.totalGates,
    steps: REVENUE_STEPS.length,
    prospects: PROSPECT_PLAN.eligibleProspects,
    batches: PROSPECT_PLAN.batches,
    repliesProven: PROSPECT_PLAN.repliesProven,
    readinessPct: Math.round(((channelScore + circleScore) / 2) * 1000) / 10,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
  };
}

// Prochaine action revenus : la première étape dont le signal de
// preuve n'existe pas encore. Sans signal, c'est le statut de
// facturation, geste du propriétaire, avant tout encaissement.
export function nextRevenueAction(signals = {}) {
  for (const step of REVENUE_STEPS) {
    if (!signals[step.signal])
      return { step: step.id, owner: step.owner, channel: step.channel };
  }
  return { step: null, owner: null, channel: null };
}

export const REVENUE_CHANNELS = FLUX_CHANNELS;
export const REVENUE_CIRCLES = INTL_CIRCLES;

const stepCopy = (name, proof) => ({ name, proof });

export const REVENUS_COPY = Object.freeze({
  fr: {
    metaTitle: "Développer les revenus, tous les moyens prouvables | DAHKA",
    metaDescription:
      "7 canaux, 5 cercles, 25 prospects en 5 lots, 10 étapes conditionnées aux preuves. Revenus prouvés : 0,00 €, 0 vente, aucun montant promis.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Développer les revenus — tous les moyens, sur preuves",
    lead: "Sept canaux déjà construits (2 prêts, 3 préparés, 2 en attente externe), cinq cercles (1 actif francophone, 4 préparés), 25 prospects en 5 lots dès le 28 décembre et 10 étapes dans l'ordre des preuves. Revenus prouvés : 0,00 €, 0 vente, 0 client payant.",
    summaryTitle: "État des moyens",
    channelsLabel: "canaux",
    circlesLabel: "cercles",
    stepsLabel: "étapes",
    prospectsLabel: "prospects en 5 lots",
    readinessLabel: "préparation calculée",
    revenueLabel: "revenus prouvés",
    stepsTitle: "File d'exécution, dans l'ordre des preuves",
    stepsBody:
      "Chaque étape nomme son responsable et la preuve qui la débloque. Aucune étape ne promet un montant ni un délai : le premier euro exige d'abord un statut de facturation tranché, puis une réponse, un devis et une vente prouvés.",
    channelsTitle: "Les 7 canaux, sans doublon",
    channelsBody:
      "Pilote Commerce Guardian 149 €, surveillance 9/19/29 € par mois, ProofFlow 49 €, fonds récupérables 30,52 € accordés à vérifier sur relevé, AdSense après examen, affiliation et Exchange préparés sans commission promise.",
    circlesTitle: "Les 5 cercles, expansion conditionnée",
    circlesBody:
      "Le cercle francophone est actif ; Maghreb, anglophone, hispanophone et lusophone sont préparés avec 23 actifs en ligne et 14 portes de preuve. Aucun élargissement avant la première vente du cercle actif.",
    ctaQuote: "Demander un devis",
    ctaTest: "Tester Commerce Guardian",
    ctaFlux: "Flux financier",
    ctaIntl: "Revenus internationaux",
    honestTitle: "Ce qui reste honnêtement",
    honestBody:
      "Tous les moyens prouvables sont déployés, mais aucun n'a encore rapporté : 0,00 € prouvés, 0 vente, 0 réponse prospect à ce jour. La préparation calculée n'est ni une valorisation ni une promesse d'encaissement.",
    footerNote: "Canaux et cercles réutilisés sans doublon, sur preuves datées.",
    backHome: "Accueil",
    owners: {
      agent: "agent",
      market: "marché",
      owner: "propriétaire",
      third_party: "tiers",
    },
    readiness: { ready: "prêt", prepared: "préparé", external: "en attente externe" },
    steps: {
      billing: stepCopy(
        "Trancher le statut de facturation",
        "statut et TVA écrits avant tout encaissement",
      ),
      prospectBatches: stepCopy(
        "Envoyer les 5 lots de prospects",
        "25 e-mails consignés, réponses vérifiées avant chaque lot",
      ),
      firstReply: stepCopy(
        "Obtenir la première réponse",
        "réponse prospect réelle, objection mot pour mot",
      ),
      firstQuote: stepCopy(
        "Émettre le premier devis pilote",
        "devis 149 € accepté par écrit",
      ),
      firstSale: stepCopy(
        "Prouver la première vente",
        "paiement vérifié, facture conforme",
      ),
      firstSubscription: stepCopy(
        "Convertir en surveillance",
        "premier abonnement 9/19/29 € actif",
      ),
      recoverableCheck: stepCopy(
        "Vérifier les 30,52 € Syncee",
        "crédit vu sur le relevé, ou relance après accord",
      ),
      adsenseReview: stepCopy(
        "Passer l'examen AdSense",
        "site approuvé par Google, trafic réel",
      ),
      affiliationTerms: stepCopy(
        "Signer les conditions d'affiliation",
        "taux et conditions écrits avant activation",
      ),
      exchangeConsent: stepCopy(
        "Premier consentement Exchange",
        "accord explicite des deux parties",
      ),
    },
  },
  en: {
    metaTitle: "Develop revenue, every provable means | DAHKA",
    metaDescription:
      "7 channels, 5 circles, 25 prospects in 5 batches, 10 evidence-gated steps. Proven revenue: €0.00, 0 sales, no amount promised.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Develop revenue — every means, on evidence",
    lead: "Seven channels already built (2 ready, 3 prepared, 2 awaiting external decisions), five circles (1 active francophone, 4 prepared), 25 prospects in 5 batches from 28 December and 10 steps in evidence order. Proven revenue: €0.00, 0 sales, 0 paying customers.",
    summaryTitle: "State of the means",
    channelsLabel: "channels",
    circlesLabel: "circles",
    stepsLabel: "steps",
    prospectsLabel: "prospects in 5 batches",
    readinessLabel: "computed readiness",
    revenueLabel: "proven revenue",
    stepsTitle: "Execution queue, in evidence order",
    stepsBody:
      "Each step names its owner and the evidence that unlocks it. No step promises an amount or a deadline: the first euro first requires a settled billing status, then a proven reply, quote and sale.",
    channelsTitle: "The 7 channels, without duplication",
    channelsBody:
      "Commerce Guardian pilot €149, monitoring €9/19/29 per month, ProofFlow €49, recoverable funds €30.52 granted to verify on the statement, AdSense after review, affiliation and Exchange prepared with no commission promised.",
    circlesTitle: "The 5 circles, conditional expansion",
    circlesBody:
      "The francophone circle is active; Maghreb, English, Spanish and Portuguese circles are prepared with 23 assets online and 14 evidence gates. No expansion before the active circle's first sale.",
    ctaQuote: "Request a quote",
    ctaTest: "Test Commerce Guardian",
    ctaFlux: "Financial flow",
    ctaIntl: "International revenue",
    honestTitle: "What honestly remains",
    honestBody:
      "Every provable means is deployed, but none has earned yet: €0.00 proven, 0 sales, 0 prospect replies so far. Computed readiness is neither a valuation nor a payment promise.",
    footerNote: "Channels and circles reused without duplication, on dated evidence.",
    backHome: "Home",
    owners: {
      agent: "agent",
      market: "market",
      owner: "owner",
      third_party: "third party",
    },
    readiness: { ready: "ready", prepared: "prepared", external: "awaiting external" },
    steps: {
      billing: stepCopy(
        "Settle the billing status",
        "status and VAT written before any payment",
      ),
      prospectBatches: stepCopy(
        "Send the 5 prospect batches",
        "25 emails logged, replies checked before each batch",
      ),
      firstReply: stepCopy(
        "Win the first reply",
        "real prospect reply, objection word for word",
      ),
      firstQuote: stepCopy(
        "Issue the first pilot quote",
        "€149 quote accepted in writing",
      ),
      firstSale: stepCopy("Prove the first sale", "verified payment, compliant invoice"),
      firstSubscription: stepCopy(
        "Convert to monitoring",
        "first €9/19/29 subscription active",
      ),
      recoverableCheck: stepCopy(
        "Check the €30.52 Syncee credit",
        "credit seen on the statement, or follow-up after agreement",
      ),
      adsenseReview: stepCopy(
        "Pass the AdSense review",
        "site approved by Google, real traffic",
      ),
      affiliationTerms: stepCopy(
        "Sign the affiliation terms",
        "rate and terms written before activation",
      ),
      exchangeConsent: stepCopy(
        "First Exchange consent",
        "explicit agreement from both parties",
      ),
    },
  },
  ar: {
    metaTitle: "تطوير الدخل، كل الوسائل القابلة للإثبات | DAHKA",
    metaDescription:
      "7 قنوات، 5 دوائر، 25 عميلًا محتملًا في 5 دفعات، 10 خطوات مشروطة بالأدلة. الدخل المثبت: 0,00 €، 0 مبيعات، دون وعد بأي مبلغ.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "تطوير الدخل — كل الوسائل، على الأدلة",
    lead: "سبع قنوات مبنية بالفعل (2 جاهزة، 3 محضّرة، 2 بانتظار قرار خارجي)، خمس دوائر (1 نشطة ناطقة بالفرنسية، 4 محضّرة)، 25 عميلًا محتملًا في 5 دفعات من 28 ديسمبر و10 خطوات بترتيب الأدلة. الدخل المثبت: 0,00 €، 0 مبيعات، 0 عملاء دافعين.",
    summaryTitle: "حالة الوسائل",
    channelsLabel: "قنوات",
    circlesLabel: "دوائر",
    stepsLabel: "خطوات",
    prospectsLabel: "عملاء محتملون في 5 دفعات",
    readinessLabel: "جاهزية محسوبة",
    revenueLabel: "دخل مثبت",
    stepsTitle: "قائمة التنفيذ، بترتيب الأدلة",
    stepsBody:
      "كل خطوة تسمي مسؤولها والدليل الذي يفتحها. لا تعد أي خطوة بمبلغ أو موعد: اليورو الأول يتطلب أولًا وضع فوترة محسومًا، ثم ردًا وعرض سعر وبيعًا مثبتين.",
    channelsTitle: "القنوات السبع، دون تكرار",
    channelsBody:
      "تجربة Commerce Guardian بـ149 €، مراقبة 9/19/29 € شهريًا، ProofFlow بـ49 €، أموال قابلة للاسترداد 30,52 € ممنوحة للتحقق على الكشف، AdSense بعد المراجعة، الانتساب وExchange محضّران دون وعد بعمولة.",
    circlesTitle: "الدوائر الخمس، توسع مشروط",
    circlesBody:
      "الدائرة الناطقة بالفرنسية نشطة؛ دوائر المغرب والإنجليزية والإسبانية والبرتغالية محضّرة مع 23 أصلًا على الإنترنت و14 بوابة أدلة. لا توسع قبل أول عملية بيع للدائرة النشطة.",
    ctaQuote: "اطلب عرض سعر",
    ctaTest: "اختبر Commerce Guardian",
    ctaFlux: "التدفق المالي",
    ctaIntl: "الدخل الدولي",
    honestTitle: "ما يبقى بصدق",
    honestBody:
      "كل الوسائل القابلة للإثبات منشورة، لكن لم يدرّ أي منها بعد: 0,00 € مثبت، 0 مبيعات، 0 ردود من عملاء محتملين حتى الآن. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا بالدفع.",
    footerNote: "قنوات ودوائر معاد استخدامها دون تكرار، على أدلة مؤرخة.",
    backHome: "الرئيسية",
    owners: {
      agent: "الوكيل",
      market: "السوق",
      owner: "المالك",
      third_party: "طرف ثالث",
    },
    readiness: { ready: "جاهزة", prepared: "محضّرة", external: "بانتظار خارجي" },
    steps: {
      billing: stepCopy("حسم وضع الفوترة", "الوضع والضريبة مكتوبان قبل أي دفع"),
      prospectBatches: stepCopy(
        "إرسال دفعات العملاء الخمس",
        "25 بريدًا مسجلًا، ردود مُتحقق منها قبل كل دفعة",
      ),
      firstReply: stepCopy("الحصول على أول رد", "رد حقيقي من عميل محتمل، الاعتراض حرفيًا"),
      firstQuote: stepCopy("إصدار أول عرض سعر تجريبي", "عرض 149 € مقبول كتابة"),
      firstSale: stepCopy("إثبات أول عملية بيع", "دفع مُتحقق منه، فاتورة مطابقة"),
      firstSubscription: stepCopy("التحويل إلى المراقبة", "أول اشتراك 9/19/29 € نشط"),
      recoverableCheck: stepCopy(
        "التحقق من 30,52 € Syncee",
        "ائتمان ظاهر على الكشف، أو متابعة بعد اتفاق",
      ),
      adsenseReview: stepCopy(
        "اجتياز مراجعة AdSense",
        "موقع معتمد من Google، حركة حقيقية",
      ),
      affiliationTerms: stepCopy(
        "توقيع شروط الانتساب",
        "النسبة والشروط مكتوبة قبل التفعيل",
      ),
      exchangeConsent: stepCopy("أول موافقة Exchange", "اتفاق صريح من الطرفين"),
    },
  },
  es: {
    metaTitle: "Desarrollar los ingresos, todos los medios probables | DAHKA",
    metaDescription:
      "7 canales, 5 círculos, 25 prospectos en 5 lotes, 10 pasos condicionados a pruebas. Ingresos probados: 0,00 €, 0 ventas, ningún importe prometido.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Desarrollar los ingresos — todos los medios, sobre pruebas",
    lead: "Siete canales ya construidos (2 listos, 3 preparados, 2 en espera externa), cinco círculos (1 activo francófono, 4 preparados), 25 prospectos en 5 lotes desde el 28 de diciembre y 10 pasos en orden de pruebas. Ingresos probados: 0,00 €, 0 ventas, 0 clientes de pago.",
    summaryTitle: "Estado de los medios",
    channelsLabel: "canales",
    circlesLabel: "círculos",
    stepsLabel: "pasos",
    prospectsLabel: "prospectos en 5 lotes",
    readinessLabel: "preparación calculada",
    revenueLabel: "ingresos probados",
    stepsTitle: "Cola de ejecución, en orden de pruebas",
    stepsBody:
      "Cada paso nombra a su responsable y la prueba que lo desbloquea. Ningún paso promete un importe ni un plazo: el primer euro exige primero un estado de facturación decidido, luego respuesta, presupuesto y venta probados.",
    channelsTitle: "Los 7 canales, sin duplicados",
    channelsBody:
      "Piloto Commerce Guardian 149 €, monitorización 9/19/29 € al mes, ProofFlow 49 €, fondos recuperables 30,52 € concedidos por verificar en el extracto, AdSense tras revisión, afiliación y Exchange preparados sin comisión prometida.",
    circlesTitle: "Los 5 círculos, expansión condicionada",
    circlesBody:
      "El círculo francófono está activo; Magreb, anglófono, hispanófono y lusófono están preparados con 23 activos en línea y 14 puertas de prueba. Ninguna expansión antes de la primera venta del círculo activo.",
    ctaQuote: "Pedir presupuesto",
    ctaTest: "Probar Commerce Guardian",
    ctaFlux: "Flujo financiero",
    ctaIntl: "Ingresos internacionales",
    honestTitle: "Lo que honestamente queda",
    honestBody:
      "Todos los medios probables están desplegados, pero ninguno ha generado aún: 0,00 € probados, 0 ventas, 0 respuestas de prospectos hasta hoy. La preparación calculada no es valoración ni promesa de cobro.",
    footerNote: "Canales y círculos reutilizados sin duplicados, sobre pruebas fechadas.",
    backHome: "Inicio",
    owners: {
      agent: "agente",
      market: "mercado",
      owner: "propietario",
      third_party: "tercero",
    },
    readiness: { ready: "listo", prepared: "preparado", external: "en espera externa" },
    steps: {
      billing: stepCopy(
        "Decidir el estado de facturación",
        "estado e IVA escritos antes de cualquier cobro",
      ),
      prospectBatches: stepCopy(
        "Enviar los 5 lotes de prospectos",
        "25 correos registrados, respuestas verificadas antes de cada lote",
      ),
      firstReply: stepCopy(
        "Obtener la primera respuesta",
        "respuesta real de prospecto, objeción literal",
      ),
      firstQuote: stepCopy(
        "Emitir el primer presupuesto piloto",
        "presupuesto de 149 € aceptado por escrito",
      ),
      firstSale: stepCopy("Probar la primera venta", "pago verificado, factura conforme"),
      firstSubscription: stepCopy(
        "Convertir en monitorización",
        "primera suscripción 9/19/29 € activa",
      ),
      recoverableCheck: stepCopy(
        "Verificar los 30,52 € de Syncee",
        "crédito visto en el extracto, o seguimiento tras acuerdo",
      ),
      adsenseReview: stepCopy(
        "Pasar la revisión de AdSense",
        "sitio aprobado por Google, tráfico real",
      ),
      affiliationTerms: stepCopy(
        "Firmar las condiciones de afiliación",
        "tasa y condiciones escritas antes de activar",
      ),
      exchangeConsent: stepCopy(
        "Primer consentimiento Exchange",
        "acuerdo explícito de ambas partes",
      ),
    },
  },
  pt: {
    metaTitle: "Desenvolver as receitas, todos os meios prováveis | DAHKA",
    metaDescription:
      "7 canais, 5 círculos, 25 prospetos em 5 lotes, 10 passos condicionados a provas. Receita provada: 0,00 €, 0 vendas, nenhum montante prometido.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Desenvolver as receitas — todos os meios, sobre provas",
    lead: "Sete canais já construídos (2 prontos, 3 preparados, 2 em espera externa), cinco círculos (1 ativo francófono, 4 preparados), 25 prospetos em 5 lotes desde 28 de dezembro e 10 passos por ordem de provas. Receita provada: 0,00 €, 0 vendas, 0 clientes pagantes.",
    summaryTitle: "Estado dos meios",
    channelsLabel: "canais",
    circlesLabel: "círculos",
    stepsLabel: "passos",
    prospectsLabel: "prospetos em 5 lotes",
    readinessLabel: "preparação calculada",
    revenueLabel: "receita provada",
    stepsTitle: "Fila de execução, por ordem de provas",
    stepsBody:
      "Cada passo nomeia o seu responsável e a prova que o desbloqueia. Nenhum passo promete um montante nem um prazo: o primeiro euro exige primeiro um estado de faturação decidido, depois resposta, orçamento e venda provados.",
    channelsTitle: "Os 7 canais, sem duplicados",
    channelsBody:
      "Piloto Commerce Guardian 149 €, monitorização 9/19/29 € por mês, ProofFlow 49 €, fundos recuperáveis 30,52 € concedidos por verificar no extrato, AdSense após revisão, afiliação e Exchange preparados sem comissão prometida.",
    circlesTitle: "Os 5 círculos, expansão condicionada",
    circlesBody:
      "O círculo francófono está ativo; Magrebe, anglófono, hispanófono e lusófono estão preparados com 23 ativos em linha e 14 portas de prova. Nenhuma expansão antes da primeira venda do círculo ativo.",
    ctaQuote: "Pedir orçamento",
    ctaTest: "Testar Commerce Guardian",
    ctaFlux: "Fluxo financeiro",
    ctaIntl: "Receitas internacionais",
    honestTitle: "O que honestamente resta",
    honestBody:
      "Todos os meios prováveis estão implantados, mas nenhum gerou ainda: 0,00 € provados, 0 vendas, 0 respostas de prospetos até hoje. A preparação calculada não é avaliação nem promessa de cobrança.",
    footerNote: "Canais e círculos reutilizados sem duplicados, sobre provas datadas.",
    backHome: "Início",
    owners: {
      agent: "agente",
      market: "mercado",
      owner: "proprietário",
      third_party: "terceiro",
    },
    readiness: { ready: "pronto", prepared: "preparado", external: "em espera externa" },
    steps: {
      billing: stepCopy(
        "Decidir o estado de faturação",
        "estado e IVA escritos antes de qualquer cobrança",
      ),
      prospectBatches: stepCopy(
        "Enviar os 5 lotes de prospetos",
        "25 e-mails registados, respostas verificadas antes de cada lote",
      ),
      firstReply: stepCopy(
        "Obter a primeira resposta",
        "resposta real de prospeto, objeção literal",
      ),
      firstQuote: stepCopy(
        "Emitir o primeiro orçamento piloto",
        "orçamento de 149 € aceite por escrito",
      ),
      firstSale: stepCopy(
        "Provar a primeira venda",
        "pagamento verificado, fatura conforme",
      ),
      firstSubscription: stepCopy(
        "Converter em monitorização",
        "primeira subscrição 9/19/29 € ativa",
      ),
      recoverableCheck: stepCopy(
        "Verificar os 30,52 € da Syncee",
        "crédito visto no extrato, ou seguimento após acordo",
      ),
      adsenseReview: stepCopy(
        "Passar a revisão do AdSense",
        "site aprovado pela Google, tráfego real",
      ),
      affiliationTerms: stepCopy(
        "Assinar as condições de afiliação",
        "taxa e condições escritas antes de ativar",
      ),
      exchangeConsent: stepCopy(
        "Primeiro consentimento Exchange",
        "acordo explícito de ambas as partes",
      ),
    },
  },
});

export function getRevenusCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return REVENUS_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return REVENUS_COPY.ar;
  return REVENUS_COPY.fr;
}
