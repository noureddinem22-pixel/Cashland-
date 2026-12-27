// Flux financier DAHKA — tableau des déclencheurs par canal.
// Moteur déterministe relié aux offres réelles uniquement : pilote 149 €,
// surveillance 9/19/29 €/mois, ProofFlow 49 €. Revenus prouvés au
// 27/12/2026 : 0,00 €, 0 vente. Aucun canal ne promet un montant ni un
// délai ; chaque canal nomme son responsable, son prochain geste et la
// preuve qui le fera passer de « préparé » à « actif ».

import { FONDS_CHANNEL_IDS } from "./fonds.js";
import { PILOT_PRICE_EUR, PROOFFLOW_PRICE_EUR } from "./fin-log/cashflow.js";
import { GUARDIAN_TIERS } from "./commerce-guardian/tiers.js";

export const FLUX_PATH = "/flux-financier";
export const FLUX_ES_PATH = "/es/flujo-financiero";
export const FLUX_PT_PATH = "/pt/fluxo-financeiro";
export const PROVEN_REVENUE_CENTS = 0;

// readiness: ready = offre vendable dès le déclencheur franchi ;
// prepared = construit, activation conditionnée ; external = décision
// d'un tiers. owner: market / owner / third_party = qui tient le geste.
export const FLUX_CHANNELS = Object.freeze([
  Object.freeze({
    id: "pilot",
    readiness: "ready",
    owner: "market",
    priority: 1,
    priceCents: PILOT_PRICE_EUR * 100,
    recurring: false,
    href: "/commerce-guardian",
    funnelEvent: "guardian_view",
  }),
  Object.freeze({
    id: "recoverable",
    readiness: "external",
    owner: "owner",
    priority: 2,
    priceCents: 3052,
    recurring: false,
    href: "/generer-fonds",
    funnelEvent: "fonds_view",
  }),
  Object.freeze({
    id: "proofflow",
    readiness: "ready",
    owner: "market",
    priority: 3,
    priceCents: PROOFFLOW_PRICE_EUR * 100,
    recurring: false,
    href: "/proofflow",
    funnelEvent: "proofflow_view",
  }),
  Object.freeze({
    id: "subscriptions",
    readiness: "prepared",
    owner: "market",
    priority: 4,
    priceCents: Math.min(...GUARDIAN_TIERS.map((tier) => tier.priceEur)) * 100,
    recurring: true,
    href: "/tarifs-commerce-guardian",
    funnelEvent: "guardian_view",
  }),
  Object.freeze({
    id: "adsense",
    readiness: "external",
    owner: "third_party",
    priority: 5,
    priceCents: null,
    recurring: true,
    href: "/guides",
    funnelEvent: "guides_view",
  }),
  Object.freeze({
    id: "affiliation",
    readiness: "prepared",
    owner: "owner",
    priority: 6,
    priceCents: null,
    recurring: false,
    href: "/affiliation",
    funnelEvent: "affiliation_view",
  }),
  Object.freeze({
    id: "exchange",
    readiness: "prepared",
    owner: "market",
    priority: 7,
    priceCents: null,
    recurring: false,
    href: "/dahka-exchange",
    funnelEvent: "exchange_view",
  }),
]);

export function summarizeFlux(channels = FLUX_CHANNELS) {
  const byReadiness = { ready: 0, prepared: 0, external: 0 };
  const byOwner = { market: 0, owner: 0, third_party: 0 };
  for (const channel of channels) {
    byReadiness[channel.readiness] += 1;
    byOwner[channel.owner] += 1;
  }
  return {
    totalChannels: channels.length,
    byReadiness,
    byOwner,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    // File des déclencheurs : priorité commerciale, jamais un calendrier promis.
    triggerQueue: [...channels]
      .sort((a, b) => a.priority - b.priority)
      .map((channel) => channel.id),
    tierPricesEur: GUARDIAN_TIERS.map((tier) => tier.priceEur),
  };
}

const channelCopy = (name, trigger, next, proof) => ({ name, trigger, next, proof });

export const FLUX_COPY = Object.freeze({
  fr: {
    metaTitle: "Flux financier DAHKA — déclencheurs par canal | DAHKA",
    metaDescription:
      "Le flux financier DAHKA en tableau : 7 canaux, état réel, responsable, prochain geste et preuve d'activation. Revenus prouvés : 0,00 €, aucun montant promis.",
    eyebrow: "Flux financier DAHKA · État honnête au 27 décembre 2026",
    title: "Sept canaux, sept déclencheurs, zéro euro promis",
    lead: "Comme les grandes plateformes : produit gratuit d'abord, mesure agrégée, monétisation sur preuves. Ce tableau relie chaque canal à son offre réelle, au responsable du prochain geste et à la preuve qui l'activera. Revenus prouvés aujourd'hui : 0,00 €, 0 vente.",
    summaryTitle: "État du flux",
    channelsLabel: "canaux",
    readyLabel: "prêts dès le déclencheur",
    preparedLabel: "préparés",
    externalLabel: "en attente d'un tiers",
    provenLabel: "revenus prouvés",
    tableTitle: "Tableau des déclencheurs",
    readiness: { ready: "Prêt", prepared: "Préparé", external: "Tiers" },
    owner: { market: "Marché", owner: "Propriétaire", third_party: "Tiers" },
    ownerLabel: "Responsable",
    triggerLabel: "Déclencheur",
    nextLabel: "Prochain geste",
    proofLabel: "Preuve d'activation",
    channels: {
      pilot: channelCopy("Pilote Commerce Guardian — 149 €", "Devis accepté par écrit et cadre de facturation tranché", "Lots prospects dès le 28/12, démo puis devis", "Paiement Stripe encaissé, facture émise"),
      recoverable: channelCopy("Fonds récupérables — 30,52 € accordés", "Crédit visible ou absent sur le relevé", "Vérifier le relevé 10–24/12", "Ligne de crédit au relevé, ou relance documentée"),
      proofflow: channelCopy("ProofFlow — 49 €", "Premier acheteur sur devis", "Proposer aux prospects documents", "Paiement encaissé"),
      subscriptions: channelCopy("Surveillance — 9/19/29 € par mois", "Client pilote livré demandant la surveillance", "Créer le lien d'abonnement au premier client", "Abonnement actif Stripe"),
      adsense: channelCopy("Publicité AdSense", "Approbation Google après examen", "ads.txt OVH, validation, examen, paiement", "Site approuvé puis trafic réel mesuré"),
      affiliation: channelCopy("Affiliation DAHKA", "Premier pilote vendu et conditions signées", "Écrire taux et divulgation avant activation", "Lien partenaire émis, commission sur vente réelle"),
      exchange: channelCopy("DAHKA Exchange", "Marchands et agences consentants des deux côtés", "Recruter via partenaires et badge", "Première mise en relation consentie"),
    },
    simulatorTitle: "Simuler le flux, sans le confondre avec un revenu",
    simulatorBody: "Le simulateur FIN-LOG projette 12 mois sur hypothèses étiquetées à partir des prix réels. Une simulation n'est jamais un encaissement.",
    ctaSimulator: "Ouvrir le simulateur",
    ctaQuote: "Demander un devis pilote",
    ctaTest: "Tester gratuitement",
    ctaFonds: "Voir les canaux fonds",
    honestTitle: "Ce que ce tableau ne promet pas",
    honestBody: "Aucun montant, aucun délai, aucune date d'encaissement. Un canal préparé ne génère rien tant que sa preuve d'activation n'existe pas. Chaque euro futur sera annoncé sur preuve datée.",
    footerNote: "Flux préparé, aucun revenu promis sur cette page.",
    backHome: "Accueil",
  },
  en: {
    metaTitle: "DAHKA financial flow — triggers per channel | DAHKA",
    metaDescription: "The DAHKA financial flow as a table: 7 channels, real state, owner, next step and activation proof. Proven revenue: €0.00, no amount promised.",
    eyebrow: "DAHKA financial flow · Honest state on 27 December 2026",
    title: "Seven channels, seven triggers, zero euros promised",
    lead: "Like the large platforms: free product first, aggregate measurement, monetisation on proof. This table ties each channel to its real offer, the owner of the next step and the proof that will activate it. Proven revenue today: €0.00, 0 sales.",
    summaryTitle: "Flow state",
    channelsLabel: "channels",
    readyLabel: "ready once triggered",
    preparedLabel: "prepared",
    externalLabel: "waiting on a third party",
    provenLabel: "proven revenue",
    tableTitle: "Trigger table",
    readiness: { ready: "Ready", prepared: "Prepared", external: "Third party" },
    owner: { market: "Market", owner: "Owner", third_party: "Third party" },
    ownerLabel: "Owner",
    triggerLabel: "Trigger",
    nextLabel: "Next step",
    proofLabel: "Activation proof",
    channels: {
      pilot: channelCopy("Commerce Guardian pilot — €149", "Quote accepted in writing and invoicing framework settled", "Prospect batches from 28/12, demo then quote", "Stripe payment received, invoice issued"),
      recoverable: channelCopy("Recoverable funds — €30.52 granted", "Credit present or absent on the statement", "Check the 10–24/12 statement", "Credit line on statement, or documented follow-up"),
      proofflow: channelCopy("ProofFlow — €49", "First buyer on quote", "Offer to document prospects", "Payment received"),
      subscriptions: channelCopy("Monitoring — €9/19/29 per month", "Delivered pilot client asking for monitoring", "Create the subscription link for the first client", "Active Stripe subscription"),
      adsense: channelCopy("AdSense advertising", "Google approval after review", "OVH ads.txt, validation, review, payment info", "Approved site then measured real traffic"),
      affiliation: channelCopy("DAHKA affiliation", "First pilot sold and terms signed", "Write rate and disclosure before activation", "Partner link issued, commission on a real sale"),
      exchange: channelCopy("DAHKA Exchange", "Consenting merchants and agencies on both sides", "Recruit via partners and badge", "First consented introduction"),
    },
    simulatorTitle: "Simulate the flow, without mistaking it for revenue",
    simulatorBody: "The FIN-LOG simulator projects 12 months on labelled assumptions from real prices. A simulation is never a receipt.",
    ctaSimulator: "Open the simulator",
    ctaQuote: "Request a pilot quote",
    ctaTest: "Test for free",
    ctaFonds: "See the fund channels",
    honestTitle: "What this table does not promise",
    honestBody: "No amount, no timeline, no receipt date. A prepared channel generates nothing until its activation proof exists. Every future euro will be announced on dated proof.",
    footerNote: "Flow prepared, no revenue promised on this page.",
    backHome: "Home",
  },
  ar: {
    metaTitle: "التدفق المالي DAHKA — محرّكات كل قناة | DAHKA",
    metaDescription: "التدفق المالي DAHKA في جدول: 7 قنوات، حالة حقيقية، مسؤول، خطوة تالية ودليل تفعيل. الدخل المثبت: 0,00 €، لا مبلغ موعود.",
    eyebrow: "التدفق المالي DAHKA · حالة صادقة في 27 ديسمبر 2026",
    title: "سبع قنوات، سبعة محرّكات، صفر يورو موعود",
    lead: "مثل المنصات الكبيرة: منتج مجاني أولًا، قياس مجمّع، تحقيق دخل على الأدلة. يربط هذا الجدول كل قناة بعرضها الحقيقي ومسؤول الخطوة التالية والدليل الذي سيفعّلها. الدخل المثبت اليوم: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة التدفق",
    channelsLabel: "قنوات",
    readyLabel: "جاهزة عند المحرّك",
    preparedLabel: "مُحضّرة",
    externalLabel: "بانتظار طرف ثالث",
    provenLabel: "دخل مثبت",
    tableTitle: "جدول المحرّكات",
    readiness: { ready: "جاهزة", prepared: "مُحضّرة", external: "طرف ثالث" },
    owner: { market: "السوق", owner: "المالك", third_party: "طرف ثالث" },
    ownerLabel: "المسؤول",
    triggerLabel: "المحرّك",
    nextLabel: "الخطوة التالية",
    proofLabel: "دليل التفعيل",
    channels: {
      pilot: channelCopy("العرض التجريبي Commerce Guardian — 149 €", "عرض سعر مقبول كتابةً وإطار فوترة محسوم", "دفعات عملاء محتملين من 28/12، عرض ثم عرض سعر", "دفع Stripe مستلم وفاتورة صادرة"),
      recoverable: channelCopy("أموال قابلة للاسترداد — 30,52 € ممنوحة", "المبلغ ظاهر أو غائب في الكشف", "التحقق من كشف 10–24/12", "سطر دائن في الكشف أو متابعة موثقة"),
      proofflow: channelCopy("ProofFlow — 49 €", "أول مشترٍ بعرض سعر", "العرض على عملاء المستندات", "دفع مستلم"),
      subscriptions: channelCopy("المراقبة — 9/19/29 € شهريًا", "عميل تجريبي مُسلّم يطلب المراقبة", "إنشاء رابط الاشتراك لأول عميل", "اشتراك Stripe مفعّل"),
      adsense: channelCopy("إعلانات AdSense", "موافقة Google بعد المراجعة", "ads.txt على OVH، تحقق، مراجعة، معلومات دفع", "موقع موافق عليه ثم حركة حقيقية مقاسة"),
      affiliation: channelCopy("شراكة DAHKA بالعمولة", "أول عرض تجريبي مباع وشروط موقعة", "كتابة النسبة والإفصاح قبل التفعيل", "رابط شريك مُصدر وعمولة على بيع حقيقي"),
      exchange: channelCopy("DAHKA Exchange", "تجار ووكالات موافقون من الطرفين", "الاستقطاب عبر الشركاء والشارة", "أول تعارف بموافقة الطرفين"),
    },
    simulatorTitle: "حاكِ التدفق دون خلطه بالدخل",
    simulatorBody: "يحاكي FIN-LOG اثني عشر شهرًا بافتراضات مُعلنة من الأسعار الحقيقية. المحاكاة ليست استلامًا أبدًا.",
    ctaSimulator: "افتح المحاكي",
    ctaQuote: "اطلب عرض سعر تجريبيًا",
    ctaTest: "اختبر مجانًا",
    ctaFonds: "اطّلع على قنوات الأموال",
    honestTitle: "ما لا يعد به هذا الجدول",
    honestBody: "لا مبلغ، لا أجل، لا تاريخ استلام. القناة المُحضّرة لا تولّد شيئًا حتى يوجد دليل تفعيلها. كل يورو مستقبلي سيُعلن بدليل مؤرخ.",
    footerNote: "تدفق مُحضّر، لا دخل موعود في هذه الصفحة.",
    backHome: "الرئيسية",
  },
  es: {
    metaTitle: "Flujo financiero DAHKA — activadores por canal | DAHKA",
    metaDescription: "El flujo financiero DAHKA en tabla: 7 canales, estado real, responsable, siguiente paso y prueba de activación. Ingresos probados: 0,00 €, ningún importe prometido.",
    eyebrow: "Flujo financiero DAHKA · Estado honesto el 27 de diciembre de 2026",
    title: "Siete canales, siete activadores, cero euros prometidos",
    lead: "Como las grandes plataformas: producto gratuito primero, medición agregada, monetización con pruebas. Esta tabla une cada canal a su oferta real, al responsable del siguiente paso y a la prueba que lo activará. Ingresos probados hoy: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del flujo",
    channelsLabel: "canales",
    readyLabel: "listos al activarse",
    preparedLabel: "preparados",
    externalLabel: "esperando a un tercero",
    provenLabel: "ingresos probados",
    tableTitle: "Tabla de activadores",
    readiness: { ready: "Listo", prepared: "Preparado", external: "Tercero" },
    owner: { market: "Mercado", owner: "Propietario", third_party: "Tercero" },
    ownerLabel: "Responsable",
    triggerLabel: "Activador",
    nextLabel: "Siguiente paso",
    proofLabel: "Prueba de activación",
    channels: {
      pilot: channelCopy("Piloto Commerce Guardian — 149 €", "Presupuesto aceptado por escrito y facturación definida", "Lotes de prospectos desde el 28/12, demo y presupuesto", "Pago Stripe recibido, factura emitida"),
      recoverable: channelCopy("Fondos recuperables — 30,52 € concedidos", "Crédito presente o ausente en el extracto", "Revisar el extracto 10–24/12", "Línea de crédito o seguimiento documentado"),
      proofflow: channelCopy("ProofFlow — 49 €", "Primer comprador con presupuesto", "Ofrecer a prospectos de documentos", "Pago recibido"),
      subscriptions: channelCopy("Vigilancia — 9/19/29 € al mes", "Cliente piloto entregado que pide vigilancia", "Crear el enlace de suscripción del primer cliente", "Suscripción Stripe activa"),
      adsense: channelCopy("Publicidad AdSense", "Aprobación de Google tras revisión", "ads.txt OVH, validación, revisión, datos de pago", "Sitio aprobado y tráfico real medido"),
      affiliation: channelCopy("Afiliación DAHKA", "Primer piloto vendido y condiciones firmadas", "Escribir tarifa y divulgación antes de activar", "Enlace de socio emitido, comisión sobre venta real"),
      exchange: channelCopy("DAHKA Exchange", "Comerciantes y agencias con consentimiento", "Reclutar vía socios e insignia", "Primera presentación consentida"),
    },
    simulatorTitle: "Simular el flujo sin confundirlo con ingresos",
    simulatorBody: "El simulador FIN-LOG proyecta 12 meses con supuestos etiquetados desde precios reales. Una simulación nunca es un cobro.",
    ctaSimulator: "Abrir el simulador",
    ctaQuote: "Pedir presupuesto piloto",
    ctaTest: "Probar gratis",
    ctaFonds: "Ver los canales de fondos",
    honestTitle: "Lo que esta tabla no promete",
    honestBody: "Ningún importe, ningún plazo, ninguna fecha de cobro. Un canal preparado no genera nada hasta que exista su prueba de activación. Cada euro futuro se anunciará con prueba fechada.",
    footerNote: "Flujo preparado, ningún ingreso prometido en esta página.",
    backHome: "Inicio",
  },
  pt: {
    metaTitle: "Fluxo financeiro DAHKA — gatilhos por canal | DAHKA",
    metaDescription: "O fluxo financeiro DAHKA em tabela: 7 canais, estado real, responsável, próximo passo e prova de ativação. Receita provada: 0,00 €, nenhum valor prometido.",
    eyebrow: "Fluxo financeiro DAHKA · Estado honesto em 27 de dezembro de 2026",
    title: "Sete canais, sete gatilhos, zero euros prometidos",
    lead: "Como as grandes plataformas: produto gratuito primeiro, medição agregada, monetização com provas. Esta tabela liga cada canal à sua oferta real, ao responsável pelo próximo passo e à prova que o ativará. Receita provada hoje: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do fluxo",
    channelsLabel: "canais",
    readyLabel: "prontos ao ativar",
    preparedLabel: "preparados",
    externalLabel: "à espera de terceiros",
    provenLabel: "receita provada",
    tableTitle: "Tabela de gatilhos",
    readiness: { ready: "Pronto", prepared: "Preparado", external: "Terceiros" },
    owner: { market: "Mercado", owner: "Proprietário", third_party: "Terceiros" },
    ownerLabel: "Responsável",
    triggerLabel: "Gatilho",
    nextLabel: "Próximo passo",
    proofLabel: "Prova de ativação",
    channels: {
      pilot: channelCopy("Piloto Commerce Guardian — 149 €", "Orçamento aceite por escrito e faturação definida", "Lotes de prospetos desde 28/12, demo e orçamento", "Pagamento Stripe recebido, fatura emitida"),
      recoverable: channelCopy("Fundos recuperáveis — 30,52 € concedidos", "Crédito presente ou ausente no extrato", "Verificar o extrato 10–24/12", "Linha de crédito ou seguimento documentado"),
      proofflow: channelCopy("ProofFlow — 49 €", "Primeiro comprador com orçamento", "Oferecer a prospetos de documentos", "Pagamento recebido"),
      subscriptions: channelCopy("Monitorização — 9/19/29 € por mês", "Cliente piloto entregue a pedir monitorização", "Criar a ligação de subscrição do primeiro cliente", "Subscrição Stripe ativa"),
      adsense: channelCopy("Publicidade AdSense", "Aprovação Google após revisão", "ads.txt OVH, validação, revisão, dados de pagamento", "Site aprovado e tráfego real medido"),
      affiliation: channelCopy("Afiliação DAHKA", "Primeiro piloto vendido e condições assinadas", "Escrever taxa e divulgação antes de ativar", "Ligação de parceiro emitida, comissão sobre venda real"),
      exchange: channelCopy("DAHKA Exchange", "Comerciantes e agências com consentimento", "Recrutar via parceiros e selo", "Primeira apresentação consentida"),
    },
    simulatorTitle: "Simular o fluxo sem o confundir com receita",
    simulatorBody: "O simulador FIN-LOG projeta 12 meses com pressupostos rotulados a partir de preços reais. Uma simulação nunca é um recebimento.",
    ctaSimulator: "Abrir o simulador",
    ctaQuote: "Pedir orçamento piloto",
    ctaTest: "Testar grátis",
    ctaFonds: "Ver os canais de fundos",
    honestTitle: "O que esta tabela não promete",
    honestBody: "Nenhum valor, nenhum prazo, nenhuma data de recebimento. Um canal preparado não gera nada até existir a sua prova de ativação. Cada euro futuro será anunciado com prova datada.",
    footerNote: "Fluxo preparado, nenhuma receita prometida nesta página.",
    backHome: "Início",
  },
});

export function getFluxCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return FLUX_COPY[locale];
  if (locale === "ar" || locale === "dz") return FLUX_COPY.ar;
  return FLUX_COPY.fr;
}

// Cohérence avec le registre des canaux fonds : mêmes identifiants.
export const FLUX_CHANNEL_IDS = Object.freeze(FLUX_CHANNELS.map((c) => c.id));
export const FLUX_MATCHES_FONDS =
  [...FLUX_CHANNEL_IDS].sort().join(",") === [...FONDS_CHANNEL_IDS].sort().join(",");
