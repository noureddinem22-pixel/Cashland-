import { normalizeCountry, normalizeCurrency } from "./billing/pricing.js";
import { CHAT_MODES } from "./chat-modes.js";
import { normalizeLocale } from "./i18n/locales.js";
import { getLeadsDatabaseConfig } from "./leads-store.js";
import { resolveServiceOfferId, SERVICE_OFFER_IDS } from "./services/offers.js";
import { SERVICE_QUOTE_TIMELINES } from "./services/quote-summary.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_CHARS = /^[0-9+().\s-]+$/;
const TEAM_SIZES = Object.freeze(["1-5", "6-20", "21-50", "51-200", "200+"]);
const PLANS = Object.freeze(["pro", "business", "enterprise"]);
const SERVICE_PLAN = "service";
const INTERVALS = Object.freeze(["monthly", "yearly"]);
const MAX = Object.freeze({
  name: 80,
  email: 160,
  company: 120,
  phone: 32,
  offer: 20,
  timeline: 20,
  mode: 24,
  locale: 12,
  message: 2000,
});

export function getLeadsConfig(env = process.env) {
  const raw = (env.LEADS_WEBHOOK_URL || "").trim();
  let url = "";
  try {
    const parsed = new URL(raw);
    const isHttps = parsed.protocol === "https:";
    const isLoopbackHttp =
      parsed.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    if (isHttps || isLoopbackHttp) {
      url = parsed.toString();
    }
  } catch {
    url = "";
  }
  const token = (env.LEADS_WEBHOOK_TOKEN || "").trim();
  const webhookConfigured = Boolean(url);
  const databaseConfigured = getLeadsDatabaseConfig(env).configured;
  return {
    url,
    token,
    webhookConfigured,
    databaseConfigured,
    configured: Boolean(webhookConfigured || databaseConfigured),
  };
}

function text(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function normalizeLead(input) {
  const source = input && typeof input === "object" ? input : {};
  if (text(source.website, 200)) {
    return { ok: true, spam: true, lead: null, errors: [] };
  }

  const rawLocale = text(source.locale, MAX.locale);
  const lead = {
    plan: text(source.plan, 20).toLowerCase(),
    interval: text(source.interval, 20).toLowerCase(),
    offer: (() => {
      const rawOffer = text(source.offer, MAX.offer).toLowerCase();
      return resolveServiceOfferId(rawOffer) || rawOffer;
    })(),
    currency: normalizeCurrency(source.currency) || "",
    country: normalizeCountry(source.country) || "",
    locale: rawLocale ? normalizeLocale(rawLocale) : "fr",
    mode: text(source.mode, MAX.mode).toLowerCase(),
    name: text(source.name, MAX.name),
    email: text(source.email, MAX.email).toLowerCase(),
    phone: text(source.phone, MAX.phone),
    company: text(source.company, MAX.company),
    teamSize: text(source.teamSize, 20),
    timeline: text(source.timeline, MAX.timeline).toLowerCase(),
    message: text(source.message, MAX.message),
    consent: source.consent === true,
  };

  const errors = [];
  if (lead.plan === SERVICE_PLAN) {
    if (!SERVICE_OFFER_IDS.includes(lead.offer)) errors.push("offer");
  } else if (!PLANS.includes(lead.plan)) {
    errors.push("plan");
  } else if (lead.offer) {
    errors.push("offer");
  }
  if (lead.interval && !INTERVALS.includes(lead.interval)) errors.push("interval");
  if (lead.name.length < 2) errors.push("name");
  if (!EMAIL.test(lead.email)) errors.push("email");
  if (lead.phone) {
    const digits = lead.phone.replace(/\D/g, "");
    if (!PHONE_CHARS.test(lead.phone) || digits.length < 6 || digits.length > 20) {
      errors.push("phone");
    }
  }
  if (lead.mode && !CHAT_MODES.includes(lead.mode)) errors.push("mode");
  if (lead.teamSize && !TEAM_SIZES.includes(lead.teamSize)) errors.push("teamSize");
  if (lead.timeline && !SERVICE_QUOTE_TIMELINES.includes(lead.timeline)) {
    errors.push("timeline");
  }
  if (!lead.consent) errors.push("consent");

  return { ok: errors.length === 0, spam: false, lead, errors };
}

export const LEAD_TEAM_SIZES = TEAM_SIZES;
export const LEAD_TIMELINES = SERVICE_QUOTE_TIMELINES;
