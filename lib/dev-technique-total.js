// Développement technique total DAHKA — organisation totale pour
// monétiser à l'international, sur preuves datées du 27/12/2026.
// Doctrine « comme Google » : produit excellent d'abord, mesure
// agrégée, infrastructure fiable, expansion seulement sur preuves.
// Revenus prouvés : 0,00 €, 0 vente, 0 client payant. Aucun pilier
// ne promet un montant, un délai ni un encaissement.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";
import { INTL_CIRCLES, summarizeIntl } from "./revenus-international.js";

export const DEVTECH_PATH = "/dev-technique-total";
export const DEVTECH_ES_PATH = "/es/desarrollo-tecnico-total";
export const DEVTECH_PT_PATH = "/pt/desenvolvimento-tecnico-total";

const pillar = (id, status, path) => Object.freeze({ id, status, path });

// Les 12 piliers d'exploitation, statuts sur preuves uniquement.
// confirmed = prouvé en production ; prepared = construit, activation
// conditionnée ; blocked = décision ou preuve manquante.
export const DEVTECH_PILLARS = Object.freeze([
  pillar("product", "confirmed", "/commerce-guardian"),
  pillar("measurement", "confirmed", "/nexus-control-tower"),
  pillar("infrastructure", "confirmed", "/schema-architecture"),
  pillar("quality", "confirmed", "/finition-experte"),
  pillar("security", "confirmed", "/audit-finalisation"),
  pillar("organization", "confirmed", "/organisation-totale"),
  pillar("acquisition", "prepared", "/partenaires"),
  pillar("conversion", "prepared", "/tarifs-commerce-guardian"),
  pillar("retention", "prepared", "/systeme-revenus"),
  pillar("international", "prepared", "/revenus-international"),
  pillar("finance", "prepared", "/aura-capital"),
  pillar("billing", "blocked", "/flux-financier"),
]);

export const DEVTECH_CIRCLES = INTL_CIRCLES;

function countByStatus(list) {
  const byStatus = { confirmed: 0, toVerify: 0, prepared: 0, blocked: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : confirmé = 1, préparé = 0,5,
// à vérifier = 0,25, bloqué = 0. Ni valorisation ni promesse.
export function devTechReadiness(list = DEVTECH_PILLARS) {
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

export function summarizeDevTech() {
  const intl = summarizeIntl();
  return {
    pillars: DEVTECH_PILLARS.length,
    byStatus: countByStatus(DEVTECH_PILLARS),
    readinessPct: devTechReadiness(),
    circles: intl.totalCircles,
    activeCircles: intl.byStatus.active,
    preparedCircles: intl.byStatus.prepared,
    liveAssets: intl.totalAssets,
    proofGates: intl.totalGates,
    nextCircle: intl.nextCircle,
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
      { id: "nativeReview", passed: false, owner: "proof" },
      { id: "paymentByCountry", passed: false, owner: "proof" },
      { id: "monitoringWeek", passed: false, owner: "proof" },
    ],
  };
}

// Planificateur d'expansion déterministe sur signaux déclarés.
// Aucun signal ne déclenche envoi, facture, paiement ou déploiement ;
// sans première vente prouvée, aucun nouveau cercle ne s'active.
export function nextDevTechAction(signals = {}) {
  if (!signals.billingSettled) {
    return { pillarId: "billing", gate: "billingSettled", owner: "owner", circle: "francophone" };
  }
  if (!signals.firstReply) {
    return { pillarId: "acquisition", gate: "firstReply", owner: "market", circle: "francophone" };
  }
  if (!signals.firstSale) {
    return { pillarId: "conversion", gate: "firstSale", owner: "market", circle: "francophone" };
  }
  if (!signals.nativeReview) {
    return { pillarId: "international", gate: "nativeReview", owner: "proof", circle: "maghreb" };
  }
  if (!signals.paymentByCountry) {
    return { pillarId: "finance", gate: "paymentByCountry", owner: "proof", circle: "maghreb" };
  }
  if (!signals.monitoringWeek) {
    return { pillarId: "measurement", gate: "monitoringWeek", owner: "proof", circle: "maghreb" };
  }
  return { pillarId: "international", gate: null, owner: "agent", circle: "maghreb" };
}

const pillarNames = (names) =>
  Object.fromEntries(DEVTECH_PILLARS.map((entry, index) => [entry.id, names[index]]));

export const DEVTECH_COPY = Object.freeze({
  fr: {
    metaTitle: "Développement technique total | DAHKA",
    metaDescription: "Organisation totale DAHKA pour monétiser à l'international : 12 piliers d'exploitation et 5 cercles, sur preuves. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Développement technique total — organisation pour monétiser à l'international",
    lead: "Comme Google : produit excellent d'abord, mesure agrégée, infrastructure fiable, monétisation sur preuves, expansion cercle par cercle. Douze piliers d'exploitation classés sur preuves, cinq cercles internationaux réutilisés sans doublon. Revenus prouvés : 0,00 €, 0 vente, 0 client payant.",
    summaryTitle: "État de l'organisation totale",
    pillarsLabel: "piliers", circlesLabel: "cercles", readinessLabel: "préparation calculée",
    confirmedLabel: "confirmés", preparedLabel: "préparés", blockedLabel: "bloqué",
    assetsLabel: "actifs en ligne", gatesLabel: "portes de preuve", revenueLabel: "revenus prouvés",
    pillarsTitle: "Les 12 piliers d'exploitation",
    circlesTitle: "Les 5 cercles internationaux",
    circlesBody: "Un seul cercle actif en prospection, quatre préparés. Aucun nouveau cercle ne s'active sans première vente prouvée du cercle actif, relecture locuteur et encaissement par pays prouvé.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Trancher le statut de facturation, obtenir la première réponse puis la première vente dès les lots du 28 décembre, relire les traductions par un locuteur, prouver l'encaissement par pays et une semaine de monitoring.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaIntl: "Revenus internationaux", ctaTower: "Tour de contrôle",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Une organisation totale n'est pas un revenu : 0,00 € prouvés, 0 vente. La préparation calculée n'est ni une valorisation ni une promesse d'encaissement, dans aucun pays.",
    footerNote: "Organisation classée sur preuves datées, sans suppression ni écrasement.",
    backHome: "Accueil",
    statuses: { confirmed: "CONFIRMÉ", toVerify: "À VÉRIFIER", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    circleStatuses: { active: "Actif", prepared: "Préparé" },
    pillarNames: pillarNames(["Produit excellent d'abord", "Mesure agrégée sans traqueur", "Infrastructure fiable", "Qualité et tests", "Sécurité et sauvegardes", "Organisation totale", "Acquisition organique", "Conversion sur devis", "Rétention et abonnements", "Expansion internationale", "Pilotage financier AURA", "Facturation à trancher"]),
  },
  en: {
    metaTitle: "Total technical development | DAHKA",
    metaDescription: "Total DAHKA organisation to monetise internationally: 12 operating pillars and 5 circles, on evidence. Proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "Total technical development — organisation to monetise internationally",
    lead: "Like Google: excellent product first, aggregate measurement, reliable infrastructure, monetisation on proof, expansion circle by circle. Twelve operating pillars classified on evidence, five international circles reused without duplication. Proven revenue: €0.00, 0 sales, 0 paying customers.",
    summaryTitle: "Total organisation state",
    pillarsLabel: "pillars", circlesLabel: "circles", readinessLabel: "computed readiness",
    confirmedLabel: "confirmed", preparedLabel: "prepared", blockedLabel: "blocked",
    assetsLabel: "live assets", gatesLabel: "proof gates", revenueLabel: "proven revenue",
    pillarsTitle: "The 12 operating pillars",
    circlesTitle: "The 5 international circles",
    circlesBody: "One circle active in outreach, four prepared. No new circle activates without a proven first sale in the active circle, native review and proven payment by country.",
    gatesTitle: "Gates to pass",
    gatesBody: "Settle the billing status, get the first reply then the first sale from the 28 December batches, native-review translations, prove payment by country and a monitoring week.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaIntl: "International revenue", ctaTower: "Control tower",
    honestTitle: "What honestly remains",
    honestBody: "A total organisation is not revenue: €0.00 proven, 0 sales. Computed readiness is neither a valuation nor a promise of payment, in any country.",
    footerNote: "Organisation classified on dated evidence, without deletion or overwrite.",
    backHome: "Home",
    statuses: { confirmed: "CONFIRMED", toVerify: "TO VERIFY", prepared: "PREPARED", blocked: "BLOCKED" },
    circleStatuses: { active: "Active", prepared: "Prepared" },
    pillarNames: pillarNames(["Excellent product first", "Aggregate measurement, no tracker", "Reliable infrastructure", "Quality and tests", "Security and backups", "Total organisation", "Organic acquisition", "Conversion on quote", "Retention and subscriptions", "International expansion", "AURA financial steering", "Billing to settle"]),
  },
  ar: {
    metaTitle: "التطوير التقني الكامل | DAHKA",
    metaDescription: "تنظيم DAHKA الكامل لتحقيق الدخل دوليًا: 12 ركيزة تشغيل و5 دوائر، على الأدلة. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "التطوير التقني الكامل — تنظيم لتحقيق الدخل دوليًا",
    lead: "مثل Google: منتج ممتاز أولًا، قياس مجمع، بنية موثوقة، تحقيق دخل على الأدلة، توسع دائرة بعد دائرة. اثنتا عشرة ركيزة تشغيل مصنفة على الأدلة وخمس دوائر دولية يعاد استخدامها دون تكرار. الدخل المثبت: 0,00 €، 0 مبيعات، 0 زبائن دافعين.",
    summaryTitle: "حالة التنظيم الكامل",
    pillarsLabel: "ركيزة", circlesLabel: "دوائر", readinessLabel: "جاهزية محسوبة",
    confirmedLabel: "مؤكدة", preparedLabel: "محضرة", blockedLabel: "محجوب",
    assetsLabel: "أصول على الإنترنت", gatesLabel: "بوابات أدلة", revenueLabel: "دخل مثبت",
    pillarsTitle: "ركائز التشغيل الاثنتا عشرة",
    circlesTitle: "الدوائر الدولية الخمس",
    circlesBody: "دائرة واحدة نشطة في التنقيب وأربع محضرة. لا تنشط دائرة جديدة دون أول عملية بيع مثبتة في الدائرة النشطة ومراجعة ناطق أصلي ودفع مثبت حسب البلد.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "حسم وضع الفوترة، الحصول على أول رد ثم أول عملية بيع من دفعات 28 ديسمبر، مراجعة الترجمات من ناطق أصلي، إثبات الدفع حسب البلد وأسبوع مراقبة.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaIntl: "الدخل الدولي", ctaTower: "برج التحكم",
    honestTitle: "ما يبقى بصدق",
    honestBody: "التنظيم الكامل ليس دخلًا: 0,00 € مثبتة، 0 مبيعات. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا بالدفع، في أي بلد.",
    footerNote: "تنظيم مصنف على أدلة مؤرخة، دون حذف أو كتابة فوق.",
    backHome: "الرئيسية",
    statuses: { confirmed: "مؤكد", toVerify: "للتحقق", prepared: "محضر", blocked: "محجوب" },
    circleStatuses: { active: "نشط", prepared: "محضر" },
    pillarNames: pillarNames(["منتج ممتاز أولًا", "قياس مجمع دون متعقب", "بنية موثوقة", "جودة واختبارات", "أمن ونسخ احتياطي", "تنظيم كامل", "اكتساب عضوي", "تحويل بعرض سعر", "احتفاظ واشتراكات", "توسع دولي", "قيادة مالية AURA", "فوترة للحسم"]),
  },
  es: {
    metaTitle: "Desarrollo técnico total | DAHKA",
    metaDescription: "Organización total DAHKA para monetizar internacionalmente: 12 pilares de explotación y 5 círculos, sobre pruebas. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Desarrollo técnico total — organización para monetizar internacionalmente",
    lead: "Como Google: producto excelente primero, medición agregada, infraestructura fiable, monetización sobre pruebas, expansión círculo a círculo. Doce pilares de explotación clasificados sobre pruebas y cinco círculos internacionales reutilizados sin duplicación. Ingresos probados: 0,00 €, 0 ventas, 0 clientes de pago.",
    summaryTitle: "Estado de la organización total",
    pillarsLabel: "pilares", circlesLabel: "círculos", readinessLabel: "preparación calculada",
    confirmedLabel: "confirmados", preparedLabel: "preparados", blockedLabel: "bloqueado",
    assetsLabel: "activos en línea", gatesLabel: "puertas de prueba", revenueLabel: "ingresos probados",
    pillarsTitle: "Los 12 pilares de explotación",
    circlesTitle: "Los 5 círculos internacionales",
    circlesBody: "Un círculo activo en prospección y cuatro preparados. Ningún círculo nuevo se activa sin primera venta probada del círculo activo, revisión nativa y cobro por país probado.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Decidir el estado de facturación, lograr la primera respuesta y la primera venta desde los lotes del 28 de diciembre, revisar traducciones con nativo, probar el cobro por país y una semana de monitoreo.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaIntl: "Ingresos internacionales", ctaTower: "Torre de control",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Una organización total no es un ingreso: 0,00 € probados, 0 ventas. La preparación calculada no es valoración ni promesa de cobro, en ningún país.",
    footerNote: "Organización clasificada sobre pruebas fechadas, sin supresión ni sobrescritura.",
    backHome: "Inicio",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    circleStatuses: { active: "Activo", prepared: "Preparado" },
    pillarNames: pillarNames(["Producto excelente primero", "Medición agregada sin rastreador", "Infraestructura fiable", "Calidad y pruebas", "Seguridad y respaldos", "Organización total", "Adquisición orgánica", "Conversión con presupuesto", "Retención y suscripciones", "Expansión internacional", "Dirección financiera AURA", "Facturación por decidir"]),
  },
  pt: {
    metaTitle: "Desenvolvimento técnico total | DAHKA",
    metaDescription: "Organização total DAHKA para monetizar internacionalmente: 12 pilares de exploração e 5 círculos, sobre provas. Receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Desenvolvimento técnico total — organização para monetizar internacionalmente",
    lead: "Como a Google: produto excelente primeiro, medição agregada, infraestrutura fiável, monetização sobre provas, expansão círculo a círculo. Doze pilares de exploração classificados sobre provas e cinco círculos internacionais reutilizados sem duplicação. Receita provada: 0,00 €, 0 vendas, 0 clientes pagantes.",
    summaryTitle: "Estado da organização total",
    pillarsLabel: "pilares", circlesLabel: "círculos", readinessLabel: "preparação calculada",
    confirmedLabel: "confirmados", preparedLabel: "preparados", blockedLabel: "bloqueado",
    assetsLabel: "ativos em linha", gatesLabel: "portas de prova", revenueLabel: "receita provada",
    pillarsTitle: "Os 12 pilares de exploração",
    circlesTitle: "Os 5 círculos internacionais",
    circlesBody: "Um círculo ativo em prospeção e quatro preparados. Nenhum círculo novo se ativa sem primeira venda provada do círculo ativo, revisão nativa e cobrança por país provada.",
    gatesTitle: "Portas por passar",
    gatesBody: "Decidir o estado de faturação, conseguir a primeira resposta e a primeira venda desde os lotes de 28 de dezembro, rever traduções com nativo, provar a cobrança por país e uma semana de monitorização.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaIntl: "Receitas internacionais", ctaTower: "Torre de controlo",
    honestTitle: "O que honestamente resta",
    honestBody: "Uma organização total não é uma receita: 0,00 € provados, 0 vendas. A preparação calculada não é avaliação nem promessa de cobrança, em nenhum país.",
    footerNote: "Organização classificada sobre provas datadas, sem supressão nem sobrescrita.",
    backHome: "Início",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    circleStatuses: { active: "Ativo", prepared: "Preparado" },
    pillarNames: pillarNames(["Produto excelente primeiro", "Medição agregada sem rastreador", "Infraestrutura fiável", "Qualidade e testes", "Segurança e cópias", "Organização total", "Aquisição orgânica", "Conversão com orçamento", "Retenção e subscrições", "Expansão internacional", "Direção financeira AURA", "Faturação por decidir"]),
  },
});

export function getDevTechCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return DEVTECH_COPY[locale];
  if (locale === "ar" || locale === "dz") return DEVTECH_COPY.ar;
  return DEVTECH_COPY.fr;
}
