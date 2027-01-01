import Link from "next/link";
import { cookies, headers } from "next/headers";
import { getBillingConfig, resolveManualOrderUrl } from "../../lib/billing/config.js";
import { proPriceView } from "../../lib/billing/display.js";
import { formatMoney } from "../../lib/billing/format.js";
import { getPlan } from "../../lib/billing/plans.js";
import { apiAccessForPlan } from "../../lib/api-products/registry.js";
import { hasManualOrderChannel } from "../../lib/billing/readiness.js";
import {
  annualSavingPercent,
  detectCountry,
  detectLocale,
  listDisplayCurrencies,
  normalizeCurrency,
  resolvePricingContext,
} from "../../lib/billing/pricing.js";
import {
  normalizePricingLocale,
  pricingContentLocale,
  pricingMessages,
} from "../../lib/billing/messages.js";
import { LOCALE_COOKIE, getLocaleDirection } from "../../lib/i18n/locales.js";
import { hreflangLanguages, localizedPath } from "../../lib/i18n/translated-routes.js";
import { getLeadsConfig } from "../../lib/leads.js";
import { getLegalConfig } from "../../lib/legal/config.js";
import {
  buildFaqJsonLd,
  buildPricingJsonLd,
  serializeJsonLd,
} from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";
import { isAccountsEnabled } from "../../lib/accounts/flags.js";
import { getEmailConfig } from "../../lib/email/config.js";
import CurrencySelector from "./currency-selector.js";
import LeadForm from "./lead-form.js";
import LicensePanel from "./license-panel.js";
import ManualOrderCta from "../manual-order-cta.js";
import PricingLocaleSwitcher from "./pricing-locale-switcher.js";
import PricingTracker from "./pricing-tracker.js";
import ProCheckoutPanel from "./pro-checkout-panel.js";

export const dynamic = "force-dynamic";

const OG_LOCALES = Object.freeze({
  fr: "fr_FR",
  en: "en_US",
  es: "es_ES",
  pt: "pt_PT",
  ar: "ar_SA",
  dz: "ar_SA",
});

export async function generateMetadata({ forcedLocale } = {}) {
  const [requestHeaders, requestCookies] = await Promise.all([headers(), cookies()]);
  const storedLocale = requestCookies.get(LOCALE_COOKIE)?.value;
  const locale =
    normalizePricingLocale(forcedLocale) ||
    normalizePricingLocale(storedLocale) ||
    detectLocale(requestHeaders, detectCountry(requestHeaders));
  const messages = pricingMessages(locale);
  const ogLocale =
    OG_LOCALES[String(locale || "fr").slice(0, 2).toLowerCase()] || OG_LOCALES.fr;
  // The canonical is the URL of the cluster member being served, never the
  // detected language: Googlebot sends no cookie and crawls from a US IP, so
  // keying it on the locale made /pricing canonicalise to /en/pricing while
  // hreflang still declared /pricing as the French member.
  const canonical = forcedLocale
    ? localizedPath("/pricing", pricingContentLocale(forcedLocale))
    : "/pricing";
  const languages = hreflangLanguages(canonical) || {};
  const alternateLocale = Object.keys(languages)
    .filter((lang) => lang !== "x-default" && OG_LOCALES[lang] !== ogLocale)
    .map((lang) => OG_LOCALES[lang])
    .filter(Boolean);
  return {
    title: messages.pageTitle,
    description: messages.subtitle,
    alternates: { canonical, languages: hreflangLanguages(canonical) },
    robots: { index: true, follow: true },
    openGraph: {
      title: messages.pageTitle,
      description: messages.subtitle,
      url: canonical,
      type: "website",
      locale: ogLocale,
      alternateLocale: [...new Set(alternateLocale)],
    },
  };
}

function formatTemplate(template, values) {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

export default async function PricingPage({ searchParams, forcedLocale }) {
  const [requestHeaders, requestCookies, params] = await Promise.all([
    headers(),
    cookies(),
    searchParams,
  ]);
  const config = getBillingConfig();
  const recoveryEnabled =
    isAccountsEnabled(process.env) && getEmailConfig(process.env).configured;
  const leads = getLeadsConfig();
  const legal = getLegalConfig();
  const manualOrderChannel = hasManualOrderChannel({
    orderUrl: config.manualOrderConfigured,
    salesEmail: config.salesEmail,
    leadsConfigured: leads.configured,
    legalConfigured: legal.configured,
  });
  const catalogConfigured = Boolean(process.env.CLIC_DINO_FEED_URL?.trim());
  const storedLocale = requestCookies.get(LOCALE_COOKIE)?.value;
  const locale = normalizePricingLocale(forcedLocale) || normalizePricingLocale(storedLocale) || undefined;
  const requestedCurrency = normalizeCurrency(params?.currency);
  const monthly = resolvePricingContext({
    headers: requestHeaders,
    cookies: requestCookies,
    env: process.env,
    provider: config.provider,
    plan: "pro",
    interval: "monthly",
    locale,
    requestedCurrency,
  });
  const yearly = resolvePricingContext({
    headers: requestHeaders,
    cookies: requestCookies,
    env: process.env,
    provider: config.provider,
    plan: "pro",
    interval: "yearly",
    locale,
    requestedCurrency,
  });
  const contentLocale = pricingContentLocale(monthly.locale);
  const messages = pricingMessages(contentLocale);
  const manualOrderUrl = resolveManualOrderUrl(config, monthly.currency);
  const freePrice = formatMoney(0, monthly.currency, monthly.locale);
  const chargeCurrencies = [...new Set([monthly.chargeCurrency, yearly.chargeCurrency])]
    .map((code) => code.toUpperCase())
    .join(" / ");
  const freeMessages = formatTemplate(messages.freeMessages, {
    count: config.freeDailyMessages,
  });
  const showProPrice = config.enabled || config.manualReady;
  const checkoutAvailable = monthly.checkoutAvailable || yearly.checkoutAvailable;
  const manualOnly = config.manualReady && !checkoutAvailable;
  const priceView = proPriceView({
    manualOnly,
    monthlyFormatted: monthly.formatted,
    yearlyFormatted: yearly.formatted,
    showYearlySecondary:
      (monthly.checkoutAvailable && yearly.checkoutAvailable) ||
      (config.manualReady && Boolean(yearly.formatted)),
    messages,
  });
  const proPrice = showProPrice ? priceView.amount || messages.noPrice : messages.noPrice;
  const proPeriod = showProPrice ? priceView.period : "";
  const secondaryPrice = showProPrice ? priceView.secondaryAmount : "";
  const secondaryPeriod = showProPrice ? priceView.secondaryPeriod : "";
  const manualBuyBody = formatTemplate(messages.manualBuyBody, {
    interval: yearly.formatted
      ? messages.manualOrder.yearly
      : messages.manualOrder.monthly,
    price: yearly.formatted || proPrice,
  });
  const orderHelp = formatTemplate(messages.orderHelp, {
    email: config.salesEmail || "",
  });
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
  const securePayment = formatTemplate(messages.securePayment, {
    provider: config.provider === "polar" ? "Polar" : "Stripe",
  });
  const proDaily = formatTemplate(messages.proDailyMessages, {
    count: config.proDailyMessages,
  });
  const annualSaving = annualSavingPercent({
    monthlyAmount: monthly.amount,
    yearlyAmount: yearly.amount,
    monthlyCurrency: monthly.chargeCurrency,
    yearlyCurrency: yearly.chargeCurrency,
  });
  const showAnnualSaving =
    annualSaving > 0 &&
    Boolean(yearly.formatted) &&
    (manualOnly ||
      config.manualReady ||
      (monthly.checkoutAvailable && yearly.checkoutAvailable));
  const annualSavings = showAnnualSaving
    ? formatTemplate(messages.annualSavings, { percent: annualSaving })
    : "";
  const trialNote =
    config.trialDays > 0
      ? formatTemplate(messages.trialNote, { count: config.trialDays })
      : "";
  // The API quotas come from the product registry: the page cannot claim a
  // number the gate does not enforce.
  const apiRows = ["pro", "business", "enterprise"].map((planId) => {
    const plan = getPlan(planId);
    const access = apiAccessForPlan(planId);
    return {
      id: planId,
      name: plan?.name ?? planId,
      quota:
        access.monthlyQuota === null
          ? messages.api.unlimited
          : formatTemplate(messages.api.included, {
              count: access.monthlyQuota.toLocaleString(
                contentLocale === "dz" ? "ar-DZ" : contentLocale,
              ),
            }),
    };
  });
  const faqItems = messages.faq.items.map((item) => ({
    ...item,
    answer: formatTemplate(item.answer, {
      proDaily: config.proDailyMessages,
      freeDaily: config.freeDailyMessages,
      trial:
        config.trialDays > 0
          ? formatTemplate(messages.trialDays, { count: config.trialDays })
          : messages.faq.noTrial,
    }),
  }));
  const pagePath = localizedPath("/pricing", contentLocale);
  const faqJsonLd = buildFaqJsonLd({
    items: faqItems,
    path: pagePath,
    siteUrl: getSiteUrl(),
  });
  const pricingJsonLd = buildPricingJsonLd({
    siteUrl: getSiteUrl(),
    path: pagePath,
    locale: contentLocale,
    messages,
    monthly,
    yearly,
  });
  const checkoutStatus =
    params?.billing === "success"
      ? "success"
      : typeof params?.checkout === "string"
        ? params.checkout
        : "";
  const checkoutNotice =
    checkoutStatus === "success"
      ? messages.checkout.success
      : checkoutStatus === "incomplete"
        ? messages.checkout.incomplete
        : ["failed", "error", "invalid", "inactive", "unavailable"].includes(
              checkoutStatus,
            )
          ? messages.checkout.failed
          : "";

  return (
    <main
      id="contenu"
      tabIndex={-1}
      className="shell pricing"
      dir={getLocaleDirection(contentLocale)}
      lang={contentLocale === "dz" ? "ar-DZ" : contentLocale}
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(pricingJsonLd) }}
      />
      <PricingTracker
        locale={contentLocale}
        currency={monthly.chargeCurrency}
        checkoutStatus={checkoutStatus}
        billingReady={config.ready}
        checkoutAvailable={checkoutAvailable}
        manualAvailable={config.manualReady}
        whatsappAvailable={config.whatsapp}
      />
      <header className="top">
        <Link className="brand" href="/">
          DAHKA + AI
        </Link>
        <div className="top-actions">
          <PricingLocaleSwitcher locale={contentLocale} label={messages.localeLabel} />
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

      {checkoutNotice ? (
        <p
          className={`banner ${
            checkoutStatus === "success" ? "banner-success" : "banner-warning"
          }`}
          role="status"
        >
          {checkoutNotice}
        </p>
      ) : null}

      <section className="plans">
        <article className="plan">
          <h2>{messages.free}</h2>
          <p className="price">{freePrice}</p>
          <ul>
            <li>{freeMessages}</li>
            <li>{messages.languages}</li>
            <li>{messages.noCard}</li>
          </ul>
          <Link className="plan-cta secondary" href="/">
            {messages.freePlanCta}
          </Link>
        </article>

        <article className="plan featured" id="pro">
          <h2>{messages.pro}</h2>
          {showProPrice ? (
            <>
              <p className="price">
                {proPrice}
                <span> {proPeriod}</span>
              </p>
              {secondaryPrice ? (
                <p className="muted">
                  {secondaryPrice} {secondaryPeriod}
                </p>
              ) : null}
              {annualSavings ? <p className="savings">{annualSavings}</p> : null}
            </>
          ) : (
            <p className="price">{messages.noPrice}</p>
          )}
          <ul>
            <li>{proDaily}</li>
            <li>{messages.languages}</li>
            <li>{messages.activationKey}</li>
            {config.ready ? <li>{messages.cancelAnytime}</li> : null}
            {trialNote ? <li>{trialNote}</li> : null}
            {config.ready ? <li>{securePayment}</li> : null}
          </ul>
          {config.ready && checkoutAvailable ? (
            legal.configured ? (
              <ProCheckoutPanel
                yearly={yearly}
                monthly={monthly}
                subscribeYearly={messages.subscribeYearly}
                annualBadge={messages.annualBadge}
                subscribeMonthly={messages.subscribeMonthly}
                messages={messages.checkout}
              />
            ) : (
              <p className="notice" role="status">
                {messages.checkout.errors.LEGAL_NOT_CONFIGURED}
              </p>
            )
          ) : config.manualReady ? (
            <div className="plan-actions">
              {manualOrderChannel ? (
                manualOrderUrl ? (
                  <a
                    className="plan-cta"
                    href={manualOrderUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {messages.manualBuy}
                  </a>
                ) : leads.configured && legal.configured ? (
                  <LeadForm
                    plan="pro"
                    messages={messages.manualOrder}
                    currency={yearly.chargeCurrency}
                    country={monthly.country}
                  />
                ) : (
                  <ManualOrderCta
                    mailto={`mailto:${config.salesEmail}?subject=${encodeURIComponent(
                      messages.manualBuySubject,
                    )}&body=${encodeURIComponent(manualBuyBody)}`}
                    email={config.salesEmail}
                    subject={messages.manualBuySubject}
                    body={manualBuyBody}
                    label={messages.manualBuy}
                    gmailLabel={messages.openInGmail}
                    copyLabel={messages.copyOrder}
                    copiedLabel={messages.copiedOrder}
                    whatsapp={config.whatsapp}
                    whatsappLabel={messages.openInWhatsApp}
                    help={orderHelp}
                    source="pricing_pro"
                    interval={yearly.formatted ? "yearly" : "monthly"}
                    currency={yearly.chargeCurrency}
                  />
                )
              ) : (
                <p className="notice">{messages.comingSoon}</p>
              )}
              <a className="plan-cta secondary" href="#license">
                {messages.manualCta}
              </a>
            </div>
          ) : !config.ready && config.salesEmail ? (
            <a
              className="plan-cta"
              href={`mailto:${config.salesEmail}?subject=${encodeURIComponent(
                messages.notifySubject,
              )}`}
            >
              {messages.notifyMe}
            </a>
          ) : (
            <p className="notice">{messages.comingSoon}</p>
          )}
        </article>

        <article className="plan" id="business">
          <h2>{messages.business}</h2>
          <p className="price">{messages.contactSales}</p>
          <p className="muted">{messages.businessDescription}</p>
          <ul>
            <li>{businessSeats}</li>
            <li>{messages.onboarding}</li>
            <li>{messages.prioritySupport}</li>
          </ul>
          {leads.configured && legal.configured ? (
            <LeadForm
              plan="business"
              messages={messages.lead}
              currency={monthly.currency}
              country={monthly.country}
            />
          ) : config.salesEmail ? (
            <ManualOrderCta
              mailto={`mailto:${config.salesEmail}?subject=DAHKA%20Business`}
              email={config.salesEmail}
              subject="DAHKA Business"
              label={messages.contactSales}
              gmailLabel={messages.openInGmail}
              whatsapp={config.whatsapp}
              whatsappLabel={messages.openInWhatsApp}
              source="pricing_business"
              currency={monthly.currency}
            />
          ) : (
            <p className="notice">{messages.comingSoon}</p>
          )}
        </article>

        <article className="plan" id="enterprise">
          <h2>{messages.enterprise}</h2>
          <p className="price">{messages.contactSales}</p>
          <p className="muted">{messages.enterpriseDescription}</p>
          <ul>
            <li>{messages.onboarding}</li>
            <li>{messages.prioritySupport}</li>
            <li>{messages.languages}</li>
          </ul>
          {leads.configured && legal.configured ? (
            <LeadForm
              plan="enterprise"
              messages={messages.lead}
              currency={monthly.currency}
              country={monthly.country}
            />
          ) : config.salesEmail ? (
            <ManualOrderCta
              mailto={`mailto:${config.salesEmail}?subject=DAHKA%20Enterprise`}
              email={config.salesEmail}
              subject="DAHKA Enterprise"
              label={messages.contactSales}
              gmailLabel={messages.openInGmail}
              whatsapp={config.whatsapp}
              whatsappLabel={messages.openInWhatsApp}
              source="pricing_enterprise"
              currency={monthly.currency}
            />
          ) : (
            <p className="notice">{messages.comingSoon}</p>
          )}
        </article>
      </section>

      <section className="api-product" aria-labelledby="pricing-api">
        <h2 id="pricing-api">{messages.api.title}</h2>
        <p className="notice">{messages.api.intro}</p>
        <ul className="api-quotas">
          {apiRows.map((row) => (
            <li key={row.id}>
              <strong>{row.name}</strong>
              <span>{row.quota}</span>
            </li>
          ))}
        </ul>
        <p className="hint">{messages.api.keys}</p>
        <p className="hint">{messages.api.metering}</p>
        <p>
          <Link className="cta" href="/compte">
            {messages.api.cta}
          </Link>
        </p>
      </section>

      <section className="faq" aria-labelledby="pricing-faq">
        <h2 id="pricing-faq">{messages.faq.title}</h2>
        {faqItems.map((item) => (
          <details key={item.question}>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </section>

      {config.manualReady && !config.ready ? (
        <section className="manual-steps" aria-labelledby="manual-steps-title">
          <h2 id="manual-steps-title">{messages.manualSteps.title}</h2>
          <ol>
            {messages.manualSteps.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
          <p className="notice">{messages.manualLicenses}</p>
        </section>
      ) : null}

      <LicensePanel
        enabled={config.ready || config.manualReady}
        recoveryEnabled={recoveryEnabled}
        portalEnabled={config.ready}
        showKeyEnabled={config.ready}
        invoicesEnabled={config.provider === "stripe" && config.ready}
        messages={messages}
        locale={monthly.locale}
      />

      <footer className="foot">
        {taxes}
        {fallbackNote ? ` ${fallbackNote}` : ""} {messages.legalNote}{" "}
        <Link className="foot-link" href="/">
          {messages.freePlanCta}
        </Link>
        {catalogConfigured ? (
          <>
            {" · "}
            <Link className="foot-link" href="/produits">
              {messages.products}
            </Link>
          </>
        ) : null}
        {" · "}
        <Link className="foot-link" href="/transparence-affiliation">
          {messages.affiliateDisclosure}
        </Link>
        {legal.configured ? (
          <>
            {" · "}
            <Link className="foot-link" href="/mentions-legales">
              {messages.legalMentions}
            </Link>
            {" · "}
            <Link className="foot-link" href="/cgv">
              {messages.terms}
            </Link>
            {" · "}
            <Link className="foot-link" href="/confidentialite">
              {messages.privacy}
            </Link>
            {" · "}
            <Link className="foot-link" href="/contact">
              {messages.contact}
            </Link>
          </>
        ) : null}
      </footer>
    </main>
  );
}
