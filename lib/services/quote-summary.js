import { normalizeLocale } from "../i18n/locales.js";
import { SERVICE_OFFER_IDS } from "./offers.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const SERVICE_QUOTE_CURRENCIES = Object.freeze(["eur", "usd", "dzd"]);

export const SERVICE_QUOTE_TIMELINES = Object.freeze([
  "flexible",
  "urgent",
  "2-4w",
  "1-3m",
]);

export function normalizeQuoteCurrency(value) {
  const code = String(value || "")
    .trim()
    .toLowerCase();
  return SERVICE_QUOTE_CURRENCIES.includes(code) ? code : "eur";
}

export function normalizeQuoteTimeline(value) {
  const code = String(value || "")
    .trim()
    .toLowerCase();
  return SERVICE_QUOTE_TIMELINES.includes(code) ? code : "flexible";
}

export function validateServiceQuoteInput(input) {
  const source = input && typeof input === "object" ? input : {};
  const name = typeof source.name === "string" ? source.name.trim() : "";
  const email = typeof source.email === "string" ? source.email.trim().toLowerCase() : "";
  const company = typeof source.company === "string" ? source.company.trim().slice(0, 120) : "";
  const offer = typeof source.offer === "string" ? source.offer.trim().toLowerCase() : "";
  const currency = typeof source.currency === "string" ? source.currency.trim().toLowerCase() : "";
  const timeline = typeof source.timeline === "string" ? source.timeline.trim().toLowerCase() : "flexible";
  const message = typeof source.message === "string" ? source.message.trim() : "";
  const consent = source.consent === true;

  const errors = [];
  if (name.length < 2 || name.length > 80) errors.push("name");
  if (!EMAIL_RE.test(email) || email.length > 160) errors.push("email");
  if (!SERVICE_OFFER_IDS.includes(offer)) errors.push("offer");
  if (!SERVICE_QUOTE_CURRENCIES.includes(currency)) errors.push("currency");
  if (timeline && !SERVICE_QUOTE_TIMELINES.includes(timeline)) errors.push("timeline");
  if (message.length < 10 || message.length > 2000) errors.push("message");
  if (!consent) errors.push("consent");

  return {
    ok: errors.length === 0,
    errors,
    values: {
      name: name.slice(0, 80),
      email: email.slice(0, 160),
      company,
      offer,
      currency: SERVICE_QUOTE_CURRENCIES.includes(currency) ? currency : "eur",
      timeline: SERVICE_QUOTE_TIMELINES.includes(timeline) ? timeline : "flexible",
      message: message.slice(0, 2000),
      consent,
    },
  };
}

const LABELS = Object.freeze({
  fr: {
    subjectPrefix: "Demande de devis / audit DAHKA",
    header: "Demande de devis / audit — DAHKA",
    offer: "Prestation",
    reference: "Tarif indicatif",
    currency: "Devise souhaitée",
    name: "Nom",
    email: "E-mail",
    company: "Entreprise / Projet",
    timeline: "Délai souhaité",
    message: "Détails du besoin",
    dzdNote:
      "Note : le montant en DZD est affiché à titre indicatif ; aucun encaissement local DZD n'est présumé sans prestataire configuré.",
    footer: "Devis gratuit et sans engagement avant validation écrite.",
  },
  en: {
    subjectPrefix: "DAHKA quote / audit request",
    header: "Quote / audit request — DAHKA",
    offer: "Service",
    reference: "Indicative price",
    currency: "Preferred currency",
    name: "Name",
    email: "Email",
    company: "Company / Project",
    timeline: "Target timeline",
    message: "Project details",
    dzdNote:
      "Note: DZD amounts are indicative only; no local DZD collection is assumed without a configured provider.",
    footer: "Free quote with no commitment before written approval.",
  },
  ar: {
    subjectPrefix: "طلب عرض سعر / تدقيق DAHKA",
    header: "طلب عرض سعر / تدقيق — DAHKA",
    offer: "الخدمة",
    reference: "السعر الإرشادي",
    currency: "العملة المطلوبة",
    name: "الاسم",
    email: "البريد الإلكتروني",
    company: "الشركة / المشروع",
    timeline: "المهلة المطلوبة",
    message: "تفاصيل المشروع",
    dzdNote:
      "ملاحظة: المبلغ بالدينار الجزائري إرشادي فقط؛ لا يُفترض تحصيل محلي بالدينار دون مزوّد دفع مهيّأ.",
    footer: "عرض السعر مجاني ولا يوجد أي التزام قبل الموافقة الكتابية.",
  },
  dz: {
    subjectPrefix: "طلب عرض سعر / تدقيق DAHKA",
    header: "طلب عرض سعر / تدقيق — DAHKA",
    offer: "الخدمة",
    reference: "السعر المرجعي",
    currency: "العملة المطلوبة",
    name: "الاسم",
    email: "الإيميل",
    company: "الشركة ولا المشروع",
    timeline: "الوقت المطلوب",
    message: "تفاصيل الخدمة",
    dzdNote:
      "ملاحظة: السعر بالدينار الجزائري (دينار جزائري) مرجعي برك؛ ما كاين حتى تحصيل محلي بالدينار بلا مزوّد دفع مهيّأ.",
    footer: "عرض السعر مجاني وما كاين حتى التزام قبل الموافقة المكتوبة.",
  },
});

export function buildServiceQuoteSummary({
  offerName,
  offerPrice,
  cadence,
  currency = "eur",
  name = "",
  email = "",
  company = "",
  timelineLabel = "",
  message = "",
  locale = "fr",
}) {
  const loc = normalizeLocale(locale);
  const copy = LABELS[loc] || LABELS.fr;
  const code = normalizeQuoteCurrency(currency).toUpperCase();
  const lines = [
    copy.header,
    "",
    `${copy.offer} : ${offerName || "-"}`,
    ...(offerPrice
      ? [`${copy.reference} : ${offerPrice}${cadence ? ` ${cadence}` : ""}`]
      : []),
    `${copy.currency} : ${code}`,
    `${copy.name} : ${name || "-"}`,
    `${copy.email} : ${email || "-"}`,
    ...(company ? [`${copy.company} : ${company}`] : []),
    ...(timelineLabel ? [`${copy.timeline} : ${timelineLabel}`] : []),
    "",
    `${copy.message} :`,
    message || "-",
    "",
    ...(code === "DZD" ? [copy.dzdNote, ""] : []),
    copy.footer,
  ];

  return {
    subject: `${copy.subjectPrefix} — ${offerName || "Prestation"} (${code})`,
    body: lines.join("\n"),
  };
}
