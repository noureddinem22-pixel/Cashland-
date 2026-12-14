import Link from "next/link";
import { cookies, headers } from "next/headers";
import { getBillingConfig } from "../../lib/billing/config.js";
import { getPlan } from "../../lib/billing/plans.js";
import {
  detectCountry,
  detectLocale,
  listDisplayCurrencies,
  resolvePricingContext,
} from "../../lib/billing/pricing.js";
import {
  normalizePricingLocale,
  pricingDirection,
  pricingMessages,
} from "../../lib/billing/messages.js";
import { LOCALE_COOKIE } from "../../lib/i18n/locales.js";
import CheckoutButton from "./checkout-button.js";
import CurrencySelector from "./currency-selector.js";
import LicensePanel from "./license-panel.js";
import PricingLocaleSwitcher from "./pricing-locale-switcher.js";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
  const storedLocale = requestCookies.get(LOCALE_COOKIE)?.value;
  const locale =
    normalizePricingLocale(storedLocale) ||
    detectLocale(requestHeaders, detectCountry(requestHeaders));
  const messages = pricingMessages(locale);
  return {
    title: messages.pageTitle,
    robots: { index: false, follow: false },
  };
}

function formatTemplate(template, values) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

export default async function PricingPage() {
  const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
  const config = getBillingConfig();
  const storedLocale = requestCookies.get(LOCALE_COOKIE)?.value;
  const locale = normalizePricingLocale(storedLocale) || undefined;
  const monthly = resolvePricingContext({
    headers: requestHeaders,
    cookies: requestCookies,
    env: process.env,
    provider: config.provider,
    plan: "pro",
    interval: "monthly",
    locale,
  });
  const yearly = resolvePricingContext({
    headers: requestHeaders,
    cookies: requestCookies,
    env: process.env,
    provider: config.provider,
    plan: "pro",
    interval: "yearly",
    locale,
  });
  const messages = pricingMessages(monthly.locale);
  const dir = pricingDirection(monthly.locale);
  const chargeCurrencies = [...new Set([monthly.chargeCurrency, yearly.chargeCurrency])]
    .map((code) => code.toUpperCase())
    .join(" / ");
  const freeMessages = formatTemplate(messages.freeMessages, {
    count: config.freeDailyMessages,
  });
  const proPrice = config.enabled
    ? monthly.formatted || messages.noPrice
    : messages.noPrice;
  const yearlyPrice = config.enabled
    ? yearly.formatted || messages.noPrice
    : messages.noPrice;
  const taxes = formatTemplate(messages.taxes, {
    currency: chargeCurrencies,
  });
  const fallbackNote =
    monthly.fallback || yearly.fallback
      ? formatTemplate(messages.fallbackNote, { currency: chargeCurrencies })
      : "";
  const businessSeats = formatTemplate(messages.teamSeats, {
    count: getPlan("business").limits.seats,
  });
  const checkoutAvailable = monthly.checkoutAvailable && yearly.checkoutAvailable;
  const securePayment = formatTemplate(messages.securePayment, {
    provider: config.provider === "polar" ? "Polar" : "Stripe",
  });

  return (
    <main className="shell pricing" dir={dir} lang={monthly.locale}>
      <header className="top">
        <Link className="brand" href="/">
          DAHKA + AI
        </Link>
        <div className="top-actions">
          <PricingLocaleSwitcher locale={monthly.locale} label={messages.localeLabel} />
          <div className="currency-row">
            <span className="muted">{messages.currency}</span>
            <CurrencySelector
              currency={monthly.currency}
              currencies={listDisplayCurrencies()}
              label={messages.currency}
            />
          </div>
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">{messages.eyebrow}</p>
        <h1>{messages.title}</h1>
        <p className="muted">{messages.subtitle}</p>
      </section>

      <section className="plans">
        <article className="plan">
          <h2>{messages.free}</h2>
          <p className="price">0</p>
          <ul>
            <li>{freeMessages}</li>
            <li>{messages.languages}</li>
            <li>{messages.noCard}</li>
          </ul>
          <Link className="plan-cta secondary" href="/">
            {messages.freePlanCta}
          </Link>
        </article>

        <article className="plan featured">
          <h2>{messages.pro}</h2>
          {config.enabled ? (
            <>
              <p className="price">
                {proPrice}
                <span> {messages.perMonth}</span>
              </p>
              <p className="muted">
                {yearlyPrice} {messages.perYear}
              </p>
            </>
          ) : (
            <p className="price">{messages.noPrice}</p>
          )}
          <ul>
            <li>{messages.proMessages}</li>
            <li>{messages.languages}</li>
            <li>{messages.activationKey}</li>
            <li>{securePayment}</li>
          </ul>
          {config.ready && checkoutAvailable ? (
            <div className="plan-actions">
              <CheckoutButton
                interval="monthly"
                currency={monthly.chargeCurrency}
                country={monthly.country}
                messages={messages.checkout}
              >
                {messages.subscribeMonthly}
              </CheckoutButton>
              <CheckoutButton
                interval="yearly"
                currency={yearly.chargeCurrency}
                country={yearly.country}
                messages={messages.checkout}
                secondary
              >
                {messages.subscribeYearly}
              </CheckoutButton>
            </div>
          ) : (
            <p className="notice">{messages.comingSoon}</p>
          )}
        </article>

        <article className="plan">
          <h2>{messages.business}</h2>
          <p className="price">{messages.contactSales}</p>
          <p className="muted">{messages.businessDescription}</p>
          <ul>
            <li>{businessSeats}</li>
            <li>{messages.apiAccess}</li>
            <li>{messages.prioritySupport}</li>
          </ul>
          {config.salesEmail ? (
            <a
              className="plan-cta secondary"
              href={`mailto:${config.salesEmail}?subject=DAHKA%20Business`}
            >
              {messages.contactSales}
            </a>
          ) : (
            <p className="notice">{messages.comingSoon}</p>
          )}
        </article>

        <article className="plan">
          <h2>{messages.enterprise}</h2>
          <p className="price">{messages.contactSales}</p>
          <p className="muted">{messages.enterpriseDescription}</p>
          <ul>
            <li>{messages.apiAccess}</li>
            <li>{messages.prioritySupport}</li>
            <li>{messages.languages}</li>
          </ul>
          {config.salesEmail ? (
            <a
              className="plan-cta secondary"
              href={`mailto:${config.salesEmail}?subject=DAHKA%20Enterprise`}
            >
              {messages.contactSales}
            </a>
          ) : (
            <p className="notice">{messages.comingSoon}</p>
          )}
        </article>
      </section>

      <LicensePanel
        enabled={config.ready}
        invoicesEnabled={config.provider === "stripe"}
        messages={messages}
        locale={monthly.locale}
      />

      <footer className="foot">
        {taxes}
        {fallbackNote ? ` ${fallbackNote}` : ""} {messages.legalNote}{" "}
        <Link className="foot-link" href="/">
          {messages.freePlanCta}
        </Link>
      </footer>
    </main>
  );
}
