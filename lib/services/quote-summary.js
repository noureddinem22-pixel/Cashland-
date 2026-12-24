import { CHAT_MODES } from "../chat-modes.js";
import { normalizeLocale } from "../i18n/locales.js";
import { resolveServiceOfferId, SERVICE_OFFER_IDS } from "./offers.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+().\s-]+$/;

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
  const email =
    typeof source.email === "string" ? source.email.trim().toLowerCase() : "";
  const phone = typeof source.phone === "string" ? source.phone.trim() : "";
  const company =
    typeof source.company === "string" ? source.company.trim().slice(0, 120) : "";
  const rawOffer =
    typeof source.offer === "string" ? source.offer.trim().toLowerCase() : "";
  const offer = resolveServiceOfferId(rawOffer) || rawOffer;
  const currency =
    typeof source.currency === "string"
      ? source.currency.trim().toLowerCase()
      : "";
  const timeline =
    typeof source.timeline === "string"
      ? source.timeline.trim().toLowerCase()
      : "flexible";
  const mode =
    typeof source.mode === "string" ? source.mode.trim().toLowerCase() : "";
  const message =
    typeof source.message === "string" ? source.message.trim() : "";
  const consent = source.consent === true;

  const errors = [];
  if (name.length < 2 || name.length > 80) errors.push("name");
  if (!EMAIL_RE.test(email) || email.length > 160) errors.push("email");
  if (phone) {
    const digits = phone.replace(/\D/g, "");
    if (
      phone.length > 32 ||
      !PHONE_RE.test(phone) ||
      digits.length < 6 ||
      digits.length > 20
    ) {
      errors.push("phone");
    }
  }
  if (!SERVICE_OFFER_IDS.includes(offer)) errors.push("offer");
  if (!SERVICE_QUOTE_CURRENCIES.includes(currency)) errors.push("currency");
  if (timeline && !SERVICE_QUOTE_TIMELINES.includes(timeline)) {
    errors.push("timeline");
  }
  if (mode && !CHAT_MODES.includes(mode)) errors.push("mode");
  if (message.length < 10 || message.length > 2000) errors.push("message");
  if (!consent) errors.push("consent");

  return {
    ok: errors.length === 0,
    errors,
    values: {
      name: name.slice(0, 80),
      email: email.slice(0, 160),
      phone: phone.slice(0, 32),
      company,
      offer,
      currency: SERVICE_QUOTE_CURRENCIES.includes(currency) ? currency : "eur",
      timeline: SERVICE_QUOTE_TIMELINES.includes(timeline)
        ? timeline
        : "flexible",
      mode: CHAT_MODES.includes(mode) ? mode : "",
      message: message.slice(0, 2000),
      consent,
    },
  };
}

const LABELS = Object.freeze({
  fr: {
    subjectPrefix: "Demande de devis / audit DAHKA",
    header: "Demande de devis / audit — DAHKA",
    leadReference: "Référence",
    offer: "Prestation",
    reference: "Tarif indicatif",
    currency: "Devise souhaitée",
    name: "Nom",
    email: "E-mail",
    phone: "Téléphone / WhatsApp",
    company: "Entreprise / Projet",
    mode: "Mode BOALEM AI",
    timeline: "Délai souhaité",
    message: "Détails du besoin",
    dzdNote:
      "Note : le montant en DZD est affiché à titre indicatif ; aucun encaissement local DZD n'est présumé sans prestataire configuré.",
    footer: "Devis gratuit et sans engagement avant validation écrite.",
  },
  en: {
    subjectPrefix: "DAHKA quote / audit request",
    header: "Quote / audit request — DAHKA",
    leadReference: "Reference",
    offer: "Service",
    reference: "Indicative price",
    currency: "Preferred currency",
    name: "Name",
    email: "Email",
    phone: "Phone / WhatsApp",
    company: "Company / Project",
    mode: "BOALEM AI mode",
    timeline: "Target timeline",
    message: "Project details",
    dzdNote:
      "Note: DZD amounts are indicative only; no local DZD collection is assumed without a configured provider.",
    footer: "Free quote with no commitment before written approval.",
  },
  ar: {
    subjectPrefix: "طلب عرض سعر / تدقيق DAHKA",
    header: "طلب عرض سعر / تدقيق — DAHKA",
    leadReference: "المرجع",
    offer: "الخدمة",
    reference: "السعر الإرشادي",
    currency: "العملة المطلوبة",
    name: "الاسم",
    email: "البريد الإلكتروني",
    phone: "الهاتف / واتساب",
    company: "الشركة / المشروع",
    mode: "وضع BOALEM AI",
    timeline: "المهلة المطلوبة",
    message: "تفاصيل المشروع",
    dzdNote:
      "ملاحظة: المبلغ بالدينار الجزائري إرشادي فقط؛ لا يُفترض تحصيل محلي بالدينار دون مزوّد دفع مهيّأ.",
    footer: "عرض السعر مجاني ولا يوجد أي التزام قبل الموافقة الكتابية.",
  },
  dz: {
    subjectPrefix: "طلب عرض سعر / تدقيق DAHKA",
    header: "طلب عرض سعر / تدقيق — DAHKA",
    leadReference: "المرجع",
    offer: "الخدمة",
    reference: "السعر المرجعي",
    currency: "العملة المطلوبة",
    name: "الاسم",
    email: "الإيميل",
    phone: "التليفون / واتساب",
    company: "الشركة ولا المشروع",
    mode: "وضع BOALEM AI",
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
  phone = "",
  company = "",
  timelineLabel = "",
  modeLabel = "",
  leadReference = "",
  message = "",
  locale = "fr",
}) {
  const loc = normalizeLocale(locale);
  const copy = LABELS[loc] || LABELS.fr;
  const code = normalizeQuoteCurrency(currency).toUpperCase();
  const lines = [
    copy.header,
    "",
    ...(leadReference ? [`${copy.leadReference} : ${leadReference}`] : []),
    `${copy.offer} : ${offerName || "-"}`,
    ...(offerPrice
      ? [`${copy.reference} : ${offerPrice}${cadence ? ` ${cadence}` : ""}`]
      : []),
    `${copy.currency} : ${code}`,
    `${copy.name} : ${name || "-"}`,
    `${copy.email} : ${email || "-"}`,
    ...(phone ? [`${copy.phone} : ${phone}`] : []),
    ...(company ? [`${copy.company} : ${company}`] : []),
    ...(modeLabel ? [`${copy.mode} : ${modeLabel}`] : []),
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
