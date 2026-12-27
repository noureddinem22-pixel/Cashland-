// AURA CAPITAL — plateforme FinTech honnête, sur preuves datées du
// 27/12/2026. Audit documentaire du 27/12/2026 : aucune preuve de fonds
// réels, fonds AURA prouvés 0,00 €, revenus prouvés 0,00 €.
// Moteur local déterministe sur données déclarées ou fictives étiquetées :
// jamais de solde réel inventé, aucune opération financière, aucun conseil
// en investissement personnalisé.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const AURA_CAPITAL_PATH = "/aura-capital";
export const AURA_CAPITAL_ES_PATH = "/es/aura-capital";
export const AURA_CAPITAL_PT_PATH = "/pt/aura-capital";

export const AURA_PROVEN_FUNDS_CENTS = 0;

// Les 10 objectifs de la spécification, statut honnête sur preuves.
export const AURA_MODULES = Object.freeze([
  { id: "interface", status: "proven", path: AURA_CAPITAL_PATH },
  { id: "intelligence", status: "prepared", path: null },
  { id: "capital", status: "proven", path: AURA_CAPITAL_PATH },
  { id: "revenue", status: "prepared", path: "/flux-financier" },
  { id: "treasury", status: "prepared", path: "/dahka-fin-log" },
  { id: "risk", status: "proven", path: AURA_CAPITAL_PATH },
  { id: "investment", status: "prepared", path: null },
  { id: "api", status: "prepared", path: "/entreprises" },
  { id: "billing", status: "prepared", path: "/tarifs-commerce-guardian" },
  { id: "reporting", status: "prepared", path: "/nexus-control-tower" },
]);

// Monétisation préparée, aucun prix inventé : seuls les prix prouvés
// existants sont cités, le reste est sur devis après validation.
export const AURA_PLANS = Object.freeze([
  { id: "freemium", status: "prepared", priceCents: 0 },
  { id: "premium", status: "prepared", priceCents: null },
  { id: "business", status: "prepared", priceCents: null },
  { id: "enterprise", status: "prepared", priceCents: null },
  { id: "api", status: "prepared", priceCents: null },
  { id: "licence", status: "prepared", priceCents: null },
]);

function cleanCents(value) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0) return 0;
  return Math.round(number);
}

// Analyse déterministe de données DÉCLARÉES par l'utilisateur.
// Ne vérifie rien, n'exécute rien, ne conseille aucun placement.
export function analyzeAuraCapital(input = {}) {
  const capitalCents = cleanCents(input.capitalCents);
  const monthlyRevenueCents = cleanCents(input.monthlyRevenueCents);
  const monthlyCostsCents = cleanCents(input.monthlyCostsCents);
  const cashReserveCents = cleanCents(input.cashReserveCents);
  const debtCents = cleanCents(input.debtCents);

  const monthlyNetCents = monthlyRevenueCents - monthlyCostsCents;
  const burnCents = monthlyNetCents < 0 ? -monthlyNetCents : 0;
  const runwayMonths =
    burnCents > 0 ? Math.floor((cashReserveCents / burnCents) * 10) / 10 : null;
  const reserveMonths =
    monthlyCostsCents > 0
      ? Math.floor((cashReserveCents / monthlyCostsCents) * 10) / 10
      : null;
  const savingsRatePct =
    monthlyRevenueCents > 0
      ? Math.round((monthlyNetCents / monthlyRevenueCents) * 1000) / 10
      : null;
  const leveragePct =
    capitalCents > 0 ? Math.round((debtCents / capitalCents) * 1000) / 10 : null;

  const flags = [];
  if (monthlyRevenueCents === 0) flags.push("NO_DECLARED_REVENUE");
  if (burnCents > 0) flags.push("NEGATIVE_MONTHLY_NET");
  if (runwayMonths !== null && runwayMonths < 6) flags.push("RUNWAY_UNDER_6_MONTHS");
  if (reserveMonths !== null && reserveMonths < 3) flags.push("RESERVE_UNDER_3_MONTHS");
  if (leveragePct !== null && leveragePct > 50) flags.push("DEBT_OVER_HALF_CAPITAL");
  if (capitalCents === 0) flags.push("NO_DECLARED_CAPITAL");

  // Score de santé déclarée /100, plafonné si le net mensuel est négatif.
  let healthScore = 0;
  if (monthlyNetCents > 0) healthScore += 30;
  if (reserveMonths !== null && reserveMonths >= 3) healthScore += 25;
  else if (reserveMonths !== null && reserveMonths >= 1) healthScore += 10;
  if (runwayMonths === null && monthlyRevenueCents > 0) healthScore += 20;
  else if (runwayMonths !== null && runwayMonths >= 12) healthScore += 20;
  else if (runwayMonths !== null && runwayMonths >= 6) healthScore += 10;
  if (leveragePct !== null && leveragePct <= 25) healthScore += 15;
  else if (leveragePct !== null && leveragePct <= 50) healthScore += 5;
  if (savingsRatePct !== null && savingsRatePct >= 20) healthScore += 10;
  else if (savingsRatePct !== null && savingsRatePct > 0) healthScore += 5;
  if (burnCents > 0) healthScore = Math.min(healthScore, 59);

  return {
    declared: true,
    verified: false,
    executesTransactions: false,
    capitalCents,
    monthlyRevenueCents,
    monthlyCostsCents,
    cashReserveCents,
    debtCents,
    monthlyNetCents,
    burnCents,
    runwayMonths,
    reserveMonths,
    savingsRatePct,
    leveragePct,
    healthScore,
    flags,
  };
}

// Exemple fictif étiqueté, jamais présenté comme un solde réel.
export const AURA_EXAMPLE_INPUT = Object.freeze({
  capitalCents: 1000000,
  monthlyRevenueCents: 300000,
  monthlyCostsCents: 240000,
  cashReserveCents: 720000,
  debtCents: 100000,
});

export function summarizeAuraCapital() {
  const byStatus = { proven: 0, prepared: 0, absent: 0 };
  for (const item of AURA_MODULES) byStatus[item.status] += 1;
  return {
    modules: AURA_MODULES.length,
    byStatus,
    plans: AURA_PLANS.length,
    plansPrepared: AURA_PLANS.filter((plan) => plan.status === "prepared").length,
    provenFundsCents: AURA_PROVEN_FUNDS_CENTS,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    example: analyzeAuraCapital(AURA_EXAMPLE_INPUT),
    exampleFictional: true,
  };
}

export const AURA_COPY = Object.freeze({
  fr: {
    metaTitle: "AURA CAPITAL — plateforme FinTech honnête | DAHKA",
    metaDescription: "Analyse du capital, trésorerie, risques et revenus sur données déclarées étiquetées. Fonds prouvés : 0,00 €. Aucune opération financière réelle.",
    eyebrow: "AURA CAPITAL · État honnête au 27 décembre 2026",
    title: "Le capital, analysé sans inventer un solde",
    lead: "AURA CAPITAL analyse des données déclarées ou fictives étiquetées : capital, revenus, coûts, réserve, dette, piste de trésorerie et risques. Audit du 27 décembre 2026 : aucune preuve de fonds réels, fonds prouvés 0,00 €, revenus prouvés 0,00 €.",
    summaryTitle: "État de la plateforme",
    modulesLabel: "modules de la spécification",
    provenLabel: "prouvés",
    preparedLabel: "préparés",
    fundsLabel: "fonds prouvés",
    revenueLabel: "revenus prouvés",
    exampleTitle: "Exemple fictif étiqueté",
    exampleBody: "Capital fictif 10 000 €, revenus fictifs 3 000 €/mois, coûts fictifs 2 400 €/mois, réserve fictive 7 200 €, dette fictive 1 000 €. Le moteur calcule le net mensuel, la réserve en mois, l'endettement et un score de santé déclarée. Ce n'est ni un solde réel, ni un conseil en investissement.",
    modulesTitle: "Les 10 modules",
    plansTitle: "Monétisation préparée",
    plansBody: "Freemium, Premium, Business, Enterprise, API payante et licences professionnelles : préparés, aucun prix inventé, activation seulement après validation commerciale et statut de facturation tranché. Aucun paiement réel sans autorisation.",
    ctaQuote: "Demander un devis",
    ctaFlux: "Flux financier",
    ctaTower: "Tour de contrôle",
    ctaFonds: "Générer des fonds",
    honestTitle: "Ce qu'AURA CAPITAL ne fait pas",
    honestBody: "Aucune opération financière réelle, aucun virement, aucun placement, aucun rendement promis, aucun solde vérifié. Les documents générés localement ne prouvent aucun fonds : ne payez jamais de frais pour débloquer un dividende ou une réserve.",
    footerNote: "Données déclarées étiquetées, aucun fonds promis sur cette page.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉ", prepared: "PRÉPARÉ", absent: "ABSENT" },
    moduleNames: {
      interface: "Interface financière professionnelle",
      intelligence: "Intelligence financière locale déterministe",
      capital: "Analyse du capital déclaré",
      revenue: "Suivi des revenus",
      treasury: "Gestion de trésorerie",
      risk: "Analyse des risques",
      investment: "Analyse des investissements (éducatif)",
      api: "API financière commercialisable",
      billing: "Facturation SaaS internationale",
      reporting: "Reporting et contrôle",
    },
  },
  en: {
    metaTitle: "AURA CAPITAL — honest FinTech platform | DAHKA",
    metaDescription: "Capital, treasury, risk and revenue analysis on labelled declared data. Proven funds: €0.00. No real financial operation.",
    eyebrow: "AURA CAPITAL · Honest state on 27 December 2026",
    title: "Capital, analysed without inventing a balance",
    lead: "AURA CAPITAL analyses labelled declared or fictional data: capital, revenue, costs, reserve, debt, runway and risks. Audit of 27 December 2026: no proof of real funds, proven funds €0.00, proven revenue €0.00.",
    summaryTitle: "Platform state",
    modulesLabel: "specification modules",
    provenLabel: "proven",
    preparedLabel: "prepared",
    fundsLabel: "proven funds",
    revenueLabel: "proven revenue",
    exampleTitle: "Labelled fictional example",
    exampleBody: "Fictional capital €10,000, fictional revenue €3,000/month, fictional costs €2,400/month, fictional reserve €7,200, fictional debt €1,000. The engine computes monthly net, reserve in months, leverage and a declared-health score. This is neither a real balance nor investment advice.",
    modulesTitle: "The 10 modules",
    plansTitle: "Prepared monetisation",
    plansBody: "Freemium, Premium, Business, Enterprise, paid API and professional licences: prepared, no invented price, activation only after commercial validation and settled billing status. No real payment without authorisation.",
    ctaQuote: "Request a quote",
    ctaFlux: "Financial flow",
    ctaTower: "Control tower",
    ctaFonds: "Generate funds",
    honestTitle: "What AURA CAPITAL does not do",
    honestBody: "No real financial operation, no transfer, no investment, no promised return, no verified balance. Locally generated documents prove no funds: never pay fees to unlock a dividend or a reserve.",
    footerNote: "Labelled declared data, no funds promised on this page.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", absent: "ABSENT" },
    moduleNames: {
      interface: "Professional financial interface",
      intelligence: "Deterministic local financial intelligence",
      capital: "Declared capital analysis",
      revenue: "Revenue tracking",
      treasury: "Treasury management",
      risk: "Risk analysis",
      investment: "Investment analysis (educational)",
      api: "Commercialisable financial API",
      billing: "International SaaS billing",
      reporting: "Reporting and control",
    },
  },
  ar: {
    metaTitle: "AURA CAPITAL — منصة مالية صادقة | DAHKA",
    metaDescription: "تحليل رأس المال والخزينة والمخاطر والدخل على بيانات معلنة موسومة. الأموال المثبتة: 0,00 €. لا عملية مالية حقيقية.",
    eyebrow: "AURA CAPITAL · حالة صادقة في 27 ديسمبر 2026",
    title: "رأس المال، محلل دون اختراع رصيد",
    lead: "تحلل AURA CAPITAL بيانات معلنة أو خيالية موسومة: رأس المال والدخل والتكاليف والاحتياطي والدين ومدة الخزينة والمخاطر. تدقيق 27 ديسمبر 2026: لا دليل على أموال حقيقية، الأموال المثبتة 0,00 €، الدخل المثبت 0,00 €.",
    summaryTitle: "حالة المنصة",
    modulesLabel: "وحدات المواصفة",
    provenLabel: "مثبتة",
    preparedLabel: "محضرة",
    fundsLabel: "أموال مثبتة",
    revenueLabel: "دخل مثبت",
    exampleTitle: "مثال خيالي موسوم",
    exampleBody: "رأس مال خيالي 10 000 €، دخل خيالي 3 000 €/شهر، تكاليف خيالية 2 400 €/شهر، احتياطي خيالي 7 200 €، دين خيالي 1 000 €. يحسب المحرك الصافي الشهري والاحتياطي بالأشهر والمديونية ونتيجة صحة معلنة. ليس رصيدًا حقيقيًا ولا نصيحة استثمار.",
    modulesTitle: "الوحدات العشر",
    plansTitle: "تحقيق دخل محضر",
    plansBody: "Freemium وPremium وBusiness وEnterprise وواجهة مدفوعة وتراخيص مهنية: محضرة، لا سعر مخترع، التفعيل فقط بعد التحقق التجاري وحسم وضع الفوترة. لا دفع حقيقي دون إذن.",
    ctaQuote: "اطلب عرض سعر",
    ctaFlux: "التدفق المالي",
    ctaTower: "برج التحكم",
    ctaFonds: "توليد الأموال",
    honestTitle: "ما لا تفعله AURA CAPITAL",
    honestBody: "لا عملية مالية حقيقية، لا تحويل، لا استثمار، لا عائد موعود، لا رصيد متحقق منه. الوثائق المولدة محليًا لا تثبت أي أموال: لا تدفع أبدًا رسومًا لفك أرباح أو احتياطي.",
    footerNote: "بيانات معلنة موسومة، لا أموال موعودة في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبت", prepared: "محضر", absent: "غائب" },
    moduleNames: {
      interface: "واجهة مالية مهنية",
      intelligence: "ذكاء مالي محلي حتمي",
      capital: "تحليل رأس المال المعلن",
      revenue: "تتبع الدخل",
      treasury: "إدارة الخزينة",
      risk: "تحليل المخاطر",
      investment: "تحليل الاستثمارات (تعليمي)",
      api: "واجهة مالية قابلة للتسويق",
      billing: "فوترة SaaS دولية",
      reporting: "التقارير والمراقبة",
    },
  },
  es: {
    metaTitle: "AURA CAPITAL — plataforma FinTech honesta | DAHKA",
    metaDescription: "Análisis de capital, tesorería, riesgos e ingresos sobre datos declarados etiquetados. Fondos probados: 0,00 €. Ninguna operación financiera real.",
    eyebrow: "AURA CAPITAL · Estado honesto el 27 de diciembre de 2026",
    title: "El capital, analizado sin inventar un saldo",
    lead: "AURA CAPITAL analiza datos declarados o ficticios etiquetados: capital, ingresos, costes, reserva, deuda, pista de tesorería y riesgos. Auditoría del 27 de diciembre de 2026: sin prueba de fondos reales, fondos probados 0,00 €, ingresos probados 0,00 €.",
    summaryTitle: "Estado de la plataforma",
    modulesLabel: "módulos de la especificación",
    provenLabel: "probados",
    preparedLabel: "preparados",
    fundsLabel: "fondos probados",
    revenueLabel: "ingresos probados",
    exampleTitle: "Ejemplo ficticio etiquetado",
    exampleBody: "Capital ficticio 10 000 €, ingresos ficticios 3 000 €/mes, costes ficticios 2 400 €/mes, reserva ficticia 7 200 €, deuda ficticia 1 000 €. El motor calcula el neto mensual, la reserva en meses, el endeudamiento y una nota de salud declarada. No es un saldo real ni asesoramiento de inversión.",
    modulesTitle: "Los 10 módulos",
    plansTitle: "Monetización preparada",
    plansBody: "Freemium, Premium, Business, Enterprise, API de pago y licencias profesionales: preparados, ningún precio inventado, activación solo tras validación comercial y estado de facturación decidido. Ningún pago real sin autorización.",
    ctaQuote: "Pedir presupuesto",
    ctaFlux: "Flujo financiero",
    ctaTower: "Torre de control",
    ctaFonds: "Generar fondos",
    honestTitle: "Lo que AURA CAPITAL no hace",
    honestBody: "Ninguna operación financiera real, ninguna transferencia, ninguna inversión, ningún rendimiento prometido, ningún saldo verificado. Los documentos generados localmente no prueban fondos: nunca pague tasas para desbloquear un dividendo o una reserva.",
    footerNote: "Datos declarados etiquetados, ningún fondo prometido en esta página.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", absent: "AUSENTE" },
    moduleNames: {
      interface: "Interfaz financiera profesional",
      intelligence: "Inteligencia financiera local determinista",
      capital: "Análisis del capital declarado",
      revenue: "Seguimiento de ingresos",
      treasury: "Gestión de tesorería",
      risk: "Análisis de riesgos",
      investment: "Análisis de inversiones (educativo)",
      api: "API financiera comercializable",
      billing: "Facturación SaaS internacional",
      reporting: "Informes y control",
    },
  },
  pt: {
    metaTitle: "AURA CAPITAL — plataforma FinTech honesta | DAHKA",
    metaDescription: "Análise de capital, tesouraria, riscos e receitas sobre dados declarados rotulados. Fundos provados: 0,00 €. Nenhuma operação financeira real.",
    eyebrow: "AURA CAPITAL · Estado honesto em 27 de dezembro de 2026",
    title: "O capital, analisado sem inventar um saldo",
    lead: "AURA CAPITAL analisa dados declarados ou fictícios rotulados: capital, receitas, custos, reserva, dívida, pista de tesouraria e riscos. Auditoria de 27 de dezembro de 2026: sem prova de fundos reais, fundos provados 0,00 €, receita provada 0,00 €.",
    summaryTitle: "Estado da plataforma",
    modulesLabel: "módulos da especificação",
    provenLabel: "provados",
    preparedLabel: "preparados",
    fundsLabel: "fundos provados",
    revenueLabel: "receita provada",
    exampleTitle: "Exemplo fictício rotulado",
    exampleBody: "Capital fictício 10 000 €, receitas fictícias 3 000 €/mês, custos fictícios 2 400 €/mês, reserva fictícia 7 200 €, dívida fictícia 1 000 €. O motor calcula o líquido mensal, a reserva em meses, o endividamento e uma nota de saúde declarada. Não é um saldo real nem aconselhamento de investimento.",
    modulesTitle: "Os 10 módulos",
    plansTitle: "Monetização preparada",
    plansBody: "Freemium, Premium, Business, Enterprise, API paga e licenças profissionais: preparados, nenhum preço inventado, ativação só após validação comercial e estado de faturação decidido. Nenhum pagamento real sem autorização.",
    ctaQuote: "Pedir orçamento",
    ctaFlux: "Fluxo financeiro",
    ctaTower: "Torre de controlo",
    ctaFonds: "Gerar fundos",
    honestTitle: "O que a AURA CAPITAL não faz",
    honestBody: "Nenhuma operação financeira real, nenhuma transferência, nenhum investimento, nenhum rendimento prometido, nenhum saldo verificado. Documentos gerados localmente não provam fundos: nunca pague taxas para desbloquear um dividendo ou uma reserva.",
    footerNote: "Dados declarados rotulados, nenhum fundo prometido nesta página.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", absent: "AUSENTE" },
    moduleNames: {
      interface: "Interface financeira profissional",
      intelligence: "Inteligência financeira local determinística",
      capital: "Análise do capital declarado",
      revenue: "Acompanhamento de receitas",
      treasury: "Gestão de tesouraria",
      risk: "Análise de riscos",
      investment: "Análise de investimentos (educativo)",
      api: "API financeira comercializável",
      billing: "Faturação SaaS internacional",
      reporting: "Relatórios e controlo",
    },
  },
});

export function getAuraCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return AURA_COPY[locale];
  if (locale === "ar" || locale === "dz") return AURA_COPY.ar;
  return AURA_COPY.fr;
}
