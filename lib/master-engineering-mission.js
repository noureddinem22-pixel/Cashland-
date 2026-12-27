// MASTER ENGINEERING MISSION v1.0 (27/12/2026) — inventaire de
// travail fourni par Noureddine, vérifié sur preuves : un nom
// n'est CONFIRMÉ que s'il est prouvé (registre, production,
// dépôt), PRÉPARÉ s'il existe en cours/prototype/page, À VÉRIFIER
// sans preuve distincte, BLOQUÉ pour CLIC DINO (gel assumé).
// Règle absolue : terminer l'existant avant de créer des doublons.
// Revenus prouvés : 0,00 €, 0 vente. Commerce Guardian, produit
// principal en production, est absent de cet inventaire : signalé,
// jamais inventé dans la liste.

import { PROVEN_REVENUE_CENTS } from "./flux-financier.js";

export const MISSION_PATH = "/master-engineering-mission";
export const MISSION_ES_PATH = "/es/mision-ingenieria-maestra";
export const MISSION_PT_PATH = "/pt/missao-engenharia-mestre";

const item = (id, name, status, href = null) =>
  Object.freeze({ id, name, status, href });

// 47 noms tels que fournis, 6 groupes A à F.
export const MISSION_GROUPS = Object.freeze([
  Object.freeze({
    id: "ecosystem",
    items: Object.freeze([
      item("one-universe", "DAHKA ONE UNIVERSE", "confirmed", "/dahka-one-universe"),
      item("dahka-os", "DAHKA OS", "prepared", "/dahka-os"),
      item("pilot-pro", "DAHKA Pilot Pro", "to_verify"),
      item("central-portal", "DAHKA Central Portal", "to_verify"),
      item("engineering-portal", "DAHKA Engineering Portal", "to_verify"),
      item("web3", "DAHKA Web3", "to_verify"),
      item("fin-log", "DAHKA FIN-LOG", "prepared", "/dahka-fin-log"),
      item("finance-ai", "DAHKA Finance AI", "to_verify"),
      item("ai-commerce-copilot", "DAHKA AI Commerce Copilot", "to_verify"),
      item("landing", "DAHKA Landing", "prepared", "/"),
    ]),
  }),
  Object.freeze({
    id: "nexus",
    items: Object.freeze([
      item("control-tower", "NEXUS Control Tower", "prepared", "/nexus-control-tower"),
      item("business-ai", "NEXUS Business AI", "prepared", "/nexus-business-ai"),
      item("repair-ai", "NEXUS Repair AI", "prepared", "/nexus-repair-ai"),
      item("suite", "NEXUS Suite", "to_verify"),
      item("a-z", "NEXUS A à Z", "to_verify"),
      item("monitor", "NEXUS Monitor", "prepared", "/nexus-control-tower"),
      item("guardian", "NEXUS Guardian", "to_verify"),
      item("ai-agents", "NEXUS AI Agents", "prepared", "/centre-unifie"),
      item("portals", "NEXUS Portals", "prepared", "/entreprises"),
    ]),
  }),
  Object.freeze({
    id: "ai",
    items: Object.freeze([
      item("boalem", "BOALEM AI", "prepared", "/boalem-ai"),
      item("dzirigpt", "DziriGPT Infinity", "prepared", "/dzirigpt-infinity"),
      item("cashland", "Cashland", "confirmed", "/dahka-one-universe"),
      item("geniusfix", "GeniusFix", "to_verify"),
      item("arbitrage-sentinel", "Arbitrage-AI Sentinel", "prepared"),
      item("botmaker", "BotMaker SaaS", "prepared"),
      item("dahka-ai", "DAHKA AI", "confirmed", "/dahka-ai"),
    ]),
  }),
  Object.freeze({
    id: "finance-commerce",
    items: Object.freeze([
      item("aura-capital", "AURA CAPITAL", "prepared", "/aura-capital"),
      item("aura-automation", "AURA Automation Hub", "prepared", "/aura-automation-hub"),
      item("clic-dino", "CLIC DINO", "blocked"),
      item("dahka-shop", "DAHKA Shop", "to_verify"),
      item("mira", "Mira Boutique", "to_verify"),
      item("dreaming", "DREAMING", "prepared", "/dreaming"),
    ]),
  }),
  Object.freeze({
    id: "saas",
    items: Object.freeze([
      item("projectflow", "PROJECTFLOW", "prepared", "/projectflow"),
      item("proofflow", "PROOFFLOW", "prepared", "/proofflow"),
      item("innovatepro", "INNOVATEPRO", "prepared", "/innovatepro"),
      item("digitalvault", "DigitalVault", "to_verify"),
      item("chifalink", "Chifalink", "to_verify"),
      item("dwa-finder", "Dwa Finder", "to_verify"),
      item("quantum-mesh", "Quantum Mesh", "to_verify"),
      item("omega-os", "Omega OS", "to_verify"),
      item("expansion-omega", "Expansion Omega", "to_verify"),
      item("reviewpulse", "ReviewPulse", "prepared", "/tarifs-commerce-guardian"),
    ]),
  }),
  Object.freeze({
    id: "other",
    items: Object.freeze([
      item("filmos", "FILMOS", "to_verify"),
      item("dz-qraya", "DZ Qraya", "to_verify"),
      item("outils-gta6", "Outils GTA 6", "confirmed"),
      item("dahka-engineering", "Dahka Engineering", "prepared"),
      item("dahka-central", "Dahka Central", "to_verify"),
    ]),
  }),
]);

export const MISSION_ITEMS = Object.freeze(
  MISSION_GROUPS.flatMap((group) =>
    group.items.map((entry) => ({ ...entry, group: group.id })),
  ),
);

// Ordre de priorité de la mission, tel que fourni (19 entrées).
export const MISSION_PRIORITIES = Object.freeze([
  Object.freeze({
    id: "p0",
    entries: Object.freeze([
      "control-tower",
      "repair-ai",
      "security-infrastructure",
      "global-inventory-backup",
    ]),
  }),
  Object.freeze({
    id: "p1",
    entries: Object.freeze([
      "clic-dino",
      "cashland",
      "boalem",
      "aura-capital",
      "finance-ai",
    ]),
  }),
  Object.freeze({
    id: "p2",
    entries: Object.freeze([
      "dzirigpt",
      "dreaming",
      "projectflow",
      "proofflow",
      "innovatepro",
    ]),
  }),
  Object.freeze({
    id: "p3",
    entries: Object.freeze([
      "geniusfix",
      "botmaker",
      "reviewpulse",
      "digitalvault",
      "other-projects",
    ]),
  }),
]);

// Protocole d'ingénierie obligatoire : 7 phases.
export const MISSION_PHASES = Object.freeze([
  "inventory",
  "audit",
  "backup",
  "repair",
  "development",
  "validation",
  "delivery",
]);

// Architecture générale : 6 branches.
export const MISSION_BRANCHES = Object.freeze([
  "control-tower",
  "dahka-os",
  "dahka-ai",
  "dahka-business",
  "dahka-saas",
  "infrastructure",
]);

export function summarizeMission() {
  const byStatus = { confirmed: 0, prepared: 0, to_verify: 0, blocked: 0 };
  for (const entry of MISSION_ITEMS) byStatus[entry.status] += 1;
  const total = MISSION_ITEMS.length;
  return {
    groups: MISSION_GROUPS.length,
    total,
    byStatus,
    linked: MISSION_ITEMS.filter((entry) => entry.href).length,
    priorities: MISSION_PRIORITIES.reduce((sum, p) => sum + p.entries.length, 0),
    phases: MISSION_PHASES.length,
    branches: MISSION_BRANCHES.length,
    // Préparation calculée : confirmé 1, préparé 0,5, le reste 0.
    readinessPct:
      Math.round(((byStatus.confirmed + byStatus.prepared * 0.5) / total) * 1000) / 10,
    provenRevenueCents: PROVEN_REVENUE_CENTS,
    provenSales: 0,
    registryApps: 15,
    checklistProven: 110,
    checklistTotal: 210,
    commerceGuardianInInventory: false,
  };
}

// Prochaine action : première priorité P0 non confirmée, sur preuves.
export function nextMissionAction(signals = {}) {
  for (const priority of MISSION_PRIORITIES) {
    for (const entry of priority.entries) {
      if (!signals[entry]) return { priority: priority.id, entry };
    }
  }
  return { priority: null, entry: null };
}

export const MISSION_COPY = Object.freeze({
  fr: {
    metaTitle: "MASTER ENGINEERING MISSION, inventaire sur preuves | DAHKA",
    metaDescription:
      "47 noms en 6 groupes vérifiés sur preuves : 4 confirmés, 21 préparés, 21 à vérifier, 1 bloqué. Priorités P0 à P3, revenus prouvés 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Mission v1.0 du 27 décembre 2026",
    title: "MASTER ENGINEERING MISSION — terminer l'existant d'abord",
    lead: "Inventaire de travail de 47 noms en 6 groupes, classé sur preuves : 4 confirmés, 21 préparés, 21 à vérifier, 1 bloqué (CLIC DINO, gel assumé). Registre : 15 applications, 110 critères prouvés sur 210, revenus prouvés 0,00 €, 0 vente. Commerce Guardian, produit principal en production, est absent de cet inventaire.",
    summaryTitle: "État de l'inventaire",
    itemsLabel: "noms",
    groupsLabel: "groupes",
    phasesLabel: "phases",
    readinessLabel: "préparation calculée",
    revenueLabel: "revenus prouvés",
    groupsTitle: "Les 47 noms, groupe par groupe",
    groupsBody:
      "Confirmé seulement si prouvé au registre, en production ou dans un dépôt. Préparé : en cours, prototype ou page. À vérifier : aucun lien, jamais déclaré existant. Aucun doublon créé.",
    prioritiesTitle: "Ordre de priorité P0 à P3",
    prioritiesBody:
      "P0 tour de contrôle, Repair AI, sécurité, inventaire et sauvegarde. P1 CLIC DINO, Cashland, BOALEM, AURA CAPITAL, Finance AI. P2 DziriGPT, DREAMING, PROJECTFLOW, PROOFFLOW, INNOVATEPRO. P3 GeniusFix, BotMaker, ReviewPulse, DigitalVault, autres projets.",
    protocolTitle: "Protocole en 7 phases",
    protocolBody:
      "Inventaire, audit, sauvegarde, réparation, développement, validation, livraison. Aucune modification de production sans autorisation, aucun secret dans GitHub, aucune réussite déclarée sans preuve.",
    ctaQuote: "Demander un devis",
    ctaTest: "Tester Commerce Guardian",
    ctaTower: "Tour de contrôle",
    ctaUniverse: "Index des applications",
    honestTitle: "Ce qui reste honnêtement",
    honestBody:
      "21 noms restent à vérifier et aucun projet n'est terminé au sens strict : 110 critères prouvés sur 210, 0,00 € de revenus prouvés. La préparation calculée n'est ni une valorisation ni une promesse.",
    footerNote: "Inventaire classé sur preuves datées, sans doublon.",
    backHome: "Accueil",
    statuses: {
      confirmed: "CONFIRMÉ",
      prepared: "PRÉPARÉ",
      to_verify: "À VÉRIFIER",
      blocked: "BLOQUÉ",
    },
    groups: {
      ecosystem: "A. Écosystème principal",
      nexus: "B. NEXUS",
      ai: "C. Intelligence artificielle",
      "finance-commerce": "D. Finance et commerce",
      saas: "E. SaaS et applications",
      other: "F. Autres projets",
    },
  },
  en: {
    metaTitle: "MASTER ENGINEERING MISSION, evidence inventory | DAHKA",
    metaDescription:
      "47 names in 6 groups checked on evidence: 4 confirmed, 21 prepared, 21 to verify, 1 blocked. Priorities P0 to P3, proven revenue €0.00.",
    eyebrow: "DAHKA ONE UNIVERSE · Mission v1.0, 27 December 2026",
    title: "MASTER ENGINEERING MISSION — finish existing work first",
    lead: "Working inventory of 47 names in 6 groups, classified on evidence: 4 confirmed, 21 prepared, 21 to verify, 1 blocked (CLIC DINO, accepted freeze). Registry: 15 applications, 110 proven criteria out of 210, proven revenue €0.00, 0 sales. Commerce Guardian, the main product in production, is missing from this inventory.",
    summaryTitle: "Inventory state",
    itemsLabel: "names",
    groupsLabel: "groups",
    phasesLabel: "phases",
    readinessLabel: "computed readiness",
    revenueLabel: "proven revenue",
    groupsTitle: "The 47 names, group by group",
    groupsBody:
      "Confirmed only when proven in the registry, in production or in a repository. Prepared: in progress, prototype or page. To verify: no link, never declared existing. No duplication created.",
    prioritiesTitle: "Priority order P0 to P3",
    prioritiesBody:
      "P0 control tower, Repair AI, security, inventory and backup. P1 CLIC DINO, Cashland, BOALEM, AURA CAPITAL, Finance AI. P2 DziriGPT, DREAMING, PROJECTFLOW, PROOFFLOW, INNOVATEPRO. P3 GeniusFix, BotMaker, ReviewPulse, DigitalVault, other projects.",
    protocolTitle: "7-phase protocol",
    protocolBody:
      "Inventory, audit, backup, repair, development, validation, delivery. No production change without authorization, no secret in GitHub, no success declared without evidence.",
    ctaQuote: "Request a quote",
    ctaTest: "Test Commerce Guardian",
    ctaTower: "Control tower",
    ctaUniverse: "Application index",
    honestTitle: "What honestly remains",
    honestBody:
      "21 names still need verification and no project is finished in the strict sense: 110 proven criteria out of 210, €0.00 proven revenue. Computed readiness is neither a valuation nor a promise.",
    footerNote: "Inventory classified on dated evidence, without duplication.",
    backHome: "Home",
    statuses: {
      confirmed: "CONFIRMED",
      prepared: "PREPARED",
      to_verify: "TO VERIFY",
      blocked: "BLOCKED",
    },
    groups: {
      ecosystem: "A. Main ecosystem",
      nexus: "B. NEXUS",
      ai: "C. Artificial intelligence",
      "finance-commerce": "D. Finance and commerce",
      saas: "E. SaaS and applications",
      other: "F. Other projects",
    },
  },
  ar: {
    metaTitle: "مهمة الهندسة الرئيسية، جرد على الأدلة | DAHKA",
    metaDescription:
      "47 اسمًا في 6 مجموعات مُتحقق منها على الأدلة: 4 مؤكدة، 21 محضّرة، 21 للتحقق، 1 متوقفة. أولويات P0 إلى P3، دخل مثبت 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · المهمة v1.0 في 27 ديسمبر 2026",
    title: "مهمة الهندسة الرئيسية — إنهاء الموجود أولًا",
    lead: "جرد عمل من 47 اسمًا في 6 مجموعات، مصنّف على الأدلة: 4 مؤكدة، 21 محضّرة، 21 للتحقق، 1 متوقفة (CLIC DINO، تجميد مقبول). السجل: 15 تطبيقًا، 110 معايير مثبتة من 210، دخل مثبت 0,00 €، 0 مبيعات. Commerce Guardian، المنتج الرئيسي في الإنتاج، غائب عن هذا الجرد.",
    summaryTitle: "حالة الجرد",
    itemsLabel: "أسماء",
    groupsLabel: "مجموعات",
    phasesLabel: "مراحل",
    readinessLabel: "جاهزية محسوبة",
    revenueLabel: "دخل مثبت",
    groupsTitle: "الأسماء السبعة والأربعون، مجموعة بمجموعة",
    groupsBody:
      "مؤكد فقط إذا ثبت في السجل أو الإنتاج أو مستودع. محضّر: قيد التطوير أو نموذج أولي أو صفحة. للتحقق: دون رابط، لا يُعلن موجودًا أبدًا. دون إنشاء تكرار.",
    prioritiesTitle: "ترتيب الأولوية P0 إلى P3",
    prioritiesBody:
      "P0 برج التحكم، Repair AI، الأمن، الجرد والنسخ الاحتياطي. P1 CLIC DINO، Cashland، BOALEM، AURA CAPITAL، Finance AI. P2 DziriGPT، DREAMING، PROJECTFLOW، PROOFFLOW، INNOVATEPRO. P3 GeniusFix، BotMaker، ReviewPulse، DigitalVault، مشاريع أخرى.",
    protocolTitle: "بروتوكول من 7 مراحل",
    protocolBody:
      "جرد، تدقيق، نسخ احتياطي، إصلاح، تطوير، تحقق، تسليم. لا تعديل إنتاج دون إذن، لا سر في GitHub، لا نجاح معلن دون دليل.",
    ctaQuote: "اطلب عرض سعر",
    ctaTest: "اختبر Commerce Guardian",
    ctaTower: "برج التحكم",
    ctaUniverse: "فهرس التطبيقات",
    honestTitle: "ما يبقى بصدق",
    honestBody:
      "21 اسمًا ما زالت تحتاج تحققًا ولا مشروع منتهيًا بالمعنى الدقيق: 110 معايير مثبتة من 210، دخل مثبت 0,00 €. الجاهزية المحسوبة ليست تقييمًا ولا وعدًا.",
    footerNote: "جرد مصنّف على أدلة مؤرخة، دون تكرار.",
    backHome: "الرئيسية",
    statuses: {
      confirmed: "مؤكد",
      prepared: "محضّر",
      to_verify: "للتحقق",
      blocked: "متوقف",
    },
    groups: {
      ecosystem: "A. النظام الرئيسي",
      nexus: "B. NEXUS",
      ai: "C. الذكاء الاصطناعي",
      "finance-commerce": "D. المالية والتجارة",
      saas: "E. SaaS والتطبيقات",
      other: "F. مشاريع أخرى",
    },
  },
  es: {
    metaTitle: "MASTER ENGINEERING MISSION, inventario sobre pruebas | DAHKA",
    metaDescription:
      "47 nombres en 6 grupos verificados sobre pruebas: 4 confirmados, 21 preparados, 21 por verificar, 1 bloqueado. Prioridades P0 a P3, ingresos probados 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Misión v1.0 del 27 de diciembre de 2026",
    title: "MASTER ENGINEERING MISSION — terminar lo existente primero",
    lead: "Inventario de trabajo de 47 nombres en 6 grupos, clasificado sobre pruebas: 4 confirmados, 21 preparados, 21 por verificar, 1 bloqueado (CLIC DINO, congelación asumida). Registro: 15 aplicaciones, 110 criterios probados de 210, ingresos probados 0,00 €, 0 ventas. Commerce Guardian, producto principal en producción, falta en este inventario.",
    summaryTitle: "Estado del inventario",
    itemsLabel: "nombres",
    groupsLabel: "grupos",
    phasesLabel: "fases",
    readinessLabel: "preparación calculada",
    revenueLabel: "ingresos probados",
    groupsTitle: "Los 47 nombres, grupo por grupo",
    groupsBody:
      "Confirmado solo si está probado en el registro, en producción o en un repositorio. Preparado: en curso, prototipo o página. Por verificar: sin enlace, nunca declarado existente. Sin duplicados creados.",
    prioritiesTitle: "Orden de prioridad P0 a P3",
    prioritiesBody:
      "P0 torre de control, Repair AI, seguridad, inventario y copia. P1 CLIC DINO, Cashland, BOALEM, AURA CAPITAL, Finance AI. P2 DziriGPT, DREAMING, PROJECTFLOW, PROOFFLOW, INNOVATEPRO. P3 GeniusFix, BotMaker, ReviewPulse, DigitalVault, otros proyectos.",
    protocolTitle: "Protocolo en 7 fases",
    protocolBody:
      "Inventario, auditoría, copia, reparación, desarrollo, validación, entrega. Ningún cambio de producción sin autorización, ningún secreto en GitHub, ningún éxito declarado sin prueba.",
    ctaQuote: "Pedir presupuesto",
    ctaTest: "Probar Commerce Guardian",
    ctaTower: "Torre de control",
    ctaUniverse: "Índice de aplicaciones",
    honestTitle: "Lo que honestamente queda",
    honestBody:
      "21 nombres quedan por verificar y ningún proyecto está terminado en sentido estricto: 110 criterios probados de 210, 0,00 € de ingresos probados. La preparación calculada no es valoración ni promesa.",
    footerNote: "Inventario clasificado sobre pruebas fechadas, sin duplicados.",
    backHome: "Inicio",
    statuses: {
      confirmed: "CONFIRMADO",
      prepared: "PREPARADO",
      to_verify: "POR VERIFICAR",
      blocked: "BLOQUEADO",
    },
    groups: {
      ecosystem: "A. Ecosistema principal",
      nexus: "B. NEXUS",
      ai: "C. Inteligencia artificial",
      "finance-commerce": "D. Finanzas y comercio",
      saas: "E. SaaS y aplicaciones",
      other: "F. Otros proyectos",
    },
  },
  pt: {
    metaTitle: "MASTER ENGINEERING MISSION, inventário sobre provas | DAHKA",
    metaDescription:
      "47 nomes em 6 grupos verificados sobre provas: 4 confirmados, 21 preparados, 21 por verificar, 1 bloqueado. Prioridades P0 a P3, receita provada 0,00 €.",
    eyebrow: "DAHKA ONE UNIVERSE · Missão v1.0 de 27 de dezembro de 2026",
    title: "MASTER ENGINEERING MISSION — terminar o existente primeiro",
    lead: "Inventário de trabalho de 47 nomes em 6 grupos, classificado sobre provas: 4 confirmados, 21 preparados, 21 por verificar, 1 bloqueado (CLIC DINO, congelamento assumido). Registo: 15 aplicações, 110 critérios provados de 210, receita provada 0,00 €, 0 vendas. Commerce Guardian, produto principal em produção, falta neste inventário.",
    summaryTitle: "Estado do inventário",
    itemsLabel: "nomes",
    groupsLabel: "grupos",
    phasesLabel: "fases",
    readinessLabel: "preparação calculada",
    revenueLabel: "receita provada",
    groupsTitle: "Os 47 nomes, grupo por grupo",
    groupsBody:
      "Confirmado só se provado no registo, em produção ou num repositório. Preparado: em curso, protótipo ou página. Por verificar: sem ligação, nunca declarado existente. Sem duplicados criados.",
    prioritiesTitle: "Ordem de prioridade P0 a P3",
    prioritiesBody:
      "P0 torre de controlo, Repair AI, segurança, inventário e cópia. P1 CLIC DINO, Cashland, BOALEM, AURA CAPITAL, Finance AI. P2 DziriGPT, DREAMING, PROJECTFLOW, PROOFFLOW, INNOVATEPRO. P3 GeniusFix, BotMaker, ReviewPulse, DigitalVault, outros projetos.",
    protocolTitle: "Protocolo em 7 fases",
    protocolBody:
      "Inventário, auditoria, cópia, reparação, desenvolvimento, validação, entrega. Nenhuma alteração de produção sem autorização, nenhum segredo no GitHub, nenhum sucesso declarado sem prova.",
    ctaQuote: "Pedir orçamento",
    ctaTest: "Testar Commerce Guardian",
    ctaTower: "Torre de controlo",
    ctaUniverse: "Índice de aplicações",
    honestTitle: "O que honestamente resta",
    honestBody:
      "21 nomes ficam por verificar e nenhum projeto está terminado em sentido estrito: 110 critérios provados de 210, 0,00 € de receita provada. A preparação calculada não é avaliação nem promessa.",
    footerNote: "Inventário classificado sobre provas datadas, sem duplicados.",
    backHome: "Início",
    statuses: {
      confirmed: "CONFIRMADO",
      prepared: "PREPARADO",
      to_verify: "POR VERIFICAR",
      blocked: "BLOQUEADO",
    },
    groups: {
      ecosystem: "A. Ecossistema principal",
      nexus: "B. NEXUS",
      ai: "C. Inteligência artificial",
      "finance-commerce": "D. Finanças e comércio",
      saas: "E. SaaS e aplicações",
      other: "F. Outros projetos",
    },
  },
});

export function getMissionCopy(locale) {
  if (locale === "en" || locale === "es" || locale === "pt") {
    return MISSION_COPY[locale];
  }
  if (locale === "ar" || locale === "dz") return MISSION_COPY.ar;
  return MISSION_COPY.fr;
}
