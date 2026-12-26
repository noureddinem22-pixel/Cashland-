// Copy for the public NEXUS REPAIR AI triage page (/nexus-repair-ai).
// The triage engine (lib/apps/nexus-repair.js) returns French causes and
// steps; EN/AR copy says so explicitly instead of pretending otherwise.
const FR = {
  metaTitle: "NEXUS REPAIR AI — triage de panne par règles | DAHKA",
  metaDescription:
    "Décrivez le symptôme de votre appareil : cause probable, gravité, étapes de mise en sécurité et orientation atelier. Triage par règles explicites, calcul local, aucune donnée envoyée. Ce n'est pas une réparation automatique.",
  eyebrow: "Application gratuite · Triage de panne",
  title: "NEXUS REPAIR AI",
  lead: "Votre appareil est en panne ? Décrivez le symptôme : vous obtenez une cause probable, une gravité, les étapes de mise en sécurité et la décision d'escalade vers un atelier. C'est un triage par règles explicites, pas une réparation automatique.",
  form: {
    title: "Symptôme de l'appareil",
    hint: "Rien n'est envoyé ni stocké : le triage se fait dans votre navigateur.",
    device: "Appareil",
    deviceOptions: {
      phone: "Téléphone",
      laptop: "Ordinateur portable",
      tablet: "Tablette",
      console: "Console",
      other: "Autre",
    },
    symptom: "Symptôme décrit",
    symptomHint:
      "Décrivez ce que vous observez : fumée, batterie gonflée, dégât des eaux, écran noir, chauffe, lenteur…",
    symptomPlaceholder: "Ex. Le portable chauffe et le ventilateur fait un bruit fort.",
    ageMonths: "Âge de l'appareil (mois)",
    ageHint: "Entre 0 et 240 mois. Au-delà de 24 mois, le risque hors garantie est signalé.",
    priorRepair: "Réparations antérieures",
    priorOptions: {
      none: "Aucune",
      once: "Une fois",
      twice: "Deux fois ou plus",
    },
    urgency: "Urgence",
    urgencyOptions: {
      low: "Basse",
      normal: "Normale",
      high: "Haute",
    },
  },
  results: {
    title: "Résultat du triage",
    empty: "Décrivez le symptôme pour voir le triage.",
    cause: "Cause probable",
    severity: "Gravité",
    severityLabels: { low: "Basse", medium: "Moyenne", high: "Haute" },
    safety: "Risque sécurité : mettez l'appareil en sécurité avant tout",
    steps: "Étapes recommandées",
    secondary: "Causes secondaires possibles",
    secondaryEmpty: "Aucune cause secondaire détectée.",
    estimated: "Durée d'intervention estimée (minutes)",
    escalate: "Escalade atelier recommandée",
    noEscalate: "Pas d'escalade automatique : suivez les étapes, puis réévaluez",
    warrantyRisk: "Risque hors garantie (appareil de plus de 24 mois)",
    reasons: "Facteurs aggravants",
    unmatched:
      "Aucune règle connue ne correspond à ce symptôme : un diagnostic matériel est nécessaire.",
  },
  actions: { reset: "Réinitialiser" },
  errors: {
    symptom: "Décrivez le symptôme (1 000 caractères maximum).",
    ageMonths: "Âge entre 0 et 240 mois, en nombre entier.",
    generic: "Vérifiez les champs signalés.",
  },
  rulesTitle: "Comment le triage est calculé",
  rules:
    "Des règles fixes comparent les mots du symptôme à des familles de pannes connues. La sécurité passe d'abord : fumée, odeur de brûlé, étincelles ou batterie gonflée, et dégât des eaux, donnent une gravité haute, une escalade forcée et des étapes de mise en sécurité. L'âge, les réparations antérieures et l'urgence peuvent aggraver la gravité. Aucun modèle génératif n'est appelé.",
  privacyTitle: "Vos données",
  privacy:
    "Le triage se fait entièrement dans votre navigateur. Aucun symptôme n'est envoyé, stocké ou partagé. Si vous rechargez la page, tout est effacé.",
  disclaimer:
    "Ce triage ne répare rien et ne remplace ni un diagnostic d'atelier, ni les consignes du constructeur. En cas de fumée, de batterie gonflée ou de dégât des eaux, éteignez et débranchez l'appareil et contactez un professionnel. Aucun prix de réparation n'est annoncé : aucun client ni tarif prouvé pour cette application à ce jour.",
  offerTitle: "Offre et état réel",
  offer:
    "L'outil de triage est gratuit et local. À ce jour, aucun client et aucun prix prouvé pour NEXUS REPAIR AI : nous n'annonçons donc ni tarif, ni délai, ni taux de réussite. Si vous êtes un atelier ou une PME et voulez un triage intégré à votre accueil, demandez un devis : le prix sera défini avec vous, pas inventé ici.",
  faqTitle: "Questions fréquentes",
  faq: [
    {
      q: "NEXUS REPAIR AI répare-t-il mon appareil ?",
      a: "Non. C'est un triage : il classe le symptôme, signale les risques de sécurité et oriente vers les bonnes étapes ou vers un atelier. Aucune réparation automatique n'est effectuée et aucun résultat n'est garanti.",
    },
    {
      q: "Que faire en cas de fumée ou de batterie gonflée ?",
      a: "Éteignez l'appareil, débranchez-le, ne le chargez pas et éloignez-le des matières inflammables, puis contactez un atelier ou le constructeur. Le triage force alors une gravité haute et une escalade.",
    },
    {
      q: "Où vont les données saisies ?",
      a: "Nulle part. Le calcul est local dans le navigateur. Rien n'est transmis au serveur, rien n'est enregistré, aucun e-mail n'est demandé.",
    },
    {
      q: "Est-ce une IA générative ?",
      a: "Non. Le nom est une marque produit : des règles fixes et vérifiables produisent toujours le même résultat pour les mêmes entrées. Aucun modèle de langage n'est appelé.",
    },
    {
      q: "Combien coûte une réparation ?",
      a: "Cet outil n'annonce aucun prix : aucun client ni tarif prouvé pour cette application à ce jour. Seul un atelier, après inspection de l'appareil, peut chiffrer une réparation.",
    },
  ],
  backHome: "Accueil",
  backServices: "Prestations",
  backTools: "Outils gratuits",
  backApps: "Applications",
  footerNote: "Triage local, aucune donnée envoyée.",
};

const EN = {
  metaTitle: "NEXUS REPAIR AI — rule-based fault triage | DAHKA",
  metaDescription:
    "Describe your device symptom: probable cause, severity, make-safe steps and workshop escalation. Explicit rule-based triage, local calculation, no data uploaded. This is not an automatic repair.",
  eyebrow: "Free application · Fault triage",
  title: "NEXUS REPAIR AI",
  lead: "Is your device faulty? Describe the symptom: you get a probable cause, a severity, make-safe steps and the workshop escalation decision. This is explicit rule-based triage, not an automatic repair. The detailed result is currently written in French.",
  form: {
    title: "Device symptom",
    hint: "Nothing is uploaded or stored: triage runs in your browser.",
    device: "Device",
    deviceOptions: {
      phone: "Phone",
      laptop: "Laptop",
      tablet: "Tablet",
      console: "Console",
      other: "Other",
    },
    symptom: "Described symptom",
    symptomHint:
      "Describe what you observe: smoke, swollen battery, water damage, black screen, overheating, slowness…",
    symptomPlaceholder: "E.g. The laptop overheats and the fan is very loud.",
    ageMonths: "Device age (months)",
    ageHint: "Between 0 and 240 months. Beyond 24 months, out-of-warranty risk is flagged.",
    priorRepair: "Previous repairs",
    priorOptions: {
      none: "None",
      once: "Once",
      twice: "Twice or more",
    },
    urgency: "Urgency",
    urgencyOptions: {
      low: "Low",
      normal: "Normal",
      high: "High",
    },
  },
  results: {
    title: "Triage result",
    empty: "Describe the symptom to see the triage.",
    cause: "Probable cause",
    severity: "Severity",
    severityLabels: { low: "Low", medium: "Medium", high: "High" },
    safety: "Safety risk: make the device safe before anything else",
    steps: "Recommended steps",
    secondary: "Possible secondary causes",
    secondaryEmpty: "No secondary cause detected.",
    estimated: "Estimated intervention time (minutes)",
    escalate: "Workshop escalation recommended",
    noEscalate: "No automatic escalation: follow the steps, then reassess",
    warrantyRisk: "Out-of-warranty risk (device older than 24 months)",
    reasons: "Aggravating factors",
    unmatched:
      "No known rule matches this symptom: a hardware diagnosis is needed.",
  },
  actions: { reset: "Reset" },
  errors: {
    symptom: "Describe the symptom (1,000 characters maximum).",
    ageMonths: "Age between 0 and 240 months, as a whole number.",
    generic: "Check the highlighted fields.",
  },
  rulesTitle: "How the triage is calculated",
  rules:
    "Fixed rules match the words of the symptom against known fault families. Safety comes first: smoke, burning smell, sparks or a swollen battery, and water damage, force high severity, escalation and make-safe steps. Age, previous repairs and urgency can raise severity. No generative model is called.",
  privacyTitle: "Your data",
  privacy:
    "Triage runs entirely in your browser. No symptom is uploaded, stored or shared. Reloading the page erases everything.",
  disclaimer:
    "This triage repairs nothing and replaces neither a workshop diagnosis nor the manufacturer's instructions. With smoke, a swollen battery or water damage, switch the device off, unplug it and contact a professional. No repair price is quoted: no proven customer or price for this application so far.",
  offerTitle: "Offer and real status",
  offer:
    "The triage tool is free and local. So far there is no proven customer and no proven price for NEXUS REPAIR AI: we therefore quote no price, no turnaround and no success rate. If you run a workshop or a small business and want triage built into your intake, ask for a quote: the price will be agreed with you, not invented here.",
  faqTitle: "Frequently asked questions",
  faq: [
    {
      q: "Does NEXUS REPAIR AI repair my device?",
      a: "No. It is triage: it classifies the symptom, flags safety risks and points to the right steps or to a workshop. No automatic repair is performed and no outcome is guaranteed.",
    },
    {
      q: "What should I do with smoke or a swollen battery?",
      a: "Switch the device off, unplug it, do not charge it, keep it away from flammable materials, then contact a workshop or the manufacturer. Triage then forces high severity and escalation.",
    },
    {
      q: "Where does the entered data go?",
      a: "Nowhere. The calculation is local in the browser. Nothing is sent to the server, nothing is stored, no e-mail is requested.",
    },
    {
      q: "Is this generative AI?",
      a: "No. The name is a product brand: fixed, verifiable rules always produce the same result for the same inputs. No language model is called.",
    },
    {
      q: "How much does a repair cost?",
      a: "This tool quotes no price: there is no proven customer or price for this application so far. Only a workshop, after inspecting the device, can price a repair.",
    },
  ],
  backHome: "Home",
  backServices: "Services",
  backTools: "Free tools",
  backApps: "Applications",
  footerNote: "Local triage, no data uploaded.",
};

const AR = {
  metaTitle: "NEXUS REPAIR AI — فرز الأعطال بقواعد واضحة | DAHKA",
  metaDescription:
    "صِف عطل جهازك: سبب محتمل، درجة خطورة، خطوات تأمين وتوجيه إلى ورشة. فرز بقواعد صريحة وحساب محلي دون إرسال أي بيانات. هذا ليس إصلاحًا تلقائيًا.",
  eyebrow: "تطبيق مجاني · فرز الأعطال",
  title: "NEXUS REPAIR AI",
  lead: "هل جهازك معطّل؟ صِف العطل لتحصل على سبب محتمل ودرجة خطورة وخطوات تأمين وقرار التوجيه إلى ورشة. هذا فرز بقواعد صريحة، وليس إصلاحًا تلقائيًا. النتيجة المفصّلة مكتوبة حاليًا بالفرنسية.",
  form: {
    title: "عطل الجهاز",
    hint: "لا يُرسل ولا يُحفظ شيء: الفرز يتم في متصفحك.",
    device: "الجهاز",
    deviceOptions: {
      phone: "هاتف",
      laptop: "حاسوب محمول",
      tablet: "لوحة إلكترونية",
      console: "منصة ألعاب",
      other: "أخرى",
    },
    symptom: "وصف العطل",
    symptomHint:
      "صِف ما تلاحظه: دخان، بطارية منتفخة، ضرر بالماء، شاشة سوداء، سخونة، بطء…",
    symptomPlaceholder: "مثال: الحاسوب يسخن والمروحة تصدر ضجيجًا قويًا.",
    ageMonths: "عمر الجهاز (بالأشهر)",
    ageHint: "بين 0 و240 شهرًا. بعد 24 شهرًا يُشار إلى خطر انتهاء الضمان.",
    priorRepair: "إصلاحات سابقة",
    priorOptions: {
      none: "لا شيء",
      once: "مرة واحدة",
      twice: "مرتان أو أكثر",
    },
    urgency: "الاستعجال",
    urgencyOptions: {
      low: "منخفض",
      normal: "عادي",
      high: "عالٍ",
    },
  },
  results: {
    title: "نتيجة الفرز",
    empty: "صِف العطل لرؤية الفرز.",
    cause: "السبب المحتمل",
    severity: "درجة الخطورة",
    severityLabels: { low: "منخفضة", medium: "متوسطة", high: "عالية" },
    safety: "خطر على السلامة: أمّن الجهاز قبل أي شيء",
    steps: "الخطوات الموصى بها",
    secondary: "أسباب ثانوية محتملة",
    secondaryEmpty: "لم يُكتشف سبب ثانوي.",
    estimated: "المدة التقديرية للتدخل (بالدقائق)",
    escalate: "يُنصح بالتوجيه إلى ورشة",
    noEscalate: "لا توجيه تلقائي: اتبع الخطوات ثم أعد التقييم",
    warrantyRisk: "خطر انتهاء الضمان (جهاز عمره أكثر من 24 شهرًا)",
    reasons: "عوامل مشدّدة",
    unmatched: "لا قاعدة معروفة تطابق هذا العطل: يلزم تشخيص مادي.",
  },
  actions: { reset: "إعادة تعيين" },
  errors: {
    symptom: "صِف العطل (1000 حرف كحد أقصى).",
    ageMonths: "العمر بين 0 و240 شهرًا، بعدد صحيح.",
    generic: "تحقق من الحقول المشار إليها.",
  },
  rulesTitle: "كيف يُحسب الفرز",
  rules:
    "قواعد ثابتة تقارن كلمات العطل بعائلات أعطال معروفة. السلامة أولًا: الدخان أو رائحة الاحتراق أو الشرر أو البطارية المنتفخة وضرر الماء تفرض خطورة عالية وتوجيهًا وخطوات تأمين. العمر والإصلاحات السابقة والاستعجال قد ترفع الخطورة. لا يُستدعى أي نموذج توليدي.",
  privacyTitle: "بياناتك",
  privacy:
    "يتم الفرز بالكامل في متصفحك. لا يُرسل أي عطل ولا يُحفظ ولا يُشارك. إعادة تحميل الصفحة تمحو كل شيء.",
  disclaimer:
    "هذا الفرز لا يصلح شيئًا ولا يعوّض تشخيص الورشة ولا تعليمات المصنّع. عند الدخان أو انتفاخ البطارية أو ضرر الماء، أطفئ الجهاز وافصله واتصل بمختص. لا يُعلن أي سعر إصلاح: لا عميل ولا سعر مثبت لهذا التطبيق حتى اليوم.",
  offerTitle: "العرض والحالة الحقيقية",
  offer:
    "أداة الفرز مجانية ومحلية. حتى اليوم لا عميل مثبت ولا سعر مثبت لـ NEXUS REPAIR AI: لذلك لا نعلن سعرًا ولا أجلًا ولا نسبة نجاح. إذا كنت ورشة أو شركة صغيرة وتريد فرزًا مدمجًا في استقبالك، اطلب عرض سعر: سيُتفق على السعر معك، لا يُخترع هنا.",
  faqTitle: "أسئلة شائعة",
  faq: [
    {
      q: "هل يصلح NEXUS REPAIR AI جهازي؟",
      a: "لا. إنه فرز: يصنّف العطل وينبّه إلى مخاطر السلامة ويوجّه إلى الخطوات الصحيحة أو إلى ورشة. لا إصلاح تلقائي ولا نتيجة مضمونة.",
    },
    {
      q: "ماذا أفعل عند الدخان أو انتفاخ البطارية؟",
      a: "أطفئ الجهاز وافصله ولا تشحنه وأبعده عن المواد القابلة للاشتعال، ثم اتصل بورشة أو بالمصنّع. يفرض الفرز حينها خطورة عالية وتوجيهًا.",
    },
    {
      q: "أين تذهب البيانات المدخلة؟",
      a: "إلى لا مكان. الحساب محلي في المتصفح. لا شيء يُرسل إلى الخادم ولا يُحفظ ولا يُطلب بريد إلكتروني.",
    },
    {
      q: "هل هذا ذكاء اصطناعي توليدي؟",
      a: "لا. الاسم علامة منتج: قواعد ثابتة قابلة للتحقق تعطي دائمًا النتيجة نفسها للمدخلات نفسها. لا يُستدعى أي نموذج لغوي.",
    },
    {
      q: "كم يكلف الإصلاح؟",
      a: "هذه الأداة لا تعلن أي سعر: لا عميل ولا سعر مثبت لهذا التطبيق حتى اليوم. الورشة وحدها، بعد فحص الجهاز، تستطيع تسعير الإصلاح.",
    },
  ],
  backHome: "الرئيسية",
  backServices: "الخدمات",
  backTools: "أدوات مجانية",
  backApps: "التطبيقات",
  footerNote: "فرز محلي، لا بيانات مرسلة.",
};

export const REPAIR_COPY = Object.freeze({ fr: FR, en: EN, ar: AR, dz: AR });

export function getRepairCopy(locale = "fr") {
  return REPAIR_COPY[locale] || FR;
}

export const REPAIR_DEVICES = Object.freeze([
  "phone",
  "laptop",
  "tablet",
  "console",
  "other",
]);
export const REPAIR_PRIOR_REPAIRS = Object.freeze(["none", "once", "twice"]);
export const REPAIR_URGENCIES = Object.freeze(["low", "normal", "high"]);
export const REPAIR_DEFAULTS = Object.freeze({
  device: "laptop",
  symptom: "Le portable chauffe et le ventilateur fait un bruit fort.",
  ageMonths: 30,
  priorRepair: "none",
  urgency: "normal",
});
