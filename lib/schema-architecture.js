// SCHÉMA D'ARCHITECTURE DAHKA ONE UNIVERSE — schéma fourni par
// Noureddine le 27/12/2026, classé sur preuves datées : 15
// applications au registre, revenus prouvés 0,00 €, 0 vente.
// Aucun élément déclaré existant sans preuve : DAHKA Pilot Pro et
// OVHcloud restent À VÉRIFIER, CLIC DINO BLOQUÉ (gel assumé).

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const SCHEMA_PATH = "/schema-architecture";
export const SCHEMA_ES_PATH = "/es/esquema-arquitectura";
export const SCHEMA_PT_PATH = "/pt/esquema-arquitetura";

const leaf = (id, name, status, path = null) =>
  Object.freeze({ id, name, status, path });
const branch = (id, status, path, leaves) =>
  Object.freeze({ id, status, path, leaves: Object.freeze(leaves) });

// Les 6 branches du schéma sous NEXUS CONTROL TOWER, statuts sur
// preuves uniquement, sans doublon avec les pages existantes.
export const SCHEMA_BRANCHES = Object.freeze([
  branch("os", "prepared", "/dahka-os", [
    leaf("pilot-pro", "DAHKA Pilot Pro", "toVerify"),
  ]),
  branch("ai", "prepared", "/dahka-ai", [
    leaf("boalem", "BOALEM AI", "prepared", "/boalem-ai"),
    leaf("dzirigpt", "DziriGPT", "prepared", "/dzirigpt-infinity"),
    leaf("cashland", "Cashland", "confirmed", "/dahka-one-universe"),
  ]),
  branch("business", "prepared", "/aura-capital", [
    leaf("aura-capital", "AURA CAPITAL", "prepared", "/aura-capital"),
    leaf("fin-log", "DAHKA FIN-LOG", "prepared", "/dahka-fin-log"),
  ]),
  branch("commerce", "prepared", "/dreaming", [
    leaf("clic-dino", "CLIC DINO", "blocked"),
    leaf("dreaming", "DREAMING", "prepared", "/dreaming"),
  ]),
  branch("saas", "prepared", "/entreprises", [
    leaf("projectflow", "PROJECTFLOW", "prepared", "/projectflow"),
    leaf("innovatepro", "INNOVATEPRO", "prepared", "/innovatepro"),
    leaf("proofflow", "PROOFFLOW", "prepared", "/proofflow"),
  ]),
  branch("infra", "confirmed", "/nexus-control-tower", [
    leaf("ovhcloud", "OVHcloud", "toVerify"),
    leaf("cloudflare", "Cloudflare", "confirmed"),
    leaf("github", "GitHub", "confirmed"),
    leaf("vercel", "Vercel", "confirmed"),
  ]),
]);

export const SCHEMA_LEAVES = Object.freeze(
  SCHEMA_BRANCHES.flatMap((entry) => entry.leaves),
);

function countByStatus(list) {
  const byStatus = { confirmed: 0, toVerify: 0, prepared: 0, blocked: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe des éléments : confirmé = 1,
// préparé = 0,5, à vérifier = 0,25, bloqué = 0.
export function schemaReadiness(list = SCHEMA_LEAVES) {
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

export function summarizeSchema() {
  return {
    root: "DAHKA ONE UNIVERSE",
    tower: "NEXUS CONTROL TOWER",
    branches: SCHEMA_BRANCHES.length,
    leaves: SCHEMA_LEAVES.length,
    nodes: 2 + SCHEMA_BRANCHES.length + SCHEMA_LEAVES.length,
    byStatus: countByStatus(SCHEMA_LEAVES),
    branchByStatus: countByStatus(SCHEMA_BRANCHES),
    readinessPct: schemaReadiness(),
    linkedLeaves: SCHEMA_LEAVES.filter((entry) => entry.path).length,
    applications: 15,
    inProduction: 1,
    inProgress: 13,
    blockedApps: 1,
    finishedApps: 0,
    checklistProven: 110,
    checklistTotal: 210,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    payingCustomers: 0,
    gates: [
      { id: "pilotProProof", passed: false, owner: "proof" },
      { id: "ovhAccess", passed: false, owner: "owner" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstSale", passed: false, owner: "market" },
    ],
  };
}

// Prochaine action déterministe sur signaux déclarés ; aucun signal
// ne déclenche envoi, facture, paiement ou déploiement.
export function nextSchemaAction(signals = {}) {
  if (!signals.pilotProProof) {
    return { branchId: "os", gate: "pilotProProof", owner: "proof" };
  }
  if (!signals.ovhAccess) {
    return { branchId: "infra", gate: "ovhAccess", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { branchId: "commerce", gate: "firstSale", owner: "market" };
  }
  return { branchId: "saas", gate: null, owner: "agent" };
}

const branchNames = (names) =>
  Object.fromEntries(SCHEMA_BRANCHES.map((entry, index) => [entry.id, names[index]]));

export const SCHEMA_COPY = Object.freeze({
  fr: {
    metaTitle: "Schéma d'architecture | DAHKA",
    metaDescription: "DAHKA ONE UNIVERSE en 6 branches sous NEXUS CONTROL TOWER, classées sur preuves. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · État honnête au 27 décembre 2026",
    title: "Schéma d'architecture DAHKA ONE UNIVERSE",
    lead: "DAHKA ONE UNIVERSE, orchestré par NEXUS CONTROL TOWER, en six branches : DAHKA OS, intelligence artificielle, business et finance, commerce, SaaS et services, infrastructure. Quinze éléments classés sur preuves, aucun déclaré existant sans preuve. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État du schéma",
    branchesLabel: "branches", leavesLabel: "éléments", readinessLabel: "préparation calculée",
    confirmedLabel: "confirmés", preparedLabel: "préparés", toVerifyLabel: "à vérifier", blockedLabel: "bloqué",
    revenueLabel: "revenus prouvés",
    branchesTitle: "Les 6 branches sous NEXUS CONTROL TOWER",
    methodTitle: "Lecture honnête du schéma",
    methodBody: "Cashland, Cloudflare, GitHub et Vercel sont confirmés par l'usage prouvé. BOALEM AI, DziriGPT, AURA CAPITAL, FIN-LOG, DREAMING, PROJECTFLOW, INNOVATEPRO et PROOFFLOW sont préparés : pages et moteurs existent, aucune vente. DAHKA Pilot Pro et OVHcloud restent à vérifier, CLIC DINO bloqué par le gel assumé.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Prouver DAHKA Pilot Pro, confirmer l'accès OVHcloud, décider du sort de CLIC DINO, trancher le statut de facturation et réaliser la première vente dès les lots de prospects du 28 décembre.",
    ctaQuote: "Demander un devis", ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle", ctaAudit: "Audit et finalisation",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Un schéma n'est pas un produit : 0,00 € de revenus prouvés, 0 vente, 0 client payant, 0 application déclarée terminée. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Schéma fourni par le propriétaire, classé sur preuves datées.",
    backHome: "Accueil",
    statuses: { confirmed: "CONFIRMÉ", toVerify: "À VÉRIFIER", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    branchNames: branchNames(["DAHKA OS", "AI & INTELLIGENCE", "BUSINESS & FINANCE", "COMMERCE", "SAAS & SERVICES", "INFRASTRUCTURE"]),
  },
  en: {
    metaTitle: "Architecture diagram | DAHKA",
    metaDescription: "DAHKA ONE UNIVERSE in 6 branches under NEXUS CONTROL TOWER, classified on evidence. Proven revenue: €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Honest state on 27 December 2026",
    title: "DAHKA ONE UNIVERSE architecture diagram",
    lead: "DAHKA ONE UNIVERSE, orchestrated by NEXUS CONTROL TOWER, in six branches: DAHKA OS, artificial intelligence, business and finance, commerce, SaaS and services, infrastructure. Fifteen elements classified on evidence, none declared existing without proof. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Diagram state",
    branchesLabel: "branches", leavesLabel: "elements", readinessLabel: "computed readiness",
    confirmedLabel: "confirmed", preparedLabel: "prepared", toVerifyLabel: "to verify", blockedLabel: "blocked",
    revenueLabel: "proven revenue",
    branchesTitle: "The 6 branches under NEXUS CONTROL TOWER",
    methodTitle: "Honest reading of the diagram",
    methodBody: "Cashland, Cloudflare, GitHub and Vercel are confirmed by proven use. BOALEM AI, DziriGPT, AURA CAPITAL, FIN-LOG, DREAMING, PROJECTFLOW, INNOVATEPRO and PROOFFLOW are prepared: pages and engines exist, no sales. DAHKA Pilot Pro and OVHcloud remain to verify, CLIC DINO blocked by the accepted freeze.",
    gatesTitle: "Gates to pass",
    gatesBody: "Prove DAHKA Pilot Pro, confirm OVHcloud access, decide CLIC DINO's fate, settle the billing status and make the first sale from the 28 December prospect batches.",
    ctaQuote: "Request a quote", ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower", ctaAudit: "Audit and finalization",
    honestTitle: "What honestly remains",
    honestBody: "A diagram is not a product: €0.00 proven revenue, 0 sales, 0 paying customers, 0 apps declared finished. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Owner-provided diagram, classified on dated evidence.",
    backHome: "Home",
    statuses: { confirmed: "CONFIRMED", toVerify: "TO VERIFY", prepared: "PREPARED", blocked: "BLOCKED" },
    branchNames: branchNames(["DAHKA OS", "AI & INTELLIGENCE", "BUSINESS & FINANCE", "COMMERCE", "SAAS & SERVICES", "INFRASTRUCTURE"]),
  },
  ar: {
    metaTitle: "مخطط الهندسة | DAHKA",
    metaDescription: "DAHKA ONE UNIVERSE في 6 فروع تحت NEXUS CONTROL TOWER، مصنفة على الأدلة. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "مخطط هندسة DAHKA ONE UNIVERSE",
    lead: "DAHKA ONE UNIVERSE، بتنسيق NEXUS CONTROL TOWER، في ستة فروع: DAHKA OS، الذكاء الاصطناعي، الأعمال والمالية، التجارة، SaaS والخدمات، البنية التحتية. خمسة عشر عنصرًا مصنفًا على الأدلة، لا شيء يعلن موجودًا دون دليل. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة المخطط",
    branchesLabel: "فروع", leavesLabel: "عنصرًا", readinessLabel: "جاهزية محسوبة",
    confirmedLabel: "مؤكدة", preparedLabel: "محضرة", toVerifyLabel: "للتحقق", blockedLabel: "محجوب",
    revenueLabel: "دخل مثبت",
    branchesTitle: "الفروع الستة تحت NEXUS CONTROL TOWER",
    methodTitle: "قراءة صادقة للمخطط",
    methodBody: "Cashland وCloudflare وGitHub وVercel مؤكدة بالاستعمال المثبت. BOALEM AI وDziriGPT وAURA CAPITAL وFIN-LOG وDREAMING وPROJECTFLOW وINNOVATEPRO وPROOFFLOW محضرة: الصفحات والمحركات موجودة، لا مبيعات. DAHKA Pilot Pro وOVHcloud يبقيان للتحقق، وCLIC DINO محجوب بالتجميد المقبول.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "إثبات DAHKA Pilot Pro، تأكيد الوصول إلى OVHcloud، حسم مصير CLIC DINO، حسم وضع الفوترة وتحقيق أول عملية بيع من دفعات 28 ديسمبر.",
    ctaQuote: "اطلب عرض سعر", ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم", ctaAudit: "التدقيق والإنهاء",
    honestTitle: "ما يبقى بصدق",
    honestBody: "المخطط ليس منتجًا: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين، 0 تطبيقات تعلن منتهية. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "مخطط قدمه المالك، مصنف على أدلة مؤرخة.",
    backHome: "الرئيسية",
    statuses: { confirmed: "مؤكد", toVerify: "للتحقق", prepared: "محضر", blocked: "محجوب" },
    branchNames: branchNames(["DAHKA OS", "الذكاء الاصطناعي", "الأعمال والمالية", "التجارة", "SaaS والخدمات", "البنية التحتية"]),
  },
  es: {
    metaTitle: "Esquema de arquitectura | DAHKA",
    metaDescription: "DAHKA ONE UNIVERSE en 6 ramas bajo NEXUS CONTROL TOWER, clasificadas sobre pruebas. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Esquema de arquitectura DAHKA ONE UNIVERSE",
    lead: "DAHKA ONE UNIVERSE, orquestado por NEXUS CONTROL TOWER, en seis ramas: DAHKA OS, inteligencia artificial, negocios y finanzas, comercio, SaaS y servicios, infraestructura. Quince elementos clasificados sobre pruebas, ninguno declarado existente sin prueba. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado del esquema",
    branchesLabel: "ramas", leavesLabel: "elementos", readinessLabel: "preparación calculada",
    confirmedLabel: "confirmados", preparedLabel: "preparados", toVerifyLabel: "por verificar", blockedLabel: "bloqueado",
    revenueLabel: "ingresos probados",
    branchesTitle: "Las 6 ramas bajo NEXUS CONTROL TOWER",
    methodTitle: "Lectura honesta del esquema",
    methodBody: "Cashland, Cloudflare, GitHub y Vercel están confirmados por el uso probado. BOALEM AI, DziriGPT, AURA CAPITAL, FIN-LOG, DREAMING, PROJECTFLOW, INNOVATEPRO y PROOFFLOW están preparados: páginas y motores existen, sin ventas. DAHKA Pilot Pro y OVHcloud quedan por verificar, CLIC DINO bloqueado por la congelación aceptada.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Probar DAHKA Pilot Pro, confirmar el acceso OVHcloud, decidir el destino de CLIC DINO, decidir el estado de facturación y lograr la primera venta desde los lotes del 28 de diciembre.",
    ctaQuote: "Pedir presupuesto", ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control", ctaAudit: "Auditoría y finalización",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Un esquema no es un producto: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago, 0 aplicaciones declaradas terminadas. La preparación calculada no es valoración ni promesa.",
    footerNote: "Esquema aportado por el propietario, clasificado sobre pruebas fechadas.",
    backHome: "Inicio",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    branchNames: branchNames(["DAHKA OS", "IA E INTELIGENCIA", "NEGOCIOS Y FINANZAS", "COMERCIO", "SAAS Y SERVICIOS", "INFRAESTRUCTURA"]),
  },
  pt: {
    metaTitle: "Esquema de arquitetura | DAHKA",
    metaDescription: "DAHKA ONE UNIVERSE em 6 ramos sob NEXUS CONTROL TOWER, classificados sobre provas. Receita provada: 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Esquema de arquitetura DAHKA ONE UNIVERSE",
    lead: "DAHKA ONE UNIVERSE, orquestrado por NEXUS CONTROL TOWER, em seis ramos: DAHKA OS, inteligência artificial, negócios e finanças, comércio, SaaS e serviços, infraestrutura. Quinze elementos classificados sobre provas, nenhum declarado existente sem prova. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado do esquema",
    branchesLabel: "ramos", leavesLabel: "elementos", readinessLabel: "preparação calculada",
    confirmedLabel: "confirmados", preparedLabel: "preparados", toVerifyLabel: "por verificar", blockedLabel: "bloqueado",
    revenueLabel: "receita provada",
    branchesTitle: "Os 6 ramos sob NEXUS CONTROL TOWER",
    methodTitle: "Leitura honesta do esquema",
    methodBody: "Cashland, Cloudflare, GitHub e Vercel estão confirmados pelo uso provado. BOALEM AI, DziriGPT, AURA CAPITAL, FIN-LOG, DREAMING, PROJECTFLOW, INNOVATEPRO e PROOFFLOW estão preparados: páginas e motores existem, sem vendas. DAHKA Pilot Pro e OVHcloud ficam por verificar, CLIC DINO bloqueado pelo congelamento aceite.",
    gatesTitle: "Portas por passar",
    gatesBody: "Provar DAHKA Pilot Pro, confirmar o acesso OVHcloud, decidir o destino de CLIC DINO, decidir o estado de faturação e conseguir a primeira venda desde os lotes de 28 de dezembro.",
    ctaQuote: "Pedir orçamento", ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo", ctaAudit: "Auditoria e finalização",
    honestTitle: "O que honestamente resta",
    honestBody: "Um esquema não é um produto: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes, 0 aplicações declaradas terminadas. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Esquema fornecido pelo proprietário, classificado sobre provas datadas.",
    backHome: "Início",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    branchNames: branchNames(["DAHKA OS", "IA E INTELIGÊNCIA", "NEGÓCIOS E FINANÇAS", "COMÉRCIO", "SAAS E SERVIÇOS", "INFRAESTRUTURA"]),
  },
});

export function getSchemaCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return SCHEMA_COPY[locale];
  if (locale === "ar" || locale === "dz") return SCHEMA_COPY.ar;
  return SCHEMA_COPY.fr;
}
