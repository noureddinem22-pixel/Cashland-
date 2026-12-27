// Portail entreprises et développeurs DAHKA.
// Catalogue d'outils par besoin, statut réel, limites écrites.
// Documentation honnête des API réelles du dépôt uniquement : les routes
// publiques sont same-origin (appelées par les pages du site), il n'existe
// pas d'API client externe ni de clé API vendue. L'authentification Bearer
// existante protège uniquement les lectures admin internes (leads, funnel).
// Aucun prix inventé, aucun secret, aucun chiffre non prouvé.

const CATEGORIES = {
  fr: [
    {
      id: "catalogue",
      title: "Catalogue e-commerce",
      tools: [
        { name: "Commerce Guardian", href: "/commerce-guardian", status: "EN PRODUCTION · pilote 149 € · analyse locale du CSV, aucune donnée envoyée" },
        { name: "Checklist des 14 contrôles", href: "/checklist-catalogue", status: "Gratuit · téléchargeable sans inscription" },
        { name: "DREAMING", href: "/dreaming", status: "EN COURS · recherche documentaire avec citations · sur devis" },
      ],
    },
    {
      id: "support",
      title: "Support client multilingue",
      tools: [
        { name: "BOALEM AI", href: "/boalem-ai", status: "EN COURS · détection FR/AR/darija, brouillon gabarit étiqueté, relecture humaine · sur devis" },
        { name: "DZIRIGPT INFINITY", href: "/dzirigpt-infinity", status: "EN COURS · préparation de conversation darija, génération non revendiquée · sur devis" },
        { name: "NEXUS REPAIR AI", href: "/nexus-repair-ai", status: "EN COURS · triage d'appareil par règles, sécurité d'abord · sur devis" },
      ],
    },
    {
      id: "conformite",
      title: "Conformité et preuves",
      tools: [
        { name: "PROOFFLOW", href: "/proofflow", status: "EN COURS · complétude documentaire, produit 49 € au catalogue, 0 vente prouvée" },
        { name: "TVA Claire", href: "/tva", status: "Gratuit · calcul HT/TTC, pas un générateur de factures conforme ni un conseil fiscal" },
        { name: "DAHKA Trust Passport", href: "/trust-passport", status: "Gratuit · préparation transfrontalière auto-déclarée, pas une certification · offres existantes 149 € / 49 €" },
      ],
    },
    {
      id: "tresorerie",
      title: "Trésorerie et rentabilité",
      tools: [
        { name: "DAHKA FIN-LOG", href: "/dahka-fin-log", status: "EN COURS · marge, piste de trésorerie, encaissement EUR · sur devis" },
        { name: "Marge Nette", href: "/marge", status: "Gratuit · économie unitaire, hypothèses affichées, aucune conversion de devise" },
        { name: "ROAS Claire", href: "/roas", status: "Gratuit · ROAS net et seuil de rentabilité, pas un conseil publicitaire" },
      ],
    },
    {
      id: "automatisation",
      title: "Automatisation et projets",
      tools: [
        { name: "AURA AUTOMATION HUB", href: "/aura-automation-hub", status: "EN COURS · simulation dry-run, approbation avant effet externe · sur devis" },
        { name: "PROJECTFLOW", href: "/projectflow", status: "EN COURS · planification par dépendances, incohérences signalées · sur devis" },
        { name: "INNOVATEPRO", href: "/innovatepro", status: "EN COURS · notation d'idées 0–100 · sur devis" },
      ],
    },
    {
      id: "pilotage",
      title: "Pilotage et vente",
      tools: [
        { name: "NEXUS BUSINESS AI", href: "/nexus-business-ai", status: "EN COURS · qualification B2B déterministe, aucun modèle génératif · sur devis" },
        { name: "NEXUS CONTROL TOWER", href: "/nexus-control-tower", status: "EN COURS · registre prouvé des 14 applications, instantané daté · sur devis" },
        { name: "DAHKA ONE UNIVERSE", href: "/dahka-one-universe", status: "Index des 14 applications avec état réel · revenus prouvés 0,00 €" },
      ],
    },
  ],
  en: [
    {
      id: "catalogue",
      title: "E-commerce catalogue",
      tools: [
        { name: "Commerce Guardian", href: "/commerce-guardian", status: "IN PRODUCTION · €149 pilot · local CSV analysis, no data sent" },
        { name: "14-check catalogue checklist", href: "/checklist-catalogue", status: "Free · downloadable without sign-up" },
        { name: "DREAMING", href: "/dreaming", status: "IN PROGRESS · document search with citations · on quote" },
      ],
    },
    {
      id: "support",
      title: "Multilingual customer support",
      tools: [
        { name: "BOALEM AI", href: "/boalem-ai", status: "IN PROGRESS · FR/AR/Darija detection, labelled template draft, human review · on quote" },
        { name: "DZIRIGPT INFINITY", href: "/dzirigpt-infinity", status: "IN PROGRESS · Darija conversation preparation, no generation claimed · on quote" },
        { name: "NEXUS REPAIR AI", href: "/nexus-repair-ai", status: "IN PROGRESS · rule-based device triage, safety first · on quote" },
      ],
    },
    {
      id: "conformite",
      title: "Compliance and evidence",
      tools: [
        { name: "PROOFFLOW", href: "/proofflow", status: "IN PROGRESS · document completeness, €49 catalogue product, 0 proven sale" },
        { name: "TVA Claire", href: "/tva", status: "Free · VAT calculation, not a compliant invoice generator or tax advice" },
        { name: "DAHKA Trust Passport", href: "/trust-passport", status: "Free · self-declared cross-border readiness, not a certification · existing offers €149 / €49" },
      ],
    },
    {
      id: "tresorerie",
      title: "Cash flow and profitability",
      tools: [
        { name: "DAHKA FIN-LOG", href: "/dahka-fin-log", status: "IN PROGRESS · margin, cash runway, EUR collection · on quote" },
        { name: "Marge Nette", href: "/marge", status: "Free · unit economics, stated assumptions, no currency conversion" },
        { name: "ROAS Claire", href: "/roas", status: "Free · net ROAS and break-even, not advertising advice" },
      ],
    },
    {
      id: "automatisation",
      title: "Automation and projects",
      tools: [
        { name: "AURA AUTOMATION HUB", href: "/aura-automation-hub", status: "IN PROGRESS · dry-run simulation, approval before external effect · on quote" },
        { name: "PROJECTFLOW", href: "/projectflow", status: "IN PROGRESS · dependency planning, inconsistencies flagged · on quote" },
        { name: "INNOVATEPRO", href: "/innovatepro", status: "IN PROGRESS · idea scoring 0–100 · on quote" },
      ],
    },
    {
      id: "pilotage",
      title: "Steering and sales",
      tools: [
        { name: "NEXUS BUSINESS AI", href: "/nexus-business-ai", status: "IN PROGRESS · deterministic B2B qualification, no generative model · on quote" },
        { name: "NEXUS CONTROL TOWER", href: "/nexus-control-tower", status: "IN PROGRESS · proven registry of the 14 applications, dated snapshot · on quote" },
        { name: "DAHKA ONE UNIVERSE", href: "/dahka-one-universe", status: "Index of the 14 applications with real status · proven revenue €0.00" },
      ],
    },
  ],
  ar: [
    {
      id: "catalogue",
      title: "كتالوج التجارة الإلكترونية",
      tools: [
        { name: "Commerce Guardian", href: "/commerce-guardian", status: "في الإنتاج · تجربة 149 € · تحليل محلي لملف CSV، لا تُرسل أي بيانات" },
        { name: "قائمة المراقبة ذات 14 فحصًا", href: "/checklist-catalogue", status: "مجاني · قابل للتنزيل دون تسجيل" },
        { name: "DREAMING", href: "/dreaming", status: "قيد التطوير · بحث وثائقي مع استشهادات · بعرض سعر" },
      ],
    },
    {
      id: "support",
      title: "دعم العملاء متعدد اللغات",
      tools: [
        { name: "BOALEM AI", href: "/boalem-ai", status: "قيد التطوير · كشف الفرنسية والعربية والدارجة، مسودة قالب موسومة، مراجعة بشرية · بعرض سعر" },
        { name: "DZIRIGPT INFINITY", href: "/dzirigpt-infinity", status: "قيد التطوير · تحضير محادثة بالدارجة، دون ادعاء توليد · بعرض سعر" },
        { name: "NEXUS REPAIR AI", href: "/nexus-repair-ai", status: "قيد التطوير · فرز أجهزة بالقواعد، السلامة أولًا · بعرض سعر" },
      ],
    },
    {
      id: "conformite",
      title: "الامتثال والأدلة",
      tools: [
        { name: "PROOFFLOW", href: "/proofflow", status: "قيد التطوير · اكتمال الوثائق، منتج 49 € في الكتالوج، 0 عملية بيع مثبتة" },
        { name: "TVA Claire", href: "/tva", status: "مجاني · حساب الضريبة، ليس مولّد فواتير مطابقًا ولا استشارة ضريبية" },
        { name: "DAHKA Trust Passport", href: "/trust-passport", status: "مجاني · جاهزية عبر الحدود مُعلنة ذاتيًا، ليست شهادة · عروض موجودة 149 € / 49 €" },
      ],
    },
    {
      id: "tresorerie",
      title: "الخزينة والربحية",
      tools: [
        { name: "DAHKA FIN-LOG", href: "/dahka-fin-log", status: "قيد التطوير · الهامش ومسار الخزينة والتحصيل باليورو · بعرض سعر" },
        { name: "Marge Nette", href: "/marge", status: "مجاني · اقتصاد الوحدة، فرضيات معروضة، دون تحويل عملات" },
        { name: "ROAS Claire", href: "/roas", status: "مجاني · العائد الصافي وعتبة الربحية، ليس استشارة إعلانية" },
      ],
    },
    {
      id: "automatisation",
      title: "الأتمتة والمشاريع",
      tools: [
        { name: "AURA AUTOMATION HUB", href: "/aura-automation-hub", status: "قيد التطوير · محاكاة دون تنفيذ، موافقة قبل أي أثر خارجي · بعرض سعر" },
        { name: "PROJECTFLOW", href: "/projectflow", status: "قيد التطوير · تخطيط بالتبعيات، تنبيه إلى التناقضات · بعرض سعر" },
        { name: "INNOVATEPRO", href: "/innovatepro", status: "قيد التطوير · تقييم الأفكار 0–100 · بعرض سعر" },
      ],
    },
    {
      id: "pilotage",
      title: "القيادة والمبيعات",
      tools: [
        { name: "NEXUS BUSINESS AI", href: "/nexus-business-ai", status: "قيد التطوير · تأهيل B2B حتمي، دون نموذج توليدي · بعرض سعر" },
        { name: "NEXUS CONTROL TOWER", href: "/nexus-control-tower", status: "قيد التطوير · سجل مثبت للتطبيقات الأربعة عشر، لقطة مؤرخة · بعرض سعر" },
        { name: "DAHKA ONE UNIVERSE", href: "/dahka-one-universe", status: "فهرس التطبيقات الأربعة عشر بحالتها الحقيقية · الدخل المثبت 0,00 €" },
      ],
    },
  ],
};

// API réelles du dépôt uniquement. Sept routes sont same-origin ; /api/health et
// /api/control-tower sont des lectures publiques sans secret (filtrage
// externe de la plateforme observé le 27/12/2026, écart documenté) : elles servent les pages de ce site, pas des clients
// externes. Aucune clé API n'est vendue ni exposée.
export const ENTERPRISE_APIS = Object.freeze([
  { path: "/api/health", methods: "GET", auth: "public", limit: "aucune", purpose: "État du service et commit déployé" },
  { path: "/api/catalog", methods: "GET", auth: "same-origin", limit: "flux plafonné", purpose: "Catalogue Clic Dino, fermé par défaut sans flux configuré" },
  { path: "/api/margin", methods: "GET · POST", auth: "same-origin", limit: "16 Ko", purpose: "Calcul de marge nette déterministe" },
  { path: "/api/tva", methods: "GET · POST", auth: "same-origin", limit: "64 Ko", purpose: "Calcul TVA HT/TTC et facture multi-lignes" },
  { path: "/api/roas", methods: "GET · POST", auth: "same-origin", limit: "64 Ko", purpose: "ROAS net, seuil de rentabilité, profit" },
  { path: "/api/nexus-business-ai", methods: "GET · POST", auth: "same-origin", limit: "64 Ko", purpose: "Qualification B2B déterministe, score sur 100" },
  { path: "/api/nexus-repair-ai", methods: "GET · POST", auth: "same-origin", limit: "64 Ko", purpose: "Triage d'appareil par règles, sécurité d'abord" },
  { path: "/api/apps", methods: "GET · POST", auth: "same-origin", limit: "64 Ko", purpose: "Registre et exécution déterministe des applications DAHKA ONE" },
  { path: "/api/control-tower", methods: "GET", auth: "public", limit: "aucune", purpose: "Instantané daté du registre NEXUS : 14 applications, compteurs prouvés recalculés" },
]);

const UI = {
  fr: {
    eyebrow: "DAHKA pour les entreprises",
    title: "Outils et solutions techniques pour les entreprises",
    lead: "Le catalogue DAHKA par besoin d'entreprise, avec le statut réel de chaque outil et ses limites écrites. Revenus prouvés à ce jour : 0,00 €. Aucun indicateur inventé, aucun paiement déclenché depuis cette page.",
    quoteCta: "Demander un devis (sans engagement)",
    apiTitle: "API réelles du dépôt, documentées honnêtement",
    apiLead: "Ces routes existent dans le code et servent les pages de ce site. Sept sont « same-origin » (même origine) : un appel depuis un autre site est rejeté. Deux lectures sans secret sont publiques dans le code (/api/health et /api/control-tower), avec un filtrage externe de la plateforme observé le 27/12/2026. Il n'existe pas aujourd'hui d'API client externe, ni de clé API vendue, ni de SSO. L'authentification Bearer existante protège uniquement les lectures admin internes (leads et compteurs funnel) et n'est jamais exposée. Pour une intégration dans vos systèmes, demandez un devis : le périmètre sera défini et prouvé avec vous.",
    apiExampleTitle: "Exemple sans secret (même origine uniquement)",
    apiExample: "fetch(\"/api/margin\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ input: { /* champs du calculateur */ } }) })",
    limitsTitle: "Limites honnêtes",
    limits: "Outils déterministes : aucun modèle génératif n'est revendiqué pour BOALEM, DziriGPT ou Business AI. AURA simule sans exécuter en public. Les calculateurs ne sont ni un conseil fiscal, ni comptable, ni publicitaire. Aucun client, aucun délai et aucun résultat ne sont annoncés : chaque intégration commence par un devis et une preuve.",
    metaTitle: "Outils entreprises et API | DAHKA",
    metaDescription: "Catalogue DAHKA par besoin d'entreprise : catalogue, support FR/AR/darija, conformité, trésorerie, automatisation, pilotage. Statut réel, limites écrites, API same-origin documentées, intégration sur devis.",
  },
  en: {
    eyebrow: "DAHKA for business",
    title: "Technical tools and solutions for business",
    lead: "The DAHKA catalogue by business need, with each tool's real status and written limits. Proven revenue so far: €0.00. No invented metric, no payment triggered from this page.",
    quoteCta: "Request a quote (no commitment)",
    apiTitle: "Real repository APIs, honestly documented",
    apiLead: "These routes exist in the code and serve this site's pages. Seven are same-origin (same web origin): a call from another site is rejected. Two secret-free reads are public in code (/api/health and /api/control-tower), with platform external filtering observed on 2026-12-27. There is currently no external customer API, no API key for sale and no SSO. The existing Bearer authentication only protects internal admin reads (leads and funnel counters) and is never exposed. For an integration into your systems, request a quote: scope will be defined and proven with you.",
    apiExampleTitle: "Secret-free example (same origin only)",
    apiExample: "fetch(\"/api/margin\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ input: { /* calculator fields */ } }) })",
    limitsTitle: "Honest limits",
    limits: "Deterministic tools: no generative model is claimed for BOALEM, DziriGPT or Business AI. AURA simulates without executing publicly. Calculators are neither tax, accounting nor advertising advice. No customer, turnaround or outcome is claimed: every integration starts with a quote and proof.",
    metaTitle: "Business tools and APIs | DAHKA",
    metaDescription: "DAHKA catalogue by business need: catalogue, FR/AR/Darija support, compliance, cash flow, automation, steering. Real status, written limits, documented same-origin APIs, integration on quote.",
  },
  ar: {
    eyebrow: "DAHKA للشركات",
    title: "أدوات وحلول تقنية للشركات",
    lead: "كتالوج DAHKA حسب حاجة الشركة، مع الحالة الحقيقية لكل أداة وحدودها المكتوبة. الدخل المثبت حتى الآن: 0,00 €. لا مؤشر مخترع ولا دفع من هذه الصفحة.",
    quoteCta: "اطلب عرض سعر (دون التزام)",
    apiTitle: "واجهات برمجة حقيقية في المستودع، موثقة بصدق",
    apiLead: "هذه المسارات موجودة في الكود وتخدم صفحات هذا الموقع. هي من نفس الأصل: يُرفض أي نداء من موقع آخر. لا توجد حاليًا واجهة برمجة خارجية للعملاء ولا مفتاح برمجة للبيع ولا دخول موحد. مصادقة Bearer الحالية تحمي فقط قراءات الإدارة الداخلية (العملاء المحتملون وعدّادات القمع) ولا تُعرض أبدًا. لدمج في أنظمتكم، اطلبوا عرض سعر: سيُحدد النطاق ويُثبت معكم.",
    apiExampleTitle: "مثال دون سر (نفس الأصل فقط)",
    apiExample: "fetch(\"/api/margin\", { method: \"POST\", headers: { \"Content-Type\": \"application/json\" }, body: JSON.stringify({ input: { /* calculator fields */ } }) })",
    limitsTitle: "حدود صادقة",
    limits: "أدوات حتمية: لا يُدّعى نموذج توليدي لـ BOALEM أو DziriGPT أو Business AI. يحاكي AURA دون تنفيذ علني. الحاسبات ليست استشارة ضريبية ولا محاسبية ولا إعلانية. لا عميل ولا أجل ولا نتيجة مُدّعاة: كل دمج يبدأ بعرض سعر ودليل.",
    metaTitle: "أدوات الشركات وواجهات البرمجة | DAHKA",
    metaDescription: "كتالوج DAHKA حسب حاجة الشركة: الكتالوج والدعم بالفرنسية والعربية والدارجة والامتثال والخزينة والأتمتة والقيادة. حالة حقيقية وحدود مكتوبة وواجهات موثقة من نفس الأصل ودمج بعرض سعر.",
  },
};

function localeKey(locale) {
  return locale === "en" ? "en" : locale === "ar" || locale === "dz" ? "ar" : "fr";
}

export function getEnterpriseTools(locale = "fr") {
  const key = localeKey(locale);
  return { ui: UI[key], categories: CATEGORIES[key], apis: ENTERPRISE_APIS };
}
