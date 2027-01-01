import Link from "next/link";
import { formatMoney } from "../lib/billing/format.js";
import { getBillingConfig } from "../lib/billing/config.js";
import { normalizeCurrency } from "../lib/billing/pricing.js";
import { getLeadsConfig } from "../lib/leads.js";
import { getLegalConfig } from "../lib/legal/config.js";
import { SERVICE_OFFERS, SERVICE_OFFER_IDS, resolveServiceOfferId } from "../lib/services/offers.js";
import { serializeJsonLd } from "../lib/marketing/structured-data.js";
import {
  SERVICES_PATH_BY_LOCALE,
  buildLocalizedServicesJsonLd,
} from "../lib/services/localized-page.js";
import { moneyPageLink } from "../lib/i18n/money-page.js";
import PricingFooterLink from "./pricing-footer-link.js";
import MarketingTracker from "./marketing-tracker.js";
import ServiceLeadForm from "./services/lead-form.js";

const MONEY_LOCALES = Object.freeze({
  es: "es-ES",
  pt: "pt-PT",
});

const LABELS = Object.freeze({
  es: Object.freeze({ currency: "Moneda", back: "Volver al asistente", offers: "Servicios" }),
  pt: Object.freeze({ currency: "Moeda", back: "Voltar ao assistente", offers: "Serviços" }),
});

export default function LocalizedServicesPage({ locale, copy, searchParams }) {
  const labels = LABELS[locale];
  const path = SERVICES_PATH_BY_LOCALE[locale];
  const moneyLocale = MONEY_LOCALES[locale] || "fr-FR";
  const requestedCurrency = normalizeCurrency(searchParams?.currency);
  const currency = ["eur", "usd", "dzd"].includes(requestedCurrency)
    ? requestedCurrency
    : "eur";
  const requestedOffer = resolveServiceOfferId(searchParams?.offer);
  const defaultOffer = SERVICE_OFFER_IDS.includes(requestedOffer)
    ? requestedOffer
    : SERVICE_OFFER_IDS[0];
  const billing = getBillingConfig();
  const leads = getLeadsConfig();
  const legal = getLegalConfig();
  const canRequest = leads.configured && legal.configured;
  const offers = SERVICE_OFFERS.map((offer) => {
    const offerCopy = copy.offers[offer.id];
    return {
      id: offer.id,
      name: offerCopy.name,
      detail: offerCopy.detail,
      price: formatMoney(
        offer.referencePrices[currency.toUpperCase()],
        currency,
        moneyLocale,
      ),
      prices: {
        eur: formatMoney(offer.referencePrices.EUR, "eur", moneyLocale),
        usd: formatMoney(offer.referencePrices.USD, "usd", moneyLocale),
        dzd: formatMoney(offer.referencePrices.DZD, "dzd", moneyLocale),
      },
      cadence:
        offer.cadence === "monthly" ? copy.perMonth : copy.oneOff,
    };
  });

  return (
    <main className="shell marketing" id="contenu" lang={locale}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildLocalizedServicesJsonLd({ locale, copy }),
          ),
        }}
      />
      <MarketingTracker page="services" locale={locale} />

      <header className="top">
        <Link className="brand" href="/">
          DAHKA IA
        </Link>
        <div className="top-actions">
          <Link className="plan-cta secondary" href={moneyPageLink(locale).href}>
            {moneyPageLink(locale).label}
          </Link>
        </div>
      </header>

      <article className="marketing-body">
        <p className="eyebrow">{copy.eyebrow}</p>
        <h1>{copy.title}</h1>
        <p className="marketing-lead">{copy.intro}</p>
        <p className="notice">{copy.notice}</p>

        <nav className="currency-row" aria-label={labels.currency}>
          <span className="muted">{labels.currency}</span>{" "}
          {["eur", "usd", "dzd"].map((code) => (
            <Link
              key={code}
              className={code === currency ? "plan-cta" : "plan-cta secondary"}
              href={`${path}?currency=${code}#devis`}
            >
              {code.toUpperCase()}
            </Link>
          ))}
        </nav>

        <section className="plans" aria-label={labels.offers}>
          {offers.map((offer) => (
            <article className="plan" key={offer.id}>
              <h2>{offer.name}</h2>
              <p className="price">
                <span className="muted">{copy.fromLabel} </span>
                {offer.price}
                <span className="muted"> · {offer.cadence}</span>
              </p>
              <p className="muted">{offer.detail}</p>
              <Link
                className="plan-cta secondary"
                href={`${path}?offer=${offer.id}#devis`}
              >
                {copy.cta}
              </Link>
            </article>
          ))}
        </section>

        <section className="rp-services-banner" aria-labelledby="guardian-pilot">
          <p className="eyebrow">{copy.guardianPilot.eyebrow}</p>
          <h2 id="guardian-pilot">{copy.guardianPilot.title}</h2>
          <p className="muted">{copy.guardianPilot.detail}</p>
          <ul>
            {copy.guardianPilot.bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
          <div className="marketing-cta-row">
            <Link
              className="plan-cta"
              href={`${path}?offer=commerce-guardian#devis`}
            >
              {copy.guardianPilot.cta}
            </Link>
          </div>
        </section>

        <section id="devis" aria-labelledby="services-quote">
          <h2 id="services-quote">{copy.lead.title}</h2>
          <p className="muted">{copy.note}</p>
          <ServiceLeadForm
            offers={offers}
            messages={copy.lead}
            contact={{
              defaultSubject: copy.cta,
              defaultBody: copy.contactBody,
              contactCta: copy.contactCta,
              openInGmail: copy.openInGmail,
              openInWhatsApp: copy.openInWhatsApp,
              copyOrder: copy.copyOrder,
              copiedOrder: copy.copiedOrder,
              contactHelp: copy.contactHelp,
              pending: copy.pending,
            }}
            defaultOffer={defaultOffer}
            defaultCurrency={currency}
            defaultMode=""
            modeLabel=""
            locale={locale}
            webhookConfigured={canRequest}
            salesEmail={billing.salesEmail}
            whatsapp={billing.whatsapp}
          />
        </section>

        <div className="marketing-cta-row">
          <Link className="plan-cta secondary" href="/">
            {labels.back}
          </Link>
          <Link className="plan-cta secondary" href={moneyPageLink(locale).href}>
            {moneyPageLink(locale).label}
          </Link>
        </div>
      </article>

      <footer className="foot">
        <PricingFooterLink />
        {" · "}
        <Link className="foot-link" href="/">
          DAHKA IA
        </Link>
      </footer>
    </main>
  );
}
