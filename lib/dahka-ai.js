// DAHKA AI — assistant intelligent 100 % local, honnêtement présenté.
// Ce n'est pas un modèle externe : aucun appel réseau, aucune donnée
// envoyée, aucun secret. Un moteur déterministe comprend l'intention en
// français, anglais, arabe et darija (latine et arabe), route vers la
// bonne application DAHKA, explique les offres et prix prouvés et génère
// un plan d'action. Prix prouvés uniquement : pilote Commerce Guardian
// 149 € sur devis, surveillance 9/19/29 € par mois après pilote,
// ProofFlow 49 € ; tout le reste est « sur devis ». Revenus prouvés au
// 27/12/2026 : 0,00 €, aucune vente. Rien ici ne promet un résultat.

export const DAHKA_AI_PATH = "/dahka-ai";

export const DAHKA_AI_INTENT_IDS = Object.freeze([
  "catalogue",
  "pricing",
  "quote",
  "proofflow",
  "repair",
  "business",
  "darija",
  "automation",
  "finance",
  "ideas",
  "project",
  "partners",
  "exchange",
  "funds",
  "badge",
  "enterprise",
  "discover",
]);

// Mots-clés par intention, toutes langues confondues : la détection est
// insensible aux accents et à la casse, et matche des mots entiers ou des
// expressions. La darija latine (bghit, chhal, kifach…) et l'arabe sont
// couverts au même titre que le français et l'anglais.
const INTENT_KEYWORDS = {
  catalogue: [
    "catalogue", "catalog", "sku", "stock", "stocks", "inventaire",
    "inventory", "produit", "produits", "product", "products", "fiche",
    "fiches", "shopify", "boutique", "store", "shop", "guardian",
    "commerce guardian", "anomalie", "anomalies", "erreur catalogue",
    "catalog errors", "الكتالوج", "المخزون", "المنتجات", "المتجر",
    "katalog", "sil3a", "produitat",
  ],
  pricing: [
    "prix", "tarif", "tarifs", "combien", "cout", "coute", "coût", "coûte", "price",
    "pricing", "cost", "how much", "abonnement", "subscription",
    "mensuel", "monthly", "السعر", "الثمن", "كم", "الاشتراك",
    "chhal", "bchhal", "taman",
  ],
  quote: [
    "devis", "quote", "pilote", "pilot", "acheter", "buy", "commander",
    "order", "demarrer", "démarrer", "start", "عرض سعر", "شراء",
    "bghit nchri", "nchri",
  ],
  proofflow: [
    "proofflow", "preuve", "preuves", "proof", "document", "documents",
    "facture", "invoice", "livraison", "delivery note", "contrat",
    "contract", "dossier", "إثبات", "وثائق", "فاتورة", "عقد",
    "wataiq", "factura",
  ],
  repair: [
    "reparation", "réparation", "repair", "panne", "casse", "cassé",
    "broken", "batterie", "battery", "ecran", "écran", "screen",
    "telephone", "téléphone", "phone", "appareil", "device",
    "إصلاح", "عطل", "بطارية", "هاتف", "tslih", "khsar",
  ],
  business: [
    "prospect", "prospects", "lead", "leads", "client", "clients",
    "vente", "ventes", "sales", "business", "qualifier", "qualify",
    "b2b", "عميل", "عملاء", "مبيعات", "زبون", "zaboun",
  ],
  darija: [
    "darija", "chatbot", "boalem", "dzirigpt", "arabe", "arabic",
    "reponse", "réponse", "reply", "message", "messages", "الدارجة",
    "عربي", "رد", "jawab",
  ],
  automation: [
    "automatisation", "automation", "aura", "workflow", "tache",
    "tâche", "task", "automatiser", "automate", "أتمتة", "مهمة",
  ],
  finance: [
    "finance", "marge", "margin", "tva", "vat", "roas", "tresorerie",
    "trésorerie", "cashflow", "rentabilite", "rentabilité", "profit",
    "fin-log", "هامش", "ضريبة", "ربح", "ribh",
  ],
  ideas: [
    "idee", "idée", "idees", "idées", "idea", "ideas", "innovatepro",
    "innovation", "projet rentable", "فكرة", "أفكار", "fikra",
  ],
  project: [
    "projet", "projets", "project", "projects", "planning",
    "dependances", "dépendances", "dependencies", "projectflow",
    "مشروع", "مشاريع", "machrou3",
  ],
  partners: [
    "partenaire", "partenaires", "partner", "partners", "affiliation",
    "affiliate", "commission", "شريك", "شركاء", "عمولة", "charik",
  ],
  exchange: [
    "agence", "agences", "agency", "agencies", "exchange",
    "marketplace", "mise en relation", "وكالة", "وكالات", "سوق",
  ],
  funds: [
    "fonds", "revenu", "revenus", "revenue", "argent", "money",
    "monetisation", "monétisation", "monetization", "adsense",
    "gagner", "earn", "دخل", "أموال", "أموالا", "ربح المال", "dakhla", "flous",
  ],
  badge: [
    "badge", "score", "note", "rating", "confiance", "trust",
    "شارة", "نقاط", "ثقة",
  ],
  enterprise: [
    "entreprise", "entreprises", "enterprise", "company", "api",
    "outil", "outils", "tool", "tools", "شركة", "شركات", "أدوات",
    "charika",
  ],
  discover: [
    "bonjour", "salut", "hello", "hi", "aide", "help", "decouvrir",
    "découvrir", "discover", "applications", "apps", "univers",
    "universe", "مرحبا", "سلام", "مساعدة", "salam", "ahlan",
  ],
};

const DARIJA_MARKERS = [
  "bghit", "khassni", "chhal", "bchhal", "kifach", "wach", "daba",
  "bezzaf", "mzyan", "salam", "ahlan", "flous", "nchri", "khsar",
  "tslih", "zaboun", "charik", "fikra", "machrou3", "sil3a",
];

const ENGLISH_MARKERS = [
  "the", "how", "what", "i", "my", "need", "want", "price", "cost", "is", "are", "this",
  "help", "for", "and", "with", "please", "hello", "thanks",
];

export function normalizeAssistantText(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, " ")
    .replace(/[\u064b-\u0652\u0670]/g, "")
    .replace(/[^a-z0-9\u0600-\u06ff\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectAssistantLanguage(text) {
  const raw = String(text || "");
  const normalized = normalizeAssistantText(raw);
  const words = normalized.split(" ").filter(Boolean);
  const darijaHits = words.filter((word) => DARIJA_MARKERS.includes(word)).length;
  if (darijaHits > 0) return "dz";
  if (/[\u0600-\u06ff]/.test(raw)) return "ar";
  const englishHits = words.filter((word) => ENGLISH_MARKERS.includes(word)).length;
  if (englishHits >= 2) return "en";
  return "fr";
}

export function detectAssistantIntent(text) {
  const normalized = ` ${normalizeAssistantText(text)} `;
  let best = { intent: "discover", score: 0, matched: [] };
  for (const intent of DAHKA_AI_INTENT_IDS) {
    const matched = [];
    let score = 0;
    for (const keyword of INTENT_KEYWORDS[intent]) {
      const needle = normalizeAssistantText(keyword);
      if (!needle) continue;
      if (normalized.includes(` ${needle} `) || normalized.includes(` ${needle}-`)) {
        matched.push(keyword);
        score += needle.includes(" ") ? 3 : 1;
      }
    }
    if (score > best.score) best = { intent, score, matched };
  }
  return best;
}

// Routage : chaque intention mène à l'application réelle correspondante.
export const DAHKA_AI_ROUTES = Object.freeze({
  catalogue: { app: "DAHKA Commerce Guardian", href: "/commerce-guardian" },
  pricing: { app: "Tarifs Commerce Guardian", href: "/tarifs-commerce-guardian" },
  quote: { app: "Devis pilote Commerce Guardian", href: "/services?offer=commerce-guardian#devis" },
  proofflow: { app: "ProofFlow", href: "/proofflow" },
  repair: { app: "NEXUS REPAIR AI", href: "/nexus-repair-ai" },
  business: { app: "NEXUS BUSINESS AI", href: "/nexus-business-ai" },
  darija: { app: "BOALEM AI", href: "/boalem-ai" },
  automation: { app: "AURA AUTOMATION HUB", href: "/aura-automation-hub" },
  finance: { app: "DAHKA FIN-LOG", href: "/dahka-fin-log" },
  ideas: { app: "INNOVATEPRO", href: "/innovatepro" },
  project: { app: "PROJECTFLOW", href: "/projectflow" },
  partners: { app: "Programme partenaires", href: "/partenaires" },
  exchange: { app: "DAHKA Exchange", href: "/dahka-exchange" },
  funds: { app: "Générer des fonds DAHKA", href: "/generer-fonds" },
  badge: { app: "Badge DAHKA Score", href: "/badge-dahka-score" },
  enterprise: { app: "Portail entreprises", href: "/entreprises" },
  discover: { app: "DAHKA ONE UNIVERSE", href: "/dahka-one-universe" },
});

const ANSWERS = {
  fr: {
    catalogue: {
      answer:
        "Commerce Guardian analyse votre catalogue en 14 contrôles (SKU manquants ou en double, prix, stocks, fiches incomplètes) et produit un score de santé sur 100 avec un rapport priorisé. L'analyse est 100 % locale : votre fichier ne quitte pas votre navigateur. Le test est gratuit, sans compte.",
      price: "Test gratuit · Pilote 149 € sur devis · Surveillance 9/19/29 € par mois après pilote",
      plan: [
        "Exportez le CSV de votre catalogue depuis votre boutique.",
        "Importez-le dans Commerce Guardian et lisez le score et les anomalies critiques.",
        "Corrigez d'abord les anomalies critiques, puis relancez le contrôle.",
        "Si le rapport vous convainc, demandez le pilote à 149 € sur devis.",
      ],
    },
    pricing: {
      answer:
        "Voici les prix prouvés, sans inventer : le test Commerce Guardian est gratuit, le pilote complet coûte 149 € sur devis accepté par écrit, puis la surveillance coûte 9, 19 ou 29 € par mois selon la taille du catalogue. ProofFlow coûte 49 €. Les autres applications sont sur devis. Aucun paiement n'est prélevé depuis ce site.",
      price: "Pilote 149 € · Surveillance 9/19/29 € par mois · ProofFlow 49 € · Autres applications sur devis",
      plan: [
        "Commencez par le test gratuit pour voir votre score réel.",
        "Comparez les paliers de surveillance selon vos références.",
        "Demandez un devis écrit avant tout paiement.",
      ],
    },
    quote: {
      answer:
        "Le pilote Commerce Guardian se demande par devis : 149 €, jusqu'à 5 000 références, 14 contrôles, rapport priorisé, point de 30 minutes et second passage sous 30 jours, livraison en 3 jours ouvrés. Le lien de paiement n'est envoyé qu'après devis accepté par écrit.",
      price: "Pilote 149 € sur devis accepté par écrit",
      plan: [
        "Testez gratuitement votre catalogue pour arriver avec un score réel.",
        "Envoyez la demande de devis avec votre consentement.",
        "Validez le devis par écrit, puis recevez le lien de paiement.",
      ],
    },
    proofflow: {
      answer:
        "ProofFlow vérifie la complétude d'un dossier commercial : devis, contrat, bon de livraison et facture. Il calcule un pourcentage de complétude et bloque la porte tant qu'une pièce manque. Exemple réel : 75 % sans bon de livraison, 100 % avec.",
      price: "ProofFlow 49 € sur devis",
      plan: [
        "Listez les pièces de votre dossier.",
        "Lancez le contrôle de complétude sur la page ProofFlow.",
        "Complétez les pièces manquantes avant de facturer.",
      ],
    },
    repair: {
      answer:
        "NEXUS REPAIR AI trie les symptômes d'un appareil et signale la gravité : fumée ou batterie gonflée déclenchent une escalade sécurité immédiate. Ce n'est pas une réparation à distance, c'est un triage honnête avant l'atelier.",
      price: "Sur devis",
      plan: [
        "Décrivez les symptômes de l'appareil.",
        "Lisez la gravité et les consignes de sécurité.",
        "Escaladez vers un atelier si la gravité est haute.",
      ],
    },
    business: {
      answer:
        "NEXUS BUSINESS AI note vos prospects B2B sur 100 selon la taille, le budget, le délai et les signaux de besoin, puis les classe en tiers A, B ou C. Un budget de 0 € donne le plan Gratuit, honnêtement.",
      price: "Sur devis",
      plan: [
        "Saisissez ou importez vos prospects en CSV.",
        "Lisez le score et le tier de chacun.",
        "Contactez d'abord les tiers A avec un message adapté.",
      ],
    },
    darija: {
      answer:
        "BOALEM AI comprend le français, l'arabe et la darija, détecte l'intention et prépare un brouillon de réponse étiqueté comme gabarit, jamais présenté comme une génération de modèle. Les remboursements et plaintes exigent une relecture humaine.",
      price: "Sur devis",
      plan: [
        "Collez le message du client.",
        "Vérifiez la langue et l'intention détectées.",
        "Relisez et personnalisez le brouillon avant envoi.",
      ],
    },
    automation: {
      answer:
        "AURA AUTOMATION HUB simule vos automatisations en mode dry-run par défaut : rien ne s'exécute réellement sans approbation serveur. Un blocage arrête la suite, honnêtement.",
      price: "Sur devis",
      plan: [
        "Décrivez le flux à automatiser.",
        "Lancez la simulation dry-run.",
        "N'activez l'exécution réelle qu'après validation.",
      ],
    },
    finance: {
      answer:
        "DAHKA FIN-LOG simule votre flux financier mois par mois sur 12 mois : pilotes, abonnements, coûts, trésorerie cumulée et piste. Les scénarios sont étiquetés hypothèses ; les revenus prouvés restent 0,00 €.",
      price: "Sur devis",
      plan: [
        "Choisissez un scénario prudent, central ou ambitieux.",
        "Ajustez pilotes, conversion et coûts.",
        "Lisez la piste de trésorerie avant de décider.",
      ],
    },
    ideas: {
      answer:
        "INNOVATEPRO note vos idées sur une vraie échelle de 0 à 100 et les classe de façon déterministe, pour décider quoi construire d'abord.",
      price: "Sur devis",
      plan: [
        "Listez vos idées avec impact et effort.",
        "Lisez le classement calculé.",
        "Construisez la première, mesurez, puis passez à la suivante.",
      ],
    },
    project: {
      answer:
        "PROJECTFLOW signale les incohérences de dépendances, bloque la porte tant qu'elles existent et calcule le chemin critique restant de votre projet.",
      price: "Sur devis",
      plan: [
        "Listez tâches et dépendances.",
        "Corrigez les incohérences signalées.",
        "Suivez le chemin critique restant.",
      ],
    },
    partners: {
      answer:
        "Le programme partenaires DAHKA offre un accès pilote gratuit au lancement, sans engagement. Le programme d'affiliation est préparé mais pas encore actif : aucune commission n'est promise avant un premier pilote vendu et des conditions signées.",
      price: "Accès pilote gratuit au lancement · Affiliation préparée, pas encore active",
      plan: [
        "Rejoignez le programme partenaires gratuitement.",
        "Testez Commerce Guardian sur un catalogue réel.",
        "L'affiliation s'activera après le premier pilote vendu.",
      ],
    },
    exchange: {
      answer:
        "DAHKA Exchange est la place de marché préparée entre marchands et agences : le marchand affiche son badge DAHKA Score, l'agence propose ses corrections, DAHKA organise la mise en relation avec le consentement des deux parties. Pas encore active.",
      price: "Préparé, pas encore actif · Aucune commission prélevée",
      plan: [
        "Obtenez votre score avec le test gratuit.",
        "Affichez votre badge DAHKA Score.",
        "La mise en relation s'ouvrira avec des partenaires consentants.",
      ],
    },
    funds: {
      answer:
        "Sept canaux de fonds sont préparés : pilote 149 €, surveillance 9/19/29 € par mois, ProofFlow 49 €, AdSense après approbation Google, affiliation et Exchange préparés, fonds récupérables en attente. Revenus prouvés aujourd'hui : 0,00 €, aucun fonds promis.",
      price: "Revenus prouvés 0,00 € · Aucun fonds promis",
      plan: [
        "Vendez le premier pilote : c'est le déclencheur principal.",
        "Proposez la surveillance après livraison du pilote.",
        "Activez les autres canaux sur preuves, jamais avant.",
      ],
    },
    badge: {
      answer:
        "Le badge DAHKA Score affiche le score réel de votre catalogue, avec la date et les mentions « auto-déclaré » et « pas une certification ». Il se génère dans votre navigateur après un import réel, sans traqueur.",
      price: "Gratuit après un test réel",
      plan: [
        "Importez votre catalogue réel dans Commerce Guardian.",
        "Générez le badge avec votre score et la date.",
        "Collez le HTML ou téléchargez le SVG sur votre site.",
      ],
    },
    enterprise: {
      answer:
        "Le portail entreprises regroupe 18 outils en 6 catégories avec leur statut réel, leurs limites et les prix prouvés seulement, plus la documentation des API same-origin existantes.",
      price: "Prix prouvés seulement · Intégration sur devis",
      plan: [
        "Parcourez les catégories d'outils.",
        "Testez l'outil gratuit correspondant à votre besoin.",
        "Demandez un devis pour une intégration d'équipe.",
      ],
    },
    discover: {
      answer:
        "Bienvenue dans DAHKA ONE UNIVERSE : 15 applications, une en production (Commerce Guardian), treize en cours, une bloquée assumée. Revenus prouvés : 0,00 €. Dites-moi votre besoin — catalogue, prix, réparation, prospects, darija, finance — et je vous route vers la bonne application.",
      price: "Test gratuit · Pilote 149 € · ProofFlow 49 € · Autres sur devis",
      plan: [
        "Décrivez votre besoin en une phrase, dans votre langue.",
        "Je détecte l'intention et vous route vers l'application.",
        "Testez gratuitement avant tout devis.",
      ],
    },
  },
  en: {
    catalogue: {
      answer:
        "Commerce Guardian checks your catalogue with 14 controls (missing or duplicate SKUs, prices, stock, incomplete listings) and produces a health score out of 100 with a prioritised report. Analysis is 100% local: your file never leaves your browser. The test is free, no account needed.",
      price: "Free test · €149 pilot on quote · €9/19/29 monthly monitoring after the pilot",
      plan: [
        "Export your catalogue CSV from your store.",
        "Import it into Commerce Guardian and read the score and critical issues.",
        "Fix critical issues first, then run the check again.",
        "If the report convinces you, request the €149 pilot on quote.",
      ],
    },
    pricing: {
      answer:
        "Here are the proven prices, nothing invented: the Commerce Guardian test is free, the full pilot costs €149 on a quote accepted in writing, then monitoring costs €9, €19 or €29 per month depending on catalogue size. ProofFlow costs €49. Other applications are on quote. No payment is taken from this site.",
      price: "€149 pilot · €9/19/29 monthly monitoring · €49 ProofFlow · Other apps on quote",
      plan: [
        "Start with the free test to see your real score.",
        "Compare monitoring tiers by your reference count.",
        "Request a written quote before any payment.",
      ],
    },
    quote: {
      answer:
        "The Commerce Guardian pilot is requested by quote: €149, up to 5,000 references, 14 controls, prioritised report, 30-minute call and a second pass within 30 days, delivered in 3 working days. The payment link is sent only after the quote is accepted in writing.",
      price: "€149 pilot on a quote accepted in writing",
      plan: [
        "Test your catalogue for free to arrive with a real score.",
        "Send the quote request with your consent.",
        "Approve the quote in writing, then receive the payment link.",
      ],
    },
    proofflow: {
      answer:
        "ProofFlow checks the completeness of a business file: quote, contract, delivery note and invoice. It computes a completeness percentage and keeps the gate closed while a document is missing. Real example: 75% without the delivery note, 100% with it.",
      price: "ProofFlow €49 on quote",
      plan: [
        "List the documents in your file.",
        "Run the completeness check on the ProofFlow page.",
        "Complete the missing documents before invoicing.",
      ],
    },
    repair: {
      answer:
        "NEXUS REPAIR AI triages device symptoms and flags severity: smoke or a swollen battery trigger an immediate safety escalation. It is not remote repair, it is honest triage before the workshop.",
      price: "On quote",
      plan: [
        "Describe the device symptoms.",
        "Read the severity and safety guidance.",
        "Escalate to a workshop if severity is high.",
      ],
    },
    business: {
      answer:
        "NEXUS BUSINESS AI scores your B2B leads out of 100 by size, budget, timeline and need signals, then ranks them in tiers A, B or C. A €0 budget honestly yields the Free plan.",
      price: "On quote",
      plan: [
        "Enter or import your leads as CSV.",
        "Read each score and tier.",
        "Contact tier A leads first with a tailored message.",
      ],
    },
    darija: {
      answer:
        "BOALEM AI understands French, Arabic and Darija, detects intent and prepares a reply draft labelled as a template, never presented as model generation. Refunds and complaints require human review.",
      price: "On quote",
      plan: [
        "Paste the customer message.",
        "Check the detected language and intent.",
        "Review and personalise the draft before sending.",
      ],
    },
    automation: {
      answer:
        "AURA AUTOMATION HUB simulates your automations in dry-run mode by default: nothing really executes without server approval. A block stops the sequence, honestly.",
      price: "On quote",
      plan: [
        "Describe the flow to automate.",
        "Run the dry-run simulation.",
        "Enable real execution only after validation.",
      ],
    },
    finance: {
      answer:
        "DAHKA FIN-LOG simulates your cash flow month by month over 12 months: pilots, subscriptions, costs, cumulative cash and runway. Scenarios are labelled assumptions; proven revenue remains €0.00.",
      price: "On quote",
      plan: [
        "Pick a cautious, central or ambitious scenario.",
        "Adjust pilots, conversion and costs.",
        "Read the cash runway before deciding.",
      ],
    },
    ideas: {
      answer:
        "INNOVATEPRO scores your ideas on a real 0 to 100 scale and ranks them deterministically, so you decide what to build first.",
      price: "On quote",
      plan: [
        "List your ideas with impact and effort.",
        "Read the computed ranking.",
        "Build the first one, measure, then move to the next.",
      ],
    },
    project: {
      answer:
        "PROJECTFLOW flags dependency inconsistencies, keeps the gate closed while they exist and computes the remaining critical path of your project.",
      price: "On quote",
      plan: [
        "List tasks and dependencies.",
        "Fix the flagged inconsistencies.",
        "Follow the remaining critical path.",
      ],
    },
    partners: {
      answer:
        "The DAHKA partner programme offers free pilot access at launch, with no commitment. The affiliate programme is prepared but not yet active: no commission is promised before a first pilot is sold and terms are signed.",
      price: "Free pilot access at launch · Affiliation prepared, not yet active",
      plan: [
        "Join the partner programme for free.",
        "Test Commerce Guardian on a real catalogue.",
        "Affiliation activates after the first pilot is sold.",
      ],
    },
    exchange: {
      answer:
        "DAHKA Exchange is the prepared marketplace between merchants and agencies: the merchant shows their DAHKA Score badge, the agency offers catalogue fixes, DAHKA organises the introduction with both parties' consent. Not yet active.",
      price: "Prepared, not yet active · No commission taken",
      plan: [
        "Get your score with the free test.",
        "Display your DAHKA Score badge.",
        "Introductions open once consenting partners join.",
      ],
    },
    funds: {
      answer:
        "Seven fund channels are prepared: €149 pilot, €9/19/29 monthly monitoring, €49 ProofFlow, AdSense after Google approval, prepared affiliation and Exchange, recoverable funds pending. Proven revenue today: €0.00, no funds promised.",
      price: "Proven revenue €0.00 · No funds promised",
      plan: [
        "Sell the first pilot: it is the main trigger.",
        "Offer monitoring after delivering the pilot.",
        "Activate other channels on proof, never before.",
      ],
    },
    badge: {
      answer:
        "The DAHKA Score badge shows your catalogue's real score, with the date and the mentions “self-declared” and “not a certification”. It is generated in your browser after a real import, with no tracker.",
      price: "Free after a real test",
      plan: [
        "Import your real catalogue into Commerce Guardian.",
        "Generate the badge with your score and the date.",
        "Paste the HTML or download the SVG for your site.",
      ],
    },
    enterprise: {
      answer:
        "The enterprise portal groups 18 tools in 6 categories with their real status, limits and proven prices only, plus documentation of the existing same-origin APIs.",
      price: "Proven prices only · Integration on quote",
      plan: [
        "Browse the tool categories.",
        "Test the free tool matching your need.",
        "Request a quote for a team integration.",
      ],
    },
    discover: {
      answer:
        "Welcome to DAHKA ONE UNIVERSE: 15 applications, one in production (Commerce Guardian), thirteen in progress, one honestly blocked. Proven revenue: €0.00. Tell me your need — catalogue, pricing, repair, leads, Darija, finance — and I will route you to the right application.",
      price: "Free test · €149 pilot · €49 ProofFlow · Others on quote",
      plan: [
        "Describe your need in one sentence, in your language.",
        "I detect the intent and route you to the application.",
        "Test for free before any quote.",
      ],
    },
  },
  ar: {
    catalogue: {
      answer:
        "يفحص Commerce Guardian الكتالوج الخاص بك بـ 14 مراقبة (رموز SKU مفقودة أو مكررة، الأسعار، المخزون، بطاقات غير مكتملة) وينتج نقاط صحة من 100 مع تقرير مرتب بالأولوية. التحليل محلي 100%: ملفك لا يغادر متصفحك أبدًا. الاختبار مجاني، دون حساب.",
      price: "اختبار مجاني · عرض تجريبي 149 € بعرض سعر · مراقبة 9/19/29 € شهريًا بعد التجريبي",
      plan: [
        "صدّر ملف CSV للكتالوج من متجرك.",
        "استورده في Commerce Guardian واقرأ النقاط والمشاكل الحرجة.",
        "أصلح المشاكل الحرجة أولًا ثم أعد المراقبة.",
        "إذا أقنعك التقرير، اطلب العرض التجريبي بـ 149 € بعرض سعر.",
      ],
    },
    pricing: {
      answer:
        "هذه هي الأسعار المثبتة، دون اختراع: اختبار Commerce Guardian مجاني، العرض التجريبي الكامل يكلف 149 € بعرض سعر مقبول كتابةً، ثم المراقبة تكلف 9 أو 19 أو 29 € شهريًا حسب حجم الكتالوج. ProofFlow يكلف 49 €. التطبيقات الأخرى بعرض سعر. لا يُقتطع أي دفع من هذا الموقع.",
      price: "عرض تجريبي 149 € · مراقبة 9/19/29 € شهريًا · ProofFlow 49 € · الباقي بعرض سعر",
      plan: [
        "ابدأ بالاختبار المجاني لترى نقاطك الحقيقية.",
        "قارن مستويات المراقبة حسب عدد مراجعك.",
        "اطلب عرض سعر مكتوبًا قبل أي دفع.",
      ],
    },
    quote: {
      answer:
        "يُطلب العرض التجريبي Commerce Guardian بعرض سعر: 149 €، حتى 5 000 مرجع، 14 مراقبة، تقرير مرتب بالأولوية، مكالمة 30 دقيقة ومرور ثانٍ خلال 30 يومًا، والتسليم في 3 أيام عمل. رابط الدفع يُرسل فقط بعد قبول عرض السعر كتابةً.",
      price: "عرض تجريبي 149 € بعرض سعر مقبول كتابةً",
      plan: [
        "اختبر كتالوجك مجانًا لتصل بنقاط حقيقية.",
        "أرسل طلب عرض السعر بموافقتك.",
        "وافق على عرض السعر كتابةً ثم استلم رابط الدفع.",
      ],
    },
    proofflow: {
      answer:
        "يتحقق ProofFlow من اكتمال ملف تجاري: عرض سعر وعقد ووصل تسليم وفاتورة. يحسب نسبة الاكتمال ويبقي البوابة مغلقة ما دامت وثيقة ناقصة. مثال حقيقي: 75% دون وصل التسليم، 100% معه.",
      price: "ProofFlow 49 € بعرض سعر",
      plan: [
        "اسرد وثائق ملفك.",
        "شغّل مراقبة الاكتمال في صفحة ProofFlow.",
        "أكمل الوثائق الناقصة قبل الفوترة.",
      ],
    },
    repair: {
      answer:
        "يفرز NEXUS REPAIR AI أعراض جهاز ويشير إلى الخطورة: الدخان أو البطارية المنتفخة يطلقان تصعيد أمان فوريًا. ليس إصلاحًا عن بُعد، بل فرز صادق قبل الورشة.",
      price: "بعرض سعر",
      plan: [
        "صِف أعراض الجهاز.",
        "اقرأ الخطورة وإرشادات الأمان.",
        "صعّد إلى ورشة إذا كانت الخطورة عالية.",
      ],
    },
    business: {
      answer:
        "ينقّط NEXUS BUSINESS AI عملاءك المحتملين B2B من 100 حسب الحجم والميزانية والأجل وإشارات الحاجة، ثم يصنفهم في مستويات A أو B أو C. ميزانية 0 € تعطي الخطة المجانية، بصدق.",
      price: "بعرض سعر",
      plan: [
        "أدخل عملاءك المحتملين أو استوردهم CSV.",
        "اقرأ نقاط ومستوى كل واحد.",
        "اتصل أولًا بالمستوى A برسالة مناسبة.",
      ],
    },
    darija: {
      answer:
        "يفهم BOALEM AI الفرنسية والعربية والدارجة، يكشف النية ويحضّر مسودة رد موسومة كقالب، لا تُقدَّم أبدًا كتوليد نموذج. الاستردادات والشكاوى تتطلب مراجعة بشرية.",
      price: "بعرض سعر",
      plan: [
        "الصق رسالة العميل.",
        "تحقق من اللغة والنية المكشوفتين.",
        "راجع المسودة وخصّصها قبل الإرسال.",
      ],
    },
    automation: {
      answer:
        "يحاكي AURA AUTOMATION HUB أتمتتك في وضع dry-run افتراضيًا: لا شيء يُنفَّذ فعلًا دون موافقة الخادم. الحظر يوقف التسلسل، بصدق.",
      price: "بعرض سعر",
      plan: [
        "صِف التدفق المراد أتمتته.",
        "شغّل محاكاة dry-run.",
        "فعّل التنفيذ الحقيقي فقط بعد التحقق.",
      ],
    },
    finance: {
      answer:
        "يحاكي DAHKA FIN-LOG تدفقك المالي شهرًا بشهر على 12 شهرًا: عروض تجريبية واشتراكات وتكاليف وخزينة متراكمة ومدى. السيناريوهات موسومة فرضيات؛ الدخل المثبت يبقى 0,00 €.",
      price: "بعرض سعر",
      plan: [
        "اختر سيناريو حذرًا أو مركزيًا أو طموحًا.",
        "عدّل العروض التجريبية والتحويل والتكاليف.",
        "اقرأ مدى الخزينة قبل القرار.",
      ],
    },
    ideas: {
      answer:
        "ينقّط INNOVATEPRO أفكارك على سلم حقيقي من 0 إلى 100 ويرتبها بشكل حتمي، لتقرر ما تبنيه أولًا.",
      price: "بعرض سعر",
      plan: [
        "اسرد أفكارك مع الأثر والجهد.",
        "اقرأ الترتيب المحسوب.",
        "ابنِ الأولى وقِس ثم انتقل إلى التالية.",
      ],
    },
    project: {
      answer:
        "يشير PROJECTFLOW إلى تناقضات التبعيات، يبقي البوابة مغلقة ما دامت موجودة ويحسب المسار الحرج المتبقي لمشروعك.",
      price: "بعرض سعر",
      plan: [
        "اسرد المهام والتبعيات.",
        "أصلح التناقضات المشار إليها.",
        "اتبع المسار الحرج المتبقي.",
      ],
    },
    partners: {
      answer:
        "يمنح برنامج شركاء DAHKA وصولًا تجريبيًا مجانيًا عند الإطلاق، دون التزام. برنامج الشراكة بالعمولة مُحضّر لكن غير مفعّل بعد: لا عمولة موعودة قبل أول عرض تجريبي مباع وشروط موقعة.",
      price: "وصول تجريبي مجاني عند الإطلاق · شراكة مُحضّرة، غير مفعّلة بعد",
      plan: [
        "انضم إلى برنامج الشركاء مجانًا.",
        "اختبر Commerce Guardian على كتالوج حقيقي.",
        "تُفعَّل الشراكة بعد بيع أول عرض تجريبي.",
      ],
    },
    exchange: {
      answer:
        "DAHKA Exchange هي السوق المُحضّرة بين التجار والوكالات: يعرض التاجر شارة DAHKA Score، تقترح الوكالة إصلاحاتها، وينظم DAHKA التعارف بموافقة الطرفين. غير مفعّلة بعد.",
      price: "مُحضّرة، غير مفعّلة بعد · لا عمولة مقتطعة",
      plan: [
        "احصل على نقاطك بالاختبار المجاني.",
        "اعرض شارة DAHKA Score.",
        "يُفتح التعارف عند انضمام شركاء موافقين.",
      ],
    },
    funds: {
      answer:
        "سبع قنوات أموال مُحضّرة: عرض تجريبي 149 €، مراقبة 9/19/29 € شهريًا، ProofFlow 49 €، AdSense بعد موافقة Google، شراكة وExchange مُحضّران، أموال قابلة للاسترداد قيد الانتظار. الدخل المثبت اليوم: 0,00 €، لا أموال موعودة.",
      price: "الدخل المثبت 0,00 € · لا أموال موعودة",
      plan: [
        "بِع أول عرض تجريبي: هو المحرّك الرئيسي.",
        "اعرض المراقبة بعد تسليم العرض التجريبي.",
        "فعّل القنوات الأخرى على أدلة، لا قبلها أبدًا.",
      ],
    },
    badge: {
      answer:
        "تعرض شارة DAHKA Score نقاط كتالوجك الحقيقية، مع التاريخ وذكرَي «مُعلنة ذاتيًا» و«ليست شهادة». تُولَّد في متصفحك بعد استيراد حقيقي، دون متتبع.",
      price: "مجانية بعد اختبار حقيقي",
      plan: [
        "استورد كتالوجك الحقيقي في Commerce Guardian.",
        "ولّد الشارة بنقاطك والتاريخ.",
        "الصق HTML أو حمّل SVG لموقعك.",
      ],
    },
    enterprise: {
      answer:
        "يجمع بوابة الشركات 18 أداة في 6 فئات مع حالتها الحقيقية وحدودها والأسعار المثبتة فقط، إضافة إلى توثيق واجهات API same-origin الموجودة.",
      price: "أسعار مثبتة فقط · تكامل بعرض سعر",
      plan: [
        "تصفح فئات الأدوات.",
        "اختبر الأداة المجانية المناسبة لحاجتك.",
        "اطلب عرض سعر لتكامل فريق.",
      ],
    },
    discover: {
      answer:
        "مرحبًا في DAHKA ONE UNIVERSE: 15 تطبيقًا، واحد في الإنتاج (Commerce Guardian)، ثلاثة عشر قيد التقدم، واحد محظور بصدق. الدخل المثبت: 0,00 €. أخبرني بحاجتك — كتالوج، أسعار، إصلاح، عملاء محتملون، دارجة، مالية — وأوجّهك إلى التطبيق الصحيح.",
      price: "اختبار مجاني · عرض تجريبي 149 € · ProofFlow 49 € · الباقي بعرض سعر",
      plan: [
        "صِف حاجتك في جملة واحدة، بلغتك.",
        "أكشف النية وأوجّهك إلى التطبيق.",
        "اختبر مجانًا قبل أي عرض سعر.",
      ],
    },
  },
};

export function getAssistantAnswer(intent, locale) {
  const lang = locale === "en" ? "en" : locale === "ar" || locale === "dz" ? "ar" : "fr";
  const safeIntent = DAHKA_AI_INTENT_IDS.includes(intent) ? intent : "discover";
  return ANSWERS[lang][safeIntent];
}

// Réponse complète de l'assistant, calculée localement : langue détectée,
// intention, application cible, réponse, prix prouvé et plan d'action.
const FRENCH_MARKERS = [
  "je", "mon", "ma", "mes", "combien", "coute", "coûte", "veux",
  "bonjour", "merci", "pour", "avec", "les", "des", "une", "est",
];

export function buildAssistantReply(text, locale) {
  const detected = detectAssistantLanguage(text);
  // On répond dans la langue de la question quand elle est détectée avec
  // des marqueurs positifs ; la locale de page ne sert que de repli quand
  // la question est trop courte ou ambiguë.
  const words = normalizeAssistantText(text).split(" ").filter(Boolean);
  const frenchHits = words.filter((word) =>
    FRENCH_MARKERS.map(normalizeAssistantText).includes(word),
  ).length;
  let language = detected;
  if (detected === "fr" && frenchHits === 0 && locale && locale !== "auto") {
    language = locale;
  }
  const { intent, score, matched } = detectAssistantIntent(text);
  const route = DAHKA_AI_ROUTES[intent];
  const content = getAssistantAnswer(intent, language);
  return {
    language,
    detectedLanguage: detected,
    intent,
    score,
    matched,
    app: route.app,
    href: route.href,
    answer: content.answer,
    price: content.price,
    plan: [...content.plan],
    local: true,
    generatedByModel: false,
  };
}

export const DAHKA_AI_COPY = Object.freeze({
  fr: {
    metaTitle: "DAHKA AI — assistant local FR/EN/AR/darija | DAHKA",
    metaDescription:
      "DAHKA AI comprend votre besoin en français, anglais, arabe et darija, vous route vers la bonne application DAHKA, explique les prix prouvés (pilote 149 €, surveillance 9/19/29 €, ProofFlow 49 €) et génère un plan d'action. 100 % local : aucune donnée envoyée, aucun modèle externe.",
    eyebrow: "DAHKA AI · Assistant intelligent 100 % local",
    title: "Dites votre besoin, DAHKA AI vous route",
    lead: "DAHKA AI est intégré à toutes les applications DAHKA : il comprend les intentions en français, anglais, arabe et darija, vous envoie vers la bonne application, explique les offres et prix prouvés et génère un plan d'action. Honnêtement : c'est un moteur intelligent local dans votre navigateur, pas un modèle externe. Aucune donnée n'est envoyée, aucun secret, aucun résultat promis.",
    askLabel: "Votre besoin, dans votre langue",
    askPlaceholder: "Ex. : mon catalogue Shopify a des SKU en double, chhal le prix ?",
    askButton: "Demander à DAHKA AI",
    suggestionsTitle: "Essayez une question",
    suggestions: [
      "Mon catalogue a des erreurs de stock",
      "Combien coûte le pilote ?",
      "Bghit nchri, chhal taman ?",
      "How much is the monitoring?",
      "Mon téléphone est cassé, batterie gonflée",
      "كيف أُولّد أموالًا مع DAHKA؟",
    ],
    answerTitle: "Réponse de DAHKA AI",
    appLabel: "Application recommandée",
    priceLabel: "Prix prouvé",
    planLabel: "Plan d'action",
    openApp: "Ouvrir l'application",
    detectedLabel: "Intention détectée",
    honestTitle: "Ce que DAHKA AI est, et n'est pas",
    honestBody:
      "DAHKA AI est un moteur déterministe local : détection de langue et d'intention, routage vers les 15 applications, prix prouvés uniquement (pilote 149 €, surveillance 9/19/29 € par mois, ProofFlow 49 €, reste sur devis) et plans d'action. Ce n'est pas un modèle de langage externe, il n'envoie aucune donnée, ne collecte rien sans consentement et ne promet ni revenu ni résultat. Revenus prouvés à ce jour : 0,00 €.",
    ctaTest: "Tester Commerce Guardian gratuitement",
    ctaUniverse: "Voir les 15 applications",
    backHome: "Accueil",
    backServices: "Prestations",
    footerNote: "Assistant local, aucune donnée envoyée depuis cette page.",
  },
  en: {
    metaTitle: "DAHKA AI — local assistant FR/EN/AR/Darija | DAHKA",
    metaDescription:
      "DAHKA AI understands your need in French, English, Arabic and Darija, routes you to the right DAHKA application, explains proven prices (€149 pilot, €9/19/29 monitoring, €49 ProofFlow) and generates an action plan. 100% local: no data sent, no external model.",
    eyebrow: "DAHKA AI · 100% local intelligent assistant",
    title: "State your need, DAHKA AI routes you",
    lead: "DAHKA AI is integrated across every DAHKA application: it understands intents in French, English, Arabic and Darija, sends you to the right application, explains proven offers and prices and generates an action plan. Honestly: it is a local intelligent engine in your browser, not an external model. No data is sent, no secret, no promised result.",
    askLabel: "Your need, in your language",
    askPlaceholder: "E.g.: my Shopify catalogue has duplicate SKUs, how much is it?",
    askButton: "Ask DAHKA AI",
    suggestionsTitle: "Try a question",
    suggestions: [
      "My catalogue has stock errors",
      "How much is the pilot?",
      "Bghit nchri, chhal taman ?",
      "Combien coûte la surveillance ?",
      "My phone is broken, swollen battery",
      "كيف أُولّد أموالًا مع DAHKA؟",
    ],
    answerTitle: "DAHKA AI answer",
    appLabel: "Recommended application",
    priceLabel: "Proven price",
    planLabel: "Action plan",
    openApp: "Open the application",
    detectedLabel: "Detected intent",
    honestTitle: "What DAHKA AI is, and is not",
    honestBody:
      "DAHKA AI is a local deterministic engine: language and intent detection, routing to the 15 applications, proven prices only (€149 pilot, €9/19/29 monthly monitoring, €49 ProofFlow, the rest on quote) and action plans. It is not an external language model, it sends no data, collects nothing without consent and promises neither income nor results. Proven revenue to date: €0.00.",
    ctaTest: "Test Commerce Guardian for free",
    ctaUniverse: "See the 15 applications",
    backHome: "Home",
    backServices: "Services",
    footerNote: "Local assistant, no data sent from this page.",
  },
  ar: {
    metaTitle: "DAHKA AI — مساعد محلي FR/EN/AR/دارجة | DAHKA",
    metaDescription:
      "يفهم DAHKA AI حاجتك بالفرنسية والإنجليزية والعربية والدارجة، يوجّهك إلى تطبيق DAHKA الصحيح، يشرح الأسعار المثبتة (عرض تجريبي 149 €، مراقبة 9/19/29 €، ProofFlow 49 €) ويولّد خطة عمل. محلي 100%: لا بيانات مرسلة، لا نموذج خارجي.",
    eyebrow: "DAHKA AI · مساعد ذكي محلي 100%",
    title: "قُل حاجتك، وDAHKA AI يوجّهك",
    lead: "DAHKA AI مدمج في كل تطبيقات DAHKA: يفهم النوايا بالفرنسية والإنجليزية والعربية والدارجة، يرسلك إلى التطبيق الصحيح، يشرح العروض والأسعار المثبتة ويولّد خطة عمل. بصدق: إنه محرك ذكي محلي في متصفحك، ليس نموذجًا خارجيًا. لا بيانات مرسلة، لا أسرار، لا نتائج موعودة.",
    askLabel: "حاجتك، بلغتك",
    askPlaceholder: "مثال: كتالوج Shopify لديّ فيه SKU مكررة، كم السعر؟",
    askButton: "اسأل DAHKA AI",
    suggestionsTitle: "جرّب سؤالًا",
    suggestions: [
      "الكتالوج لديّ فيه أخطاء مخزون",
      "كم يكلف العرض التجريبي؟",
      "Bghit nchri, chhal taman ?",
      "How much is the monitoring?",
      "هاتفي مكسور، بطارية منتفخة",
      "Comment générer des fonds avec DAHKA ?",
    ],
    answerTitle: "رد DAHKA AI",
    appLabel: "التطبيق الموصى به",
    priceLabel: "السعر المثبت",
    planLabel: "خطة العمل",
    openApp: "افتح التطبيق",
    detectedLabel: "النية المكشوفة",
    honestTitle: "ما هو DAHKA AI، وما ليس هو",
    honestBody:
      "DAHKA AI محرك حتمي محلي: كشف اللغة والنية، توجيه إلى التطبيقات الـ 15، أسعار مثبتة فقط (عرض تجريبي 149 €، مراقبة 9/19/29 € شهريًا، ProofFlow 49 €، الباقي بعرض سعر) وخطط عمل. ليس نموذج لغة خارجيًا، لا يرسل أي بيانات، لا يجمع شيئًا دون موافقة ولا يعد بدخل ولا بنتائج. الدخل المثبت حتى اليوم: 0,00 €.",
    ctaTest: "اختبر Commerce Guardian مجانًا",
    ctaUniverse: "اطّلع على التطبيقات الـ 15",
    backHome: "الرئيسية",
    backServices: "الخدمات",
    footerNote: "مساعد محلي، لا بيانات مرسلة من هذه الصفحة.",
  },
});

export function getDahkaAiCopy(locale) {
  const lang = locale === "en" ? "en" : locale === "ar" || locale === "dz" ? "ar" : "fr";
  return DAHKA_AI_COPY[lang];
}
