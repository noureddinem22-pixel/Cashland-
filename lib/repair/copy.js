// Copy for the public NEXUS REPAIR AI triage page (/nexus-repair-ai) and its
// dedicated ES/PT routes. The engine (lib/apps/nexus-repair.js) localizes
// causes, steps and the B2B technician sheet in FR/EN/AR/ES/PT; ES/PT/AR
// translations are not reviewed by a native speaker yet.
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
    triageCode: "Code de triage",
    queuePriority: "Priorité de file (tri, pas un délai promis)",
    dataRisk: "Risque données",
    dataRiskLabels: { none: "Aucun", possible: "Possible", high: "Élevé" },
    intake: "Fiche d'accueil atelier / PME",
    technicianSummary: "Résumé technicien (copiable, local)",
    copySummary: "Copier le résumé",
    copied: "Résumé copié",  },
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
  b2bTitle: "Pour les ateliers et PME",
  b2b:
    "Chaque triage produit aussi une fiche d'accueil : code de triage stable, priorité de file P1/P2/P3 (un ordre de tri, jamais un délai promis), risque données, checklist d'accueil et résumé technicien copiable dans la langue du client (FR/EN/AR/ES/PT). Aucun mot de passe n'est collecté en ligne : il se demande en atelier. Aucun client ni tarif prouvé à ce jour : l'intégration à votre accueil se fait sur devis.",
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
  lead: "Is your device faulty? Describe the symptom: you get a probable cause, a severity, make-safe steps and the workshop escalation decision. This is explicit rule-based triage, not an automatic repair.",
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
    triageCode: "Triage code",
    queuePriority: "Queue priority (sorting, not a promised turnaround)",
    dataRisk: "Data risk",
    dataRiskLabels: { none: "None", possible: "Possible", high: "High" },
    intake: "Workshop / SME intake sheet",
    technicianSummary: "Technician summary (copyable, local)",
    copySummary: "Copy the summary",
    copied: "Summary copied",  },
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
  b2bTitle: "For workshops and SMEs",
  b2b:
    "Every triage also produces an intake sheet: a stable triage code, P1/P2/P3 queue priority (a sorting order, never a promised turnaround), data risk, an intake checklist and a copyable technician summary in the customer's language (FR/EN/AR/ES/PT). No password is collected online: it is asked in the workshop. No proven customer or price so far: integration into your intake is by quote.",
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
  lead: "هل جهازك معطّل؟ صِف العطل لتحصل على سبب محتمل ودرجة خطورة وخطوات تأمين وقرار التوجيه إلى ورشة. هذا فرز بقواعد صريحة، وليس إصلاحًا تلقائيًا.",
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
    triageCode: "رمز الفرز",
    queuePriority: "أولوية الانتظار (ترتيب، لا أجل موعود)",
    dataRisk: "خطر البيانات",
    dataRiskLabels: { none: "لا شيء", possible: "محتمل", high: "عالٍ" },
    intake: "بطاقة استقبال الورشة / الشركة",
    technicianSummary: "ملخص الفني (قابل للنسخ، محلي)",
    copySummary: "نسخ الملخص",
    copied: "نُسخ الملخص",  },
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
  b2bTitle: "للورشات والشركات الصغيرة",
  b2b:
    "كل فرز ينتج أيضًا بطاقة استقبال: رمز فرز ثابت، أولوية انتظار P1/P2/P3 (ترتيب فقط، لا أجل موعود أبدًا)، خطر البيانات، قائمة استقبال وملخص فني قابل للنسخ بلغة العميل (FR/EN/AR/ES/PT). لا تُجمع أي كلمة سر عبر الإنترنت: تُطلب في الورشة. لا عميل ولا سعر مثبت حتى اليوم: الدمج في استقبالكم بعرض سعر.",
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

const ES = {
  metaTitle: "NEXUS REPAIR AI — triaje de averías por reglas | DAHKA",
  metaDescription:
    "Describa el síntoma de su aparato: causa probable, gravedad, pasos de seguridad y derivación a taller. Triaje por reglas explícitas, cálculo local, sin enviar datos. No es una reparación automática.",
  eyebrow: "Aplicación gratuita · Triaje de averías",
  title: "NEXUS REPAIR AI",
  lead: "¿Su aparato está averiado? Describa el síntoma: obtendrá una causa probable, una gravedad, los pasos de seguridad y la decisión de derivación a taller. Es un triaje por reglas explícitas, no una reparación automática.",
  form: {
    title: "Síntoma del aparato",
    hint: "No se envía ni se guarda nada: el triaje se hace en su navegador.",
    device: "Aparato",
    deviceOptions: { phone: "Teléfono", laptop: "Portátil", tablet: "Tableta", console: "Consola", other: "Otro" },
    symptom: "Síntoma descrito",
    symptomHint: "Describa lo que observa: humo, batería hinchada, daño por agua, pantalla negra, calentamiento, lentitud…",
    symptomPlaceholder: "Ej. El portátil se calienta y el ventilador hace mucho ruido.",
    ageMonths: "Edad del aparato (meses)",
    ageHint: "Entre 0 y 240 meses. Más allá de 24 meses se señala el riesgo fuera de garantía.",
    priorRepair: "Reparaciones anteriores",
    priorOptions: { none: "Ninguna", once: "Una vez", twice: "Dos veces o más" },
    urgency: "Urgencia",
    urgencyOptions: { low: "Baja", normal: "Normal", high: "Alta" },
  },
  results: {
    title: "Resultado del triaje",
    empty: "Describa el síntoma para ver el triaje.",
    cause: "Causa probable",
    severity: "Gravedad",
    severityLabels: { low: "Baja", medium: "Media", high: "Alta" },
    safety: "Riesgo de seguridad: ponga el aparato a salvo antes que nada",
    steps: "Pasos recomendados",
    secondary: "Posibles causas secundarias",
    secondaryEmpty: "No se detectó causa secundaria.",
    estimated: "Tiempo de intervención estimado (minutos)",
    escalate: "Derivación a taller recomendada",
    noEscalate: "Sin derivación automática: siga los pasos y reevalúe",
    warrantyRisk: "Riesgo fuera de garantía (aparato de más de 24 meses)",
    reasons: "Factores agravantes",
    unmatched: "Ninguna regla conocida coincide con este síntoma: se necesita diagnóstico de hardware.",
    triageCode: "Código de triaje",
    queuePriority: "Prioridad de cola (orden, no un plazo prometido)",
    dataRisk: "Riesgo de datos",
    dataRiskLabels: { none: "Ninguno", possible: "Posible", high: "Alto" },
    intake: "Ficha de recepción taller / pyme",
    technicianSummary: "Resumen de técnico (copiable, local)",
    copySummary: "Copiar el resumen",
    copied: "Resumen copiado",
  },
  actions: { reset: "Reiniciar" },
  errors: {
    symptom: "Describa el síntoma (1 000 caracteres máximo).",
    ageMonths: "Edad entre 0 y 240 meses, en número entero.",
    generic: "Compruebe los campos señalados.",
  },
  rulesTitle: "Cómo se calcula el triaje",
  rules:
    "Reglas fijas comparan las palabras del síntoma con familias de averías conocidas. La seguridad va primero: humo, olor a quemado, chispas o batería hinchada, y daño por agua, fuerzan gravedad alta, derivación y pasos de seguridad. La edad, las reparaciones anteriores y la urgencia pueden agravar la gravedad. No se llama a ningún modelo generativo.",
  privacyTitle: "Sus datos",
  privacy:
    "El triaje se hace por completo en su navegador. Ningún síntoma se envía, se guarda ni se comparte. Recargar la página lo borra todo.",
  disclaimer:
    "Este triaje no repara nada y no sustituye ni un diagnóstico de taller ni las instrucciones del fabricante. Con humo, batería hinchada o daño por agua, apague y desenchufe el aparato y contacte un profesional. No se anuncia ningún precio de reparación: ningún cliente ni precio probado para esta aplicación hasta hoy.",
  offerTitle: "Oferta y estado real",
  offer:
    "La herramienta de triaje es gratuita y local. Hasta hoy, ningún cliente y ningún precio probado para NEXUS REPAIR AI: no anunciamos ni tarifa, ni plazo, ni tasa de éxito. Si es un taller o una pyme y quiere un triaje integrado en su recepción, pida un presupuesto: el precio se acordará con usted, no se inventará aquí.",
  b2bTitle: "Para talleres y pymes",
  b2b:
    "Cada triaje produce también una ficha de recepción: código de triaje estable, prioridad de cola P1/P2/P3 (un orden, nunca un plazo prometido), riesgo de datos, lista de recepción y resumen de técnico copiable en el idioma del cliente (FR/EN/AR/ES/PT). Ninguna contraseña se recoge en línea: se pide en el taller. Ningún cliente ni precio probado hasta hoy: la integración en su recepción es por presupuesto.",
  faqTitle: "Preguntas frecuentes",
  faq: [
    { q: "¿NEXUS REPAIR AI repara mi aparato?", a: "No. Es un triaje: clasifica el síntoma, señala los riesgos de seguridad y orienta a los pasos correctos o a un taller. No se realiza ninguna reparación automática ni se garantiza resultado." },
    { q: "¿Qué hacer con humo o batería hinchada?", a: "Apague el aparato, desenchúfelo, no lo cargue y aléjelo de materiales inflamables, luego contacte un taller o el fabricante. El triaje fuerza entonces gravedad alta y derivación." },
    { q: "¿A dónde van los datos introducidos?", a: "A ninguna parte. El cálculo es local en el navegador. Nada se envía al servidor, nada se guarda, no se pide correo." },
    { q: "¿Es una IA generativa?", a: "No. El nombre es una marca de producto: reglas fijas y verificables dan siempre el mismo resultado para las mismas entradas. No se llama a ningún modelo de lenguaje." },
    { q: "¿Cuánto cuesta una reparación?", a: "Esta herramienta no anuncia ningún precio: ningún cliente ni precio probado para esta aplicación hasta hoy. Solo un taller, tras inspeccionar el aparato, puede presupuestar una reparación." },
  ],
  backHome: "Inicio",
  backServices: "Servicios",
  backTools: "Herramientas gratuitas",
  backApps: "Aplicaciones",
  footerNote: "Triaje local, sin enviar datos.",
};

const PT = {
  metaTitle: "NEXUS REPAIR AI — triagem de avarias por regras | DAHKA",
  metaDescription:
    "Descreva o sintoma do seu aparelho: causa provável, gravidade, passos de segurança e encaminhamento para oficina. Triagem por regras explícitas, cálculo local, sem enviar dados. Não é uma reparação automática.",
  eyebrow: "Aplicação gratuita · Triagem de avarias",
  title: "NEXUS REPAIR AI",
  lead: "O seu aparelho está avariado? Descreva o sintoma: obtém uma causa provável, uma gravidade, os passos de segurança e a decisão de encaminhamento para oficina. É uma triagem por regras explícitas, não uma reparação automática.",
  form: {
    title: "Sintoma do aparelho",
    hint: "Nada é enviado nem guardado: a triagem faz-se no seu navegador.",
    device: "Aparelho",
    deviceOptions: { phone: "Telemóvel", laptop: "Portátil", tablet: "Tablet", console: "Consola", other: "Outro" },
    symptom: "Sintoma descrito",
    symptomHint: "Descreva o que observa: fumo, bateria inchada, dano por água, ecrã preto, aquecimento, lentidão…",
    symptomPlaceholder: "Ex. O portátil aquece e a ventoinha faz muito barulho.",
    ageMonths: "Idade do aparelho (meses)",
    ageHint: "Entre 0 e 240 meses. Além de 24 meses assinala-se o risco fora de garantia.",
    priorRepair: "Reparações anteriores",
    priorOptions: { none: "Nenhuma", once: "Uma vez", twice: "Duas vezes ou mais" },
    urgency: "Urgência",
    urgencyOptions: { low: "Baixa", normal: "Normal", high: "Alta" },
  },
  results: {
    title: "Resultado da triagem",
    empty: "Descreva o sintoma para ver a triagem.",
    cause: "Causa provável",
    severity: "Gravidade",
    severityLabels: { low: "Baixa", medium: "Média", high: "Alta" },
    safety: "Risco de segurança: ponha o aparelho em segurança antes de tudo",
    steps: "Passos recomendados",
    secondary: "Possíveis causas secundárias",
    secondaryEmpty: "Nenhuma causa secundária detetada.",
    estimated: "Tempo de intervenção estimado (minutos)",
    escalate: "Encaminhamento para oficina recomendado",
    noEscalate: "Sem encaminhamento automático: siga os passos e reavalie",
    warrantyRisk: "Risco fora de garantia (aparelho com mais de 24 meses)",
    reasons: "Fatores agravantes",
    unmatched: "Nenhuma regra conhecida corresponde a este sintoma: é necessário diagnóstico de hardware.",
    triageCode: "Código de triagem",
    queuePriority: "Prioridade de fila (ordem, não um prazo prometido)",
    dataRisk: "Risco de dados",
    dataRiskLabels: { none: "Nenhum", possible: "Possível", high: "Alto" },
    intake: "Ficha de receção oficina / PME",
    technicianSummary: "Resumo de técnico (copiável, local)",
    copySummary: "Copiar o resumo",
    copied: "Resumo copiado",
  },
  actions: { reset: "Reiniciar" },
  errors: {
    symptom: "Descreva o sintoma (1 000 caracteres máximo).",
    ageMonths: "Idade entre 0 e 240 meses, em número inteiro.",
    generic: "Verifique os campos assinalados.",
  },
  rulesTitle: "Como a triagem é calculada",
  rules:
    "Regras fixas comparam as palavras do sintoma com famílias de avarias conhecidas. A segurança vem primeiro: fumo, cheiro a queimado, faíscas ou bateria inchada, e dano por água, forçam gravidade alta, encaminhamento e passos de segurança. A idade, as reparações anteriores e a urgência podem agravar a gravidade. Nenhum modelo generativo é chamado.",
  privacyTitle: "Os seus dados",
  privacy:
    "A triagem faz-se inteiramente no seu navegador. Nenhum sintoma é enviado, guardado ou partilhado. Recarregar a página apaga tudo.",
  disclaimer:
    "Esta triagem não repara nada e não substitui nem um diagnóstico de oficina nem as instruções do fabricante. Com fumo, bateria inchada ou dano por água, desligue e retire o aparelho da tomada e contacte um profissional. Nenhum preço de reparação é anunciado: nenhum cliente nem preço provado para esta aplicação até hoje.",
  offerTitle: "Oferta e estado real",
  offer:
    "A ferramenta de triagem é gratuita e local. Até hoje, nenhum cliente e nenhum preço provado para NEXUS REPAIR AI: não anunciamos tarifa, prazo nem taxa de sucesso. Se é uma oficina ou PME e quer uma triagem integrada na sua receção, peça um orçamento: o preço será acordado consigo, não inventado aqui.",
  b2bTitle: "Para oficinas e PME",
  b2b:
    "Cada triagem produz também uma ficha de receção: código de triagem estável, prioridade de fila P1/P2/P3 (uma ordem, nunca um prazo prometido), risco de dados, lista de receção e resumo de técnico copiável no idioma do cliente (FR/EN/AR/ES/PT). Nenhuma palavra-passe é recolhida online: pede-se na oficina. Nenhum cliente nem preço provado até hoje: a integração na sua receção é por orçamento.",
  faqTitle: "Perguntas frequentes",
  faq: [
    { q: "O NEXUS REPAIR AI repara o meu aparelho?", a: "Não. É uma triagem: classifica o sintoma, assinala os riscos de segurança e orienta para os passos certos ou para uma oficina. Nenhuma reparação automática é feita nem resultado garantido." },
    { q: "O que fazer com fumo ou bateria inchada?", a: "Desligue o aparelho, retire-o da tomada, não o carregue e afaste-o de materiais inflamáveis, depois contacte uma oficina ou o fabricante. A triagem força então gravidade alta e encaminhamento." },
    { q: "Para onde vão os dados introduzidos?", a: "Para lado nenhum. O cálculo é local no navegador. Nada é enviado ao servidor, nada é guardado, nenhum e-mail é pedido." },
    { q: "É uma IA generativa?", a: "Não. O nome é uma marca de produto: regras fixas e verificáveis dão sempre o mesmo resultado para as mesmas entradas. Nenhum modelo de linguagem é chamado." },
    { q: "Quanto custa uma reparação?", a: "Esta ferramenta não anuncia nenhum preço: nenhum cliente nem preço provado para esta aplicação até hoje. Só uma oficina, após inspecionar o aparelho, pode orçamentar uma reparação." },
  ],
  backHome: "Início",
  backServices: "Serviços",
  backTools: "Ferramentas gratuitas",
  backApps: "Aplicações",
  footerNote: "Triagem local, sem enviar dados.",
};

export const REPAIR_COPY = Object.freeze({ fr: FR, en: EN, ar: AR, dz: AR, es: ES, pt: PT });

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
