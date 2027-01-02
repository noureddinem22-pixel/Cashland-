// Moteur de repli de BOALEM : il n'appelle aucun réseau et n'invente rien.
// Il sert quand le modèle est indisponible (ou en développement hors ligne) et
// le dit via `degraded: true`, que l'interface affiche comme un badge.

import { detectIntent, detectLanguage } from "../apps/boalem.js";
import {
  PROVERBS,
  getProverb,
  isProverb,
  normalizeHumor,
  normalizePersona,
  normalizeScript,
} from "./content.js";

export const ENGINE_NAME = "boalem-rules-v1";

const SENSITIVE = [
  "sante",
  "malade",
  "medicament",
  "hopital",
  "avocat",
  "tribunal",
  "justice",
  "dette",
  "credit",
  "banque",
  "carte bancaire",
  "صحة",
  "مرض",
  "دواء",
  "محكمة",
  "قانون",
  "دين",
  "بنكة",
  "بطاقة",
];

const SAFETY = {
  ar: "ملاحظة: في هاد النوع من المواضيع، القرار يبقى عند مختص (طبيب، محامي، بنكة). أنا نعاونك بالتنظيم، ماشي بالقرار.",
  latin:
    "Note: dans ce genre de sujet, la décision reste à un professionnel (médecin, avocat, banque). Je t'aide à organiser, pas à décider.",
  fr: "Remarque : sur ce type de sujet, la décision revient à un professionnel (médecin, avocat, banque). Je vous aide à organiser, pas à décider.",
};

const HUMOR_LINES = {
  ar: {
    gentle: "نضحكوا شوية، بصح نخلّيو الخدمة تمشي.",
    funny: "كي تقول لي «بعد شوية»، خلّي «شوية» عندها ساعة في التقويم تاعنا. 😄",
  },
  latin: {
    gentle: "Nedhakou chwiya, besah nkhalliw el khedma temchi.",
    funny: "Ki tgoul «ba3d chwiya», khalli «chwiya» 3andha sa3a fi taqwim tae3na. 😄",
  },
  fr: {
    gentle: "On garde une touche d'humour, sans perdre le fil.",
    funny: "Quand vous dites « dans un moment », on sait que ça veut dire « dans une heure ». 😄",
  },
};

function safeLanguage(message) {
  try {
    return detectLanguage(message).language;
  } catch {
    return "darija";
  }
}

function safeIntent(message) {
  try {
    return detectIntent(message);
  } catch {
    return "other";
  }
}

function humourLine(script, humor, persona) {
  if (humor === "off") return "";
  const line = HUMOR_LINES[script]?.[humor] || HUMOR_LINES[script]?.gentle || "";
  if (persona === "zitoune" && humor === "funny") {
    return `${line} سي زيتون ما يسامحش في التأخير، بصح يسامحك نتا. 😄`;
  }
  return line;
}

function wilayaLine(script, wilaya) {
  if (!wilaya) return "";
  if (script === "fr") {
    return `Vous êtes à ${wilaya} : dites-moi si une expression locale mérite d'être utilisée.`;
  }
  if (script === "latin") {
    return `Rak fi ${wilaya}: ila kayen kelma mta3 3andkom, gouliha liya.`;
  }
  return `راك في ${wilaya}: إذا كاين كلمة تاع عندكم، قولهالي.`;
}

function localLine(script, local) {
  if (!local) return "";
  if (script === "fr") return `Expression notée : « ${local} ». Je la réutiliserai si elle colle au contexte.`;
  if (script === "latin") return `Ktebt el kelma: « ${local} ». Nraj3elha ki tji fi seya9.`;
  return `سجلت الكلمة: « ${local} ». نرجعلها كي تجي في السياق.`;
}

const DRAFT = {
  ar: {
    greeting: [
      "سلام ومرحبا بيك. راني هنا نسمعك ونساعدك.",
      "كيفاش نبدأ: قوليلي شنو راك تحب توصلو اليوم، نقسّموها خطوات صغار.",
      "واش راك تحب نهدروا على خدمة، دار، ولا حاجة أخرى؟",
    ],
    price: [
      "السعر ما نقدرش نأكدو بلا معلومات حقيقية على المنتج.",
      "أعطيني اسم المنتج ولا الرابط، ونقولك واش لازم تتحقق منو قبل ما تخلص.",
      "واش عندك المرجع ولا رقم الطلبية؟",
    ],
    order: [
      "حالة الطلبية تتشاف من النظام تاع البائع، ماشي من عندي.",
      "أعطيني رقم الطلبية بلا أي بيانات بنكية، وريّلي واش قالولك آخر مرة.",
      "واش الطلبية من عند بائع جزائري ولا من برا؟",
    ],
    delivery: [
      "مدة التوصيل تتغير على حساب الولاية وشركة التوصيل.",
      "قوليلي: منين جاية الطلبية، وين رايحة، وواش التوصيل للمنزل ولا للمكتب.",
      "واش عندك رقم تتبع؟",
    ],
    refund: [
      "طلب الاسترجاع يحتاج مراجعة من طرف البائع، وإذا حاب نكتبو معاك الرسالة نعاونك.",
      "حضّر: رقم الطلبية، تاريخ الشراء، ووصف المشكل بجملة واحدة بلا مبالغة.",
      "واش البائع جاوبك من قبل على الطلب تاعك؟",
    ],
    complaint: [
      "فهمت، المشكل يزعج. نكتبوها بطريقة محترمة وواضحة باش تتشاف بجدية.",
      "الرسالة لازم فيها: واش وقع، وقتاش، وشنو راك تطلب بالضبط.",
      "واش تحبها رسالة قصيرة ولا مفصّلة؟",
    ],
    human: [
      "المواضيع الحساسة يلزمها إنسان مختص، ماشي قواعد.",
      "نقدر نحضّرك: لخّص القصة في 3 جمل، وحضّر الوثائق والمراجع.",
      "واش راك تحب نكتبلك رسالة للجهة المعنية؟",
    ],
    thanks: [
      "بلا مزية، هذا واجبي.",
      "كي تحتاج حاجة أخرى، راني هنا.",
      "واش كاين حاجة أخرى نقدر نعاونك فيها اليوم؟",
    ],
    other: [
      "سمعتك. نجرّبو نفكّكوها مع بعض.",
      "نقطة أولى: اكتب واش عندك بالضبط (وقت، مصروف، أشخاص). نقطة ثانية: اختار خطوة وحدة اليوم.",
      "واش أهم شي عندك في هاد الموضوع: الوقت ولا المصروف؟",
    ],
  },
  latin: {
    greeting: [
      "Salam w marhba bik. Rani hna nsem3ek w n3awnek.",
      "Kifach nbedaw: gouli chno rak t7eb tsellek lyoum, n9essmouha khotwat sghar.",
      "Wach t7eb nehder 3la khedma, dar, wela haja okhra?",
    ],
    price: [
      "Prix ma n9darch n2akkedo bla ma3loumat 7a9i9iya 3la produit.",
      "A3tini esm produit wela lien, w ngoullek wach lazem t7a99e9 9bel ma tkhelles.",
      "Wach 3andek reference wela numero ta3 commande?",
    ],
    order: [
      "Suivi ta3 commande ychouf fi system ta3 bae3, machi 3andi.",
      "A3tini numero ta3 commande bla ay donnees bancaires, w gouli wach galoulek akher marra.",
      "Wach commande men bae3 dzayri wela men berra?",
    ],
    delivery: [
      "Delai ta3 livraison ytbedel 7sab wilaya w societe livraison.",
      "Gouli: menin jay commande w win ra7a, w wach livraison ldar wela lmaktab.",
      "Wach 3andek numero ta3 suivi?",
    ],
    refund: [
      "Talab remboursement y7taj moraja3a men 3and bae3; ila bghit n7errou 3lik el message, n3awnek.",
      "7adder: numero commande, date achat, w wesf mochkil fi jomla wahda bla mbalgha.",
      "Wach bae3 jawbek 9bel 3la talab ta3ek?",
    ],
    complaint: [
      "Fhemt, mochkil yza3ej. Nketbouha b tarika mou7tarama w wad7a bach tchouf b jaddiya.",
      "Message lazem fiha: wach wqa3, wa9tach, w chno rak t7eb bdabet.",
      "Wach t7ebha risala 9sira wela mfessla?",
    ],
    human: [
      "Mawadi3 7assasa lazemha bnadem moukhta9, machi 9awa3ed.",
      "N9dar n7addrek: lekhass el 9issa fi 3 jomal, w 7adder watha2ek.",
      "Wach t7eb nekteblek risala l jiha m3aniya?",
    ],
    thanks: [
      "Bla mziya, hadi wa7jeb.",
      "Ki t7taj 7aja okhra, rani hna.",
      "Wach kayen 7aja okhra n9dar n3awnek fiha lyoum?",
    ],
    other: [
      "Sme3tek. Njarbo nfekkouha m3a b3adhna.",
      "No9ta loula: kteb wach 3andek bdabet (wa9t, maseouf, nas). No9ta taniya: khtar khotwa wahda lyoum.",
      "Wach aham 7aja 3andek fi had mawdo3: wa9t wela maseouf?",
    ],
  },
  fr: {
    greeting: [
      "Bonjour et bienvenue. Je vous écoute.",
      "On commence simplement : dites-moi ce que vous voulez obtenir aujourd'hui, et on le découpe en petites étapes.",
      "Vous préférez parler travail, logement, ou autre chose ?",
    ],
    price: [
      "Je ne peux pas confirmer un prix sans information réelle sur le produit.",
      "Donnez-moi le nom ou le lien du produit : je vous dirai quoi vérifier avant de payer.",
      "Avez-vous la référence ou le numéro de commande ?",
    ],
    order: [
      "Le suivi d'une commande se consulte dans le système du vendeur, pas chez moi.",
      "Donnez le numéro de commande sans aucune donnée bancaire, et dites-moi ce qu'on vous a répondu la dernière fois.",
      "La commande vient d'un vendeur algérien ou de l'étranger ?",
    ],
    delivery: [
      "Le délai dépend de la wilaya et du transporteur.",
      "Précisez : d'où part la commande, où elle va, et si la livraison est à domicile ou au bureau.",
      "Avez-vous un numéro de suivi ?",
    ],
    refund: [
      "Un remboursement doit être examiné par le vendeur ; je peux vous aider à écrire la demande.",
      "Préparez : numéro de commande, date d'achat, et le problème en une phrase factuelle.",
      "Le vendeur a-t-il déjà répondu à votre demande ?",
    ],
    complaint: [
      "Je comprends, c'est pénible. On va l'écrire de façon claire et respectueuse pour être pris au sérieux.",
      "Le message doit contenir : les faits, la date, et ce que vous demandez précisément.",
      "Vous la voulez courte ou détaillée ?",
    ],
    human: [
      "Sur ces sujets, une personne qualifiée est nécessaire, pas des règles.",
      "Je peux vous préparer : résumez l'histoire en trois phrases et rassemblez les documents.",
      "Voulez-vous que je rédige le message à l'organisme concerné ?",
    ],
    thanks: [
      "Avec plaisir, c'est normal.",
      "Si vous avez besoin d'autre chose, je suis là.",
      "Autre chose que je peux faire pour vous aujourd'hui ?",
    ],
    other: [
      "Je vous ai lu. Essayons de déblayer ensemble.",
      "Premier point : écrivez les faits exacts (temps, budget, personnes). Deuxième point : choisissez une seule action aujourd'hui.",
      "Qu'est-ce qui compte le plus ici : le temps ou le budget ?",
    ],
  },
};

const MESSAGE_DRAFT = {
  ar: {
    complaint: [
      "**المسودة (تراجعها قبل ما تبعث):**",
      "**الموضوع:** شكوى بخصوص طلبية رقم [رقم الطلبية]",
      "السلام عليكم،",
      "نكتب لكم بخصوص طلبية رقم [الرقم] بتاريخ [التاريخ]. المشكل هو: [وصف قصير بلا مبالغة]. أطلب منكم [الحل المطلوب: تبديل، استرجاع، توضيح]. راني مستعد نبعث الصور والوثائق اللازمة.",
      "شكراً على تفهّمكم، [الاسم] · [الهاتف]",
      "بدّل ما بين [ ] بالمعلومات الحقيقية، واحذف أي تفصيل ما عندكش عليه دليل.",
    ],
    appointment: [
      "**المسودة (تراجعها قبل ما تبعث):**",
      "**الموضوع:** طلب موعد مقابلة بخصوص [المنصب]",
      "السلام عليكم،",
      "سمّوني [الاسم]، ونحب نطلب موعد مقابلة قصيرة بخصوص [المنصب]. عندي [تجربة/تكوين] في [المجال]، ونقدر نكون متوفر [الأيام]. بعثت ليكم السيرة الذاتية في المرفق.",
      "شكراً على وقتكم، [الاسم] · [الهاتف]",
      "زيد سطر واحد على تجربة حقيقية، وما تكتبش خبرة ما عندكش عليها دليل.",
    ],
    other: [
      "**المسودة (تراجعها قبل ما تبعث):**",
      "**الموضوع:** [موضوع قصير]",
      "السلام عليكم،",
      "نكتب لكم بخصوص [الموضوع]. النقطة الأساسية: [جملة وحدة]. نقترح [خطوة عملية]، ونبقى متوفر لأي توضيح.",
      "شكراً، [الاسم] · [الهاتف]",
      "خلّي الجملة الأولى واضحة: القارئ لازم يفهم الطلب في 10 ثواني.",
    ],
  },
  latin: {
    complaint: [
      "**Brouillon (relis avant envoi) :**",
      "**Objet :** Réclamation commande n° [numero]",
      "Salam,",
      "Je vous écris au sujet de la commande n° [numero] du [date]. Le problème : [description courte et factuelle]. Je demande [solution : échange, remboursement, explication]. Je peux envoyer les photos et justificatifs.",
      "Merci de votre compréhension, [Nom] · [Téléphone]",
      "Remplace les [ ] par les vraies informations, et supprime ce que tu ne peux pas prouver.",
    ],
    appointment: [
      "**Brouillon (relis avant envoi) :**",
      "**Objet :** Demande d'entretien pour le poste de [poste]",
      "Salam,",
      "Je m'appelle [Nom] et je souhaite un entretien court pour le poste de [poste]. J'ai [expérience/formation] en [domaine] et je suis disponible [jours]. Vous trouverez mon CV en pièce jointe.",
      "Merci pour votre temps, [Nom] · [Téléphone]",
      "Ajoute une seule expérience réelle : n'invente jamais un poste ni un employeur.",
    ],
    other: [
      "**Brouillon (relis avant envoi) :**",
      "**Objet :** [sujet court]",
      "Salam,",
      "Je vous écris au sujet de [sujet]. L'essentiel : [une phrase]. Je propose [une étape concrète] et je reste disponible pour toute précision.",
      "Merci, [Nom] · [Téléphone]",
      "La première phrase doit suffire à comprendre la demande en dix secondes.",
    ],
  },
  fr: {
    complaint: [
      "**Brouillon (à relire avant envoi) :**",
      "**Objet :** Réclamation commande n° [numéro]",
      "Bonjour,",
      "Je vous écris au sujet de la commande n° [numéro] du [date]. Le problème : [description courte et factuelle]. Je demande [solution : échange, remboursement, explication]. Je peux fournir photos et justificatifs.",
      "Merci de votre compréhension, [Nom] · [Téléphone]",
      "Remplacez les [ ] par les vraies informations et retirez tout ce que vous ne pouvez pas prouver.",
    ],
    appointment: [
      "**Brouillon (à relire avant envoi) :**",
      "**Objet :** Demande d'entretien pour le poste de [poste]",
      "Bonjour,",
      "Je m'appelle [Nom] et je souhaite un entretien court pour le poste de [poste]. J'ai [expérience/formation] en [domaine] et je suis disponible [jours]. Mon CV est en pièce jointe.",
      "Merci pour votre temps, [Nom] · [Téléphone]",
      "Ajoutez une seule expérience réelle : n'inventez jamais un poste ni un employeur.",
    ],
    other: [
      "**Brouillon (à relire avant envoi) :**",
      "**Objet :** [sujet court]",
      "Bonjour,",
      "Je vous écris au sujet de [sujet]. L'essentiel : [une phrase]. Je propose [une étape concrète] et reste disponible pour toute précision.",
      "Merci, [Nom] · [Téléphone]",
      "La première phrase doit suffire à comprendre la demande en dix secondes.",
    ],
  },
};

const JOB_REPLY = {
  ar: {
    interview: [
      "حضّرت ليك 5 أسئلة كيما يجيو في المقابلة، وجواب موجّه:",
      "1. **عرّف بروحك في 30 ثانية** — اسمك، تكوينك، وحاجة وحدة ديت من كل تجربة حقيقية.",
      "2. **علاش هاد المنصب؟** — ربط بين واش يعملو في الشركة وبين مهارة عندك فعلاً.",
      "3. **موقف صعيب كيفاش حلّيتو؟** — استعمل STAR: الوضع، المهمة، واش درت، النتيجة.",
      "4. **نقطة ضعفك؟** — نقطة حقيقية + واش راك تدير باش تقلّلها.",
      "5. **عندك أسئلة؟** — حضّر جوج أسئلة على الفريق أو طريقة العمل، ماشي على الأجر فقط.",
      "قاعدة وحدة: ما تخترعش خبرة. إذا سقساوك على حاجة ما درتهاش، قول: «ما درتهاش، بصح نتعلمها بسرعة كي نوضحك كيفاش».",
    ],
    cv: [
      "CV بلا خبرة كاين، بصح لازم يكون صادق:",
      "- **الرأس:** الاسم، الهاتف، البريد، الولاية. الصورة اختيارية.",
      "- **جملة هدف:** سطرين على واش راك تقلّب (تكوين، تدريب، منصب).",
      "- **التكوين:** الشهادة، المؤسسة، السنة + المواد لي تعاون في المنصب.",
      "- **المشاريع والتطوّع:** مشروع شخصي، جمعية، عمل صيفي — بلغة النتيجة.",
      "- **المهارات:** برامج، لغات، وأدوات تخدم بيهم بصدق.",
      "أهم شي: صفحة وحدة، بلا زخرفة، وبلا مهارات ما عندهاش دليل.",
    ],
    other: [
      "نقسّموها ثلاث خطوات:",
      "1. **الهدف:** واش من منصب بالضبط، وفي واش من ولاية.",
      "2. **الملف:** CV صفحة وحدة + رسالة قصيرة على حساب الإعلان.",
      "3. **التحضير:** 5 أسئلة شائعة + جوج أسئلة تسقسيهم نتا.",
      "قوليلي المنصب والتجربة الحقيقية لي عندك، ونكتبلك نسخة أولى تعدّلها.",
    ],
  },
  latin: {
    interview: [
      "7addertlek 5 questions kima yjiw fi l'entretien, m3a jawab mouwajjeh:",
      "1. **3arraf b rouhek fi 30 seconde** — esmek, formation, w 7aja wa7da men kol tajriba 7a9i9iya.",
      "2. **3lach had el poste?** — rbatt bin wach ydiro fi charika w bin mahara 3andek bessa7.",
      "3. **Maw9ef sa3ib kifach 7allitou?** — STAR: situation, mission, wach dert, natija.",
      "4. **No9ta dha3f?** — no9ta 7a9i9iya + wach rak tdir bach t9allalha.",
      "5. **3andek as2ila?** — 7adder 2 as2ila 3la l'équipe wela tari9a khedma, machi 3la salaire ghir.",
      "9a3ida: ma tkhetre3ch khibra. Ila sa9sawk 3la 7aja ma derthach, goul: «ma derthach, besah net3allamha b sor3a».",
    ],
    cv: [
      "CV bla khibra kayen, besah lazem ykoun sadi9:",
      "- **Ras:** esm, telephone, email, wilaya. Photo ikhtiyariya.",
      "- **Jomla hadaf:** 2 stour 3la wach rak t9alleb (formation, stage, poste).",
      "- **Formation:** diplôme, établissement, année + modules li y3awnou fi poste.",
      "- **Machari3 w bénévolat:** projet personnel, association, khedma sif — b loughat natija.",
      "- **Méharat:** logiciels, langues, outils li tkhdem bيهم b sada9.",
      "Ahamm 7aja: page wahda, bla zakhrafa, w bla méharat bla dalil.",
    ],
    other: [
      "N9essmouha 3 khotwat:",
      "1. **Hadaf:** wach men poste bdabet, w fi wach men wilaya.",
      "2. **Melaff:** CV page wahda + risala 9sira 3la 7sab annonce.",
      "3. **T7adhir:** 5 as2ila cha2i3a + 2 as2ila ts9sihom nta.",
      "Gouli poste w tajriba 7a9i9iya li 3andek, w nekteblek version oula t3addelha.",
    ],
  },
  fr: {
    interview: [
      "Voici 5 questions d'entretien fréquentes, avec l'angle de réponse :",
      "1. **Présentez-vous en 30 secondes** — nom, formation, une réalisation réelle.",
      "2. **Pourquoi ce poste ?** — reliez ce que fait l'entreprise à une compétence que vous avez vraiment.",
      "3. **Une situation difficile ?** — méthode STAR : situation, tâche, action, résultat.",
      "4. **Votre faiblesse ?** — une vraie faiblesse + ce que vous faites pour la réduire.",
      "5. **Vos questions ?** — préparez deux questions sur l'équipe ou l'organisation, pas seulement le salaire.",
      "Règle unique : n'inventez jamais une expérience. Si on vous demande ce que vous n'avez pas fait : « je ne l'ai pas fait, mais voici comment je l'apprendrais ».",
    ],
    cv: [
      "Un CV sans expérience, c'est possible, à condition d'être honnête :",
      "- **En-tête :** nom, téléphone, e-mail, wilaya. Photo facultative.",
      "- **Objectif :** deux lignes sur ce que vous cherchez (formation, stage, poste).",
      "- **Formation :** diplôme, établissement, année + les matières utiles au poste.",
      "- **Projets et bénévolat :** projet personnel, association, job d'été — formulés en résultats.",
      "- **Compétences :** logiciels, langues, outils réellement utilisés.",
      "L'essentiel : une page, sans décoration, et aucune compétence sans preuve.",
    ],
    other: [
      "On découpe en trois étapes :",
      "1. **Objectif :** quel poste exactement, et dans quelle wilaya.",
      "2. **Dossier :** CV d'une page + message court adapté à l'annonce.",
      "3. **Préparation :** 5 questions courantes + 2 questions à poser.",
      "Dites-moi le poste et votre expérience réelle, j'écris une première version à corriger.",
    ],
  },
};

const PLAN_REPLY = {
  ar: {
    budget: [
      "نديرو ميزانية بسيطة، بالأرقام تاعك:",
      "- **1. اكتب الدخل الثابت** (شهر) وكل مصروف ثابت: كراء، قرض، إنترنت، نقل.",
      "- **2. قسّم الباقي:** 50% ضروري، 30% مرن، 20% احتياط (ولا 10% إذا الدخل صغير).",
      "- **3. حضّر ظرف/حساب للاحتياط** وحتى 1000 دج بداية مليحة.",
      "- **4. سجّل المصروف يوم بيوم لمدة 7 أيام فقط**، بلا ما تحكم على روحك.",
      "قوليلي دخلك الشهري والمصاريف الثابتة، ونحسبوها معاك بالدينار. ما نعطيوش أرقام على حساب التخمين.",
    ],
    project: [
      "نقسّمها على الأيام (تقدر تبدّل المدد):",
      "- **اليوم 1 — تعريف:** شنو المشكلة، لمن، وشنو أرخص نسخة تصلح.",
      "- **اليوم 2 — تجربة صغيرة:** اعمل نسخة وحدة، وريّها لـ3 أشخاص حقيقيين.",
      "- **اليوم 3 — قرار:** واش تكمّل، واش تبدّل، وشنو أول مصروف لازم.",
      "كل يوم: 90 دقيقة عمل مركّز + 15 دقيقة كتابة واش تعلّمت. والباقي راحة، ماشي احتراق.",
    ],
    other: [
      "باش ننظّموها مزيان، نحتاج ثلاث معلومات:",
      "1. **الوقت المتوفر** (ساعات في اليوم، وأي أيام).",
      "2. **المصروف** المتاح بالدينار، إذا كاين.",
      "3. **النتيجة** لي تعتبرها نجاح هاد السيمانة.",
      "كي تعطيني هادو، نرجعلك بخطة يوم بيوم قابلة للتنفيذ.",
    ],
  },
  latin: {
    budget: [
      "Ndiro mizaniya bsita, b l'ar9am tae3ek:",
      "- **1. Kteb dakhél thabet** (chhar) w kol maseouf thabet: kraya, crédit, internet, na9l.",
      "- **2. 9essem li bqa:** 50% dharouri, 30% mron, 20% i7tiyat (wela 10% ila dakhél sghir).",
      "- **3. 7adder i7tiyat** w hata 1000 DA bedaya mli7a.",
      "- **4. Sajjel maseouf yom b yom 7 days ghir**, bla ma t7kom 3la rouhek.",
      "Gouli dakhlek chahri w maseouf thabet, n7esbouha m3ak b dinar. Ma n3tiwch ar9am 3la 7sab takhmin.",
    ],
    project: [
      "N9essemha 3la l'ayam (t9dar tbeddel):",
      "- **Yom 1 — ta3rif:** chno mochkil, l men, w chno arkhas version tsalla7.",
      "- **Yom 2 — tajriba sghira:** dir version wahda, w werriha l 3 nas 7a9i9iyin.",
      "- **Yom 3 — 9arar:** wach tkemmel, wach tbeddel, w chno awwel maseouf lazem.",
      "Kol yom: 90 minute khedma m3akza + 15 minute kteba wach t3allemt. W l ba9i ra7a, machi 7ri9.",
    ],
    other: [
      "Bach nnademouha mli7, n7taj 3 ma3loumat:",
      "1. **Wa9t li 3andek** (swaye3 fi yom, w ay ayam).",
      "2. **Maseouf** li 3andek b dinar, ila kayen.",
      "3. **Natija** li t7sebha najah had simana.",
      "Ki t3tini hadou, nrja3lek b plan yom b yom.",
    ],
  },
  fr: {
    budget: [
      "On construit un budget simple, avec vos chiffres :",
      "- **1. Écrivez le revenu fixe** (mois) et chaque charge fixe : loyer, crédit, Internet, transport.",
      "- **2. Répartissez le reste :** 50 % essentiel, 30 % flexible, 20 % réserve (10 % si le revenu est faible).",
      "- **3. Ouvrez une réserve**, même 1 000 DA au départ.",
      "- **4. Notez les dépenses sept jours seulement**, sans jugement.",
      "Donnez-moi revenu mensuel et charges fixes : on calcule en dinar. Je n'invente pas de montants.",
    ],
    project: [
      "On répartit sur les jours (ajustable) :",
      "- **Jour 1 — cadrage :** quel problème, pour qui, et la version la moins chère qui marche.",
      "- **Jour 2 — essai minimal :** une seule version, montrée à trois personnes réelles.",
      "- **Jour 3 — décision :** continuer, ajuster, et quelle première dépense est nécessaire.",
      "Chaque jour : 90 minutes de travail concentré + 15 minutes de notes. Le reste est du repos, pas du burn-out.",
    ],
    other: [
      "Pour organiser correctement, il me faut trois informations :",
      "1. **Le temps disponible** (heures par jour, quels jours).",
      "2. **Le budget** disponible en dinar, s'il existe.",
      "3. **Le résultat** que vous considérez comme une réussite cette semaine.",
      "Avec ça, je vous rends un plan jour par jour, exécutable.",
    ],
  },
};

function proverbReply(proverbId, script, message) {
  const fromMessage = PROVERBS.find((entry) => message.includes(entry.text))?.id;
  const proverb = isProverb(proverbId)
    ? getProverb(proverbId)
    : getProverb(fromMessage);
  if (script === "fr") {
    return [
      `**${proverb.text}** (${proverb.latin})`,
      `Sens : ${proverb.fr}`,
      `Explication : ${proverb.meaning}`,
      `Exemple du quotidien : ${proverb.example}`,
      "Origine : proverbe de tradition orale, cité sans région ni date inventées (source citée dans « Sources et confidentialité »).",
    ].join("\n\n");
  }
  if (script === "latin") {
    return [
      `**${proverb.text}** — ${proverb.latin}`,
      `El m3na: ${proverb.meaning}`,
      `Mtal men l7ayat: ${proverb.example}`,
      "El asl: mathal men tradition orale; ma n9oulouch wilaya wela tarikh idha ma kanch dalil.",
    ].join("\n\n");
  }
  return [
    `**${proverb.text}** — ${proverb.latin}`,
    `المعنى: ${proverb.meaning}`,
    `مثال من الحياة: ${proverb.example}`,
    "الأصل: مثل من التراث الشفهي؛ ما ننسبوهش لولاية ولا لتاريخ إذا ما كانش دليل.",
  ].join("\n\n");
}

function numbered(lines) {
  return lines.join("\n\n");
}

export function answerLocally(input = {}) {
  const message = String(input.message ?? "").trim();
  const mode = ["chat", "proverb", "message", "job", "plan"].includes(input.mode)
    ? input.mode
    : "chat";
  const script = normalizeScript(input.script);
  const humor = normalizeHumor(input.humor);
  const persona = normalizePersona(input.persona);
  const language = safeLanguage(message);
  const intent = safeIntent(message);
  const note = String(message).toLowerCase();

  let body;
  if (mode === "proverb") {
    body = proverbReply(input.proverb, script, message);
  } else if (mode === "message") {
    const kind = ["complaint", "refund"].includes(intent)
      ? "complaint"
      : /entretien|interview|موعد|مقابلة|rendez|emploi|خدمة/i.test(note)
        ? "appointment"
        : "other";
    body = numbered(MESSAGE_DRAFT[script][kind]);
  } else if (mode === "job") {
    const kind = /cv|سيرة|resume/i.test(note)
      ? "cv"
      : /entretien|interview|مقابلة|questions|أسئلة/i.test(note)
        ? "interview"
        : "other";
    body = numbered(JOB_REPLY[script][kind]);
  } else if (mode === "plan") {
    const kind = /dinar|دينار|ميزانية|budget|مصروف|salaire|دخل/i.test(note)
      ? "budget"
      : /projet|مشروع|jours|أيام|semaine|سيمانة/i.test(note)
        ? "project"
        : "other";
    body = numbered(PLAN_REPLY[script][kind]);
  } else {
    const known = [
      "greeting",
      "thanks",
      "human",
      "price",
      "order_tracking",
      "delivery",
      "refund",
      "complaint",
    ];
    const kind = known.includes(intent)
      ? intent === "order_tracking"
        ? "order"
        : intent
      : "other";
    const table = DRAFT[script];
    body = numbered(table[kind] || table.other);
  }

  const extras = [
    humourLine(script, humor, persona),
    wilayaLine(script, input.wilaya),
    localLine(script, input.local),
  ].filter(Boolean);

  const sensitive = SENSITIVE.some((word) => note.includes(word));
  if (sensitive) extras.push(SAFETY[script]);

  const reply = [body, ...extras].filter(Boolean).join("\n\n");
  return {
    reply,
    engine: ENGINE_NAME,
    degraded: true,
    generatedByModel: false,
    mode,
    script,
    humor,
    persona,
    intent,
    language,
    requiresHumanReview: sensitive || ["refund", "complaint", "human"].includes(intent),
  };
}
