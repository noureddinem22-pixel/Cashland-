// STRUCTURE DAHKA_ONE_UNIVERSE — structure fournie par Noureddine
// le 27/12/2026, classée sur preuves datées : 15 applications au
// registre, revenus prouvés 0,00 €, 0 vente. Aucun élément déclaré
// existant sans preuve : DAHKA Pilot Pro, GeniusFix, DigitalVault,
// ai-sdk, notifications et OVH restent À VÉRIFIER, CLIC DINO BLOQUÉ.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const STRUCTURE_PATH = "/structure-one-universe";
export const STRUCTURE_ES_PATH = "/es/estructura-one-universe";
export const STRUCTURE_PT_PATH = "/pt/estrutura-one-universe";

const item = (id, name, status, path = null) =>
  Object.freeze({ id, name, status, path });
const folder = (id, status, path, items) =>
  Object.freeze({ id, status, path, items: Object.freeze(items) });

// Les 5 dossiers de la structure, statuts sur preuves uniquement,
// sans doublon avec les pages existantes.
export const STRUCTURE_FOLDERS = Object.freeze([
  folder("apps", "prepared", "/dahka-one-universe", [
    item("nexus-control-tower", "nexus-control-tower/", "prepared", "/nexus-control-tower"),
    item("dahka-os", "dahka-os/", "prepared", "/dahka-os"),
    item("dahka-pilot-pro", "dahka-pilot-pro/", "toVerify"),
    item("boalem-ai", "boalem-ai/", "prepared", "/boalem-ai"),
    item("dzirigpt", "dzirigpt/", "prepared", "/dzirigpt-infinity"),
    item("cashland", "cashland/", "confirmed", "/dahka-one-universe"),
    item("aura-capital", "aura-capital/", "prepared", "/aura-capital"),
    item("dreaming", "dreaming/", "prepared", "/dreaming"),
    item("clic-dino", "clic-dino/", "blocked"),
    item("projectflow", "projectflow/", "prepared", "/projectflow"),
    item("proofflow", "proofflow/", "prepared", "/proofflow"),
    item("innovatepro", "innovatepro/", "prepared", "/innovatepro"),
    item("geniusfix", "geniusfix/", "toVerify"),
    item("botmaker", "botmaker/", "prepared"),
    item("reviewpulse", "reviewpulse/", "prepared", "/tarifs-commerce-guardian"),
    item("digitalvault", "digitalvault/", "toVerify"),
  ]),
  folder("packages", "prepared", "/entreprises", [
    item("authentication", "authentication/", "prepared"),
    item("database", "database/", "prepared"),
    item("api-client", "api-client/", "prepared", "/entreprises"),
    item("ai-sdk", "ai-sdk/", "toVerify"),
    item("automation", "automation/", "prepared", "/aura-automation-hub"),
    item("analytics", "analytics/", "prepared"),
    item("billing", "billing/", "prepared", "/generer-fonds"),
    item("security", "security/", "prepared"),
    item("notifications", "notifications/", "toVerify"),
    item("ui-components", "ui-components/", "prepared"),
  ]),
  folder("infrastructure", "prepared", "/nexus-control-tower", [
    item("cloudflare", "cloudflare/", "confirmed"),
    item("ovh", "ovh/", "toVerify"),
    item("vercel", "vercel/", "confirmed"),
    item("monitoring", "monitoring/", "prepared"),
  ]),
  folder("documentation", "prepared", "/schema-architecture", [
    item("architecture", "architecture/", "prepared", "/schema-architecture"),
    item("security-doc", "security/", "prepared"),
    item("deployment-doc", "deployment/", "prepared"),
    item("monetization-doc", "monetization/", "prepared", "/generer-fonds"),
  ]),
  folder("scripts", "prepared", "/audit-finalisation", [
    item("audit", "audit/", "prepared", "/audit-finalisation"),
    item("repair", "repair/", "prepared", "/nexus-repair-ai"),
    item("test", "test/", "confirmed"),
    item("backup", "backup/", "prepared"),
    item("deployment", "deployment/", "prepared"),
  ]),
]);

export const STRUCTURE_ITEMS = Object.freeze(
  STRUCTURE_FOLDERS.flatMap((entry) => entry.items),
);

function countByStatus(list) {
  const byStatus = { confirmed: 0, toVerify: 0, prepared: 0, blocked: 0 };
  for (const entry of list) byStatus[entry.status] += 1;
  return byStatus;
}

// Préparation déterministe : confirmé = 1, préparé = 0,5,
// à vérifier = 0,25, bloqué = 0.
export function structureReadiness(list = STRUCTURE_ITEMS) {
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

export function summarizeStructure() {
  return {
    root: "DAHKA_ONE_UNIVERSE/",
    folders: STRUCTURE_FOLDERS.length,
    items: STRUCTURE_ITEMS.length,
    byFolder: Object.fromEntries(
      STRUCTURE_FOLDERS.map((entry) => [entry.id, entry.items.length]),
    ),
    byStatus: countByStatus(STRUCTURE_ITEMS),
    readinessPct: structureReadiness(),
    linkedItems: STRUCTURE_ITEMS.filter((entry) => entry.path).length,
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
      { id: "toVerifyProof", passed: false, owner: "proof" },
      { id: "clicDinoDecision", passed: false, owner: "owner" },
      { id: "billingSettled", passed: false, owner: "owner" },
      { id: "firstSale", passed: false, owner: "market" },
    ],
  };
}

// Prochaine action déterministe sur signaux déclarés ; aucun signal
// ne déclenche envoi, facture, paiement ou déploiement.
export function nextStructureAction(signals = {}) {
  if (!signals.toVerifyProof) {
    return { folderId: "apps", gate: "toVerifyProof", owner: "proof" };
  }
  if (!signals.billingSettled) {
    return { folderId: "packages", gate: "billingSettled", owner: "owner" };
  }
  if (!signals.firstSale) {
    return { folderId: "apps", gate: "firstSale", owner: "market" };
  }
  return { folderId: "scripts", gate: null, owner: "agent" };
}

const folderNames = (names) =>
  Object.fromEntries(STRUCTURE_FOLDERS.map((entry, index) => [entry.id, names[index]]));

export const STRUCTURE_COPY = Object.freeze({
  fr: {
    metaTitle: "Structure DAHKA_ONE_UNIVERSE | DAHKA",
    metaDescription: "DAHKA_ONE_UNIVERSE en 5 dossiers et 39 éléments classés sur preuves. Revenus prouvés : 0,00 €.",
    eyebrow: "DAHKA_ONE_UNIVERSE · État honnête au 27 décembre 2026",
    title: "Structure DAHKA_ONE_UNIVERSE",
    lead: "La structure fournie par le propriétaire : 16 applications, 10 packages, 4 infrastructures, 4 documentations et 5 scripts, soit 39 éléments classés sur preuves, aucun déclaré existant sans preuve. Revenus prouvés : 0,00 €, 0 vente.",
    summaryTitle: "État de la structure",
    branchesLabel: "dossiers",
    leavesLabel: "éléments",
    readinessLabel: "préparation calculée",
    confirmedLabel: "confirmés",
    preparedLabel: "préparés",
    toVerifyLabel: "à vérifier",
    blockedLabel: "bloqué",
    revenueLabel: "revenus prouvés",
    branchesTitle: "Les 5 dossiers de DAHKA_ONE_UNIVERSE",
    methodTitle: "Lecture honnête de la structure",
    methodBody: "Cashland, Cloudflare, Vercel et les scripts de test sont confirmés par l'usage prouvé. Vingt-huit éléments sont préparés : pages, moteurs ou prototypes existent, aucune vente. DAHKA Pilot Pro, GeniusFix, DigitalVault, ai-sdk, notifications et OVH restent à vérifier, CLIC DINO bloqué par le gel assumé.",
    gatesTitle: "Portes à franchir",
    gatesBody: "Prouver les 6 éléments à vérifier, décider du sort de CLIC DINO, trancher le statut de facturation et réaliser la première vente dès les lots de prospects du 28 décembre.",
    ctaQuote: "Demander un devis",
    ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle",
    ctaAudit: "Schéma d'architecture",
    honestTitle: "Ce qui reste honnêtement",
    honestBody: "Une structure de dossiers n'est pas un produit : 0,00 € de revenus prouvés, 0 vente, 0 client payant, 0 application déclarée terminée. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Structure fournie par le propriétaire, classée sur preuves datées.",
    backHome: "Accueil",
    statuses: { confirmed: "CONFIRMÉ", toVerify: "À VÉRIFIER", prepared: "PRÉPARÉ", blocked: "BLOQUÉ" },
    folderNames: folderNames(["apps/ — applications", "packages/ — briques partagées", "infrastructure/", "documentation/", "scripts/"]),
  },
  en: {
    metaTitle: "DAHKA_ONE_UNIVERSE structure | DAHKA",
    metaDescription: "DAHKA_ONE_UNIVERSE in 5 folders and 39 elements classified on evidence. Proven revenue: €0.00.",
    eyebrow: "DAHKA_ONE_UNIVERSE · Honest state on 27 December 2026",
    title: "DAHKA_ONE_UNIVERSE structure",
    lead: "The owner-provided structure: 16 apps, 10 packages, 4 infrastructure items, 4 documentation items and 5 scripts, 39 elements classified on evidence, none declared existing without proof. Proven revenue: €0.00, 0 sales.",
    summaryTitle: "Structure state",
    branchesLabel: "folders",
    leavesLabel: "elements",
    readinessLabel: "computed readiness",
    confirmedLabel: "confirmed",
    preparedLabel: "prepared",
    toVerifyLabel: "to verify",
    blockedLabel: "blocked",
    revenueLabel: "proven revenue",
    branchesTitle: "The 5 DAHKA_ONE_UNIVERSE folders",
    methodTitle: "Honest reading of the structure",
    methodBody: "Cashland, Cloudflare, Vercel and the test scripts are confirmed by proven use. Twenty-eight elements are prepared: pages, engines or prototypes exist, no sales. DAHKA Pilot Pro, GeniusFix, DigitalVault, ai-sdk, notifications and OVH remain to verify, CLIC DINO blocked by the accepted freeze.",
    gatesTitle: "Gates to pass",
    gatesBody: "Prove the 6 elements to verify, decide CLIC DINO's fate, settle the billing status and make the first sale from the 28 December prospect batches.",
    ctaQuote: "Request a quote",
    ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower",
    ctaAudit: "Architecture diagram",
    honestTitle: "What honestly remains",
    honestBody: "A folder structure is not a product: €0.00 proven revenue, 0 sales, 0 paying customers, 0 apps declared finished. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Owner-provided structure, classified on dated evidence.",
    backHome: "Home",
    statuses: { confirmed: "CONFIRMED", toVerify: "TO VERIFY", prepared: "PREPARED", blocked: "BLOCKED" },
    folderNames: folderNames(["apps/ — applications", "packages/ — shared building blocks", "infrastructure/", "documentation/", "scripts/"]),
  },
  ar: {
    metaTitle: "هيكل DAHKA_ONE_UNIVERSE | DAHKA",
    metaDescription: "DAHKA_ONE_UNIVERSE في 5 مجلدات و39 عنصرًا مصنفًا على الأدلة. الدخل المثبت: 0,00 €.",
    eyebrow: "DAHKA_ONE_UNIVERSE · حالة صادقة في 27 ديسمبر 2026",
    title: "هيكل DAHKA_ONE_UNIVERSE",
    lead: "الهيكل الذي قدمه المالك: 16 تطبيقًا، 10 حزم، 4 بنى تحتية، 4 وثائق و5 نصوص، أي 39 عنصرًا مصنفًا على الأدلة، لا شيء يعلن موجودًا دون دليل. الدخل المثبت: 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة الهيكل",
    branchesLabel: "مجلدات",
    leavesLabel: "عنصرًا",
    readinessLabel: "جاهزية محسوبة",
    confirmedLabel: "مؤكدة",
    preparedLabel: "محضرة",
    toVerifyLabel: "للتحقق",
    blockedLabel: "محجوب",
    revenueLabel: "دخل مثبت",
    branchesTitle: "مجلدات DAHKA_ONE_UNIVERSE الخمسة",
    methodTitle: "قراءة صادقة للهيكل",
    methodBody: "Cashland وCloudflare وVercel ونصوص الاختبار مؤكدة بالاستعمال المثبت. ثمانية وعشرون عنصرًا محضرًا: الصفحات والمحركات أو النماذج موجودة، لا مبيعات. DAHKA Pilot Pro وGeniusFix وDigitalVault وai-sdk وnotifications وOVH تبقى للتحقق، وCLIC DINO محجوب بالتجميد المقبول.",
    gatesTitle: "بوابات للعبور",
    gatesBody: "إثبات العناصر الستة للتحقق، حسم مصير CLIC DINO، حسم وضع الفوترة وتحقيق أول عملية بيع من دفعات 28 ديسمبر.",
    ctaQuote: "اطلب عرض سعر",
    ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم",
    ctaAudit: "مخطط الهندسة",
    honestTitle: "ما يبقى بصدق",
    honestBody: "هيكل المجلدات ليس منتجًا: 0,00 € دخل مثبت، 0 مبيعات، 0 زبائن دافعين، 0 تطبيقات تعلن منتهية. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "هيكل قدمه المالك، مصنف على أدلة مؤرخة.",
    backHome: "الرئيسية",
    statuses: { confirmed: "مؤكد", toVerify: "للتحقق", prepared: "محضر", blocked: "محجوب" },
    folderNames: folderNames(["apps/ — التطبيقات", "packages/ — لبنات مشتركة", "infrastructure/", "documentation/", "scripts/"]),
  },
  es: {
    metaTitle: "Estructura DAHKA_ONE_UNIVERSE | DAHKA",
    metaDescription: "DAHKA_ONE_UNIVERSE en 5 carpetas y 39 elementos clasificados sobre pruebas. Ingresos probados: 0,00 €.",
    eyebrow: "DAHKA_ONE_UNIVERSE · Estado honesto el 27 de diciembre de 2026",
    title: "Estructura DAHKA_ONE_UNIVERSE",
    lead: "La estructura aportada por el propietario: 16 aplicaciones, 10 paquetes, 4 infraestructuras, 4 documentaciones y 5 scripts, 39 elementos clasificados sobre pruebas, ninguno declarado existente sin prueba. Ingresos probados: 0,00 €, 0 ventas.",
    summaryTitle: "Estado de la estructura",
    branchesLabel: "carpetas",
    leavesLabel: "elementos",
    readinessLabel: "preparación calculada",
    confirmedLabel: "confirmados",
    preparedLabel: "preparados",
    toVerifyLabel: "por verificar",
    blockedLabel: "bloqueado",
    revenueLabel: "ingresos probados",
    branchesTitle: "Las 5 carpetas de DAHKA_ONE_UNIVERSE",
    methodTitle: "Lectura honesta de la estructura",
    methodBody: "Cashland, Cloudflare, Vercel y los scripts de prueba están confirmados por el uso probado. Veintiocho elementos están preparados: páginas, motores o prototipos existen, sin ventas. DAHKA Pilot Pro, GeniusFix, DigitalVault, ai-sdk, notifications y OVH quedan por verificar, CLIC DINO bloqueado por la congelación aceptada.",
    gatesTitle: "Puertas por pasar",
    gatesBody: "Probar los 6 elementos por verificar, decidir el destino de CLIC DINO, decidir el estado de facturación y lograr la primera venta desde los lotes del 28 de diciembre.",
    ctaQuote: "Pedir presupuesto",
    ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control",
    ctaAudit: "Esquema de arquitectura",
    honestTitle: "Lo que honestamente queda",
    honestBody: "Una estructura de carpetas no es un producto: 0,00 € de ingresos probados, 0 ventas, 0 clientes de pago, 0 aplicaciones declaradas terminadas. La preparación calculada no es valoración ni promesa.",
    footerNote: "Estructura aportada por el propietario, clasificada sobre pruebas fechadas.",
    backHome: "Inicio",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    folderNames: folderNames(["apps/ — aplicaciones", "packages/ — bloques compartidos", "infrastructure/", "documentation/", "scripts/"]),
  },
  pt: {
    metaTitle: "Estrutura DAHKA_ONE_UNIVERSE | DAHKA",
    metaDescription: "DAHKA_ONE_UNIVERSE em 5 pastas e 39 elementos classificados sobre provas. Receita provada: 0,00 €.",
    eyebrow: "DAHKA_ONE_UNIVERSE · Estado honesto em 27 de dezembro de 2026",
    title: "Estrutura DAHKA_ONE_UNIVERSE",
    lead: "A estrutura fornecida pelo proprietário: 16 aplicações, 10 pacotes, 4 infraestruturas, 4 documentações e 5 scripts, 39 elementos classificados sobre provas, nenhum declarado existente sem prova. Receita provada: 0,00 €, 0 vendas.",
    summaryTitle: "Estado da estrutura",
    branchesLabel: "pastas",
    leavesLabel: "elementos",
    readinessLabel: "preparação calculada",
    confirmedLabel: "confirmados",
    preparedLabel: "preparados",
    toVerifyLabel: "por verificar",
    blockedLabel: "bloqueado",
    revenueLabel: "receita provada",
    branchesTitle: "As 5 pastas de DAHKA_ONE_UNIVERSE",
    methodTitle: "Leitura honesta da estrutura",
    methodBody: "Cashland, Cloudflare, Vercel e os scripts de teste estão confirmados pelo uso provado. Vinte e oito elementos estão preparados: páginas, motores ou protótipos existem, sem vendas. DAHKA Pilot Pro, GeniusFix, DigitalVault, ai-sdk, notifications e OVH ficam por verificar, CLIC DINO bloqueado pelo congelamento aceite.",
    gatesTitle: "Portas por passar",
    gatesBody: "Provar os 6 elementos por verificar, decidir o destino de CLIC DINO, decidir o estado de faturação e conseguir a primeira venda desde os lotes de 28 de dezembro.",
    ctaQuote: "Pedir orçamento",
    ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo",
    ctaAudit: "Esquema de arquitetura",
    honestTitle: "O que honestamente resta",
    honestBody: "Uma estrutura de pastas não é um produto: 0,00 € de receita provada, 0 vendas, 0 clientes pagantes, 0 aplicações declaradas terminadas. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Estrutura fornecida pelo proprietário, classificada sobre provas datadas.",
    backHome: "Início",
    statuses: { confirmed: "CONFIRMADO", toVerify: "POR VERIFICAR", prepared: "PREPARADO", blocked: "BLOQUEADO" },
    folderNames: folderNames(["apps/ — aplicações", "packages/ — blocos partilhados", "infrastructure/", "documentation/", "scripts/"]),
  },
});

export function getStructureCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") return STRUCTURE_COPY[locale];
  if (locale === "ar" || locale === "dz") return STRUCTURE_COPY.ar;
  return STRUCTURE_COPY.fr;
}
