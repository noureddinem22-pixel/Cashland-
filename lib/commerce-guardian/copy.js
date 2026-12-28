// DAHKA Commerce Guardian — textes FR/EN/AR/ES/PT (dz réutilise l'arabe, comme /marge et /tva).
// ES/PT : routes dédiées /es/commerce-guardian et /pt/commerce-guardian ;
// le sélecteur global reste FR/EN/AR/DZ tant que tout le site n'est pas traduit.

export const GUARDIAN_COPY = Object.freeze({
  fr: {
    metaTitle: "DAHKA Commerce Guardian — diagnostic qualité catalogue | DAHKA",
    metaDescription:
      "Importez l'export CSV de votre catalogue et obtenez un score de santé et les erreurs qui coûtent des ventes, en langage simple. Analyse 100 % locale, aucune donnée envoyée.",
    eyebrow: "DAHKA Commerce Guardian · Diagnostic gratuit",
    title: "Quelles erreurs de catalogue vous coûtent des ventes ?",
    lead: "Déposez l'export CSV de votre boutique (Shopify ou tableur). Commerce Guardian analyse 14 contrôles qualité, calcule un score de santé et vous dit quoi corriger en premier. Tout tourne dans votre navigateur : aucune donnée n'est envoyée.",
    uploadLabel: "Fichier CSV du catalogue (20 Mo, 50 000 lignes maximum)",
    sampleButton: "Essayer avec un catalogue d'exemple",
    templateButton: "Télécharger le modèle CSV",
    privacy:
      "Analyse locale : votre catalogue ne quitte pas cet appareil et rien n'est conservé après la fermeture de la page.",
    scoreTitle: "Score de santé du catalogue",
    analyzed: "produits analysés",
    draftsSkipped: "brouillons ignorés",
    rowsRejected: "lignes rejetées",
    critical: "Critiques",
    major: "Majeures",
    minor: "Mineures",
    topFixes: "Commencez par là",
    findings: "Anomalies détectées",
    healthy:
      "Aucune anomalie critique ou majeure : votre catalogue est sain sur les 14 contrôles. Pensez à ré-analyser après chaque gros import.",
    filterAll: "Toutes",
    exportJson: "Exporter le rapport (JSON)",
    printReport: "Imprimer / PDF",
    howScore:
      "Comment le score est calculé : chaque contrôle a un poids (somme 100) ; la pénalité est proportionnelle à la part de produits concernés. S'il reste une anomalie critique, la mention « Excellent » est interdite.",
    actionLabel: "Correction",
    pilotCta: "Demander le pilote accompagné — 149 €",
    pilotDetail:
      "Le diagnostic gratuit montre les erreurs. Le pilote à 149 € comprend l'analyse complète de votre catalogue, un plan de correction priorisé et un point de suivi, sans promesse de ventes : vous jugez sur le rapport.",
    exampleTitle: "Exemple de rapport, sans rien importer",
    exampleLead:
      "Voici le rapport complet d'un catalogue fictif de 3 produits. Partagez ce lien pour montrer exactement ce que Commerce Guardian détecte avant de tester votre propre catalogue.",
    exampleNote: "Catalogue fictif de démonstration — aucune donnée client.",
    shareExample: "Copier le lien de l'exemple",
    shareCopied: "Lien copié",
    contactTitle: "Recevoir un avis sur votre rapport ?",
    contactDetail:
      "Aucune donnée n'est collectée sur cette page. Si vous voulez être recontacté, utilisez le formulaire de demande pilote : il n'envoie vos coordonnées qu'avec votre consentement explicite.",
    contactCta: "Ouvrir le formulaire pilote",
    backServices: "Prestations",
    backHome: "Accueil",
    offerTitle: "Offre internationale, prix en euros (EUR)",
    offerLead:
      "Le diagnostic ci-dessus est gratuit. Pour aller plus loin, deux formules, prix affichés en EUR, sans promesse de ventes : vous jugez sur le rapport.",
    offerPilotTitle: "Pilote accompagné — 149 € (paiement unique)",
    offerPilotBody:
      "Analyse complète de votre catalogue, plan de correction priorisé et point de suivi après corrections. Prestation sur devis écrit validé, sans prélèvement automatique.",
    offerSubTitle: "Surveillance continue — 9 €, 19 € ou 29 € / mois",
    offerSubBody:
      "Essentiel 9 €/mois : jusqu'à 500 références, 1 contrôle complet par mois. Croissance 19 €/mois : jusqu'à 2 000 références, 2 contrôles par mois avec comparaison au précédent. Pro 29 €/mois : jusqu'à 5 000 références, 1 contrôle par semaine et revue écrite mensuelle. Chaque contrôle couvre les 14 contrôles qualité sur l'export CSV que vous fournissez, avec rapport priorisé et suivi du score. Paliers proposés après le pilote et à valider par l'usage ; au-delà de 5 000 références, devis spécifique.",
    offerLimitsTitle: "Limites honnêtes",
    offerLimits:
      "Commerce Guardian détecte et conseille : il ne modifie jamais votre boutique, ne garantit aucune augmentation des ventes et travaille par export CSV pendant la phase pilote. Aucun paiement n'est prélevé depuis cette page.",
    trustTitle: "Confiance et conformité",
    trustBody:
      "Analyse 100 % locale : votre catalogue ne quitte pas votre navigateur, aucune donnée catalogue n'est envoyée ni conservée. Le contact ne se fait qu'avec votre consentement explicite, via le formulaire pilote.",
    trustPending:
      "Mentions à compléter avant le premier encaissement : identité juridique de l'éditeur, conditions de vente et politique de confidentialité définitives. Elles seront publiées ici dès validation, sans identité inventée.",
    faqTitle: "Questions fréquentes, réponses honnêtes",
    faq: [
      {
        q: "Pourquoi 149 € pour le pilote ?",
        a: "Le diagnostic gratuit montre les erreurs. Les 149 € paient le travail humain : analyse complète de votre catalogue, plan de correction priorisé et point de suivi après corrections, sur devis écrit validé, sans prélèvement automatique et sans promesse de ventes.",
      },
      {
        q: "Faut-il vous donner accès à ma boutique ?",
        a: "Non. Commerce Guardian travaille sur l'export CSV que vous fournissez. Aucun accès à votre boutique, aucun mot de passe, et l'outil ne modifie jamais votre boutique.",
      },
      {
        q: "Où vont les données de mon catalogue ?",
        a: "Nulle part : l'analyse gratuite tourne à 100 % dans votre navigateur, aucune donnée catalogue n'est envoyée ni conservée. Pour le pilote, vous transmettez l'export de votre choix, avec votre consentement explicite.",
      },
      {
        q: "Avez-vous des clients ou des témoignages ?",
        a: "Pas encore, et nous le disons plainement : aucun client revendiqué, aucune vente à ce jour. Jugez sur le diagnostic gratuit et l'exemple de rapport public, pas sur des témoignages.",
      },
      {
        q: "En combien de temps reçoit-on le rapport du pilote ?",
        a: "Sous 3 jours ouvrés après réception d'un export CSV exploitable, avec un second passage dans les 30 jours pour mesurer le score après vos corrections.",
      },
      {
        q: "La surveillance est-elle obligatoire après le pilote ?",
        a: "Non, elle est optionnelle : 9 €, 19 € ou 29 € par mois selon la taille du catalogue, proposée uniquement après un pilote livré et seulement si vous la demandez par écrit.",
      },
    ],
    footerNote: "Analyse locale, aucun envoi de données.",
  },
  en: {
    metaTitle: "DAHKA Commerce Guardian — catalogue quality diagnostic | DAHKA",
    metaDescription:
      "Import your catalogue CSV export and get a health score plus the errors costing you sales, in plain language. 100% local analysis, no data uploaded.",
    eyebrow: "DAHKA Commerce Guardian · Free diagnostic",
    title: "Which catalogue errors are costing you sales?",
    lead: "Drop your store CSV export (Shopify or spreadsheet). Commerce Guardian runs 14 quality checks, computes a health score and tells you what to fix first. Everything runs in your browser: nothing is uploaded.",
    uploadLabel: "Catalogue CSV file (20 MB, 50,000 rows maximum)",
    sampleButton: "Try a sample catalogue",
    templateButton: "Download the CSV template",
    privacy:
      "Local analysis: your catalogue never leaves this device and nothing is kept after you close the page.",
    scoreTitle: "Catalogue health score",
    analyzed: "products analysed",
    draftsSkipped: "drafts skipped",
    rowsRejected: "rows rejected",
    critical: "Critical",
    major: "Major",
    minor: "Minor",
    topFixes: "Start here",
    findings: "Issues found",
    healthy:
      "No critical or major issue: your catalogue passes all 14 checks. Re-run the analysis after every large import.",
    filterAll: "All",
    exportJson: "Export report (JSON)",
    printReport: "Print / PDF",
    howScore:
      "How the score works: each check has a weight (total 100) and the penalty is proportional to the share of affected products. If any critical issue remains, the “Excellent” label is not allowed.",
    actionLabel: "Fix",
    pilotCta: "Request the guided pilot — €149",
    pilotDetail:
      "The free diagnostic shows the errors. The €149 pilot includes a full catalogue analysis, a prioritised fix plan and a follow-up review, with no sales promise: judge from the report.",
    exampleTitle: "Example report, no import needed",
    exampleLead:
      "Here is the full report for a fictional 3-product catalogue. Share this link to show exactly what Commerce Guardian detects before testing your own catalogue.",
    exampleNote: "Fictional demonstration catalogue — no customer data.",
    shareExample: "Copy the example link",
    shareCopied: "Link copied",
    contactTitle: "Want feedback on your report?",
    contactDetail:
      "No data is collected on this page. If you want to be contacted, use the pilot request form: it only sends your details with your explicit consent.",
    contactCta: "Open the pilot form",
    backServices: "Services",
    backHome: "Home",
    offerTitle: "International offer, prices in euros (EUR)",
    offerLead:
      "The diagnostic above is free. To go further, two options, prices shown in EUR, with no sales promise: judge from the report.",
    offerPilotTitle: "Guided pilot — €149 (one-off)",
    offerPilotBody:
      "Full catalogue analysis, prioritised fix plan and a follow-up review after fixes. Engagement on an approved written quote, no automatic charge.",
    offerSubTitle: "Ongoing monitoring — €9, €19 or €29 / month",
    offerSubBody:
      "Essential €9/month: up to 500 references, 1 full check per month. Growth €19/month: up to 2,000 references, 2 checks per month compared with the previous one. Pro €29/month: up to 5,000 references, 1 check per week and a monthly written review. Every check covers the 14 quality checks on the CSV export you provide, with a prioritised report and score tracking. Tiers offered after the pilot and to be validated through real use; beyond 5,000 references, a specific quote applies.",
    offerLimitsTitle: "Honest limits",
    offerLimits:
      "Commerce Guardian detects and advises: it never modifies your store, guarantees no sales increase, and works from CSV exports during the pilot phase. No payment is taken from this page.",
    trustTitle: "Trust and compliance",
    trustBody:
      "100% local analysis: your catalogue never leaves your browser, no catalogue data is uploaded or stored. Contact only happens with your explicit consent, through the pilot form.",
    trustPending:
      "Notices to complete before the first payment: publisher legal identity, final terms of sale and privacy policy. They will be published here once validated, with no invented identity.",
    faqTitle: "Frequently asked questions, honest answers",
    faq: [
      {
        q: "Why €149 for the pilot?",
        a: "The free diagnostic shows the errors. The €149 pays for the human work: full catalogue analysis, prioritised fix plan and a follow-up review after fixes, on an approved written quote, with no automatic charge and no sales promise.",
      },
      {
        q: "Do I have to give you access to my store?",
        a: "No. Commerce Guardian works on the CSV export you provide. No store access, no password, and the tool never modifies your store.",
      },
      {
        q: "Where does my catalogue data go?",
        a: "Nowhere: the free analysis runs 100% in your browser, no catalogue data is uploaded or stored. For the pilot, you send the export of your choice, with your explicit consent.",
      },
      {
        q: "Do you have customers or testimonials?",
        a: "Not yet, and we say so plainly: no customer claimed, no sale to date. Judge from the free diagnostic and the public example report, not from testimonials.",
      },
      {
        q: "How soon is the pilot report delivered?",
        a: "Within 3 business days after receiving a usable CSV export, with a second pass within 30 days to measure the score after your fixes.",
      },
      {
        q: "Is monitoring mandatory after the pilot?",
        a: "No, it is optional: €9, €19 or €29 per month depending on catalogue size, offered only after a delivered pilot and only if you ask for it in writing.",
      },
    ],
    footerNote: "Computed locally, nothing uploaded.",
  },
  ar: {
    metaTitle: "DAHKA Commerce Guardian — تشخيص جودة الكتالوج | DAHKA",
    metaDescription:
      "استورد ملف CSV لكتالوجك واحصل على درجة صحة والأخطاء التي تكلّفك مبيعات، بلغة بسيطة. تحليل محلي 100%، دون إرسال أي بيانات.",
    eyebrow: "DAHKA Commerce Guardian · تشخيص مجاني",
    title: "ما أخطاء الكتالوج التي تكلّفك مبيعات؟",
    lead: "ضع ملف CSV لمتجرك (Shopify أو جدول). يحلّل Commerce Guardian 14 فحص جودة، ويحسب درجة صحة، ويخبرك بما يجب تصحيحه أولًا. كل شيء يعمل في متصفحك: لا تُرسل أي بيانات.",
    uploadLabel: "ملف CSV للكتالوج (20 ميغابايت، 50 ألف سطر كحد أقصى)",
    sampleButton: "جرّب بكتالوج تجريبي",
    templateButton: "تنزيل نموذج CSV",
    privacy:
      "تحليل محلي: كتالوجك لا يغادر هذا الجهاز ولا يُحتفظ بشيء بعد إغلاق الصفحة.",
    scoreTitle: "درجة صحة الكتالوج",
    analyzed: "منتجًا تم تحليله",
    draftsSkipped: "مسودة تم تجاهلها",
    rowsRejected: "سطرًا مرفوضًا",
    critical: "حرجة",
    major: "كبيرة",
    minor: "صغيرة",
    topFixes: "ابدأ من هنا",
    findings: "الملاحظات المكتشفة",
    healthy:
      "لا ملاحظات حرجة أو كبيرة: كتالوجك سليم في الفحوص الأربعة عشر. أعد التحليل بعد كل استيراد كبير.",
    filterAll: "الكل",
    exportJson: "تصدير التقرير (JSON)",
    printReport: "طباعة / PDF",
    howScore:
      "كيف تُحسب الدرجة: لكل فحص وزن (المجموع 100) والغرامة متناسبة مع نسبة المنتجات المعنية. إذا بقيت ملاحظة حرجة، تُمنع علامة «ممتاز».",
    actionLabel: "التصحيح",
    pilotCta: "اطلب العرض التجريبي المرافق — 149 €",
    pilotDetail:
      "التشخيص المجاني يُظهر الأخطاء. العرض التجريبي بـ149 € يشمل تحليلًا كاملًا لكتالوجك وخطة تصحيح مرتّبة ومراجعة متابعة، دون أي وعد بالمبيعات: احكم من التقرير.",
    exampleTitle: "مثال تقرير، دون أي استيراد",
    exampleLead:
      "هذا هو التقرير الكامل لكتالوج افتراضي من 3 منتجات. شارك هذا الرابط لترى بالضبط ما يكتشفه Commerce Guardian قبل اختبار كتالوجك.",
    exampleNote: "كتالوج افتراضي للعرض — لا بيانات زبائن.",
    shareExample: "نسخ رابط المثال",
    shareCopied: "تم نسخ الرابط",
    contactTitle: "تريد رأيًا في تقريرك؟",
    contactDetail:
      "لا تُجمع أي بيانات في هذه الصفحة. إذا أردت أن نتواصل معك، استخدم نموذج طلب العرض التجريبي: لا يُرسل بياناتك إلا بموافقتك الصريحة.",
    contactCta: "فتح نموذج العرض التجريبي",
    backServices: "الخدمات",
    backHome: "الرئيسية",
    offerTitle: "عرض دولي، الأسعار باليورو (EUR)",
    offerLead:
      "التشخيص أعلاه مجاني. للذهاب أبعد، صيغتان، الأسعار معروضة باليورو، دون أي وعد بالمبيعات: احكم من التقرير.",
    offerPilotTitle: "عرض تجريبي مرافق — 149 € (دفعة واحدة)",
    offerPilotBody:
      "تحليل كامل لكتالوجك، خطة تصحيح مرتّبة ومراجعة متابعة بعد التصحيحات. خدمة بعرض سعر مكتوب معتمد، دون اقتطاع تلقائي.",
    offerSubTitle: "مراقبة مستمرة — 9 € أو 19 € أو 29 € / شهر",
    offerSubBody:
      "الأساسية 9 €/شهر: حتى 500 مرجع، فحص كامل واحد شهريًا. النمو 19 €/شهر: حتى 2000 مرجع، فحصان شهريًا مع مقارنة بالسابق. الاحترافية 29 €/شهر: حتى 5000 مرجع، فحص واحد أسبوعيًا ومراجعة مكتوبة شهرية. كل فحص يشمل فحوص الجودة الأربعة عشر على ملف CSV الذي تقدّمه، مع تقرير مرتّب بالأولوية وتتبّع الدرجة. مستويات مقترحة بعد العرض التجريبي ويجب التحقق منها بالاستخدام؛ فوق 5000 مرجع يلزم عرض سعر خاص.",
    offerLimitsTitle: "حدود صادقة",
    offerLimits:
      "Commerce Guardian يكتشف وينصح: لا يعدّل متجرك أبدًا، ولا يضمن أي زيادة في المبيعات، ويعمل بملفات CSV خلال المرحلة التجريبية. لا يُقتطع أي دفع من هذه الصفحة.",
    trustTitle: "الثقة والامتثال",
    trustBody:
      "تحليل محلي 100%: كتالوجك لا يغادر متصفحك، ولا تُرسل أو تُحفظ أي بيانات كتالوج. التواصل لا يتم إلا بموافقتك الصريحة، عبر نموذج العرض التجريبي.",
    trustPending:
      "إشعارات يجب إكمالها قبل أول دفع: الهوية القانونية للناشر، شروط البيع النهائية وسياسة الخصوصية. ستُنشر هنا بعد التحقق، دون أي هوية مخترعة.",
    faqTitle: "أسئلة شائعة، إجابات صادقة",
    faq: [
      {
        q: "لماذا 149 € للعرض التجريبي؟",
        a: "التشخيص المجاني يُظهر الأخطاء. مبلغ 149 € يدفع مقابل العمل البشري: تحليل كامل لكتالوجك، خطة تصحيح مرتّبة بالأولوية ومراجعة متابعة بعد التصحيحات، بعرض سعر مكتوب معتمد، دون اقتطاع تلقائي ودون أي وعد بالمبيعات.",
      },
      {
        q: "هل يجب أن أمنحكم الوصول إلى متجري؟",
        a: "لا. يعمل Commerce Guardian على ملف CSV الذي تقدّمه. لا وصول إلى متجرك، لا كلمة مرور، والأداة لا تعدّل متجرك أبدًا.",
      },
      {
        q: "أين تذهب بيانات كتالوجي؟",
        a: "إلى لا مكان: التحليل المجاني يعمل 100% في متصفحك، ولا تُرسل أو تُحفظ أي بيانات كتالوج. في العرض التجريبي، ترسل الملف الذي تختاره، بموافقتك الصريحة.",
      },
      {
        q: "هل لديكم زبائن أو شهادات؟",
        a: "ليس بعد، ونقولها بوضوح: لا زبون مُدّعى، لا مبيعات حتى اليوم. احكم من التشخيص المجاني ومثال التقرير العام، لا من الشهادات.",
      },
      {
        q: "في كم من الوقت يُسلَّم تقرير العرض التجريبي؟",
        a: "خلال 3 أيام عمل بعد استلام ملف CSV قابل للاستخدام، مع مرور ثانٍ خلال 30 يومًا لقياس الدرجة بعد تصحيحاتك.",
      },
      {
        q: "هل المراقبة إلزامية بعد العرض التجريبي؟",
        a: "لا، هي اختيارية: 9 € أو 19 € أو 29 € شهريًا حسب حجم الكتالوج، وتُعرض فقط بعد عرض تجريبي مُسلّم وفقط إذا طلبتها كتابةً.",
      },
    ],
    footerNote: "تحليل محلي، دون إرسال بيانات.",
  },
  es: {
    metaTitle: "DAHKA Commerce Guardian — diagnóstico de calidad de catálogo | DAHKA",
    metaDescription:
      "Importa la exportación CSV de tu catálogo y obtén una puntuación de salud y los errores que te cuestan ventas, en lenguaje sencillo. Análisis 100 % local, sin enviar datos.",
    eyebrow: "DAHKA Commerce Guardian · Diagnóstico gratuito",
    title: "¿Qué errores de catálogo te están costando ventas?",
    lead: "Suelta la exportación CSV de tu tienda (Shopify u hoja de cálculo). Commerce Guardian aplica 14 controles de calidad, calcula una puntuación de salud y te dice qué corregir primero. Todo funciona en tu navegador: no se envía nada.",
    uploadLabel: "Archivo CSV del catálogo (20 MB, 50 000 filas como máximo)",
    sampleButton: "Probar con un catálogo de ejemplo",
    templateButton: "Descargar la plantilla CSV",
    privacy:
      "Análisis local: tu catálogo nunca sale de este dispositivo y no se guarda nada al cerrar la página.",
    scoreTitle: "Puntuación de salud del catálogo",
    analyzed: "productos analizados",
    draftsSkipped: "borradores ignorados",
    rowsRejected: "filas rechazadas",
    critical: "Críticos",
    major: "Importantes",
    minor: "Menores",
    topFixes: "Empieza por aquí",
    findings: "Problemas detectados",
    healthy:
      "Sin problemas críticos ni importantes: tu catálogo supera los 14 controles. Vuelve a analizarlo después de cada importación grande.",
    filterAll: "Todos",
    exportJson: "Exportar el informe (JSON)",
    printReport: "Imprimir / PDF",
    howScore:
      "Cómo se calcula la puntuación: cada control tiene un peso (total 100) y la penalización es proporcional a la parte de productos afectados. Si queda un problema crítico, la mención «Excelente» está prohibida.",
    actionLabel: "Corrección",
    pilotCta: "Solicitar el piloto acompañado — 149 €",
    pilotDetail:
      "El diagnóstico gratuito muestra los errores. El piloto de 149 € incluye el análisis completo de tu catálogo, un plan de corrección priorizado y una revisión de seguimiento, sin promesa de ventas: juzga por el informe.",
    exampleTitle: "Informe de ejemplo, sin importar nada",
    exampleLead:
      "Aquí tienes el informe completo de un catálogo ficticio de 3 productos. Comparte este enlace para mostrar exactamente qué detecta Commerce Guardian antes de probar tu propio catálogo.",
    exampleNote: "Catálogo ficticio de demostración — sin datos de clientes.",
    shareExample: "Copiar el enlace del ejemplo",
    shareCopied: "Enlace copiado",
    contactTitle: "¿Quieres una opinión sobre tu informe?",
    contactDetail:
      "En esta página no se recoge ningún dato. Si quieres que te contactemos, usa el formulario de solicitud del piloto: solo envía tus datos con tu consentimiento explícito.",
    contactCta: "Abrir el formulario del piloto",
    backServices: "Servicios",
    backHome: "Inicio",
    offerTitle: "Oferta internacional, precios en euros (EUR)",
    offerLead:
      "El diagnóstico de arriba es gratuito. Para ir más lejos, dos fórmulas, precios en EUR, sin promesa de ventas: juzga por el informe.",
    offerPilotTitle: "Piloto acompañado — 149 € (pago único)",
    offerPilotBody:
      "Análisis completo de tu catálogo, plan de corrección priorizado y revisión de seguimiento tras las correcciones. Prestación con presupuesto escrito validado, sin cargo automático.",
    offerSubTitle: "Supervisión continua — 9 €, 19 € o 29 € / mes",
    offerSubBody:
      "Esencial 9 €/mes: hasta 500 referencias, 1 control completo al mes. Crecimiento 19 €/mes: hasta 2 000 referencias, 2 controles al mes con comparación con el anterior. Pro 29 €/mes: hasta 5 000 referencias, 1 control por semana y revisión escrita mensual. Cada control cubre los 14 controles de calidad sobre la exportación CSV que nos facilites, con informe priorizado y seguimiento de la puntuación. Niveles propuestos tras el piloto y por validar con el uso; más allá de 5 000 referencias, presupuesto específico.",
    offerLimitsTitle: "Límites honestos",
    offerLimits:
      "Commerce Guardian detecta y aconseja: nunca modifica tu tienda, no garantiza ningún aumento de ventas y trabaja con exportaciones CSV durante la fase piloto. No se cobra ningún pago desde esta página.",
    trustTitle: "Confianza y conformidad",
    trustBody:
      "Análisis 100 % local: tu catálogo nunca sale de tu navegador, no se envía ni se guarda ningún dato del catálogo. El contacto solo se hace con tu consentimiento explícito, mediante el formulario del piloto.",
    trustPending:
      "Menciones por completar antes del primer cobro: identidad jurídica del editor, condiciones de venta y política de privacidad definitivas. Se publicarán aquí tras su validación, sin identidad inventada.",
    faqTitle: "Preguntas frecuentes, respuestas honestas",
    faq: [
      {
        q: "¿Por qué 149 € por el piloto?",
        a: "El diagnóstico gratuito muestra los errores. Los 149 € pagan el trabajo humano: análisis completo de tu catálogo, plan de corrección priorizado y revisión de seguimiento tras las correcciones, con presupuesto escrito validado, sin cargo automático y sin promesa de ventas.",
      },
      {
        q: "¿Tengo que daros acceso a mi tienda?",
        a: "No. Commerce Guardian trabaja sobre la exportación CSV que nos facilites. Sin acceso a tu tienda, sin contraseña, y la herramienta nunca modifica tu tienda.",
      },
      {
        q: "¿Adónde van los datos de mi catálogo?",
        a: "A ninguna parte: el análisis gratuito funciona al 100 % en tu navegador, no se envía ni se guarda ningún dato del catálogo. Para el piloto, envías la exportación que elijas, con tu consentimiento explícito.",
      },
      {
        q: "¿Tenéis clientes o testimonios?",
        a: "Todavía no, y lo decimos claramente: ningún cliente reivindicado, ninguna venta hasta hoy. Juzga por el diagnóstico gratuito y el informe de ejemplo público, no por testimonios.",
      },
      {
        q: "¿En cuánto tiempo se entrega el informe del piloto?",
        a: "En 3 días laborables tras recibir una exportación CSV utilizable, con una segunda pasada en 30 días para medir la puntuación tras tus correcciones.",
      },
      {
        q: "¿La supervisión es obligatoria tras el piloto?",
        a: "No, es opcional: 9 €, 19 € o 29 € al mes según el tamaño del catálogo, propuesta solo tras un piloto entregado y solo si la pides por escrito.",
      },
    ],
    footerNote: "Análisis local, sin envío de datos.",
  },
  pt: {
    metaTitle: "DAHKA Commerce Guardian — diagnóstico de qualidade do catálogo | DAHKA",
    metaDescription:
      "Importe a exportação CSV do seu catálogo e obtenha uma pontuação de saúde e os erros que lhe custam vendas, em linguagem simples. Análise 100 % local, sem envio de dados.",
    eyebrow: "DAHKA Commerce Guardian · Diagnóstico gratuito",
    title: "Que erros do catálogo lhe estão a custar vendas?",
    lead: "Largue a exportação CSV da sua loja (Shopify ou folha de cálculo). O Commerce Guardian aplica 14 controlos de qualidade, calcula uma pontuação de saúde e diz-lhe o que corrigir primeiro. Tudo funciona no seu navegador: nada é enviado.",
    uploadLabel: "Ficheiro CSV do catálogo (20 MB, 50 000 linhas no máximo)",
    sampleButton: "Experimentar com um catálogo de exemplo",
    templateButton: "Descarregar o modelo CSV",
    privacy:
      "Análise local: o seu catálogo nunca sai deste dispositivo e nada fica guardado ao fechar a página.",
    scoreTitle: "Pontuação de saúde do catálogo",
    analyzed: "produtos analisados",
    draftsSkipped: "rascunhos ignorados",
    rowsRejected: "linhas rejeitadas",
    critical: "Críticos",
    major: "Importantes",
    minor: "Menores",
    topFixes: "Comece por aqui",
    findings: "Problemas detetados",
    healthy:
      "Sem problemas críticos nem importantes: o seu catálogo passa nos 14 controlos. Volte a analisá-lo após cada importação grande.",
    filterAll: "Todos",
    exportJson: "Exportar o relatório (JSON)",
    printReport: "Imprimir / PDF",
    howScore:
      "Como a pontuação é calculada: cada controlo tem um peso (total 100) e a penalização é proporcional à parte de produtos afetados. Se restar um problema crítico, a menção «Excelente» é proibida.",
    actionLabel: "Correção",
    pilotCta: "Pedir o piloto acompanhado — 149 €",
    pilotDetail:
      "O diagnóstico gratuito mostra os erros. O piloto de 149 € inclui a análise completa do seu catálogo, um plano de correção priorizado e uma revisão de acompanhamento, sem promessa de vendas: julgue pelo relatório.",
    exampleTitle: "Relatório de exemplo, sem importar nada",
    exampleLead:
      "Aqui está o relatório completo de um catálogo fictício de 3 produtos. Partilhe esta ligação para mostrar exatamente o que o Commerce Guardian deteta antes de testar o seu próprio catálogo.",
    exampleNote: "Catálogo fictício de demonstração — sem dados de clientes.",
    shareExample: "Copiar a ligação do exemplo",
    shareCopied: "Ligação copiada",
    contactTitle: "Quer uma opinião sobre o seu relatório?",
    contactDetail:
      "Nesta página não são recolhidos dados. Se quiser ser contactado, use o formulário de pedido do piloto: só envia os seus dados com o seu consentimento explícito.",
    contactCta: "Abrir o formulário do piloto",
    backServices: "Serviços",
    backHome: "Início",
    offerTitle: "Oferta internacional, preços em euros (EUR)",
    offerLead:
      "O diagnóstico acima é gratuito. Para ir mais longe, duas fórmulas, preços em EUR, sem promessa de vendas: julgue pelo relatório.",
    offerPilotTitle: "Piloto acompanhado — 149 € (pagamento único)",
    offerPilotBody:
      "Análise completa do seu catálogo, plano de correção priorizado e revisão de acompanhamento após as correções. Prestação com orçamento escrito validado, sem débito automático.",
    offerSubTitle: "Supervisão contínua — 9 €, 19 € ou 29 € / mês",
    offerSubBody:
      "Essencial 9 €/mês: até 500 referências, 1 controlo completo por mês. Crescimento 19 €/mês: até 2 000 referências, 2 controlos por mês com comparação com o anterior. Pro 29 €/mês: até 5 000 referências, 1 controlo por semana e revisão escrita mensal. Cada controlo cobre os 14 controlos de qualidade sobre a exportação CSV que nos fornecer, com relatório priorizado e acompanhamento da pontuação. Níveis propostos após o piloto e a validar com o uso; além de 5 000 referências, orçamento específico.",
    offerLimitsTitle: "Limites honestos",
    offerLimits:
      "O Commerce Guardian deteta e aconselha: nunca modifica a sua loja, não garante nenhum aumento de vendas e trabalha com exportações CSV durante a fase piloto. Nenhum pagamento é cobrado a partir desta página.",
    trustTitle: "Confiança e conformidade",
    trustBody:
      "Análise 100 % local: o seu catálogo nunca sai do seu navegador, nenhum dado do catálogo é enviado ou guardado. O contacto só acontece com o seu consentimento explícito, através do formulário do piloto.",
    trustPending:
      "Menções a completar antes da primeira cobrança: identidade jurídica do editor, condições de venda e política de privacidade definitivas. Serão publicadas aqui após validação, sem identidade inventada.",
    faqTitle: "Perguntas frequentes, respostas honestas",
    faq: [
      {
        q: "Porquê 149 € pelo piloto?",
        a: "O diagnóstico gratuito mostra os erros. Os 149 € pagam o trabalho humano: análise completa do seu catálogo, plano de correção priorizado e revisão de acompanhamento após as correções, com orçamento escrito validado, sem débito automático e sem promessa de vendas.",
      },
      {
        q: "Tenho de vos dar acesso à minha loja?",
        a: "Não. O Commerce Guardian trabalha sobre a exportação CSV que nos fornecer. Sem acesso à sua loja, sem palavra-passe, e a ferramenta nunca modifica a sua loja.",
      },
      {
        q: "Para onde vão os dados do meu catálogo?",
        a: "Para lado nenhum: a análise gratuita funciona 100 % no seu navegador, nenhum dado do catálogo é enviado ou guardado. Para o piloto, envia a exportação que escolher, com o seu consentimento explícito.",
      },
      {
        q: "Têm clientes ou testemunhos?",
        a: "Ainda não, e dizemo-lo claramente: nenhum cliente reivindicado, nenhuma venda até hoje. Julgue pelo diagnóstico gratuito e pelo relatório de exemplo público, não por testemunhos.",
      },
      {
        q: "Em quanto tempo é entregue o relatório do piloto?",
        a: "Em 3 dias úteis após receber uma exportação CSV utilizável, com uma segunda passagem em 30 dias para medir a pontuação após as suas correções.",
      },
      {
        q: "A supervisão é obrigatória após o piloto?",
        a: "Não, é opcional: 9 €, 19 € ou 29 € por mês consoante o tamanho do catálogo, proposta apenas após um piloto entregue e apenas se a pedir por escrito.",
      },
    ],
    footerNote: "Análise local, sem envio de dados.",
  },
});

export function getGuardianCopy(locale) {
  const lang = ["en", "es", "pt"].includes(locale) ? locale : locale === "ar" || locale === "dz" ? "ar" : "fr";
  return GUARDIAN_COPY[lang];
}
