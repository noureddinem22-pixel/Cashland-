import Link from "next/link";
import { cookies } from "next/headers";
import { getBillingConfig } from "../../lib/billing/config.js";
import { formatMoney } from "../../lib/billing/format.js";
import { LOCALE_COOKIE, normalizeLocale } from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getLeadsConfig } from "../../lib/leads.js";
import { getLegalConfig } from "../../lib/legal/config.js";
import {
  SERVICE_CURRENCY,
  SERVICE_OFFERS,
} from "../../lib/services/offers.js";
import LocaleSwitcher from "../locale-switcher.js";
import ManualOrderCta from "../manual-order-cta.js";
import MarketingTracker from "../marketing-tracker.js";
import ServiceLeadForm from "./lead-form.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  return {
    title: messages.services.metaTitle,
    description: messages.services.metaDescription,
    alternates: { canonical: "/services" },
    robots: { index: true, follow: true },
    openGraph: {
      title: messages.services.metaTitle,
      description: messages.services.metaDescription,
      url: "/services",
      siteName: "DAHKA IA",
      type: "website",
    },
  };
}

export default async function ServicesPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const leads = getLeadsConfig();
  const legal = getLegalConfig();
  const billing = getBillingConfig();
  const moneyLocale = locale === "en" ? "en-GB" : "fr-FR";
  const offers = SERVICE_OFFERS.map((offer) => {
    const copy = messages.services.offers[offer.id];
    return {
      id: offer.id,
      name: copy.name,
      detail: copy.detail,
      price: formatMoney(offer.amount, SERVICE_CURRENCY, moneyLocale),
      cadence:
        offer.cadence === "monthly"
          ? messages.services.perMonth
          : messages.services.oneOff,
    };
  });
  const canRequest = leads.configured && legal.configured;

  return (
    <main className="shell marketing" lang={locale}>
      <header className="top">
        <Link className="brand" href="/">
          {messages.brand}
        </Link>
        <div className="top-actions">
          <LocaleSwitcher />
          <Link className="plan-cta secondary" href="/pricing">
            {messages.marketing.nav.pricing}
          </Link>
        </div>
      </header>

      <MarketingTracker page="services" locale={locale} />

      <article className="marketing-body">
        <p className="eyebrow">{messages.services.eyebrow}</p>
        <h1>{messages.services.title}</h1>
        <p className="marketing-lead">{messages.services.intro}</p>
        <p className="notice">{messages.services.notice}</p>

        <section className="plans" aria-label={messages.services.eyebrow}>
          {offers.map((offer) => (
            <article className="plan" key={offer.id}>
              <h2>{offer.name}</h2>
              <p className="price">
                <span>{messages.services.fromLabel} </span>
                {offer.price}
                <span> {offer.cadence}</span>
              </p>
              <p className="muted">{offer.detail}</p>
              <a className="plan-cta secondary" href="#devis">
                {messages.services.cta}
              </a>
            </article>
          ))}
        </section>

        <section id="devis" aria-labelledby="services-quote">
          <h2 id="services-quote">{messages.services.lead.title}</h2>
          <p className="muted">{messages.services.note}</p>
          {canRequest ? (
            <ServiceLeadForm offers={offers} messages={messages.services.lead} />
          ) : billing.salesEmail ? (
            <ManualOrderCta
              mailto={`mailto:${billing.salesEmail}?subject=${encodeURIComponent(
                messages.services.cta,
              )}&body=${encodeURIComponent(messages.services.contactBody)}`}
              email={billing.salesEmail}
              subject={messages.services.cta}
              body={messages.services.contactBody}
              label={messages.services.contactCta}
              gmailLabel={messages.services.openInGmail}
              whatsapp={billing.whatsapp}
              whatsappLabel={messages.services.openInWhatsApp}
              copyLabel={messages.services.copyOrder}
              copiedLabel={messages.services.copiedOrder}
              help={messages.services.contactHelp.replace(
                "{email}",
                billing.salesEmail,
              )}
              source="services"
            />
          ) : (
            <p className="notice">{messages.services.pending}</p>
          )}
        </section>

        <div className="marketing-cta-row">
          <Link className="plan-cta secondary" href="/">
            {messages.services.back}
          </Link>
          <Link className="plan-cta secondary" href="/pricing">
            {messages.marketing.nav.pricing}
          </Link>
        </div>
      </article>

      <footer className="foot">
        <Link className="foot-link" href="/pricing">
          {messages.footer.pricing}
        </Link>
        {" · "}
        <Link className="foot-link" href="/">
          {messages.marketing.nav.home}
        </Link>
        {" · "}
        <Link className="foot-link" href="/transparence-affiliation">
          {messages.footer.affiliate}
        </Link>
      </footer>
    </main>
  );
}
