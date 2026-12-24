export const REVIEW_THEMES = Object.freeze([
  {
    id: "service",
    pattern:
      /\b(service|accueil|personnel|serveur|équipe|equipe|staff|vendeur|conseil)\b|خدمة|استقبال|معاملة|طاقم|فريق/i,
  },
  {
    id: "price",
    pattern:
      /\b(prix|cher|chère|chere|tarif|tarifs|price|cost|expensive|cheap)\b|سعر|ثمن|غالي|سومة|بزاف غالي/i,
  },
  {
    id: "quality",
    pattern:
      /\b(qualité|qualite|goût|gout|délicieux|delicieux|produit|produits|quality|taste|frais|fraîche|fraiche|fresh)\b|جودة|بنين|طازج|منتج|نوعية/i,
  },
  {
    id: "timing",
    pattern:
      /\b(attente|lent|lente|retard|rapide|livraison|délai|delai|délais|delais|wait|waiting|slow|late|fast|delivery)\b|تأخير|انتظار|سريع|توصيل|طول|وقت/i,
  },
  {
    id: "cleanliness",
    pattern:
      /\b(propre|propreté|proprete|sale|sales|hygiène|hygiene|clean|dirty|odeur)\b|نظافة|نظيف|وسخ|نقي/i,
  },
]);

const POS_KEYWORDS = Object.freeze([
  "super",
  "excellent",
  "parfait",
  "génial",
  "genial",
  "top",
  "délicieux",
  "delicieux",
  "rapide",
  "sympa",
  "agréable",
  "agreable",
  "recommande",
  "merci",
  "impeccable",
  "propre",
  "accueillant",
  "ravi",
  "great",
  "good",
  "love",
  "best",
  "amazing",
  "friendly",
  "clean",
  "fast",
  "ممتاز",
  "رائع",
  "جميل",
  "شكرا",
  "شكراً",
  "نظيف",
  "سريع",
  "أنصح",
  "مليح",
  "هايل",
  "بنين",
  "نقي",
  "يعطيكم الصحة",
  "الله يبارك",
]);

const NEG_KEYWORDS = Object.freeze([
  "nul",
  "mauvais",
  "horrible",
  "déçu",
  "decu",
  "décevant",
  "decevant",
  "lent",
  "attente",
  "sale",
  "froid",
  "arnaque",
  "trop cher",
  "impoli",
  "désagréable",
  "desagreable",
  "pire",
  "terrible",
  "bad",
  "worst",
  "rude",
  "dirty",
  "slow",
  "rembours",
  "erreur",
  "retard",
  "cassé",
  "casse",
  "refund",
  "broken",
  "late",
  "سيء",
  "سيئ",
  "مخيب",
  "بطيء",
  "وسخ",
  "تأخير",
  "غالي",
  "خطأ",
  "مكسور",
  "عيان",
  "طولتو",
  "ماشي مليح",
  "بارد",
]);

export const REVIEWPULSE_COPY = Object.freeze({
  fr: {
    metaTitle: "ReviewPulse — Analysez et répondez à vos avis clients | DAHKA IA",
    metaDescription:
      "Collez vos avis clients, classez-les par sentiment et thèmes, et copiez une réponse adaptée directement dans votre navigateur. Outil gratuit DAHKA, zéro envoi serveur.",
    eyebrow: "MICRO-SAAS DAHKA · TRAITEMENT 100 % LOCAL",
    title: "Répondez à chaque avis client en quelques secondes",
    lead: "Collez vos avis clients, un par ligne. ReviewPulse les classe (positif, neutre, à traiter), repère les thèmes récurrents et prépare une réponse polie prête à relire et copier.",
    pulseAria: "Courbe d'humeur de vos avis clients",
    bizLabel: "Nom de votre commerce",
    bizPlaceholder: "Ex. Boulangerie du Port",
    inputLabel: "Vos avis, un par ligne",
    inputPlaceholder:
      "Une ligne = un avis. Ajoutez la note en début de ligne si vous l'avez : 4 | Super accueil",
    analyzeBtn: "Analyser les avis",
    demoBtn: "Charger des exemples fictifs",
    clearBtn: "Effacer",
    privacyHint:
      "Traitement 100 % local dans ce navigateur : aucun avis n'est envoyé ni stocké sur un serveur.",
    demoDisclaimer:
      "Les exemples chargés par le bouton de démonstration sont purement fictifs et illustratifs.",
    emptyTitle: "Aucun avis analysé pour le moment.",
    emptyHint:
      "Collez vos avis ci-dessus, un par ligne, puis cliquez sur « Analyser les avis ».",
    avgLabel: "Note moyenne",
    posLabel: "Avis positifs",
    negLabel: "À traiter",
    themesTitle: "Ce dont parlent vos clients",
    noTheme: "Aucun thème récurrent repéré.",
    tabs: {
      all: "Tous",
      pos: "Positifs",
      neu: "Neutres",
      neg: "À traiter",
    },
    sentiments: {
      pos: "Positif",
      neu: "Neutre",
      neg: "À traiter",
    },
    themes: {
      service: "Service",
      price: "Prix",
      quality: "Qualité",
      timing: "Délais",
      cleanliness: "Propreté",
    },
    noReviewInFilter: "Aucun avis dans cette catégorie.",
    replyLabel: "Réponse suggérée (à relire avant publication)",
    copyBtn: "Copier la réponse",
    copiedBtn: "Réponse copiée",
    ratingAria: (n) => `${n} sur 5`,
    plansTitle: "Offres ReviewPulse",
    freePlanTitle: "Gratuit — navigateur",
    freePlanDetail:
      "Analyse illimitée, détection des thèmes, réponses suggérées et copie en un clic, directement dans votre navigateur sans compte.",
    proPlanTitle: "Automatisation & Pro — sur devis (à partir de 29 €/mois indicatif)",
    proPlanDetail:
      "Connexion à vos flux d'avis, alertes sur les avis négatifs et modèles personnalisés multilingues FR/AR/Darija. Aucun paiement en ligne actif : mise en place uniquement sur devis validé.",
    proCta: "Demander un devis / automatisation",
    backServices: "Voir toutes les prestations DAHKA",
    backHome: "Essayer BOALEM AI",
    footerNote:
      "ReviewPulse — un outil DAHKA. Les réponses suggérées sont des modèles indicatifs : relisez-les toujours avant publication.",
    defaultBiz: "notre équipe",
    demoBiz: "Atelier Exemple",
    demoReviews: [
      "5 | Super accueil, le personnel est très sympa et le service rapide. Je recommande !",
      "4 | Produits délicieux et très frais, un peu cher mais ça vaut le coup.",
      "2 | Trop d'attente, plus de 40 minutes pour être servi. Décevant.",
      "1 | Table sale et accueil désagréable. Erreur sur la commande.",
      "3 | Correct sans plus. Les prix sont dans la moyenne.",
      "5 | Parfait, tout était impeccable et propre. Merci à toute l'équipe !",
      "Livraison en retard et plat froid, très déçu.",
      "Excellent rapport qualité prix, équipe agréable.",
    ],
  },
  en: {
    metaTitle: "ReviewPulse — Analyze and reply to customer reviews | DAHKA AI",
    metaDescription:
      "Paste customer reviews, classify sentiment and recurring themes, and copy ready-to-review replies directly in your browser. Free local DAHKA tool.",
    eyebrow: "DAHKA MICRO-SAAS · 100% LOCAL IN BROWSER",
    title: "Reply to every customer review in seconds",
    lead: "Paste your customer reviews, one per line. ReviewPulse classifies sentiment, highlights recurring themes, and drafts a polite reply ready to edit and copy.",
    pulseAria: "Sentiment pulse curve across your customer reviews",
    bizLabel: "Business name",
    bizPlaceholder: "e.g. Harbor Bakery",
    inputLabel: "Your reviews, one per line",
    inputPlaceholder:
      "One line = one review. Optionally prefix with a rating: 4 | Friendly staff",
    analyzeBtn: "Analyze reviews",
    demoBtn: "Load sample reviews",
    clearBtn: "Clear",
    privacyHint:
      "100% local browser processing: no review text is sent to or stored on a server.",
    demoDisclaimer:
      "Sample reviews loaded by the demo button are fictional illustrations only.",
    emptyTitle: "No reviews analyzed yet.",
    emptyHint: "Paste your reviews above, one per line, then click “Analyze reviews”.",
    avgLabel: "Average rating",
    posLabel: "Positive reviews",
    negLabel: "Needs attention",
    themesTitle: "Recurring customer themes",
    noTheme: "No recurring theme detected.",
    tabs: {
      all: "All",
      pos: "Positive",
      neu: "Neutral",
      neg: "Needs attention",
    },
    sentiments: {
      pos: "Positive",
      neu: "Neutral",
      neg: "Needs attention",
    },
    themes: {
      service: "Service",
      price: "Price",
      quality: "Quality",
      timing: "Timing",
      cleanliness: "Cleanliness",
    },
    noReviewInFilter: "No review in this filter.",
    replyLabel: "Suggested reply (review before publishing)",
    copyBtn: "Copy reply",
    copiedBtn: "Reply copied",
    ratingAria: (n) => `${n} out of 5`,
    plansTitle: "ReviewPulse plans",
    freePlanTitle: "Free — browser tool",
    freePlanDetail:
      "Unlimited local analysis, theme detection, suggested replies and one-click copy directly in your browser with no account required.",
    proPlanTitle: "Automation & Pro — on quote (from €29/month reference)",
    proPlanDetail:
      "Custom review workflows, negative-review alerts and tailored multilingual templates (FR/EN/AR/Algerian Darija). Online checkout is disabled: engagement starts with an approved quote.",
    proCta: "Request a quote / automation",
    backServices: "View all DAHKA services",
    backHome: "Try BOALEM AI",
    footerNote:
      "ReviewPulse — a DAHKA tool. Suggested replies are templates: always review before publishing.",
    defaultBiz: "our team",
    demoBiz: "Sample Studio",
    demoReviews: [
      "5 | Great welcome, friendly staff and fast service. Highly recommended!",
      "4 | Fresh quality products, price is fair for the taste.",
      "2 | Too slow, long wait and late delivery.",
      "1 | Dirty table and rude service. Disappointing experience.",
      "3 | Average overall, prices are standard.",
    ],
  },
  ar: {
    metaTitle: "ReviewPulse — تحليل آراء العملاء والرد عليها | DAHKA IA",
    metaDescription:
      "الصق آراء عملائك لتصنيفها حسب الانطباع والمواضيع المتكررة وتجهيز ردود مهذبة جاهزة للنسخ محلياً في متصفحك دون إرسال أي بيانات للخادم.",
    eyebrow: "أداة DAHKA · معالجة محلية 100٪ في المتصفح",
    title: "رد على كل تقييم عميل في ثوانٍ",
    lead: "الصق تقييمات عملائك، تقييماً في كل سطر. يصنّف ReviewPulse الآراء ويستخرج المواضيع المتكررة ويجهّز رداً مهذباً قابلاً للتعديل والنسخ.",
    pulseAria: "منحنى نبض انطباعات آراء العملاء",
    bizLabel: "اسم نشاطك التجاري",
    bizPlaceholder: "مثال: مخبزة الميناء",
    inputLabel: "آراء العملاء، سطر لكل رأي",
    inputPlaceholder:
      "سطر واحد = رأي واحد. يمكنك إضافة التقييم في البداية: 4 | استقبال ممتاز",
    analyzeBtn: "تحليل الآراء",
    demoBtn: "تحميل أمثلة توضيحية",
    clearBtn: "مسح",
    privacyHint:
      "معالجة محلية 100٪ داخل متصفحك: لا يتم إرسال أو حفظ أي تقييم على الخادم.",
    demoDisclaimer: "الأمثلة المعروضة عبر زر التجربة افتراضية وتوضيحية فقط.",
    emptyTitle: "لا توجد آراء محلّلة بعد.",
    emptyHint: "الصق الآراء أعلاه ثم اضغط على « تحليل الآراء ».",
    avgLabel: "متوسط التقييم",
    posLabel: "آراء إيجابية",
    negLabel: "تحتاج متابعة",
    themesTitle: "أبرز المواضيع التي يذكرها العملاء",
    noTheme: "لم يتم رصد موضوع متكرر.",
    tabs: {
      all: "الكل",
      pos: "إيجابية",
      neu: "محايدة",
      neg: "تحتاج متابعة",
    },
    sentiments: {
      pos: "إيجابي",
      neu: "محايد",
      neg: "يحتاج متابعة",
    },
    themes: {
      service: "الخدمة",
      price: "السعر",
      quality: "الجودة",
      timing: "الوقت والتوصيل",
      cleanliness: "النظافة",
    },
    noReviewInFilter: "لا توجد آراء في هذه الفئة.",
    replyLabel: "الرد المقترح (يرجى المراجعة قبل النشر)",
    copyBtn: "نسخ الرد",
    copiedBtn: "تم نسخ الرد",
    ratingAria: (n) => `${n} من 5`,
    plansTitle: "باقات ReviewPulse",
    freePlanTitle: "مجاني — داخل المتصفح",
    freePlanDetail:
      "تحليل غير محدود، كشف المواضيع، ردود مقترحة ونسخ بنقرة واحدة مباشرة في المتصفح دون حساب.",
    proPlanTitle: "الأتمتة والباقة الاحترافية — بعرض سعر (بدءاً من 29 € شهرياً مرجعياً)",
    proPlanDetail:
      "ربط تدفقات التقييمات، تنبيهات الآراء السلبية وقوالب مخصصة متعددة اللغات. الدفع الإلكتروني غير مفعّل: التنفيذ عبر عرض سعر معتمد فقط.",
    proCta: "طلب عرض سعر / أتمتة",
    backServices: "عرض جميع خدمات DAHKA",
    backHome: "تجربة BOALEM AI",
    footerNote:
      "ReviewPulse — أداة من DAHKA. الردود المقترحة قوالب إرشادية: راجعها دائماً قبل النشر.",
    defaultBiz: "فريقنا",
    demoBiz: "متجر نموذجي",
    demoReviews: [
      "5 | استقبال ممتاز وخدمة سريعة وفريق متعاون. أنصح به بشدة.",
      "4 | جودة المنتجات رائعة وطازجة، السعر مقبول.",
      "2 | تأخير طويل في التوصيل والانتظار كان متعباً.",
      "1 | نظافة غير كافية وخطأ في الطلب.",
      "3 | تجربة عادية والأسعار متوسطة.",
    ],
  },
  dz: {
    metaTitle: "ReviewPulse — حلّل آراء الزبائن ورد عليهم بالخف | DAHKA IA",
    metaDescription:
      "حط آراء الزبائن تاوعك هنا، ReviewPulse يصنفهم (إيجابي، عادي، لازم تعالجو)، يخرج المواضيع اللي تتعاود ويوجدلك رد محترم واجد للنسخ فالمتصفح برك.",
    eyebrow: "أداة DAHKA · خدمة محلية 100٪ فالمتصفح",
    title: "رد على كل رأي تاع زبون في ثواني",
    lead: "حط آراء الزبائن تاوعك، سطر لكل رأي. ReviewPulse يصنفهم، يبيّن واش يتعاود ويوجدلك رد مهذّب تراجعو وتنسخو ديريكت.",
    pulseAria: "منحنى نبض آراء الزبائن تاوعك",
    bizLabel: "اسم المحل ولا المشروع تاعك",
    bizPlaceholder: "مثال: مخبزة الميناء",
    inputLabel: "آراء الزبائن، سطر لكل رأي",
    inputPlaceholder: "سطر واحد = رأي واحد. تقدر تزيد النقطة فالأول: 4 | استقبال هايل",
    analyzeBtn: "حلّل الآراء",
    demoBtn: "جرّب بأمثلة افتراضية",
    clearBtn: "امسح",
    privacyHint: "كلش يخدم محلياً فالمتصفح تاعك: حتى رأي ما يتبعث ولا يتخزن فسيرفر.",
    demoDisclaimer: "الأمثلة تاع التجربة افتراضية برك باش تشوف كيفاش تخدم الأداة.",
    emptyTitle: "ما كان حتى رأي محلّل درك.",
    emptyHint: "حط الآراء الفوق، سطر لكل رأي، ومبعد اضغط على « حلّل الآراء ».",
    avgLabel: "المعدل العام",
    posLabel: "آراء إيجابية",
    negLabel: "لازم تعالجهم",
    themesTitle: "واش راهو يتعاود في كلام الزبائن",
    noTheme: "ما كان حتى موضوع متكرر بان درك.",
    tabs: {
      all: "الكل",
      pos: "إيجابية",
      neu: "عادية",
      neg: "لازم تعالجهم",
    },
    sentiments: {
      pos: "إيجابي",
      neu: "عادي",
      neg: "لازم تعالجو",
    },
    themes: {
      service: "الخدمة والاستقبال",
      price: "السعر",
      quality: "الجودة",
      timing: "الوقت والتوصيل",
      cleanliness: "النظافة",
    },
    noReviewInFilter: "ما كان حتى رأي في هاذ الصنف.",
    replyLabel: "رد مقترح (راجعو قبل ما تنشرو)",
    copyBtn: "انسخ الرد",
    copiedBtn: "تم نسخ الرد",
    ratingAria: (n) => `${n} على 5`,
    plansTitle: "عروض ReviewPulse",
    freePlanTitle: "مجاني — فالمتصفح",
    freePlanDetail:
      "تحليل بلا حدود، استخراج المواضيع، ردود مقترحة ونسخ بضغطة وحدة فالمتصفح تاعك بلا حساب.",
    proPlanTitle: "أتمتة و Pro — بعرض سعر (بداية من 29 € فالشهر كمرجع)",
    proPlanDetail:
      "ربط آراء الزبائن، تنبيهات على الآراء السلبية وقوالب مخصصة بالفرنسية والعربية والدارجة الجزائرية. الخلاص أونلاين مسكر: الخدمة تبدا غير بعد موافقة على عرض السعر.",
    proCta: "اطلب عرض سعر / أتمتة",
    backServices: "شوف كامل خدمات DAHKA",
    backHome: "جرّب BOALEM AI",
    footerNote:
      "ReviewPulse — أداة من DAHKA. الردود المقترحة نماذج استرشادية: راجعها دايماً قبل ما تنشرها.",
    defaultBiz: "الفريق تاعنا",
    demoBiz: "محل تجريبي",
    demoReviews: [
      "5 | يعطيكم الصحة، استقبال هايل وخدمة سريعة. نوصي بيه بزاف.",
      "4 | جودة مليحة وبنين بزاف، السعر شوية غالي بصح يستاهل.",
      "2 | طولتو علينا فالانتظار وتأخير فالتوصيل.",
      "1 | المكان ماشي نقي والمعاملة كانت عيانة.",
      "3 | عادي برك، السومة كيما السوق.",
    ],
  },
});

export function getReviewPulseCopy(locale = "fr") {
  return REVIEWPULSE_COPY[locale] || REVIEWPULSE_COPY.fr;
}

export function detectSentiment(rating, text) {
  if (Number.isInteger(rating) && rating >= 1 && rating <= 5) {
    if (rating >= 4) return "pos";
    if (rating <= 2) return "neg";
    return "neu";
  }
  const lower = String(text || "").toLowerCase();
  let score = 0;
  for (const word of POS_KEYWORDS) {
    if (lower.includes(word)) score += 1;
  }
  for (const word of NEG_KEYWORDS) {
    if (lower.includes(word)) score -= 1;
  }
  if (score > 0) return "pos";
  if (score < 0) return "neg";
  return "neu";
}

export function detectThemes(text) {
  const source = String(text || "");
  return REVIEW_THEMES.filter((theme) => theme.pattern.test(source)).map(
    (theme) => theme.id,
  );
}

export function buildSuggestedReply({
  sentiment,
  themes = [],
  businessName = "",
  locale = "fr",
}) {
  const copy = getReviewPulseCopy(locale);
  const name = String(businessName || "").trim() || copy.defaultBiz;
  const themeLabels = themes.map((id) => copy.themes[id]).filter(Boolean);

  if (locale === "en") {
    const suffix = themeLabels.length ? ` (${themeLabels.join(", ").toLowerCase()})` : "";
    if (sentiment === "pos") {
      return `Hello, thank you very much for your feedback! The whole ${name} team is glad to hear you had a great experience and looks forward to welcoming you again.`;
    }
    if (sentiment === "neg") {
      return `Hello, we are sorry to hear about this experience${suffix}. That is not the standard we aim for at ${name}. Please contact us directly so we can make things right.`;
    }
    return `Hello, thank you for sharing your review. We take note of your comments${suffix} to keep improving at ${name}.`;
  }

  if (locale === "ar") {
    const suffix = themeLabels.length ? ` (${themeLabels.join("، ")})` : "";
    if (sentiment === "pos") {
      return `مرحباً، شكراً جزيلاً على تقييمك الإيجابي! يسعد ${name} بخدمتك ونتطلع للترحيب بك مجدداً قريباً.`;
    }
    if (sentiment === "neg") {
      return `مرحباً، نأسف بصدق على هذه التجربة${suffix}. هذا لا يعكس المستوى الذي نسعى إليه في ${name}. يرجى التواصل معنا مباشرة لمعالجة الأمر.`;
    }
    return `مرحباً، شكراً على مشاركتنا رأيك. نأخذ ملاحظاتك${suffix} بعين الاعتبار لتحسين خدماتنا في ${name}.`;
  }

  if (locale === "dz") {
    const suffix = themeLabels.length ? ` (${themeLabels.join("، ")})` : "";
    if (sentiment === "pos") {
      return `سلام، يعطيك الصحة بزاف على هاذ الرأي المليح! ${name} فرحانين بالثقة تاعك ومرحبا بيك في أي وقت.`;
    }
    if (sentiment === "neg") {
      return `سلام، سمحلنا بزاف على هاذ التجربة${suffix}. ماشي هاذ هو المستوى اللي نحبّو نقدموه في ${name}. تواصل معانا ديريكت باش نصلحو الوضع.`;
    }
    return `سلام، شكراً على رأيك. رانا ناخدو الملاحظات تاوعك${suffix} بعين الاعتبار باش نتحسنو أكثر في ${name}.`;
  }

  const suffix = themeLabels.length ? ` (${themeLabels.join(", ").toLowerCase()})` : "";
  if (sentiment === "pos") {
    return `Bonjour, merci beaucoup pour votre retour ! Toute l'équipe de ${name} est ravie de vous avoir accueilli et espère vous revoir très bientôt.`;
  }
  if (sentiment === "neg") {
    return `Bonjour, nous sommes sincèrement désolés de cette expérience${suffix}. Ce n'est pas le niveau que nous visons chez ${name}. Pourriez-vous nous contacter afin que nous puissions corriger la situation ?`;
  }
  return `Bonjour, merci pour votre avis. Nous prenons note de vos remarques${suffix} pour nous améliorer. N'hésitez pas à nous en dire plus, votre retour compte pour ${name}.`;
}

export function buildPulsePoints(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return "0,25 200,25 225,25 240,6 258,44 274,25 600,25";
  }
  const yMap = { pos: 8, neu: 25, neg: 44 };
  const total = items.length;
  return items
    .map((item, idx) => {
      const x = total === 1 ? 300 : (idx * 600) / (total - 1);
      const y = yMap[item.sentiment] ?? 25;
      return `${x.toFixed(0)},${y}`;
    })
    .join(" ");
}

export function analyzeReviews({ rawInput = "", businessName = "", locale = "fr" }) {
  const lines = String(rawInput || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const items = lines.map((line, index) => {
    const match = line.match(/^([1-5])\s*[|;:]\s*(.+)$/);
    const rating = match ? Number(match[1]) : null;
    const text = match ? match[2].trim() : line;
    const sentiment = detectSentiment(rating, text);
    const themes = detectThemes(text);
    const reply = buildSuggestedReply({
      sentiment,
      themes,
      businessName,
      locale,
    });
    return {
      id: `rv-${index + 1}`,
      rating,
      text,
      sentiment,
      themes,
      reply,
    };
  });

  const counts = { pos: 0, neu: 0, neg: 0 };
  const themeCounts = {};
  let ratingSum = 0;
  let ratedCount = 0;

  for (const item of items) {
    counts[item.sentiment] += 1;
    if (item.rating !== null) {
      ratingSum += item.rating;
      ratedCount += 1;
    }
    for (const themeId of item.themes) {
      themeCounts[themeId] = (themeCounts[themeId] || 0) + 1;
    }
  }

  const total = items.length;
  const averageRating = ratedCount > 0 ? (ratingSum / ratedCount).toFixed(1) : "–";
  const positivePct = total > 0 ? Math.round((counts.pos / total) * 100) : 0;
  const themes = Object.entries(themeCounts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id, count]) => ({ id, count }));

  return {
    total,
    counts,
    averageRating,
    positivePct,
    themes,
    items,
    pulsePoints: buildPulsePoints(items),
  };
}
