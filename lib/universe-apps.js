// DAHKA ONE UNIVERSE : pages publiques honnêtes des applications restantes.
// Source unique FR/EN/AR. Aucun prix inventé : « sur devis » tant qu'aucun
// prix n'existe dans le code ou Stripe. Aucune génération IA présentée
// comme réelle : les exemples sont calculés par les moteurs déterministes
// du dépôt, sur données fictives étiquetées.

import { buildReplyDraft } from "./apps/boalem.js";
import { prepareConversation } from "./apps/dzirigpt.js";
import { simulateAutomation } from "./apps/aura.js";
import { computeLedger } from "./apps/fin-log.js";
import { rankIdeas } from "./apps/innovatepro.js";
import { planProject } from "./apps/projectflow.js";
import { search } from "./apps/dreaming.js";
import { controlTower } from "./apps/dahka-os.js";
import { getCashApps } from "./cash-apps.js";

export const UNIVERSE_APP_IDS = Object.freeze([
  "boalem-ai",
  "dzirigpt-infinity",
  "aura-automation-hub",
  "dahka-fin-log",
  "innovatepro",
  "projectflow",
  "dreaming",
  "nexus-control-tower",
]);

const HREFS = {
  "boalem-ai": "/boalem-ai",
  "dzirigpt-infinity": "/dzirigpt-infinity",
  "aura-automation-hub": "/aura-automation-hub",
  "dahka-fin-log": "/dahka-fin-log",
  innovatepro: "/innovatepro",
  projectflow: "/projectflow",
  dreaming: "/dreaming",
  "nexus-control-tower": "/nexus-control-tower",
};

// Espace applicatif gratuit existant (/apps/<slug>), quand il existe.
const WORKSPACES = {
  "boalem-ai": "/apps/boalem-ai",
  "dzirigpt-infinity": "/apps/dzirigpt-infinity",
  "aura-automation-hub": "/apps/aura-automation-hub",
  "dahka-fin-log": "/apps/dahka-fin-log",
  innovatepro: "/apps/innovatepro",
  projectflow: "/apps/projectflow",
  dreaming: "/apps/dreaming",
  "nexus-control-tower": "/dahka-os",
};

const UI = {
  fr: {
    quoteCta: "Demander un devis (sans engagement)",
    exampleTitle: "Exemple démontrable (données fictives, moteur réel)",
    tryTitle: "Essayez l'espace applicatif",
    tryBody:
      "L'espace applicatif exécute le même moteur, gratuitement et sans compte.",
    tryCta: "Ouvrir l'espace applicatif",
    offerTitle: "Offre et état réel",
    limitsTitle: "Limites honnêtes",
    status: "EN COURS · outil gratuit · intégration sur devis · 0 vente prouvée",
    offer:
      "L'outil est gratuit. Aucun prix public n'existe pour cette application : pour un usage d'équipe ou une intégration, demandez un devis, le prix sera défini avec vous. Aucun paiement n'est déclenché depuis cette page. Nous n'annonçons ni client, ni délai, ni résultat.",
    indexTitle: "DAHKA ONE UNIVERSE — les 15 applications",
    indexLead:
      "Tout l'écosystème DAHKA, avec l'état réel de chaque application : une en production, treize en cours, une bloquée assumée. Revenus prouvés à ce jour : 0,00 €. Aucun indicateur inventé.",
    indexMetaTitle: "DAHKA ONE UNIVERSE — les 15 applications | DAHKA",
    indexMetaDescription:
      "Les 15 applications DAHKA ONE UNIVERSE avec leur état réel : Commerce Guardian en production, 13 en cours, Clic Dino bloquée assumée. Revenus prouvés 0,00 €.",
    blocked: "BLOQUÉ assumé (boutique gelée) · aucune dépense sans décision",
    internal: "Socle interne · page interne, pas un produit vendable en l'état",
    clicDinoDesc:
      "Boutique e-commerce gelée pour factures impayées, gel assumé par décision du 26/12/2026.",
    dahkaOsDesc:
      "Tableau de bord opérationnel déterministe : santé des services, bloqueurs, prochaine action priorisée.",
    trustPassportDesc:
      "Préparation transfrontalière auto-déclarée sur six dimensions, score honnête et plan d'action par marché. Pas une certification.",
  },
  en: {
    quoteCta: "Request a quote (no commitment)",
    exampleTitle: "Demonstrable example (fictional data, real engine)",
    tryTitle: "Try the app workspace",
    tryBody: "The app workspace runs the same engine, free and without an account.",
    tryCta: "Open the app workspace",
    offerTitle: "Offer and real status",
    limitsTitle: "Honest limits",
    status: "IN PROGRESS · free tool · integration on quote · 0 proven sale",
    offer:
      "The tool is free. No public price exists for this application: for team use or integration, request a quote and the price will be agreed with you. No payment is triggered from this page. We claim no customer, no turnaround and no outcome.",
    indexTitle: "DAHKA ONE UNIVERSE — the 15 applications",
    indexLead:
      "The whole DAHKA ecosystem with each application's real status: one in production, thirteen in progress, one knowingly blocked. Proven revenue so far: €0.00. No invented metric.",
    indexMetaTitle: "DAHKA ONE UNIVERSE — the 15 applications | DAHKA",
    indexMetaDescription:
      "The 15 DAHKA ONE UNIVERSE applications with their real status: Commerce Guardian in production, 13 in progress, Clic Dino knowingly blocked. Proven revenue €0.00.",
    blocked: "Knowingly BLOCKED (frozen shop) · no spend without a decision",
    internal: "Internal foundation · internal page, not a sellable product as-is",
    clicDinoDesc:
      "E-commerce shop frozen over unpaid invoices, freeze knowingly accepted on 26/12/2026.",
    dahkaOsDesc:
      "Deterministic operations dashboard: service health, blockers, prioritised next action.",
    trustPassportDesc:
      "Self-declared cross-border readiness across six dimensions, honest score and action plan by market. Not a certification.",
  },
  ar: {
    quoteCta: "اطلب عرض سعر (دون التزام)",
    exampleTitle: "مثال قابل للعرض (بيانات خيالية، محرك حقيقي)",
    tryTitle: "جرّب مساحة التطبيق",
    tryBody: "مساحة التطبيق تشغّل المحرك نفسه مجانًا ودون حساب.",
    tryCta: "افتح مساحة التطبيق",
    offerTitle: "العرض والحالة الحقيقية",
    limitsTitle: "حدود صادقة",
    status: "قيد التطوير · أداة مجانية · الدمج بعرض سعر · 0 عملية بيع مثبتة",
    offer:
      "الأداة مجانية. لا يوجد سعر عام لهذا التطبيق: لاستعمال فريق أو دمج، اطلب عرض سعر وسيُحدد الثمن معك. لا يتم أي دفع من هذه الصفحة. لا ندّعي عميلًا ولا أجلًا ولا نتيجة.",
    indexTitle: "DAHKA ONE UNIVERSE — التطبيقات الخمسة عشر",
    indexLead:
      "منظومة DAHKA كاملة مع الحالة الحقيقية لكل تطبيق: واحد في الإنتاج وثلاثة عشر قيد التطوير وواحد متوقف بقرار. الدخل المثبت حتى الآن: 0,00 €. لا مؤشرات مخترعة.",
    indexMetaTitle: "DAHKA ONE UNIVERSE — التطبيقات الخمسة عشر | DAHKA",
    indexMetaDescription:
      "تطبيقات DAHKA ONE UNIVERSE الخمسة عشر بحالتها الحقيقية: Commerce Guardian في الإنتاج و13 قيد التطوير وClic Dino متوقف بقرار. الدخل المثبت 0,00 €.",
    blocked: "متوقف بقرار (متجر مجمّد) · لا إنفاق دون قرار",
    internal: "أساس داخلي · صفحة داخلية، ليست منتجًا قابلًا للبيع كما هي",
    clicDinoDesc: "متجر تجارة إلكترونية مجمّد بسبب فواتير غير مدفوعة، بقرار بتاريخ 26/12/2026.",
    dahkaOsDesc: "لوحة عمليات حتمية: صحة الخدمات والعوائق والإجراء التالي ذو الأولوية.",
    trustPassportDesc:
      "جاهزية عبر الحدود مُعلنة ذاتيًا على ستة أبعاد، نتيجة صادقة وخطة عمل حسب السوق. ليست شهادة.",
  },
};

const APPS = {
  fr: {
    "boalem-ai": {
      name: "BOALEM AI",
      title: "Répondez à vos clients en français, arabe et darija",
      lead: "BOALEM détecte la langue et l'écriture réelles du message (darija latine en LTR, arabe en RTL), reconnaît l'intention — commande, livraison, prix, remboursement, plainte — et prépare un brouillon de réponse étiqueté comme gabarit, jamais présenté comme génération IA. Relecture humaine forcée pour les cas sensibles.",
      limits:
        "Aucune génération par modèle dans ce module : ce sont des gabarits déterministes. Le brouillon ne contient ni statut de commande ni prix inventés, et un humain relit avant tout envoi.",
      metaDescription:
        "Détection FR/AR/darija, intention client et brouillon gabarit étiqueté, relecture humaine. Outil gratuit, intégration sur devis, 0 vente prouvée.",
    },
    "dzirigpt-infinity": {
      name: "DZIRIGPT INFINITY",
      title: "Préparez un assistant darija, sans faux semblant",
      lead: "DZIRIGPT prépare la conversation : langue et écriture détectées, direction d'affichage correcte, consignes système honnêtes, historique retenu et tronqué proprement. La réponse de repli est un gabarit étiqueté non généré par modèle.",
      limits:
        "La génération de réponses par modèle n'est pas branchée et n'est pas revendiquée. Application Android et fusion avec BOALEM restent à décider et à prouver.",
      metaDescription:
        "Préparation de conversation darija FR/AR, direction selon l'écriture réelle, repli gabarit étiqueté. Outil gratuit, sur devis, 0 vente prouvée.",
    },
    "aura-automation-hub": {
      name: "AURA AUTOMATION HUB",
      title: "Simulez vos automatisations avant tout effet réel",
      lead: "AURA planifie et simule des automatisations en mode dry-run par défaut : conditions réellement évaluées, approbation obligatoire dès qu'un effet externe existe, hôtes HTTPS en liste exacte. L'exécution réelle est gardée côté serveur et n'est pas branchée en public.",
      limits:
        "Aucune exécution de production réelle à ce jour, par conception. L'identité du produit face à AURA Capital reste à trancher par le fondateur.",
      metaDescription:
        "Simulation d'automatisations en dry-run, approbation avant effet externe, hôtes autorisés. Outil gratuit, sur devis, 0 vente prouvée.",
    },
    "dahka-fin-log": {
      name: "DAHKA FIN-LOG",
      title: "Marge, piste de trésorerie et taux d'encaissement, sans conversion inventée",
      lead: "FIN-LOG calcule marge, MRR, combustion nette et piste de trésorerie à partir de vos factures EUR : une activité rentable n'a pas de limite de piste, une piste sous 6 mois déclenche une alerte, et le hors-EUR est étiqueté sans taux de change inventé.",
      limits:
        "Fonction de calcul sans persistance ni dates de facture, EUR uniquement par conception. Recommandée comme fonction interne de Commerce Guardian ou Business AI plutôt que produit autonome.",
      metaDescription:
        "Calcul marge, MRR, piste de trésorerie et encaissement en EUR, alertes honnêtes. Outil gratuit, sur devis, 0 vente prouvée.",
    },
    innovatepro: {
      name: "INNOVATEPRO",
      title: "Classez vos idées sur une vraie échelle 0–100",
      lead: "INNOVATEPRO note chaque idée (impact, effort, risque, confiance, adéquation stratégique) sur une échelle vraie 0–100 — la pire idée vaut 0 — puis classe un portefeuille de façon déterministe avec recommandation et prochaine étape.",
      limits:
        "Fonction de priorisation déterministe, sans client prouvé. Recommandée comme fonction interne de Business AI ou PROJECTFLOW plutôt que produit autonome.",
      metaDescription:
        "Notation d'idées 0–100 et classement de portefeuille déterministe. Outil gratuit, sur devis, 0 vente prouvée.",
    },
    projectflow: {
      name: "PROJECTFLOW",
      title: "Un plan de projet qui signale ses incohérences",
      lead: "PROJECTFLOW ordonne vos tâches par dépendances, signale les incohérences — tâche terminée avant sa dépendance, dépendance invalide — bloque la porte si le plan est incohérent, et calcule le chemin critique du travail restant.",
      limits:
        "Moteur de planification déterministe sans persistance d'équipe à ce jour. Aucun client ni prix prouvé.",
      metaDescription:
        "Planification par dépendances, incohérences signalées, chemin critique. Outil gratuit, sur devis, 0 vente prouvée.",
    },
    dreaming: {
      name: "DREAMING",
      title: "Recherchez dans vos documents, avec citations",
      lead: "DREAMING recherche par mot entier et préfixe dans un catalogue de documents et cite les passages trouvés — « art » ne trouve plus « Partenaire ». Le catalogue public est déployé sur Cloudflare Pages, 28 déploiements réussis sur 28.",
      limits:
        "Catalogue non transactionnel : pas de vendeurs, pas d'acheteurs, pas de paiement. Le workflow de prévisualisation GitHub reste à corriger côté dépôt privé.",
      metaDescription:
        "Recherche documentaire par mot entier avec citations, catalogue Pages 28/28. Outil gratuit, sur devis, 0 vente prouvée.",
    },
    "nexus-control-tower": {
      name: "NEXUS CONTROL TOWER",
      title: "La tour de contrôle de tout l'écosystème DAHKA",
      lead: "NEXUS CONTROL TOWER gouverne le registre des 15 applications : statuts prouvés, checklists de validation, blocages, prochaines actions et revenus — uniquement des preuves datées, aucun indicateur inventé. Le moteur de santé signale les services dégradés et priorise la prochaine action.",
      limits:
        "Tableau de bord en instantané daté, pas des données en direct. Le critère monitoring ne sera coché qu'après une semaine de bilans datés.",
      metaDescription:
        "Registre prouvé des 15 applications DAHKA, santé des services et prochaines actions. Outil gratuit, sur devis, 0 vente prouvée.",
    },
  },
  en: {
    "boalem-ai": {
      name: "BOALEM AI",
      title: "Reply to customers in French, Arabic and Darija",
      lead: "BOALEM detects the message's real language and script (Latin Darija LTR, Arabic RTL), recognises the intent — order, delivery, price, refund, complaint — and prepares a reply draft labelled as a template, never presented as AI generation. Human review is forced for sensitive cases.",
      limits:
        "No model generation in this module: these are deterministic templates. The draft contains no invented order status or price, and a human reviews before any send.",
      metaDescription:
        "FR/AR/Darija detection, customer intent and labelled template draft, human review. Free tool, integration on quote, 0 proven sale.",
    },
    "dzirigpt-infinity": {
      name: "DZIRIGPT INFINITY",
      title: "Prepare a Darija assistant, without pretence",
      lead: "DZIRIGPT prepares the conversation: detected language and script, correct display direction, honest system instructions, history kept and trimmed cleanly. The fallback reply is a template labelled not model-generated.",
      limits:
        "Model reply generation is not wired and is not claimed. The Android app and a possible merge with BOALEM remain to be decided and proven.",
      metaDescription:
        "Darija FR/AR conversation preparation, direction by real script, labelled template fallback. Free tool, on quote, 0 proven sale.",
    },
    "aura-automation-hub": {
      name: "AURA AUTOMATION HUB",
      title: "Simulate automations before any real effect",
      lead: "AURA plans and simulates automations in dry-run mode by default: conditions really evaluated, approval required as soon as an external effect exists, HTTPS hosts on an exact allowlist. Real execution is guarded server-side and not exposed publicly.",
      limits:
        "No real production execution so far, by design. The product identity versus AURA Capital remains for the founder to decide.",
      metaDescription:
        "Dry-run automation simulation, approval before external effects, allowlisted hosts. Free tool, on quote, 0 proven sale.",
    },
    "dahka-fin-log": {
      name: "DAHKA FIN-LOG",
      title: "Margin, cash runway and collection rate, no invented conversion",
      lead: "FIN-LOG computes margin, MRR, net burn and cash runway from your EUR invoices: a profitable activity has no runway limit, a runway under 6 months raises an alert, and non-EUR amounts are labelled without an invented exchange rate.",
      limits:
        "Calculation function without persistence or invoice dates, EUR only by design. Recommended as an internal Commerce Guardian or Business AI function rather than a standalone product.",
      metaDescription:
        "EUR margin, MRR, cash runway and collection calculations with honest alerts. Free tool, on quote, 0 proven sale.",
    },
    innovatepro: {
      name: "INNOVATEPRO",
      title: "Rank your ideas on a true 0–100 scale",
      lead: "INNOVATEPRO scores each idea (impact, effort, risk, confidence, strategic fit) on a true 0–100 scale — the worst idea scores 0 — then ranks a portfolio deterministically with a recommendation and next step.",
      limits:
        "Deterministic prioritisation function, no proven customer. Recommended as an internal Business AI or PROJECTFLOW function rather than a standalone product.",
      metaDescription:
        "0–100 idea scoring and deterministic portfolio ranking. Free tool, on quote, 0 proven sale.",
    },
    projectflow: {
      name: "PROJECTFLOW",
      title: "A project plan that flags its own inconsistencies",
      lead: "PROJECTFLOW orders tasks by dependency, flags inconsistencies — a task done before its dependency, an invalid dependency — blocks the gate when the plan is inconsistent, and computes the critical path of the remaining work.",
      limits:
        "Deterministic planning engine without team persistence so far. No proven customer or price.",
      metaDescription:
        "Dependency planning, flagged inconsistencies, critical path. Free tool, on quote, 0 proven sale.",
    },
    dreaming: {
      name: "DREAMING",
      title: "Search your documents, with citations",
      lead: "DREAMING searches a document catalogue by whole word and prefix and cites the passages found. The public catalogue runs on Cloudflare Pages, 28 successful deployments out of 28.",
      limits:
        "Non-transactional catalogue: no sellers, no buyers, no payment. The GitHub preview workflow still needs fixing in the private repository.",
      metaDescription:
        "Whole-word document search with citations, Pages catalogue 28/28. Free tool, on quote, 0 proven sale.",
    },
    "nexus-control-tower": {
      name: "NEXUS CONTROL TOWER",
      title: "The control tower of the whole DAHKA ecosystem",
      lead: "NEXUS CONTROL TOWER governs the registry of the 15 applications: proven statuses, validation checklists, blockages, next actions and revenue — dated evidence only, no invented metric. The health engine flags degraded services and prioritises the next action.",
      limits:
        "Dated snapshot dashboard, not live data. The monitoring criterion will only be checked after a week of dated reports.",
      metaDescription:
        "Proven registry of the 15 DAHKA applications, service health and next actions. Free tool, on quote, 0 proven sale.",
    },
  },
  ar: {
    "boalem-ai": {
      name: "BOALEM AI",
      title: "ردّ على عملائك بالفرنسية والعربية والدارجة",
      lead: "يكشف BOALEM لغة الرسالة وكتابتها الحقيقية (دارجة لاتينية من اليسار، عربية من اليمين)، ويتعرف على القصد — طلب، توصيل، سعر، استرداد، شكوى — ويحضّر مسودة رد موسومة كقالب، لا تُقدَّم أبدًا كتوليد ذكاء اصطناعي. المراجعة البشرية إلزامية في الحالات الحساسة.",
      limits:
        "لا توليد بنموذج في هذه الوحدة: قوالب حتمية. المسودة بلا حالة طلب أو سعر مخترع، وإنسان يراجع قبل أي إرسال.",
      metaDescription:
        "كشف الفرنسية والعربية والدارجة وقصد العميل ومسودة قالب موسومة ومراجعة بشرية. أداة مجانية، الدمج بعرض سعر، 0 عملية بيع مثبتة.",
    },
    "dzirigpt-infinity": {
      name: "DZIRIGPT INFINITY",
      title: "حضّر مساعد دارجة دون ادعاء",
      lead: "يحضّر DZIRIGPT المحادثة: لغة وكتابة مكشوفتان، اتجاه عرض صحيح، تعليمات صادقة، وسجل محفوظ ومختصر بنظافة. الرد الاحتياطي قالب موسوم غير مولّد بنموذج.",
      limits:
        "توليد الردود بنموذج غير موصول وغير مُدّعى. تطبيق أندرويد والدمج المحتمل مع BOALEM ينتظران قرارًا وإثباتًا.",
      metaDescription:
        "تحضير محادثة دارجة، اتجاه حسب الكتابة الحقيقية، رد احتياطي موسوم. أداة مجانية، بعرض سعر، 0 عملية بيع مثبتة.",
    },
    "aura-automation-hub": {
      name: "AURA AUTOMATION HUB",
      title: "حاكِ الأتمتة قبل أي أثر حقيقي",
      lead: "يخطط AURA ويحاكي الأتمتة بوضع المحاكاة افتراضيًا: شروط تُقيَّم فعلًا، موافقة إلزامية عند أي أثر خارجي، ومضيفو HTTPS في قائمة دقيقة. التنفيذ الحقيقي محروس خادميًا وغير معروض علنًا.",
      limits:
        "لا تنفيذ إنتاج حقيقي حتى الآن، بالتصميم. هوية المنتج مقابل AURA Capital تنتظر قرار المؤسس.",
      metaDescription:
        "محاكاة أتمتة، موافقة قبل الأثر الخارجي، مضيفون مسموحون. أداة مجانية، بعرض سعر، 0 عملية بيع مثبتة.",
    },
    "dahka-fin-log": {
      name: "DAHKA FIN-LOG",
      title: "الهامش ومدة السيولة ونسبة التحصيل دون تحويل مخترع",
      lead: "يحسب FIN-LOG الهامش والدخل الشهري والحرق الصافي ومدة السيولة من فواتيرك باليورو: النشاط المربح بلا حد لمدة السيولة، وأقل من 6 أشهر يطلق تنبيهًا، وغير اليورو موسوم دون سعر صرف مخترع.",
      limits:
        "دالة حساب دون حفظ أو تواريخ فواتير، باليورو فقط بالتصميم. يُنصح بها كدالة داخلية لا منتجًا مستقلًا.",
      metaDescription:
        "حساب الهامش والدخل الشهري ومدة السيولة والتحصيل باليورو مع تنبيهات صادقة. أداة مجانية، بعرض سعر، 0 عملية بيع مثبتة.",
    },
    innovatepro: {
      name: "INNOVATEPRO",
      title: "رتّب أفكارك على مقياس حقيقي 0–100",
      lead: "يقيّم INNOVATEPRO كل فكرة (الأثر والجهد والمخاطرة والثقة والملاءمة) على مقياس حقيقي 0–100 — أسوأ فكرة تساوي 0 — ثم يرتّب محفظة بحتمية مع توصية وخطوة تالية.",
      limits:
        "دالة ترتيب أولويات حتمية، دون عميل مثبت. يُنصح بها كدالة داخلية لا منتجًا مستقلًا.",
      metaDescription:
        "تقييم أفكار 0–100 وترتيب محفظة حتمي. أداة مجانية، بعرض سعر، 0 عملية بيع مثبتة.",
    },
    projectflow: {
      name: "PROJECTFLOW",
      title: "خطة مشروع تنبّه إلى تناقضاتها",
      lead: "يرتّب PROJECTFLOW المهام حسب التبعيات، وينبّه إلى التناقضات — مهمة منجزة قبل تبعيتها أو تبعية غير صالحة — ويغلق البوابة عند التناقض، ويحسب المسار الحرج للعمل المتبقي.",
      limits:
        "محرك تخطيط حتمي دون حفظ جماعي حتى الآن. لا عميل ولا سعر مثبت.",
      metaDescription:
        "تخطيط بالتبعيات وتنبيه بالتناقضات ومسار حرج. أداة مجانية، بعرض سعر، 0 عملية بيع مثبتة.",
    },
    dreaming: {
      name: "DREAMING",
      title: "ابحث في مستنداتك مع الاستشهادات",
      lead: "يبحث DREAMING بالكلمة الكاملة والبادئة في كتالوج مستندات ويستشهد بالمقاطع الموجودة. الكتالوج العام منشور على Cloudflare Pages، 28 نشرًا ناجحًا من 28.",
      limits:
        "كتالوج غير تجاري: لا بائعون ولا مشترون ولا دفع. سير عمل معاينة GitHub ينتظر إصلاحًا في المستودع الخاص.",
      metaDescription:
        "بحث مستندات بالكلمة الكاملة مع استشهادات، كتالوج Pages 28/28. أداة مجانية، بعرض سعر، 0 عملية بيع مثبتة.",
    },
    "nexus-control-tower": {
      name: "NEXUS CONTROL TOWER",
      title: "برج مراقبة منظومة DAHKA كاملة",
      lead: "يدير NEXUS CONTROL TOWER سجل التطبيقات الخمسة عشر: حالات مثبتة وقوائم تحقق وعوائق وإجراءات تالية ودخل — أدلة مؤرخة فقط، لا مؤشر مخترع. محرك الصحة ينبّه إلى الخدمات المتدهورة ويرتّب الإجراء التالي.",
      limits:
        "لوحة لقطة مؤرخة، ليست بيانات مباشرة. معيار المراقبة لن يُعلَّم إلا بعد أسبوع من التقارير المؤرخة.",
      metaDescription:
        "سجل مثبت لتطبيقات DAHKA الخمسة عشر وصحة الخدمات والإجراءات التالية. أداة مجانية، بعرض سعر، 0 عملية بيع مثبتة.",
    },
  },
};

function localeKey(locale) {
  return locale === "en" ? "en" : locale === "ar" || locale === "dz" ? "ar" : "fr";
}

export function getUniverseApp(id, locale = "fr") {
  if (!UNIVERSE_APP_IDS.includes(id)) return null;
  const key = localeKey(locale);
  return {
    id,
    href: HREFS[id],
    workspace: WORKSPACES[id],
    ui: UI[key],
    ...APPS[key][id],
  };
}

export function getUniverseIndex(locale = "fr") {
  const key = localeKey(locale);
  const ui = UI[key];
  const statusLabels = {
    fr: { production: "EN PRODUCTION", progress: "EN COURS", blocked: "BLOQUÉ" },
    en: { production: "IN PRODUCTION", progress: "IN PROGRESS", blocked: "BLOCKED" },
    ar: { production: "في الإنتاج", progress: "قيد التطوير", blocked: "متوقف" },
  }[key];
  const cash = getCashApps(locale).apps.map((app) => ({
    ...app,
    status: app.id === "commerce-guardian" ? statusLabels.production : statusLabels.progress,
  }));
  const rest = UNIVERSE_APP_IDS.map((id) => ({
    id,
    href: HREFS[id],
    name: APPS[key][id].name,
    description: APPS[key][id].lead,
    price: ui.status,
    status: statusLabels.progress,
  }));
  const apps = [
    ...cash,
    ...rest,
    {
      id: "trust-passport",
      href: "/trust-passport",
      name: "DAHKA TRUST PASSPORT",
      description: ui.trustPassportDesc,
      price: ui.status,
      status: statusLabels.progress,
    },
    {
      id: "dahka-os",
      href: "/dahka-os",
      name: "DAHKA OS",
      description: ui.dahkaOsDesc,
      price: ui.internal,
      status: statusLabels.progress,
    },
    {
      id: "clic-dino",
      href: "/apps/clic-dino",
      name: "CLIC DINO",
      description: ui.clicDinoDesc,
      price: ui.blocked,
      status: statusLabels.blocked,
    },
  ];
  return { ui, apps };
}

// Exemples publics démontrables, calculés par les moteurs réels sur
// données fictives. Libellés et valeurs localisés FR/EN/AR : aucun code
// interne brut (true/false, snake_case) n'est affiché au public.
const EXAMPLE_LABELS = {
  fr: {
    message: "Message fictif", language: "Langue / écriture", intent: "Intention",
    draft: "Brouillon gabarit", generated: "Généré par modèle", yes: "oui", no: "non",
    confidence: "Confiance", history: "Historique retenu", automation: "Automatisation fictive",
    mode: "Mode", simulation: "simulation (aucun effet réel)", effects: "Effets externes",
    approval: "Approbation requise", invoices: "Factures fictives", runway: "Piste de trésorerie",
    months: "mois", collection: "Taux d'encaissement", alerts: "Alertes",
    recommendation: "Recommandation n°1", plan: "Plan fictif", gate: "Porte",
    ready: "Prête à démarrer", critical: "Chemin critique", query: "Requête fictive",
    results: "Résultats", first: "Premier résultat", citation: "Citation",
    fleet: "Parc fictif", score: "Score", state: "État", next: "Prochaine action",
    intents: { order_tracking: "suivi de commande", delivery: "livraison", price: "prix", refund: "remboursement", complaint: "plainte", human: "demande d'humain", greeting: "salutation", unknown: "à clarifier" },
    languages: { fr: "français", en: "anglais", ar: "arabe", darija: "darija" },
    scripts: { latin: "latin", arabic: "arabe" },
    warnings: { OPEN_INVOICES: "factures ouvertes", FAILED_INVOICES: "factures en échec", NEGATIVE_MARGIN: "marge négative", MARGIN_REQUIRES_EUR: "marge en EUR uniquement", RUNWAY_GROSS_COSTS_ONLY: "piste sur coûts bruts", LOW_RUNWAY: "piste courte" },
    quadrants: { "quick-win": "gain rapide", "big-bet": "gros pari", "fill-in": "à caser", avoid: "à éviter" },
    gates: { ok: "ouverte", blocked: "bloquée" },
    readiness: { operational: "opérationnel", watch: "à surveiller", critical: "critique" },
    tasks: { brief: "cadrer", build: "construire", proof: "prouver" },
  },
  en: {
    message: "Fictional message", language: "Language / script", intent: "Intent",
    draft: "Template draft", generated: "Model-generated", yes: "yes", no: "no",
    confidence: "Confidence", history: "History kept", automation: "Fictional automation",
    mode: "Mode", simulation: "simulation (no real effect)", effects: "External effects",
    approval: "Approval required", invoices: "Fictional invoices", runway: "Cash runway",
    months: "months", collection: "Collection rate", alerts: "Alerts",
    recommendation: "Recommendation #1", plan: "Fictional plan", gate: "Gate",
    ready: "Ready to start", critical: "Critical path", query: "Fictional query",
    results: "Results", first: "First result", citation: "Citation",
    fleet: "Fictional fleet", score: "Score", state: "State", next: "Next action",
    intents: { order_tracking: "order tracking", delivery: "delivery", price: "price", refund: "refund", complaint: "complaint", human: "human request", greeting: "greeting", unknown: "to clarify" },
    languages: { fr: "French", en: "English", ar: "Arabic", darija: "Darija" },
    scripts: { latin: "Latin", arabic: "Arabic" },
    warnings: { OPEN_INVOICES: "open invoices", FAILED_INVOICES: "failed invoices", NEGATIVE_MARGIN: "negative margin", MARGIN_REQUIRES_EUR: "margin in EUR only", RUNWAY_GROSS_COSTS_ONLY: "runway on gross costs", LOW_RUNWAY: "short runway" },
    quadrants: { "quick-win": "quick win", "big-bet": "big bet", "fill-in": "fill-in", avoid: "avoid" },
    gates: { ok: "open", blocked: "blocked" },
    readiness: { operational: "operational", watch: "watch", critical: "critical" },
    tasks: { brief: "frame", build: "build", proof: "prove" },
  },
  ar: {
    message: "رسالة افتراضية", language: "اللغة / الكتابة", intent: "النية",
    draft: "مسودة قالب", generated: "مولّد بنموذج", yes: "نعم", no: "لا",
    confidence: "الثقة", history: "السجل المحتفظ به", automation: "أتمتة افتراضية",
    mode: "الوضع", simulation: "محاكاة (دون أثر حقيقي)", effects: "آثار خارجية",
    approval: "الموافقة مطلوبة", invoices: "فواتير افتراضية", runway: "مدة الخزينة",
    months: "شهرًا", collection: "نسبة التحصيل", alerts: "تنبيهات",
    recommendation: "التوصية رقم 1", plan: "خطة افتراضية", gate: "البوابة",
    ready: "جاهزة للبدء", critical: "المسار الحرج", query: "بحث افتراضي",
    results: "النتائج", first: "النتيجة الأولى", citation: "الاستشهاد",
    fleet: "أسطول افتراضي", score: "النتيجة", state: "الحالة", next: "الإجراء التالي",
    intents: { order_tracking: "تتبع الطلب", delivery: "التوصيل", price: "السعر", refund: "الاسترداد", complaint: "شكوى", human: "طلب إنسان", greeting: "تحية", unknown: "يحتاج توضيحًا" },
    languages: { fr: "الفرنسية", en: "الإنجليزية", ar: "العربية", darija: "الدارجة" },
    scripts: { latin: "لاتينية", arabic: "عربية" },
    warnings: { OPEN_INVOICES: "فواتير مفتوحة", FAILED_INVOICES: "فواتير فاشلة", NEGATIVE_MARGIN: "هامش سلبي", MARGIN_REQUIRES_EUR: "الهامش باليورو فقط", RUNWAY_GROSS_COSTS_ONLY: "المدة على التكاليف الإجمالية", LOW_RUNWAY: "مدة قصيرة" },
    quadrants: { "quick-win": "مكسب سريع", "big-bet": "رهان كبير", "fill-in": "يُملأ لاحقًا", avoid: "يُتجنب" },
    gates: { ok: "مفتوحة", blocked: "مغلقة" },
    readiness: { operational: "يعمل", watch: "تحت المراقبة", critical: "حرج" },
    tasks: { brief: "التأطير", build: "البناء", proof: "الإثبات" },
  },
};

function formatNumber(value, key) {
  return new Intl.NumberFormat(key === "en" ? "en-GB" : key === "ar" ? "ar-DZ" : "fr-FR", {
    maximumFractionDigits: 2,
  }).format(value);
}

export function buildUniverseExample(id, locale = "fr") {
  const key = localeKey(locale);
  const L = EXAMPLE_LABELS[key];
  const bool = (v) => (v ? L.yes : L.no);
  switch (id) {
    case "boalem-ai": {
      const draft = buildReplyDraft({
        text: "Salam khouya, win rahi commande ta3i, rani nestenna",
      });
      return [
        [L.message, "« Salam khouya, win rahi commande ta3i, rani nestenna »"],
        [L.language, `${L.languages[draft.language] || draft.language} / ${L.scripts[draft.script] || draft.script}`],
        [L.intent, L.intents[draft.intent] || draft.intent],
        [L.draft, draft.text],
        [L.generated, bool(draft.generatedByModel)],
      ];
    }
    case "dzirigpt-infinity": {
      const prep = prepareConversation({
        message: "Salam khouya, win rahi commande ta3i, rani nestenna",
        history: [],
      });
      return [
        [L.message, "« Salam khouya, win rahi commande ta3i, rani nestenna »"],
        [L.language, `${L.languages[prep.language] || prep.language} / ${L.scripts[prep.script] || prep.script}`],
        [L.confidence, formatNumber(prep.confidence, key)],
        [L.history, String(prep.historyCount)],
      ];
    }
    case "aura-automation-hub": {
      const sim = simulateAutomation({
        name: "Relance commande",
        trigger: "order_paid",
        steps: [
          { type: "log", message: "Nouvelle commande reçue" },
          { type: "condition", field: "total", equals: ">=100" },
          { type: "email", to: "equipe@example.com" },
        ],
        context: { total: 120 },
      });
      return [
        [L.automation, key === "en" ? "Order follow-up (3 steps)" : key === "ar" ? "متابعة الطلب (3 خطوات)" : "Relance commande (3 étapes)"],
        [L.mode, L.simulation],
        [L.effects, String(sim.externalEffects)],
        [L.approval, bool(sim.requiresApproval)],
      ];
    }
    case "dahka-fin-log": {
      const ledger = computeLedger({
        invoices: [
          { amountCents: 990, currency: "EUR", status: "paid", interval: "monthly" },
          { amountCents: 4900, currency: "EUR", status: "open", interval: "monthly" },
        ],
        monthlyCostsEur: 150,
        cashEur: 3000,
      });
      return [
        [L.invoices, key === "en" ? "€9.90 paid · €49.00 open · costs €150/month · cash €3,000" : "9,90 € payée · 49,00 € ouverte · coûts 150 €/mois · trésorerie 3 000 €"],
        ["MRR", `${formatNumber(ledger.mrrCents / 100, key)} €`],
        [L.runway, `${formatNumber(ledger.runwayMonths, key)} ${L.months}`],
        [L.collection, `${formatNumber(ledger.collectionRatePercent, key)} %`],
        [L.alerts, ledger.warnings.map((w) => L.warnings[w] || w).join(", ")],
      ];
    }
    case "innovatepro": {
      const ranked = rankIdeas({
        ideas: [
          { title: "Assistant darija pour le support", impact: 4, effort: 2, risk: 2, confidence: 4, strategicFit: 5 },
          { title: "Refonte complète du catalogue", impact: 3, effort: 5, risk: 4, confidence: 2, strategicFit: 3 },
        ],
      });
      return [
        ...ranked.ranked.map((idea) => [
          `#${idea.rank} ${idea.title}`,
          `${idea.score}/100 · ${L.quadrants[idea.quadrant] || idea.quadrant}`,
        ]),
        [L.recommendation, ranked.ranked[0].recommendation],
      ];
    }
    case "projectflow": {
      const plan = planProject({
        tasks: [
          { id: "brief", title: "Cadrer le besoin", status: "done", estimate: 2, dependsOn: [] },
          { id: "build", title: "Construire la solution", status: "todo", estimate: 8, dependsOn: ["brief"] },
          { id: "proof", title: "Rassembler les preuves", status: "todo", estimate: 3, dependsOn: ["build"] },
        ],
      });
      const task = (t) => L.tasks[t] || t;
      return [
        [L.plan, ["brief", "build", "proof"].map(task).join(" → ")],
        [L.gate, L.gates[plan.gate] || plan.gate],
        [L.ready, plan.ready.map(task).join(", ")],
        [L.critical, `${plan.criticalPath.map(task).join(" → ")} (${plan.criticalPathEstimate} ${key === "en" ? "points" : key === "ar" ? "نقاط" : "points"})`],
      ];
    }
    case "dreaming": {
      const result = search({
        query: "darija support",
        documents: [
          {
            title: "Assistant darija pour équipes support",
            tags: ["darija", "support"],
            body: "DAHKA IA répond en français et en darija algérienne pour les équipes support.",
          },
          {
            title: "Tarifs Pro et Business",
            tags: ["tarifs"],
            body: "Le plan Pro couvre 100 messages par jour.",
          },
        ],
      });
      return [
        [L.query, key === "en" ? "“darija support” (2 documents)" : key === "ar" ? "«darija support» (وثيقتان)" : "« darija support » (2 documents)"],
        [L.results, String(result.total)],
        [L.first, result.results[0]?.title || "—"],
        [L.citation, result.results[0]?.citations?.[0]?.text || "—"],
      ];
    }
    case "nexus-control-tower": {
      const tower = controlTower({
        apps: [
          { name: "Chatbot", status: "up", uptime: 99.9, incidents: 0 },
          { name: "Paiement", status: "degraded", uptime: 98.2, incidents: 1 },
        ],
      });
      return [
        [L.fleet, key === "en" ? "Chatbot healthy · Payment degraded" : key === "ar" ? "روبوت المحادثة سليم · الدفع متدهور" : "Chatbot sain · Paiement dégradé"],
        [L.score, formatNumber(tower.score, key)],
        [L.state, L.readiness[tower.readiness] || tower.readiness],
        [L.next, tower.nextAction],
      ];
    }
    default:
      return [];
  }
}
