// Contenu public de BOALEM : identité, modes, réglages, wilayas et proverbes.
// Tout est vérifiable : les wilayas viennent du Journal officiel, les proverbes
// d'une étude publiée. Rien n'est inventé pour « faire joli ».

export const BRAND = Object.freeze({
  name: "BOALEM",
  nameAr: "بوعلام",
  taglineAr: "صاحب الهدرة الزينة",
  taglineFr: "ضحكة وفايدة",
  path: "/boalem",
});

export const MODES = Object.freeze([
  {
    id: "chat",
    icon: "💬",
    ar: "دردشة",
    fr: "Discussion",
    helpAr: "نكتة موقف، نصيحة، ولا غير هدرة خفيفة… راني هنا.",
    helpFr: "Une blague de situation, un conseil, ou juste une discussion légère.",
    placeholderAr: "اكتب كيما تهدر…",
    placeholderFr: "Écrivez comme vous parlez…",
    suggestions: [
      {
        ar: "ضحّكني على موقف تاع réveil ما نوضش",
        fr: "Raconte-moi une situation de réveil raté",
      },
      {
        ar: "عندي مشكل مع واحد جار، كيفاش نهدّن الأمور؟",
        fr: "Un souci avec un voisin : comment calmer le jeu ?",
      },
    ],
  },
  {
    id: "proverb",
    icon: "📜",
    ar: "أمثال",
    fr: "Proverbes",
    helpAr: "نفهموا الحكمة ونلقاو مثال من حياتنا. أصل المثل ما نخلّقوهش.",
    helpFr:
      "Comprendre la sagesse et trouver un exemple du quotidien, sans inventer l'origine.",
    placeholderAr: "اكتب مثل ولا كلمة، ونفسّرهم ليك…",
    placeholderFr: "Écrivez un proverbe ou un mot, je l'explique…",
    suggestions: [
      {
        ar: "فسّرلي: الصابر ينال، واعطيني مثال نستعملو اليوم",
        fr: "Explique « الصابر ينال » avec un exemple d'aujourd'hui",
      },
    ],
  },
  {
    id: "message",
    icon: "✍️",
    ar: "رسالة",
    fr: "Message",
    helpAr:
      "رسالة محترمة، شكوى، طلب موعد… مسودة جاهزة تراجعها قبل ما تبعث.",
    helpFr:
      "Message respectueux, réclamation, demande de rendez-vous : un brouillon à relire.",
    placeholderAr: "لمن الرسالة وواش راك تحب تقول؟",
    placeholderFr: "À qui et que voulez-vous dire ?",
    suggestions: [
      {
        ar: "عاونّي نكتب رسالة محترمة باش نطلب موعد مقابلة عمل",
        fr: "Un message poli pour demander un entretien",
      },
      {
        ar: "نحب نشكي على طلبية وصلت متأخرة، بلا ما نكون قاسي",
        fr: "Réclamation pour une commande en retard, sans agressivité",
      },
    ],
  },
  {
    id: "job",
    icon: "💼",
    ar: "خدمة وCV",
    fr: "Emploi & CV",
    helpAr:
      "مقابلة خدمة، CV ولا تعلّم صنعة. خطوات على حساب تجربتك الحقيقية.",
    helpFr:
      "Entretien, CV ou apprentissage : des étapes basées sur votre vraie expérience.",
    placeholderAr: "واش من خدمة؟ واش عندك من تجربة؟",
    placeholderFr: "Quel poste ? Quelle expérience réelle ?",
    suggestions: [
      {
        ar: "عندي مقابلة خدمة غدوة، حضّرلي 5 أسئلة وعاونّي نجاوب بلا ما نخترع خبرة",
        fr: "Prépare 5 questions d'entretien sans inventer d'expérience",
      },
      {
        ar: "أنا طالب، كيفاش نكتب CV بلا خبرة؟",
        fr: "Étudiant : comment écrire un CV sans expérience ?",
      },
    ],
  },
  {
    id: "plan",
    icon: "🧭",
    ar: "خطة يومك",
    fr: "Plan du jour",
    helpAr:
      "نقسموا المهمة لخطوات: وقت، مصروف بالدينار، مشتريات ولا مشروع صغير.",
    helpFr:
      "Découper une tâche en étapes : temps, budget en dinar, achats ou petit projet.",
    placeholderAr: "واش راك تحب تنظّم؟ واش عندك من وقت ومصروف؟",
    placeholderFr: "Que voulez-vous organiser ? Quel temps et quel budget ?",
    suggestions: [
      {
        ar: "حاب ندير ميزانية للمصروف بالدينار، اسقسي واش تحتاج باش نبدأ",
        fr: "Budget mensuel en dinar : demande-moi ce qu'il faut",
      },
      {
        ar: "عندي 3 أيام باش نوجد مشروع صغير، كيفاش نقسّم الوقت؟",
        fr: "Trois jours pour préparer un petit projet : comment répartir ?",
      },
    ],
  },
]);

export const MODE_IDS = Object.freeze(MODES.map((mode) => mode.id));

export const PERSONAS = Object.freeze([
  { id: "boulam", ar: "بوعلام", fr: "Utile et chaleureux" },
  { id: "zitoune", ar: "سي زيتون", fr: "Comique et mordant" },
]);

export const SCRIPTS = Object.freeze([
  { id: "ar", ar: "دارجة بالحروف العربية", fr: "Darija en lettres arabes" },
  {
    id: "latin",
    ar: "دارجة بالحروف اللاتينية",
    fr: "Darija en lettres latines",
  },
  { id: "fr", ar: "فرنسية", fr: "Français" },
]);

export const HUMOR = Object.freeze([
  { id: "gentle", ar: "خفيف", fr: "Une petite touche" },
  { id: "funny", ar: "زيد الضحك", fr: "Plus comique" },
  { id: "off", ar: "جدّي", fr: "Sérieux" },
]);

// Journal officiel n°25 du 5 avril 2026 : 69 wilayas.
export const WILAYAS = Object.freeze([
  "Adrar",
  "Chlef",
  "Laghouat",
  "Oum El Bouaghi",
  "Batna",
  "Béjaïa",
  "Biskra",
  "Béchar",
  "Blida",
  "Bouira",
  "Tamanrasset",
  "Tébessa",
  "Tlemcen",
  "Tiaret",
  "Tizi Ouzou",
  "Alger",
  "Djelfa",
  "Jijel",
  "Sétif",
  "Saïda",
  "Skikda",
  "Sidi Bel Abbès",
  "Annaba",
  "Guelma",
  "Constantine",
  "Médéa",
  "Mostaganem",
  "M’Sila",
  "Mascara",
  "Ouargla",
  "Oran",
  "El Bayadh",
  "Illizi",
  "Bordj Bou Arreridj",
  "Boumerdès",
  "El Tarf",
  "Tindouf",
  "Tissemsilt",
  "El Oued",
  "Khenchela",
  "Souk Ahras",
  "Tipaza",
  "Mila",
  "Aïn Defla",
  "Naâma",
  "Aïn Témouchent",
  "Ghardaïa",
  "Relizane",
  "Timimoun",
  "Bordj Badji Mokhtar",
  "Ouled Djellal",
  "Béni Abbès",
  "In Salah",
  "In Guezzam",
  "Touggourt",
  "Djanet",
  "El Meghaier",
  "El Meniaa",
  "Aflou",
  "Barika",
  "El Kantara",
  "Bir El Ater",
  "El Aricha",
  "Ksar Chellala",
  "Aïn Ouessara",
  "Messaad",
  "Ksar El Boukhari",
  "Boussaâda",
  "El Abiodh Sidi Cheikh",
]);

export const PROVERBS = Object.freeze([
  {
    id: "experience",
    text: "اللي فاتك بليلة فاتك بحيلة",
    latin: "Li fatek b lila, fatek b hila.",
    meaning:
      "الخبرة تعلّم الإنسان حوايج ما يلقاهمش غير في الكتب. اسمع النصيحة، وبقى خمّم بعقلك.",
    fr: "L’expérience peut apporter une idée que l’on n’avait pas encore envisagée.",
    example: "قبل ما تبدأ مشروع، اسقسي واحد جرّب نفس الخدمة.",
    page: 21,
  },
  {
    id: "patience",
    text: "الصابر ينال",
    latin: "Es-saber yenal.",
    meaning:
      "الصبر مع السعي يعاونك توصل. ماشي معناها تسكت على الظلم ولا تبقى تستنّى بلا ما تدير والو.",
    fr: "La patience accompagne les efforts ; elle ne remplace pas l’action.",
    example: "تعلّم صنعة شوية بشوية، وما تحكمش على روحك من أول نهار.",
    page: 22,
  },
  {
    id: "work",
    text: "يفنى مال الجدين وتبقى خدمة اليدين",
    latin: "Yefna mal el-jeddin, w tebqa khedmet el-yeddin.",
    meaning: "الدراهم يقدرو يكملو، بصح الصنعة والمهارة يبقاو يعاونوك.",
    fr: "Une compétence durable aide à reconstruire des ressources.",
    example: "استثمر وقتك في مهارة تستعملها، كيما التصليح ولا الكتابة.",
    page: 23,
  },
]);

export const PROVERB_IDS = Object.freeze(PROVERBS.map((proverb) => proverb.id));

export const SOURCES = Object.freeze({
  proverbs: {
    label: "Kharkhache & Ladjel (2022)",
    url: "https://search.shamaa.org/PDF/Articles/AEAjjpses/AjjpsesVol7No2Y2022/ajjpses_2022-v7-n2_1540-1570_fre.pdf",
  },
  wilayas: {
    label: "Journal officiel n°25, 5 avril 2026",
    url: "https://www.joradp.dz/FTP/jo-francais/2026/F2026025.pdf",
  },
});

export const UI = Object.freeze({
  newChat: { ar: "محادثة جديدة", fr: "Nouvelle conversation" },
  conversations: { ar: "محادثاتك", fr: "Vos conversations" },
  searchConversations: {
    ar: "قلّب في محادثاتك…",
    fr: "Rechercher une conversation…",
  },
  noConversations: {
    ar: "مازال ما كاين حتى محادثة.",
    fr: "Aucune conversation pour l'instant.",
  },
  noResults: { ar: "ما لقيناش نتيجة.", fr: "Aucun résultat." },
  settings: { ar: "إعدادات الهدرة", fr: "Réglages" },
  settingsTitle: { ar: "على حساب هدرتك", fr: "À votre façon de parler" },
  persona: { ar: "الشخصية", fr: "Personnalité" },
  wilaya: { ar: "ولايتك", fr: "Votre wilaya" },
  wilayaNone: {
    ar: "دارجة عامة · بلا ولاية",
    fr: "Darija générale, sans wilaya",
  },
  script: { ar: "طريقة الكتابة", fr: "Écriture" },
  humor: { ar: "شحال من ضحكة؟", fr: "Dose d'humour" },
  localExpression: {
    ar: "علّمني كلمة من عندكم",
    fr: "Apprenez-moi une expression",
  },
  localHint: {
    ar: "مثال: عندنا نقولو… ومعناها…",
    fr: "Exemple : chez nous on dit… et ça veut dire…",
  },
  wilayaHint: {
    ar: "اختيار الولاية يوجّه الهدرة، ما يضمنش إتقان كل لهجة. تصحيحك يعاون.",
    fr: "Le choix de la wilaya oriente le style ; il ne garantit pas chaque parler local.",
  },
  close: { ar: "غلق", fr: "Fermer" },
  reset: { ar: "رجّع الافتراضي", fr: "Réinitialiser" },
  send: { ar: "ابعث", fr: "Envoyer" },
  stop: { ar: "وقّف", fr: "Arrêter" },
  copy: { ar: "انسخ", fr: "Copier" },
  copied: { ar: "تنسخ", fr: "Copié" },
  copyFailed: {
    ar: "النسخ ما خدمش، سلكسي النص.",
    fr: "Copie impossible, sélectionnez le texte.",
  },
  regenerate: { ar: "عاود", fr: "Régénérer" },
  exportMd: { ar: "صدّر Markdown", fr: "Exporter en Markdown" },
  exportJson: { ar: "صدّر JSON", fr: "Exporter en JSON" },
  clearChat: { ar: "امسح المحادثة", fr: "Effacer la conversation" },
  deleteChat: { ar: "احذف المحادثة", fr: "Supprimer" },
  confirmClear: {
    ar: "تمسح كل رسائل هاد المحادثة؟",
    fr: "Effacer tous les messages de cette conversation ?",
  },
  theme: { ar: "الضوء", fr: "Thème" },
  themeLight: { ar: "نهار", fr: "Clair" },
  themeDark: { ar: "ليل", fr: "Sombre" },
  themeSystem: { ar: "النظام", fr: "Système" },
  shortcuts: { ar: "اختصارات", fr: "Raccourcis" },
  shortcutsTitle: { ar: "اختصارات الكلافيي", fr: "Raccourcis clavier" },
  shortcutSend: {
    ar: "Enter = ابعث · Shift+Enter = سطر جديد",
    fr: "Entrée = envoyer · Maj+Entrée = nouvelle ligne",
  },
  shortcutPalette: {
    ar: "Ctrl/⌘ + K = لوحة الأوامر",
    fr: "Ctrl/⌘ + K = palette de commandes",
  },
  shortcutNew: {
    ar: "Ctrl/⌘ + Shift + O = محادثة جديدة",
    fr: "Ctrl/⌘ + Maj + O = nouvelle conversation",
  },
  shortcutEscape: {
    ar: "Esc = غلق النوافذ",
    fr: "Échap = fermer les panneaux",
  },
  paletteTitle: { ar: "لوحة الأوامر", fr: "Palette de commandes" },
  palettePlaceholder: { ar: "اكتب أمر…", fr: "Tapez une commande…" },
  paletteHint: {
    ar: "↑ ↓ للتنقّل · Enter للتشغيل · Esc للغلق",
    fr: "↑ ↓ pour naviguer · Entrée pour lancer · Échap pour fermer",
  },
  commandMode: { ar: "بدّل النمط", fr: "Changer de mode" },
  commandTheme: { ar: "بدّل الضوء", fr: "Changer de thème" },
  commandHome: { ar: "رجّع للبداية", fr: "Retour à l'accueil" },
  commandSettings: { ar: "افتح الإعدادات", fr: "Ouvrir les réglages" },
  commandExport: { ar: "صدّر المحادثة", fr: "Exporter la conversation" },
  home: { ar: "البداية", fr: "Accueil" },
  heroTagline: {
    ar: "نهدروا بالدزيرية، نضحكوا باحترام، ونلقاو خطوة تنفعك اليوم.",
    fr: "On parle darija, on rit avec respect, et on trouve une étape utile aujourd'hui.",
  },
  composerLabel: { ar: "رسالتك", fr: "Votre message" },
  suggestionsTitle: { ar: "اقتراحات سريعة", fr: "Suggestions" },
  proverbOfDay: { ar: "من حكمة الناس", fr: "Sagesse populaire" },
  proverbNext: { ar: "مثل آخر", fr: "Autre proverbe" },
  proverbExplain: { ar: "فسّرلي", fr: "Explique-moi" },
  proverbLatin: { ar: "باللاتينية", fr: "Translittération" },
  proverbFr: { ar: "المعنى بالفرنسية", fr: "Sens en français" },
  proverbExample: { ar: "مثال من الحياة", fr: "Exemple du quotidien" },
  sourcesTitle: { ar: "المصادر والخصوصية", fr: "Sources et confidentialité" },
  sourceProverbs: { ar: "الأمثال مختارة من دراسة", fr: "Proverbes issus de l'étude" },
  sourceWilayas: { ar: "قائمة الولايات", fr: "Liste des wilayas" },
  privacy: {
    ar: "محادثاتك تبقى في ذاكرة المتصفح. آخر الرسائل تتبعث لخدمة الذكاء الاصطناعي Cloudflare عند الإرسال. ما تدخلش أسرار ولا وثائق شخصية.",
    fr: "Vos conversations restent dans le navigateur. Les derniers messages partent vers le service Cloudflare au moment de l'envoi. N'entrez ni secret ni document personnel.",
  },
  disclaimer: {
    ar: "بوعلام مساعد IA. يقدر يغلط. ما عندوش تصفّح مباشر ولا يبعث الرسائل بلاصتك.",
    fr: "BOALEM est un assistant IA : il peut se tromper, ne navigue pas et n'envoie rien à votre place.",
  },
  you: { ar: "نتا / نتي", fr: "Vous" },
  bot: { ar: "بوعلام", fr: "BOALEM" },
  modeHelp: { ar: "نوع المساعدة", fr: "Type d'aide" },
  thinking: {
    ar: "بوعلام راه يوجّد الرد…",
    fr: "BOALEM prépare la réponse…",
  },
  ready: { ar: "واجد", fr: "Prêt" },
  stopped: { ar: "توقّف الرد.", fr: "Réponse arrêtée." },
  offline: { ar: "ما كاينش الإنترنت.", fr: "Pas de connexion Internet." },
  errorGeneric: {
    ar: "الرد ما جاش. عاود المحاولة.",
    fr: "Réponse indisponible. Réessayez.",
  },
  regenerating: { ar: "نعاود…", fr: "Nouvelle tentative…" },
  localEngine: {
    ar: "رد محلي مبني على قواعد (بلا موديل).",
    fr: "Réponse locale déterministe (sans modèle).",
  },
  liveEngine: { ar: "موديل مفعّل", fr: "Modèle actif" },
  scrollBottom: { ar: "انزل لتحت", fr: "Aller en bas" },
  untitled: { ar: "محادثة بلا عنوان", fr: "Conversation sans titre" },
  mic: { ar: "إملاء", fr: "Dicter" },
  micStop: { ar: "وقّف الإملاء", fr: "Arrêter la dictée" },
  micDenied: {
    ar: "الميكرو ممنوع. سمح بيه في المتصفح ولا اكتب.",
    fr: "Micro refusé. Autorisez-le dans le navigateur, ou écrivez.",
  },
  micUnavailable: { ar: "الإملاء ما متوفرش.", fr: "Dictée indisponible." },
  voiceOn: { ar: "الصوت: شاعل", fr: "Voix : activée" },
  voiceOff: { ar: "الصوت: مطفي", fr: "Voix : coupée" },
  voiceUnavailable: {
    ar: "القراءة الصوتية ما متوفرةش.",
    fr: "Lecture vocale indisponible.",
  },
  sidebarToggle: { ar: "القائمة", fr: "Menu" },
  historyNote: {
    ar: "آخر 30 محادثة تبقى في هاد المتصفح فقط.",
    fr: "Les 30 dernières conversations restent dans ce navigateur uniquement.",
  },
  engineBadgeLocal: { ar: "قواعد", fr: "Règles" },
  copiedToast: { ar: "تنسخ ✓", fr: "Copié ✓" },
  exportedToast: { ar: "تصدّرت ✓", fr: "Exporté ✓" },
  transcriptTitle: { ar: "محادثة مع بوعلام", fr: "Conversation avec BOALEM" },
});

export function uiText(key, locale = "ar") {
  const entry = UI[key];
  if (!entry) return "";
  return locale === "fr" ? entry.fr : entry.ar;
}

export function isMode(value) {
  return MODE_IDS.includes(value);
}

export function isProverb(value) {
  return PROVERB_IDS.includes(value);
}

export function isWilaya(value) {
  return WILAYAS.includes(value);
}

export function normalizeScript(value) {
  return SCRIPTS.some((item) => item.id === value) ? value : "ar";
}

export function normalizeHumor(value) {
  return HUMOR.some((item) => item.id === value) ? value : "gentle";
}

export function normalizePersona(value) {
  return PERSONAS.some((item) => item.id === value) ? value : "boulam";
}

export function getProverb(id) {
  return PROVERBS.find((proverb) => proverb.id === id) || PROVERBS[0];
}

export function suggestionsFor(mode) {
  const found = MODES.find((item) => item.id === mode) || MODES[0];
  return found.suggestions;
}
