// Badge DAHKA Score — badge de confiance partageable, généré 100 % dans le
// navigateur du marchand après son rapport Commerce Guardian.
//
// Honnêteté par construction : le badge affiche le score et la date du test
// réel, la mention « auto-déclaré » et « pas une certification ». Aucune
// donnée catalogue n'est envoyée : le SVG est autonome (aucune ressource
// externe, aucun traqueur) et le code d'intégration ne contient que le score,
// la date et un lien vers l'exemple de rapport public.
// Chaque boutique qui affiche le badge fait connaître DAHKA : c'est le canal
// d'acquisition, sans collecte de données personnelles.

import { EXAMPLE_REPORT_HREF } from "./example.js";

export const BADGE_PATH = "/badge-dahka-score";

export const BADGE_COPY = Object.freeze({
  fr: {
    metaTitle: "Badge DAHKA Score — affichez la santé de votre catalogue | DAHKA",
    metaDescription:
      "Après le diagnostic gratuit Commerce Guardian, générez un badge partageable avec votre score de santé catalogue et la date du test. Généré dans votre navigateur, aucune donnée envoyée. Auto-déclaré, pas une certification.",
    eyebrow: "Badge DAHKA Score · Gratuit",
    title: "Affichez la santé de votre catalogue, en toute honnêteté",
    lead: "Testez votre catalogue avec Commerce Guardian, puis générez votre badge : votre score, la date du test et un lien vers l'exemple de rapport public. Collez le code sur votre boutique ou vos réseaux. Le badge est créé dans votre navigateur : aucune donnée catalogue n'est envoyée.",
    howTitle: "Comment ça marche",
    howStep1: "Importez l'export CSV de votre catalogue dans Commerce Guardian (analyse 100 % locale).",
    howStep2: "Votre rapport affiche votre badge, prêt à copier, avec votre score réel et la date du jour.",
    howStep3: "Collez le code HTML sur votre boutique : le badge renvoie vers l'exemple de rapport public pour que vos visiteurs comprennent le score.",
    honestTitle: "Ce que le badge dit, et ce qu'il ne dit pas",
    honestBody:
      "Le badge est auto-déclaré par le test que le marchand a lui-même lancé : ce n'est pas une certification, pas un label officiel et DAHKA ne vérifie pas la boutique qui l'affiche. La date est écrite dessus : un vieux badge se voit. Re-testez après chaque gros import et remplacez le code.",
    exampleTitle: "Exemple de badge",
    exampleNote:
      "Badge généré depuis le rapport d'exemple public (catalogue fictif de 3 produits). Votre badge affichera votre propre score, calculé sur votre catalogue, dans votre navigateur.",
    ctaTest: "Tester mon catalogue gratuitement",
    ctaPilot: "Demander le pilote accompagné — 149 €",
    generateTitle: "Votre badge DAHKA Score",
    generateLead:
      "Partagez votre score sur votre boutique ou vos réseaux. Le badge est généré ici, dans votre navigateur : aucune donnée catalogue n'est envoyée.",
    copyCode: "Copier le code d'intégration",
    copied: "Code copié",
    downloadSvg: "Télécharger le badge (SVG)",
    sampleNote:
      "Vous regardez le catalogue d'exemple : importez votre propre catalogue pour générer votre badge avec votre score réel.",
    badgeHeading: "Score de santé catalogue",
    testedOn: "Testé le",
    selfDeclared: "Auto-déclaré par le test DAHKA",
    notCertification: "Pas une certification",
    altPrefix: "Badge DAHKA Score",
    backHome: "Accueil",
    backServices: "Prestations",
    footerNote: "Badge généré localement, aucun envoi de données.",
  },
  en: {
    metaTitle: "DAHKA Score badge — show your catalogue health | DAHKA",
    metaDescription:
      "After the free Commerce Guardian diagnostic, generate a shareable badge with your catalogue health score and the test date. Generated in your browser, no data uploaded. Self-declared, not a certification.",
    eyebrow: "DAHKA Score badge · Free",
    title: "Show your catalogue health, honestly",
    lead: "Test your catalogue with Commerce Guardian, then generate your badge: your score, the test date and a link to the public example report. Paste the code on your store or socials. The badge is created in your browser: no catalogue data is uploaded.",
    howTitle: "How it works",
    howStep1: "Import your catalogue CSV export into Commerce Guardian (100% local analysis).",
    howStep2: "Your report shows your badge, ready to copy, with your real score and today's date.",
    howStep3: "Paste the HTML code on your store: the badge links to the public example report so visitors understand the score.",
    honestTitle: "What the badge says, and what it does not",
    honestBody:
      "The badge is self-declared from a test the merchant ran themselves: it is not a certification, not an official label, and DAHKA does not verify the store displaying it. The date is printed on it: an old badge shows. Re-test after every large import and replace the code.",
    exampleTitle: "Example badge",
    exampleNote:
      "Badge generated from the public example report (fictional 3-product catalogue). Your badge will show your own score, computed on your catalogue, in your browser.",
    ctaTest: "Test my catalogue for free",
    ctaPilot: "Request the guided pilot — €149",
    generateTitle: "Your DAHKA Score badge",
    generateLead:
      "Share your score on your store or socials. The badge is generated here, in your browser: no catalogue data is uploaded.",
    copyCode: "Copy the embed code",
    copied: "Code copied",
    downloadSvg: "Download the badge (SVG)",
    sampleNote:
      "You are viewing the sample catalogue: import your own catalogue to generate your badge with your real score.",
    badgeHeading: "Catalogue health score",
    testedOn: "Tested on",
    selfDeclared: "Self-declared by the DAHKA test",
    notCertification: "Not a certification",
    altPrefix: "DAHKA Score badge",
    backHome: "Home",
    backServices: "Services",
    footerNote: "Badge generated locally, nothing uploaded.",
  },
  ar: {
    metaTitle: "شارة DAHKA Score — اعرض صحة كتالوجك | DAHKA",
    metaDescription:
      "بعد تشخيص Commerce Guardian المجاني، أنشئ شارة قابلة للمشاركة فيها درجة صحة كتالوجك وتاريخ الاختبار. تُنشأ في متصفحك، دون إرسال أي بيانات. تصريح ذاتي، ليست شهادة.",
    eyebrow: "شارة DAHKA Score · مجانية",
    title: "اعرض صحة كتالوجك، بصدق",
    lead: "اختبر كتالوجك مع Commerce Guardian، ثم أنشئ شارتك: درجتك وتاريخ الاختبار ورابط إلى مثال التقرير العام. الصق الكود في متجرك أو شبكاتك. تُنشأ الشارة في متصفحك: لا تُرسل أي بيانات كتالوج.",
    howTitle: "كيف يعمل",
    howStep1: "استورد ملف CSV لكتالوجك في Commerce Guardian (تحليل محلي 100%).",
    howStep2: "يعرض تقريرك شارتك جاهزة للنسخ، بدرجتك الحقيقية وتاريخ اليوم.",
    howStep3: "الصق كود HTML في متجرك: تربط الشارة بمثال التقرير العام ليفهم زوّارك الدرجة.",
    honestTitle: "ما تقوله الشارة، وما لا تقوله",
    honestBody:
      "الشارة تصريح ذاتي من اختبار أجراه التاجر بنفسه: ليست شهادة ولا علامة رسمية، وDAHKA لا تتحقق من المتجر الذي يعرضها. التاريخ مكتوب عليها: الشارة القديمة تظهر. أعد الاختبار بعد كل استيراد كبير واستبدل الكود.",
    exampleTitle: "مثال شارة",
    exampleNote:
      "شارة منشأة من مثال التقرير العام (كتالوج افتراضي من 3 منتجات). شارتك ستعرض درجتك الخاصة، محسوبة على كتالوجك، في متصفحك.",
    ctaTest: "اختبر كتالوجي مجانًا",
    ctaPilot: "اطلب العرض التجريبي المرافق — 149 €",
    generateTitle: "شارة DAHKA Score الخاصة بك",
    generateLead:
      "شارك درجتك في متجرك أو شبكاتك. تُنشأ الشارة هنا، في متصفحك: لا تُرسل أي بيانات كتالوج.",
    copyCode: "نسخ كود التضمين",
    copied: "تم نسخ الكود",
    downloadSvg: "تنزيل الشارة (SVG)",
    sampleNote:
      "أنت تشاهد الكتالوج التجريبي: استورد كتالوجك الخاص لإنشاء شارتك بدرجتك الحقيقية.",
    badgeHeading: "درجة صحة الكتالوج",
    testedOn: "اختُبر في",
    selfDeclared: "تصريح ذاتي باختبار DAHKA",
    notCertification: "ليست شهادة",
    altPrefix: "شارة DAHKA Score",
    backHome: "الرئيسية",
    backServices: "الخدمات",
    footerNote: "شارة منشأة محليًا، دون إرسال بيانات.",
  },
});

export function getBadgeCopy(locale) {
  return BADGE_COPY[locale === "en" ? "en" : locale === "ar" || locale === "dz" ? "ar" : "fr"];
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function scoreColor(score) {
  if (score >= 85) return "#22c55e";
  if (score >= 70) return "#84cc16";
  if (score >= 50) return "#f59e0b";
  return "#ef4444";
}

function normalizeDate(input) {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

export function formatBadgeDate(isoDate, locale = "fr") {
  const [year, month, day] = String(isoDate).split("-");
  if (!year || !month || !day) return String(isoDate);
  return locale === "en" ? `${year}-${month}-${day}` : `${day}/${month}/${year}`;
}

function normalizeOrigin(origin) {
  if (typeof origin !== "string") return null;
  try {
    const url = new URL(origin);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
    return url.origin;
  } catch {
    return null;
  }
}

// Construit le badge depuis le rapport réel de l'utilisateur. Fonction pure :
// aucun appel réseau, aucune donnée catalogue en entrée, seulement le score,
// le libellé et la date du test.
export function buildBadge({ score, label = "", date = new Date(), locale = "fr", origin } = {}) {
  const copy = getBadgeCopy(locale);
  const numericScore = Number(score);
  if (!Number.isFinite(numericScore) || numericScore < 0 || numericScore > 100) {
    return { ok: false, code: "BADGE_INVALID_SCORE" };
  }
  const roundedScore = Math.round(numericScore);
  const isoDate = normalizeDate(date);
  if (!isoDate) return { ok: false, code: "BADGE_INVALID_DATE" };
  const safeOrigin = normalizeOrigin(origin);
  if (!safeOrigin) return { ok: false, code: "BADGE_INVALID_ORIGIN" };

  const verifyUrl = `${safeOrigin}${EXAMPLE_REPORT_HREF}`;
  const displayDate = formatBadgeDate(isoDate, locale);
  const safeLabel = String(label || "").slice(0, 40);
  const color = scoreColor(roundedScore);
  const altText = `${copy.altPrefix} : ${roundedScore}/100${safeLabel ? ` — ${safeLabel}` : ""}, ${copy.testedOn} ${displayDate}. ${copy.selfDeclared}. ${copy.notCertification}.`;

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="96" viewBox="0 0 320 96" role="img" aria-label="${escapeXml(altText)}">`,
    `<rect width="320" height="96" rx="14" fill="#0b1220"/>`,
    `<circle cx="48" cy="48" r="34" fill="none" stroke="${color}" stroke-width="6"/>`,
    `<text x="48" y="47" text-anchor="middle" font-family="system-ui, sans-serif" font-size="24" font-weight="700" fill="#ffffff">${roundedScore}</text>`,
    `<text x="48" y="64" text-anchor="middle" font-family="system-ui, sans-serif" font-size="10" fill="#94a3b8">/100</text>`,
    `<text x="96" y="30" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#ffffff">DAHKA SCORE</text>`,
    `<text x="96" y="48" font-family="system-ui, sans-serif" font-size="12" fill="#cbd5e1">${escapeXml(copy.badgeHeading)}${safeLabel ? ` — ${escapeXml(safeLabel)}` : ""}</text>`,
    `<text x="96" y="66" font-family="system-ui, sans-serif" font-size="11" fill="#94a3b8">${escapeXml(copy.testedOn)} ${escapeXml(displayDate)}</text>`,
    `<text x="96" y="82" font-family="system-ui, sans-serif" font-size="9" fill="#64748b">${escapeXml(copy.selfDeclared)} · ${escapeXml(copy.notCertification)}</text>`,
    `</svg>`,
  ].join("");

  const html = `<a href="${escapeXml(verifyUrl)}" target="_blank" rel="noopener" title="${escapeXml(altText)}">${svg}</a>`;

  return {
    ok: true,
    score: roundedScore,
    label: safeLabel,
    isoDate,
    displayDate,
    verifyUrl,
    altText,
    svg,
    // Aperçu sûr sans injection HTML : image SVG encodée, rien n'est exécuté.
    imgSrc: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`,
    html,
  };
}
