// PROMPT MAÎTRE DAHKA ONE UNIVERSE (27/12/2026) — cycle complet
// inventaire → supervision, classé sur preuves avec les statuts
// VERIFIED / TESTED / PREPARED / BLOCKED / UNKNOWN demandés.
// Aucune case verte sans preuve, jamais un projet inexistant
// déclaré opérationnel, aucun revenu inventé : 0,00 €, 0 vente.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const PROMPT_PATH = "/prompt-maitre";
export const PROMPT_ES_PATH = "/es/prompt-maestro";
export const PROMPT_PT_PATH = "/pt/prompt-mestre";

const step = (id, status) => Object.freeze({ id, status });

// Cycle complet : 16 étapes telles que fournies.
export const PROMPT_CYCLE = Object.freeze([
  step("inventory", "verified"),
  step("audit", "verified"),
  step("backup", "verified"),
  step("diagnostic", "prepared"),
  step("repair", "prepared"),
  step("development", "prepared"),
  step("integration", "prepared"),
  step("tests", "verified"),
  step("security", "prepared"),
  step("optimization", "prepared"),
  step("validation", "prepared"),
  step("staging", "unknown"),
  step("authorization", "blocked"),
  step("deployment", "verified"),
  step("monetization", "blocked"),
  step("supervision", "prepared"),
]);

const project = (id, name, status, href = null) =>
  Object.freeze({ id, name, status, href });

// 15 projets prioritaires tels que fournis.
export const PROMPT_PROJECTS = Object.freeze([
  project("control-tower", "NEXUS CONTROL TOWER", "prepared", "/nexus-control-tower"),
  project("business-ai", "NEXUS BUSINESS AI", "prepared", "/nexus-business-ai"),
  project("repair-ai", "NEXUS REPAIR AI", "prepared", "/nexus-repair-ai"),
  project("boalem", "BOALEM AI", "prepared", "/boalem-ai"),
  project("dzirigpt", "DZIRIGPT INFINITY", "prepared", "/dzirigpt-infinity"),
  project("aura", "AURA AUTOMATION HUB", "prepared", "/aura-automation-hub"),
  project("dahka-os", "DAHKA OS", "prepared", "/dahka-os"),
  project("dreaming", "DREAMING", "prepared", "/dreaming"),
  project("fin-log", "DAHKA FIN-LOG", "prepared", "/dahka-fin-log"),
  project("innovatepro", "INNOVATEPRO", "prepared", "/innovatepro"),
  project("proofflow", "PROOFFLOW", "prepared", "/proofflow"),
  project("projectflow", "PROJECTFLOW", "prepared", "/projectflow"),
  project("clic-dino", "CLIC DINO", "blocked"),
  project("one-universe", "DAHKA ONE UNIVERSE", "verified", "/dahka-one-universe"),
  project("commercial-engine", "DAHKA COMMERCIAL ENGINE", "unknown"),
]);

// Tableau central demandé : 9 colonnes, aucune verte sans preuve.
export const PROMPT_TABLE_COLUMNS = Object.freeze([
  "application",
  "audit",
  "backup",
  "repair",
  "tests",
  "security",
  "staging",
  "production",
  "monetization",
]);

// Autorisations distinctes obligatoires : 13 gestes.
export const PROMPT_AUTHORIZATIONS = Object.freeze([
  "merge-main",
  "production-deployment",
  "dns",
  "resource-deletion",
  "data-migration",
  "database-restore",
  "secrets",
  "payment-activation",
  "product-publication",
  "supplier-payments",
  "refunds",
  "client-communications",
  "paid-services",
]);

export function summarizePrompt() {
  const byStatus = { verified: 0, tested: 0, prepared: 0, blocked: 0, unknown: 0 };
  for (const entry of PROMPT_CYCLE) byStatus[entry.status] += 1;
  const projectByStatus = { verified: 0, tested: 0, prepared: 0, blocked: 0, unknown: 0 };
  for (const entry of PROMPT_PROJECTS) projectByStatus[entry.status] += 1;
  const total = PROMPT_CYCLE.length;
  return {
    cycleSteps: total,
    byStatus,
    projects: PROMPT_PROJECTS.length,
    projectByStatus,
    linkedProjects: PROMPT_PROJECTS.filter((entry) => entry.href).length,
    tableColumns: PROMPT_TABLE_COLUMNS.length,
    authorizations: PROMPT_AUTHORIZATIONS.length,
    // Préparation calculée : vérifié 1, préparé 0,5, le reste 0.
    readinessPct:
      Math.round(((byStatus.verified + byStatus.prepared * 0.5) / total) * 1000) / 10,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    registryApps: 15,
    checklistProven: 110,
    checklistTotal: 210,
  };
}

// Prochaine action : première étape bloquée du cycle, sur preuves.
export function nextPromptAction(signals = {}) {
  for (const entry of PROMPT_CYCLE) {
    if (entry.status === "blocked" && !signals[entry.id]) {
      return { step: entry.id, status: entry.status };
    }
  }
  return { step: null, status: null };
}

const copy = (fields) => Object.freeze(fields);

export const PROMPT_COPY = Object.freeze({
  fr: copy({
    metaTitle: "PROMPT MAÎTRE, cycle complet sur preuves | DAHKA",
    metaDescription:
      "Cycle en 16 étapes : 5 vérifiées, 8 préparées, 2 bloquées, 1 inconnue. 15 projets prioritaires, revenus prouvés 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Prompt maître du 27 décembre 2026",
    title: "PROMPT MAÎTRE — construire, tester, sécuriser, monétiser, déployer",
    lead: "Cycle complet en 16 étapes classé sur preuves : 5 vérifiées, 8 préparées, 2 bloquées (autorisation et monétisation), 1 inconnue (staging). 15 projets prioritaires : 1 vérifié, 12 préparés, 1 bloqué CLIC DINO, 1 inconnu. Registre : 15 applications, 110 critères prouvés sur 210, revenus prouvés 0,00 €, 0 vente.",
    summaryTitle: "État du cycle",
    stepsLabel: "étapes",
    projectsLabel: "projets",
    readinessLabel: "préparation calculée",
    revenueLabel: "revenus prouvés",
    cycleTitle: "Le cycle en 16 étapes",
    cycleBody:
      "Inventaire, audit, sauvegarde, diagnostic, réparation, développement, intégration, tests, sécurité, optimisation, validation, staging, autorisation, déploiement, monétisation, supervision continue. Aucune case verte sans preuve.",
    projectsTitle: "Les 15 projets prioritaires",
    projectsBody:
      "Vérifié seulement si prouvé. Préparé : en cours avec page publique. Bloqué : CLIC DINO, gel assumé, sans lien. Inconnu : moteur commercial distinct non prouvé, jamais déclaré opérationnel.",
    tableTitle: "Tableau central et autorisations",
    tableBody:
      "9 colonnes : application, audit, sauvegarde, réparation, tests, sécurité, staging, production, monétisation. 13 gestes exigent une autorisation distincte : fusion, production, DNS, suppression, migration, restauration, secrets, paiements, publication, fournisseurs, remboursements, communications clients, services payants.",
    ctaQuote: "Demander un devis",
    ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle",
    ctaUniverse: "Index des applications",
    honestTitle: "Ce qui reste honnêtement",
    honestBody:
      "L'autorisation de facturation et la première vente bloquent la monétisation : 0,00 € de revenus prouvés. Le staging distinct reste inconnu. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Cycle classé sur preuves datées, sans doublon.",
    backHome: "Accueil",
    statuses: {
      verified: "VERIFIED",
      tested: "TESTED",
      prepared: "PREPARED",
      blocked: "BLOCKED",
      unknown: "UNKNOWN",
    },
    steps: {
      inventory: "Inventaire",
      audit: "Audit",
      backup: "Sauvegarde",
      diagnostic: "Diagnostic",
      repair: "Réparation",
      development: "Développement",
      integration: "Intégration",
      tests: "Tests",
      security: "Sécurité",
      optimization: "Optimisation",
      validation: "Validation",
      staging: "Staging",
      authorization: "Autorisation",
      deployment: "Déploiement",
      monetization: "Monétisation",
      supervision: "Supervision continue",
    },
  }),
  en: copy({
    metaTitle: "MASTER PROMPT, full cycle on evidence | DAHKA",
    metaDescription:
      "16-step cycle: 5 verified, 8 prepared, 2 blocked, 1 unknown. 15 priority projects, proven revenue €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Master prompt, 27 December 2026",
    title: "MASTER PROMPT — build, test, secure, monetize, deploy",
    lead: "Full 16-step cycle classified on evidence: 5 verified, 8 prepared, 2 blocked (authorization and monetization), 1 unknown (staging). 15 priority projects: 1 verified, 12 prepared, 1 blocked CLIC DINO, 1 unknown. Registry: 15 applications, 110 proven criteria out of 210, proven revenue €0.00, 0 sales.",
    summaryTitle: "Cycle state",
    stepsLabel: "steps",
    projectsLabel: "projects",
    readinessLabel: "computed readiness",
    revenueLabel: "proven revenue",
    cycleTitle: "The 16-step cycle",
    cycleBody:
      "Inventory, audit, backup, diagnostic, repair, development, integration, tests, security, optimization, validation, staging, authorization, deployment, monetization, continuous supervision. No green cell without evidence.",
    projectsTitle: "The 15 priority projects",
    projectsBody:
      "Verified only when proven. Prepared: in progress with a public page. Blocked: CLIC DINO, accepted freeze, no link. Unknown: distinct commercial engine unproven, never declared operational.",
    tableTitle: "Central table and authorizations",
    tableBody:
      "9 columns: application, audit, backup, repair, tests, security, staging, production, monetization. 13 actions require separate authorization: merge, production, DNS, deletion, migration, restore, secrets, payments, publication, suppliers, refunds, client communications, paid services.",
    ctaQuote: "Request a quote",
    ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower",
    ctaUniverse: "Application index",
    honestTitle: "What honestly remains",
    honestBody:
      "Billing authorization and the first sale block monetization: €0.00 proven revenue. Distinct staging remains unknown. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Cycle classified on dated evidence, without duplication.",
    backHome: "Home",
    statuses: {
      verified: "VERIFIED",
      tested: "TESTED",
      prepared: "PREPARED",
      blocked: "BLOCKED",
      unknown: "UNKNOWN",
    },
    steps: {
      inventory: "Inventory",
      audit: "Audit",
      backup: "Backup",
      diagnostic: "Diagnostic",
      repair: "Repair",
      development: "Development",
      integration: "Integration",
      tests: "Tests",
      security: "Security",
      optimization: "Optimization",
      validation: "Validation",
      staging: "Staging",
      authorization: "Authorization",
      deployment: "Deployment",
      monetization: "Monetization",
      supervision: "Continuous supervision",
    },
  }),
  ar: copy({
    metaTitle: "الموجّه الرئيسي، دورة كاملة على الأدلة | DAHKA",
    metaDescription:
      "دورة من 16 مرحلة: 5 مؤكدة، 8 محضّرة، 2 متوقفة، 1 مجهولة. 15 مشروعًا ذا أولوية، دخل مثبت 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · الموجّه الرئيسي في 27 ديسمبر 2026",
    title: "الموجّه الرئيسي — بناء، اختبار، تأمين، تحقيق دخل، نشر",
    lead: "دورة كاملة من 16 مرحلة مصنّفة على الأدلة: 5 مؤكدة، 8 محضّرة، 2 متوقفة (الإذن وتحقيق الدخل)، 1 مجهولة (التجهيز). 15 مشروعًا ذا أولوية: 1 مؤكد، 12 محضّرًا، 1 متوقف CLIC DINO، 1 مجهول. السجل: 15 تطبيقًا، 110 معايير مثبتة من 210، دخل مثبت 0,00 €، 0 مبيعات.",
    summaryTitle: "حالة الدورة",
    stepsLabel: "مراحل",
    projectsLabel: "مشاريع",
    readinessLabel: "جاهزية محسوبة",
    revenueLabel: "دخل مثبت",
    cycleTitle: "الدورة في 16 مرحلة",
    cycleBody:
      "جرد، تدقيق، نسخ احتياطي، تشخيص، إصلاح، تطوير، تكامل، اختبارات، أمن، تحسين، تحقق، تجهيز، إذن، نشر، تحقيق دخل، إشراف مستمر. لا خانة خضراء دون دليل.",
    projectsTitle: "المشاريع الخمسة عشر ذات الأولوية",
    projectsBody:
      "مؤكد فقط إذا ثبت. محضّر: قيد التطوير مع صفحة عامة. متوقف: CLIC DINO، تجميد مقبول، دون رابط. مجهول: محرك تجاري مستقل غير مثبت، لا يُعلن عاملًا أبدًا.",
    tableTitle: "الجدول المركزي والأذونات",
    tableBody:
      "9 أعمدة: تطبيق، تدقيق، نسخ احتياطي، إصلاح، اختبارات، أمن، تجهيز، إنتاج، تحقيق دخل. 13 إجراءً يتطلب إذنًا مستقلًا: الدمج، الإنتاج، DNS، الحذف، الترحيل، الاستعادة، الأسرار، المدفوعات، النشر، الموردون، المبالغ المستردة، اتصالات العملاء، الخدمات المدفوعة.",
    ctaQuote: "اطلب عرض سعر",
    ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم",
    ctaUniverse: "فهرس التطبيقات",
    honestTitle: "ما يبقى بصدق",
    honestBody:
      "إذن الفوترة والبيع الأول يوقفان تحقيق الدخل: دخل مثبت 0,00 €. التجهيز المستقل يبقى مجهولًا. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "دورة مصنّفة على أدلة مؤرخة، دون تكرار.",
    backHome: "الرئيسية",
    statuses: {
      verified: "VERIFIED",
      tested: "TESTED",
      prepared: "PREPARED",
      blocked: "BLOCKED",
      unknown: "UNKNOWN",
    },
    steps: {
      inventory: "الجرد",
      audit: "التدقيق",
      backup: "النسخ الاحتياطي",
      diagnostic: "التشخيص",
      repair: "الإصلاح",
      development: "التطوير",
      integration: "التكامل",
      tests: "الاختبارات",
      security: "الأمن",
      optimization: "التحسين",
      validation: "التحقق",
      staging: "التجهيز",
      authorization: "الإذن",
      deployment: "النشر",
      monetization: "تحقيق الدخل",
      supervision: "الإشراف المستمر",
    },
  }),
  es: copy({
    metaTitle: "PROMPT MAESTRO, ciclo completo sobre pruebas | DAHKA",
    metaDescription:
      "Ciclo de 16 pasos: 5 verificados, 8 preparados, 2 bloqueados, 1 desconocido. 15 proyectos prioritarios, ingresos probados 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Prompt maestro del 27 de diciembre de 2026",
    title: "PROMPT MAESTRO — construir, probar, asegurar, monetizar, desplegar",
    lead: "Ciclo completo de 16 pasos clasificado sobre pruebas: 5 verificados, 8 preparados, 2 bloqueados (autorización y monetización), 1 desconocido (staging). 15 proyectos prioritarios: 1 verificado, 12 preparados, 1 bloqueado CLIC DINO, 1 desconocido. Registro: 15 aplicaciones, 110 criterios probados de 210, ingresos probados 0,00 €, 0 ventas.",
    summaryTitle: "Estado del ciclo",
    stepsLabel: "pasos",
    projectsLabel: "proyectos",
    readinessLabel: "preparación calculada",
    revenueLabel: "ingresos probados",
    cycleTitle: "El ciclo en 16 pasos",
    cycleBody:
      "Inventario, auditoría, copia, diagnóstico, reparación, desarrollo, integración, pruebas, seguridad, optimización, validación, staging, autorización, despliegue, monetización, supervisión continua. Ninguna casilla verde sin prueba.",
    projectsTitle: "Los 15 proyectos prioritarios",
    projectsBody:
      "Verificado solo si está probado. Preparado: en curso con página pública. Bloqueado: CLIC DINO, congelación asumida, sin enlace. Desconocido: motor comercial distinto no probado, nunca declarado operativo.",
    tableTitle: "Tabla central y autorizaciones",
    tableBody:
      "9 columnas: aplicación, auditoría, copia, reparación, pruebas, seguridad, staging, producción, monetización. 13 acciones exigen autorización distinta: fusión, producción, DNS, supresión, migración, restauración, secretos, pagos, publicación, proveedores, reembolsos, comunicaciones clientes, servicios pagados.",
    ctaQuote: "Pedir presupuesto",
    ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control",
    ctaUniverse: "Índice de aplicaciones",
    honestTitle: "Lo que honestamente queda",
    honestBody:
      "La autorización de facturación y la primera venta bloquean la monetización: 0,00 € de ingresos probados. El staging distinto sigue desconocido. La preparación calculada no es valoración ni promesa.",
    footerNote: "Ciclo clasificado sobre pruebas fechadas, sin duplicados.",
    backHome: "Inicio",
    statuses: {
      verified: "VERIFIED",
      tested: "TESTED",
      prepared: "PREPARED",
      blocked: "BLOCKED",
      unknown: "UNKNOWN",
    },
    steps: {
      inventory: "Inventario",
      audit: "Auditoría",
      backup: "Copia",
      diagnostic: "Diagnóstico",
      repair: "Reparación",
      development: "Desarrollo",
      integration: "Integración",
      tests: "Pruebas",
      security: "Seguridad",
      optimization: "Optimización",
      validation: "Validación",
      staging: "Staging",
      authorization: "Autorización",
      deployment: "Despliegue",
      monetization: "Monetización",
      supervision: "Supervisión continua",
    },
  }),
  pt: copy({
    metaTitle: "PROMPT MESTRE, ciclo completo sobre provas | DAHKA",
    metaDescription:
      "Ciclo de 16 passos: 5 verificados, 8 preparados, 2 bloqueados, 1 desconhecido. 15 projetos prioritários, receita provada 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Prompt mestre de 27 de dezembro de 2026",
    title: "PROMPT MESTRE — construir, testar, assegurar, monetizar, implementar",
    lead: "Ciclo completo de 16 passos classificado sobre provas: 5 verificados, 8 preparados, 2 bloqueados (autorização e monetização), 1 desconhecido (staging). 15 projetos prioritários: 1 verificado, 12 preparados, 1 bloqueado CLIC DINO, 1 desconhecido. Registo: 15 aplicações, 110 critérios provados de 210, receita provada 0,00 €, 0 vendas.",
    summaryTitle: "Estado do ciclo",
    stepsLabel: "passos",
    projectsLabel: "projetos",
    readinessLabel: "preparação calculada",
    revenueLabel: "receita provada",
    cycleTitle: "O ciclo em 16 passos",
    cycleBody:
      "Inventário, auditoria, cópia, diagnóstico, reparação, desenvolvimento, integração, testes, segurança, otimização, validação, staging, autorização, implementação, monetização, supervisão contínua. Nenhuma célula verde sem prova.",
    projectsTitle: "Os 15 projetos prioritários",
    projectsBody:
      "Verificado só se provado. Preparado: em curso com página pública. Bloqueado: CLIC DINO, congelamento assumido, sem ligação. Desconhecido: motor comercial distinto não provado, nunca declarado operacional.",
    tableTitle: "Tabela central e autorizações",
    tableBody:
      "9 colunas: aplicação, auditoria, cópia, reparação, testes, segurança, staging, produção, monetização. 13 ações exigem autorização distinta: fusão, produção, DNS, eliminação, migração, restauro, segredos, pagamentos, publicação, fornecedores, reembolsos, comunicações clientes, serviços pagos.",
    ctaQuote: "Pedir orçamento",
    ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo",
    ctaUniverse: "Índice de aplicações",
    honestTitle: "O que honestamente resta",
    honestBody:
      "A autorização de faturação e a primeira venda bloqueiam a monetização: 0,00 € de receita provada. O staging distinto continua desconhecido. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Ciclo classificado sobre provas datadas, sem duplicados.",
    backHome: "Início",
    statuses: {
      verified: "VERIFIED",
      tested: "TESTED",
      prepared: "PREPARED",
      blocked: "BLOCKED",
      unknown: "UNKNOWN",
    },
    steps: {
      inventory: "Inventário",
      audit: "Auditoria",
      backup: "Cópia",
      diagnostic: "Diagnóstico",
      repair: "Reparação",
      development: "Desenvolvimento",
      integration: "Integração",
      tests: "Testes",
      security: "Segurança",
      optimization: "Otimização",
      validation: "Validação",
      staging: "Staging",
      authorization: "Autorização",
      deployment: "Implementação",
      monetization: "Monetização",
      supervision: "Supervisão contínua",
    },
  }),
});

export function getPromptCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return PROMPT_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return PROMPT_COPY.ar;
  return PROMPT_COPY.fr;
}
