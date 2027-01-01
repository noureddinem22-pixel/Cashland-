// Every indexable page must link the money page in the language it is read in.
// 149 pages out of 162 used to link nothing to /pricing, so the only page that
// can take money received almost no internal authority.
import { getMessages } from "./messages.js";
import { CONTENT_LOCALES, localizedPath } from "./translated-routes.js";

export const MONEY_PAGE_PATH = "/pricing";

// fr/en/ar/dz come from the UI catalogue (tests/internal-links.test.js keeps
// them aligned with messages.footer.pricing). `es` and `pt` are content locales
// with no UI catalogue, so their labels live here.
const CONTENT_LABELS = Object.freeze({ es: "Precios", pt: "Preços" });

export function moneyPageLocale(value) {
  const locale = typeof value === "string" ? value.slice(0, 2).toLowerCase() : "";
  if (CONTENT_LOCALES.includes(locale)) return locale;
  if (locale === "dz") return "dz";
  return "fr";
}

export function moneyPageLabel(locale) {
  const resolved = moneyPageLocale(locale);
  return CONTENT_LABELS[resolved] || getMessages(resolved).footer.pricing;
}

export function moneyPageLink(locale) {
  const resolved = moneyPageLocale(locale);
  return {
    href: localizedPath(MONEY_PAGE_PATH, resolved),
    label: moneyPageLabel(resolved),
  };
}
