// Centre unifié DAHKA — CONTROL TOWER + NEXUS ENGINEERING AI +
// AURA CAPITAL. Développement, réparation et pilotage des revenus sur
// preuves datées du 27/12/2026 : 15 applications, revenus prouvés
// 0,00 €, 0 vente. Priorité : transformer l'existant en produits
// commercialisables plutôt qu'accumuler des systèmes non terminés.
// Aucune génération IA présentée comme réelle, aucun envoi, aucune
// facturation, aucun résultat inventé.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const CENTRE_PATH = "/centre-unifie";
export const CENTRE_ES_PATH = "/es/centro-unificado";
export const CENTRE_PT_PATH = "/pt/centro-unificado";

// Les 3 piliers du centre, mappés sur l'existant prouvé, sans doublon.
export const CENTRE_PILLARS = Object.freeze([
  { id: "controlTower", status: "proven", path: "/nexus-control-tower" },
  { id: "engineeringAi", status: "prepared", path: "/nexus-repair-ai" },
  { id: "auraCapital", status: "proven", path: "/aura-capital" },
]);

// Les 8 rôles de la vision, état honnête : prouvé, préparé ou absent.
export const CENTRE_ROLES = Object.freeze([
  { id: "softwarePublisher", status: "prepared", path: "/plateforme-one-universe" },
  { id: "aiProvider", status: "prepared", path: "/dahka-ai" },
  { id: "apiProvider", status: "prepared", path: "/entreprises" },
  { id: "cloudProvider", status: "absent", path: "/infrastructure-revenus" },
  { id: "marketplaceOperator", status: "prepared", path: "/dahka-exchange" },
  { id: "proTech", status: "proven", path: "/commerce-guardian" },
  { id: "automationPlatform", status: "prepared", path: "/aura-automation-hub" },
  { id: "monetizationEcosystem", status: "prepared", path: "/flux-financier" },
]);

function clampScore(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.max(0, Math.min(100, Math.round(number)));
}

// Priorisation déterministe sur signaux DÉCLARÉS : readiness prouvée,
// demande déclarée, effort restant. Décision bornée, jamais un ordre
// d'exécution automatique et jamais une promesse de revenu.
export function scoreProject(input = {}) {
  const readiness = clampScore(input.readiness);
  const demand = clampScore(input.demand);
  const effort = clampScore(input.effort);
  const priority = Math.round(readiness * 0.4 + demand * 0.4 + (100 - effort) * 0.2);
  const decision =
    priority >= 55 ? "transform"
    : priority >= 35 ? "prepare"
    : "freeze";
  return {
    declared: true,
    verified: false,
    executesAutomatically: false,
    readiness, demand, effort, priority, decision,
  };
}

// Portefeuille existant, scores déclarés étiquetés au 27/12/2026.
export const CENTRE_PORTFOLIO = Object.freeze([
  { id: "commerceGuardian", readiness: 57, demand: 60, effort: 40, path: "/commerce-guardian" },
  { id: "repairAi", readiness: 71, demand: 55, effort: 35, path: "/nexus-repair-ai" },
  { id: "proofFlow", readiness: 57, demand: 40, effort: 45, path: "/proofflow" },
  { id: "businessAi", readiness: 64, demand: 40, effort: 50, path: "/nexus-business-ai" },
  { id: "trustPassport", readiness: 57, demand: 30, effort: 55, path: "/trust-passport" },
  { id: "clicDino", readiness: 0, demand: 20, effort: 90, path: "/dahka-one-universe" },
]);

export function summarizeCentre() {
  const count = (list) => {
    const byStatus = { proven: 0, prepared: 0, absent: 0 };
    for (const item of list) byStatus[item.status] += 1;
    return byStatus;
  };
  const portfolio = CENTRE_PORTFOLIO.map((project) => ({
    ...project,
    ...scoreProject(project),
  })).sort((a, b) => b.priority - a.priority);
  const decisions = { transform: 0, prepare: 0, freeze: 0 };
  for (const project of portfolio) decisions[project.decision] += 1;
  return {
    pillars: CENTRE_PILLARS.length,
    pillarsByStatus: count(CENTRE_PILLARS),
    roles: CENTRE_ROLES.length,
    rolesByStatus: count(CENTRE_ROLES),
    portfolio,
    decisions,
    scoresDeclared: true,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    applications: 15,
  };
}

const pillarNames = (controlTower, engineeringAi, auraCapital) =>
  ({ controlTower, engineeringAi, auraCapital });
const roleNames = (
  softwarePublisher, aiProvider, apiProvider, cloudProvider,
  marketplaceOperator, proTech, automationPlatform, monetizationEcosystem,
) => ({
  softwarePublisher, aiProvider, apiProvider, cloudProvider,
  marketplaceOperator, proTech, automationPlatform, monetizationEcosystem,
});
const projectNames = (commerceGuardian, repairAi, proofFlow, businessAi, trustPassport, clicDino) =>
  ({ commerceGuardian, repairAi, proofFlow, businessAi, trustPassport, clicDino });

export const CENTRE_COPY = Object.freeze({
  fr: {
    metaTitle: "Centre unifié DAHKA | DAHKA",
    metaDescription: "CONTROL TOWER, ENGINEERING AI et AURA CAPITAL : développement, réparation et pilotage des revenus sur preuves. Revenus prouvés : 0,00 €.",
    eyebrow: "CENTRE UNIFIÉ · État honnête au 27 décembre 2026",
    title: "Un centre pour développer, réparer et piloter les revenus",
    lead: "Trois piliers reliés : la tour de contrôle supervise, l'ingénierie répare et priorise, AURA CAPITAL pilote les revenus déclarés. Priorité : transformer les projets existants en produits commercialisables plutôt qu'accumuler des systèmes non terminés. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État du centre",
    pillarsLabel: "piliers", rolesLabel: "rôles de la vision", provenLabel: "prouvés",
    preparedLabel: "préparés", absentLabel: "absent", revenueLabel: "revenus prouvés",
    pillarsTitle: "Les 3 piliers",
    rolesTitle: "Les 8 rôles de la vision",
    portfolioTitle: "Priorisation du portefeuille existant",
    portfolioBody: "Scores déclarés étiquetés : readiness prouvée, demande déclarée, effort restant. Transformer d'abord ce qui est proche de la vente, préparer ensuite, geler le reste. Aucune décision automatique, aucune promesse de revenu.",
    transformLabel: "à transformer", prepareLabel: "à préparer", freezeLabel: "gelé",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaAura: "AURA CAPITAL",
    honestTitle: "Ce que ce centre ne fait pas",
    honestBody: "Aucune génération IA présentée comme réelle, aucune réparation automatique de production, aucune facturation, aucun revenu inventé. ENGINEERING AI reste préparé : diagnostic et priorisation déterministes, validation humaine avant tout geste.",
    footerNote: "Scores déclarés étiquetés, aucun résultat promis sur cette page.",
    backHome: "Accueil",
    statuses: { proven: "PROUVÉ", prepared: "PRÉPARÉ", absent: "ABSENT" },
    decisions: { transform: "TRANSFORMER", prepare: "PRÉPARER", freeze: "GELER" },
    pillarNames: pillarNames("NEXUS CONTROL TOWER — supervision", "NEXUS ENGINEERING AI — réparation et priorisation", "AURA CAPITAL — pilotage des revenus"),
    roleNames: roleNames("Éditeur international de logiciels", "Fournisseur de solutions IA", "Fournisseur d'API", "Fournisseur de services cloud", "Opérateur de marketplace", "Technologies professionnelles", "Plateforme d'automatisation", "Écosystème de monétisation numérique"),
    projectNames: projectNames("Commerce Guardian", "NEXUS REPAIR AI", "ProofFlow", "NEXUS BUSINESS AI", "Trust Passport", "CLIC DINO (gel assumé)"),
  },
  en: {
    metaTitle: "DAHKA Unified Centre | DAHKA",
    metaDescription: "CONTROL TOWER, ENGINEERING AI and AURA CAPITAL: development, repair and revenue steering on proof. Proven revenue: €0.00.",
    eyebrow: "UNIFIED CENTRE · Honest state on 27 December 2026",
    title: "One centre to develop, repair and steer revenue",
    lead: "Three connected pillars: the control tower supervises, engineering repairs and prioritises, AURA CAPITAL steers declared revenue. Priority: turn existing projects into sellable products rather than piling up unfinished systems. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Centre state",
    pillarsLabel: "pillars", rolesLabel: "vision roles", provenLabel: "proven",
    preparedLabel: "prepared", absentLabel: "absent", revenueLabel: "proven revenue",
    pillarsTitle: "The 3 pillars",
    rolesTitle: "The 8 vision roles",
    portfolioTitle: "Existing portfolio prioritisation",
    portfolioBody: "Labelled declared scores: proven readiness, declared demand, remaining effort. Transform what is closest to a sale first, prepare next, freeze the rest. No automatic decision, no revenue promise.",
    transformLabel: "to transform", prepareLabel: "to prepare", freezeLabel: "frozen",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaAura: "AURA CAPITAL",
    honestTitle: "What this centre does not do",
    honestBody: "No AI generation presented as real, no automatic production repair, no billing, no invented revenue. ENGINEERING AI stays prepared: deterministic diagnosis and prioritisation, human validation before any step.",
    footerNote: "Labelled declared scores, no result promised on this page.",
    backHome: "Home",
    statuses: { proven: "PROVEN", prepared: "PREPARED", absent: "ABSENT" },
    decisions: { transform: "TRANSFORM", prepare: "PREPARE", freeze: "FREEZE" },
    pillarNames: pillarNames("NEXUS CONTROL TOWER — supervision", "NEXUS ENGINEERING AI — repair and prioritisation", "AURA CAPITAL — revenue steering"),
    roleNames: roleNames("International software publisher", "AI solutions provider", "API provider", "Cloud services provider", "Marketplace operator", "Professional technologies", "Automation platform", "Digital monetization ecosystem"),
    projectNames: projectNames("Commerce Guardian", "NEXUS REPAIR AI", "ProofFlow", "NEXUS BUSINESS AI", "Trust Passport", "CLIC DINO (accepted freeze)"),
  },
  ar: {
    metaTitle: "المركز الموحد DAHKA | DAHKA",
    metaDescription: "CONTROL TOWER وENGINEERING AI وAURA CAPITAL: تطوير وإصلاح وقيادة الدخل على الأدلة. الدخل المثبت: 0,00 €.",
    eyebrow: "المركز الموحد · حالة صادقة في 27 ديسمبر 2026",
    title: "مركز واحد للتطوير والإصلاح وقيادة الدخل",
    lead: "ثلاث ركائز مرتبطة: برج التحكم يشرف، الهندسة تصلح وترتب الأولويات، AURA CAPITAL يقود الدخل المعلن. الأولوية: تحويل المشاريع الموجودة إلى منتجات قابلة للبيع بدل تكديس أنظمة غير منتهية. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة المركز",
    pillarsLabel: "ركائز", rolesLabel: "أدوار الرؤية", provenLabel: "مثبتة",
    preparedLabel: "محضرة", absentLabel: "غائب", revenueLabel: "دخل مثبت",
    pillarsTitle: "الركائز الثلاث",
    rolesTitle: "أدوار الرؤية الثمانية",
    portfolioTitle: "ترتيب أولويات المحفظة الموجودة",
    portfolioBody: "درجات معلنة موسومة: جاهزية مثبتة، طلب معلن، جهد متبقٍ. حوّل الأقرب إلى البيع أولًا، حضّر بعدها، جمّد الباقي. لا قرار تلقائي، لا وعد بدخل.",
    transformLabel: "للتحويل", prepareLabel: "للتحضير", freezeLabel: "مجمد",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaAura: "AURA CAPITAL",
    honestTitle: "ما لا يفعله هذا المركز",
    honestBody: "لا توليد ذكاء اصطناعي مقدم كحقيقي، لا إصلاح تلقائي للإنتاج، لا فوترة، لا دخل مخترع. تبقى ENGINEERING AI محضرة: تشخيص وترتيب حتميان، مصادقة بشرية قبل أي خطوة.",
    footerNote: "درجات معلنة موسومة، لا نتيجة موعودة في هذه الصفحة.",
    backHome: "الرئيسية",
    statuses: { proven: "مثبت", prepared: "محضر", absent: "غائب" },
    decisions: { transform: "حوّل", prepare: "حضّر", freeze: "جمّد" },
    pillarNames: pillarNames("NEXUS CONTROL TOWER — الإشراف", "NEXUS ENGINEERING AI — الإصلاح والأولويات", "AURA CAPITAL — قيادة الدخل"),
    roleNames: roleNames("ناشر برمجيات دولي", "مزود حلول ذكاء اصطناعي", "مزود API", "مزود خدمات سحابية", "مشغل سوق", "تقنيات مهنية", "منصة أتمتة", "منظومة تحقيق دخل رقمي"),
    projectNames: projectNames("Commerce Guardian", "NEXUS REPAIR AI", "ProofFlow", "NEXUS BUSINESS AI", "Trust Passport", "CLIC DINO (تجميد مقبول)"),
  },
  es: {
    metaTitle: "Centro unificado DAHKA | DAHKA",
    metaDescription: "CONTROL TOWER, ENGINEERING AI y AURA CAPITAL: desarrollo, reparación y pilotaje de ingresos sobre pruebas. Ingresos probados: 0,00 €.",
    eyebrow: "CENTRO UNIFICADO · Estado honesto el 27 de diciembre de 2026",
    title: "Un centro para desarrollar, reparar y pilotar los ingresos",
    lead: "Tres pilares conectados: la torre de control supervisa, la ingeniería repara y prioriza, AURA CAPITAL pilota los ingresos declarados. Prioridad: convertir los proyectos existentes en productos vendibles en lugar de acumular sistemas sin terminar. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del centro",
    pillarsLabel: "pilares", rolesLabel: "roles de la visión", provenLabel: "probados",
    preparedLabel: "preparados", absentLabel: "ausente", revenueLabel: "ingresos probados",
    pillarsTitle: "Los 3 pilares",
    rolesTitle: "Los 8 roles de la visión",
    portfolioTitle: "Priorización de la cartera existente",
    portfolioBody: "Puntuaciones declaradas etiquetadas: preparación probada, demanda declarada, esfuerzo restante. Transformar primero lo más cercano a la venta, preparar después, congelar el resto. Ninguna decisión automática, ninguna promesa de ingresos.",
    transformLabel: "a transformar", prepareLabel: "a preparar", freezeLabel: "congelado",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaAura: "AURA CAPITAL",
    honestTitle: "Lo que este centro no hace",
    honestBody: "Ninguna generación IA presentada como real, ninguna reparación automática de producción, ninguna facturación, ningún ingreso inventado. ENGINEERING AI sigue preparado: diagnóstico y priorización deterministas, validación humana antes de cualquier paso.",
    footerNote: "Puntuaciones declaradas etiquetadas, ningún resultado prometido en esta página.",
    backHome: "Inicio",
    statuses: { proven: "PROBADO", prepared: "PREPARADO", absent: "AUSENTE" },
    decisions: { transform: "TRANSFORMAR", prepare: "PREPARAR", freeze: "CONGELAR" },
    pillarNames: pillarNames("NEXUS CONTROL TOWER — supervisión", "NEXUS ENGINEERING AI — reparación y priorización", "AURA CAPITAL — pilotaje de ingresos"),
    roleNames: roleNames("Editor internacional de software", "Proveedor de soluciones IA", "Proveedor de API", "Proveedor de servicios cloud", "Operador de marketplace", "Tecnologías profesionales", "Plataforma de automatización", "Ecosistema de monetización digital"),
    projectNames: projectNames("Commerce Guardian", "NEXUS REPAIR AI", "ProofFlow", "NEXUS BUSINESS AI", "Trust Passport", "CLIC DINO (congelación aceptada)"),
  },
  pt: {
    metaTitle: "Centro unificado DAHKA | DAHKA",
    metaDescription: "CONTROL TOWER, ENGINEERING AI e AURA CAPITAL: desenvolvimento, reparação e pilotagem de receitas sobre provas. Receita provada: 0,00 €.",
    eyebrow: "CENTRO UNIFICADO · Estado honesto em 27 de dezembro de 2026",
    title: "Um centro para desenvolver, reparar e pilotar as receitas",
    lead: "Três pilares ligados: a torre de controlo supervisiona, a engenharia repara e prioriza, AURA CAPITAL pilota as receitas declaradas. Prioridade: transformar os projetos existentes em produtos vendáveis em vez de acumular sistemas por terminar. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do centro",
    pillarsLabel: "pilares", rolesLabel: "papéis da visão", provenLabel: "provados",
    preparedLabel: "preparados", absentLabel: "ausente", revenueLabel: "receita provada",
    pillarsTitle: "Os 3 pilares",
    rolesTitle: "Os 8 papéis da visão",
    portfolioTitle: "Priorização da carteira existente",
    portfolioBody: "Pontuações declaradas rotuladas: prontidão provada, procura declarada, esforço restante. Transformar primeiro o mais próximo da venda, preparar depois, congelar o resto. Nenhuma decisão automática, nenhuma promessa de receita.",
    transformLabel: "a transformar", prepareLabel: "a preparar", freezeLabel: "congelado",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaAura: "AURA CAPITAL",
    honestTitle: "O que este centro não faz",
    honestBody: "Nenhuma geração IA apresentada como real, nenhuma reparação automática de produção, nenhuma faturação, nenhuma receita inventada. ENGINEERING AI continua preparado: diagnóstico e priorização determinísticos, validação humana antes de qualquer passo.",
    footerNote: "Pontuações declaradas rotuladas, nenhum resultado prometido nesta página.",
    backHome: "Início",
    statuses: { proven: "PROVADO", prepared: "PREPARADO", absent: "AUSENTE" },
    decisions: { transform: "TRANSFORMAR", prepare: "PREPARAR", freeze: "CONGELAR" },
    pillarNames: pillarNames("NEXUS CONTROL TOWER — supervisão", "NEXUS ENGINEERING AI — reparação e priorização", "AURA CAPITAL — pilotagem de receitas"),
    roleNames: roleNames("Editor internacional de software", "Fornecedor de soluções IA", "Fornecedor de API", "Fornecedor de serviços cloud", "Operador de marketplace", "Tecnologias profissionais", "Plataforma de automatização", "Ecossistema de monetização digital"),
    projectNames: projectNames("Commerce Guardian", "NEXUS REPAIR AI", "ProofFlow", "NEXUS BUSINESS AI", "Trust Passport", "CLIC DINO (congelamento aceite)"),
  },
});

export function getCentreCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return CENTRE_COPY[locale];
  if (locale === "ar" || locale === "dz") return CENTRE_COPY.ar;
  return CENTRE_COPY.fr;
}
