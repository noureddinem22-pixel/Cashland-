import Link from "next/link";
import { cookies } from "next/headers";
import { getBillingConfig } from "../../lib/billing/config.js";
import { formatMoney } from "../../lib/billing/format.js";
import {
  LOCALE_COOKIE,
  normalizeLocale,
  getLocaleDirection,
} from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import { getLeadsConfig } from "../../lib/leads.js";
import { getLegalConfig } from "../../lib/legal/config.js";
import { BUSINESS_CHAT_MODES, getOfferForChatMode } from "../../lib/chat-modes.js";
import { normalizeCurrency } from "../../lib/billing/pricing.js";
import {
  resolveServiceOfferId,
  SERVICE_OFFERS,
  SERVICE_OFFER_IDS,
} from "../../lib/services/offers.js";
import {
  buildServicesJsonLd,
  serializeJsonLd,
} from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";
import LocaleSwitcher from "../locale-switcher.js";
import MarketingTracker from "../marketing-tracker.js";
import ServiceLeadForm from "./lead-form.js";
import FunnelTracker from "../funnel-tracker.js";
import { hreflangLanguages } from "../../lib/i18n/translated-routes.js";

export const dynamic = "force-dynamic";

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const ogLocale =
    locale === "en"
      ? "en_US"
      : locale === "ar"
        ? "ar_SA"
        : locale === "dz"
          ? "ar_DZ"
          : "fr_FR";
  return {
    title: messages.services.metaTitle,
    description: messages.services.metaDescription,
    alternates: {
      canonical: "/services",
      languages: hreflangLanguages("/services"),
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: messages.services.metaTitle,
      description: messages.services.metaDescription,
      url: "/services",
      siteName: "DAHKA IA",
      locale: ogLocale,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: messages.services.metaTitle,
      description: messages.services.metaDescription,
    },
  };
}

export default async function ServicesPage({ searchParams }) {
  const locale = await currentLocale();
  const messages = getMessages(locale);
  const leads = getLeadsConfig();
  const legal = getLegalConfig();
  const billing = getBillingConfig();
  const servicesJsonLd = buildServicesJsonLd({
    siteUrl: getSiteUrl(),
    locale,
    messages,
    offers: SERVICE_OFFERS,
  });
  const params = await searchParams;
  const currency = ["eur", "usd", "dzd"].includes(normalizeCurrency(params?.currency))
    ? normalizeCurrency(params?.currency)
    : "eur";
  const requestedMode =
    typeof params?.mode === "string" ? params.mode.trim().toLowerCase() : "";
  const defaultMode = BUSINESS_CHAT_MODES.includes(requestedMode) ? requestedMode : "";
  const requestedOffer =
    typeof params?.offer === "string"
      ? resolveServiceOfferId(params.offer)
      : "";
  const mappedOffer = defaultMode ? getOfferForChatMode(defaultMode) : "";
  const defaultOffer = SERVICE_OFFER_IDS.includes(requestedOffer)
    ? requestedOffer
    : SERVICE_OFFER_IDS.includes(mappedOffer)
      ? mappedOffer
      : SERVICE_OFFER_IDS[0];
  const modeLabel = defaultMode
    ? messages.chatModes.items[defaultMode]?.label || defaultMode
    : "";
  const modeQuery = defaultMode ? `&mode=${encodeURIComponent(defaultMode)}` : "";
  const moneyLocale =
    locale === "en" ? "en-GB" : locale === "ar" || locale === "dz" ? "ar-DZ" : "fr-FR";
  const offers = SERVICE_OFFERS.map((offer) => {
    const copy = messages.services.offers[offer.id];
    return {
      id: offer.id,
      name: copy.name,
      detail: copy.detail,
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
        offer.cadence === "monthly"
          ? messages.services.perMonth
          : messages.services.oneOff,
    };
  });
  const canRequest = leads.configured && legal.configured;
  const guardianOffer = offers.find((item) => item.id === "commerce-guardian");
  const guardianPilot = messages.services.guardianPilot;
  const currencyLabel =
    locale === "en"
      ? "Currency"
      : locale === "ar" || locale === "dz"
        ? "العملة"
        : "Devise";
  const reviewPulseCard =
    locale === "en"
      ? {
          eyebrow: "FREE MICRO-SAAS TOOL",
          title: "ReviewPulse — Analyze and reply to customer reviews",
          detail:
            "Paste your customer reviews directly in the browser (100% local, zero server upload), spot recurring themes and copy a ready-to-review reply in seconds.",
          cta: "Open ReviewPulse",
        }
      : locale === "ar"
        ? {
            eyebrow: "أداة مجانية في المتصفح",
            title: "ReviewPulse — تحليل آراء العملاء والرد عليها",
            detail:
              "الصق آراء عملائك محلياً في المتصفح (دون إرسال لأي خادم)، اكتشف المواضيع المتكررة وانسخ رداً مهذباً جاهزاً للمراجعة.",
            cta: "فتح ReviewPulse",
          }
        : locale === "dz"
          ? {
              eyebrow: "أداة مجانية فالمتصفح",
              title: "ReviewPulse — حلّل آراء الزبائن ورد عليهم",
              detail:
                "حط آراء الزبائن تاوعك محلياً فالمتصفح (بلا إرسال لسيرفر)، شوف المواضيع اللي تتعاود وانسخ رد مهذّب واجد للمراجعة.",
              cta: "افتح ReviewPulse",
            }
          : {
              eyebrow: "OUTIL GRATUIT · 100 % LOCAL",
              title: "ReviewPulse — Répondez à vos avis clients en quelques secondes",
              detail:
                "Collez vos avis clients dans votre navigateur (aucune donnée envoyée sur un serveur), classez-les par thèmes et copiez une réponse prête à relire.",
              cta: "Tester ReviewPulse gratuitement",
            };
  const marginCard =
    locale === "en"
      ? {
          eyebrow: "FREE LOCAL CALCULATOR",
          title: "Marge Nette — What is really left per order?",
          detail:
            "Enter price, costs, commissions, ads and returns: you get the real net margin, the maximum ad cost and the minimum price. Runs in the browser, nothing uploaded.",
          cta: "Open Marge Nette",
        }
      : locale === "ar"
        ? {
            eyebrow: "حاسبة مجانية في المتصفح",
            title: "Marge Nette — ما الذي يبقى فعلاً من كل طلب؟",
            detail:
              "أدخل السعر والتكاليف والعمولات والإعلان والمرتجعات لتحصل على الهامش الصافي الحقيقي وأقصى تكلفة إعلانية وأدنى سعر. الحساب داخل المتصفح دون إرسال أي بيانات.",
            cta: "فتح Marge Nette",
          }
        : locale === "dz"
          ? {
              eyebrow: "حاسبة مجانية فالمتصفح",
              title: "Marge Nette — شحال يبقى ليك بصح من كل طلب؟",
              detail:
                "دخّل السعر، التكاليف، العمولات، الإعلان والمرتجعات: تشوف الهامش الصافي الحقيقي، أقصى تكلفة إعلان وأدنى سعر. الحساب فالمتصفح بلا ما تبعث حتى داتا.",
              cta: "افتح Marge Nette",
            }
          : {
              eyebrow: "CALCULATEUR GRATUIT · 100 % LOCAL",
              title: "Marge Nette — Combien reste-t-il vraiment par commande ?",
              detail:
                "Prix, coûts, commissions, publicité et retours : obtenez la marge nette réelle, le coût publicitaire maximal et le prix plancher. Calcul dans le navigateur, aucune donnée envoyée.",
              cta: "Ouvrir Marge Nette",
            };
  const vatCard =
    locale === "en"
      ? {
          eyebrow: "FREE VAT CALCULATOR",
          title: "TVA CLAIRE — net, gross and VAT in one second",
          detail:
            "Turn a net price into gross (or back), check the VAT amount and split a multi-line invoice by rate (20%, 10%, 5.5%, 2.1%). Local calculation, CSV export, no sign-up.",
          cta: "Open TVA CLAIRE",
        }
      : locale === "ar"
        ? {
            eyebrow: "حاسبة مجانية للضريبة",
            title: "TVA CLAIRE — دون ضريبة، شامل الضريبة والضريبة في ثانية",
            detail:
              "حوّل السعر دون ضريبة إلى شامل الضريبة أو العكس، تحقق من مبلغ الضريبة ووزّع فاتورة متعددة الأسطر حسب النسبة (20%، 10%، 5,5%، 2,1%). حساب محلي وتصدير CSV دون تسجيل.",
            cta: "فتح TVA CLAIRE",
          }
        : locale === "dz"
          ? {
              eyebrow: "حاسبة مجانية للضريبة",
              title: "TVA CLAIRE — HT، TTC والضريبة في ثانية",
              detail:
                "حوّل السعر من دون ضريبة إلى شامل الضريبة ولا العكس، شوف مبلغ الضريبة ووزّع فاتورة بزاف أسطر حسب النسبة (20%، 10%، 5,5%، 2,1%). الحساب فالمتصفح مع تصدير CSV.",
              cta: "افتح TVA CLAIRE",
            }
          : {
              eyebrow: "CALCULATEUR GRATUIT · TVA FRANÇAISE",
              title: "TVA CLAIRE — HT, TTC et TVA en une seconde",
              detail:
                "Passez d'un prix HT au TTC (ou l'inverse), vérifiez le montant de TVA et ventilez une facture multi-lignes par taux (20 %, 10 %, 5,5 %, 2,1 %). Calcul local et export CSV.",
              cta: "Ouvrir TVA CLAIRE",
            };
  const roasCard =
    locale === "en"
      ? {
          eyebrow: "FREE AD ROI CALCULATOR",
          title: "ROAS CLAIRE — which ROAS actually makes you money?",
          detail:
            "Enter ad spend, gross revenue, COGS, shipping and fees: you get net ROAS, break-even ROAS, maximum CPA and real profit per campaign. Multi-campaign table, CSV export, local calculation.",
          cta: "Open ROAS CLAIRE",
        }
      : locale === "ar"
        ? {
            eyebrow: "حاسبة مجانية لعائد الإعلان",
            title: "ROAS CLAIRE — أي ROAS يجعل حملتك مربحة فعلاً؟",
            detail:
              "أدخل ميزانية الإعلان والإيرادات شاملة الضريبة وتكلفة المنتج والتوصيل والعمولات لتحصل على ROAS دون ضريبة وROAS التعادل وأقصى تكلفة طلب والربح الحقيقي لكل حملة. جدول حملات متعدد وتصدير CSV وحساب محلي.",
            cta: "فتح ROAS CLAIRE",
          }
        : locale === "dz"
          ? {
              eyebrow: "حاسبة مجانية لعائد الإعلان",
              title: "ROAS CLAIRE — أشمن ROAS يخلي الحملة تربح صح؟",
              detail:
                "دخّل ميزانية الإعلان، الإيرادات شاملة الضريبة، تكلفة المنتج، التوصيل والعمولات: تشوف ROAS دون ضريبة، ROAS التعادل، أقصى تكلفة طلب والربح الحقيقي لكل حملة. جدول حملات وتصدير CSV.",
              cta: "افتح ROAS CLAIRE",
            }
          : {
              eyebrow: "CALCULATEUR GRATUIT · RENTABILITÉ PUBLICITAIRE",
              title: "ROAS CLAIRE — quel ROAS vous fait vraiment gagner de l'argent ?",
              detail:
                "Budget publicitaire, CA TTC, COGS, livraison et frais : obtenez le ROAS HT, le ROAS d'équilibre, le CPA maximal et le profit réel par campagne. Tableau multi-campagnes, export CSV, calcul dans le navigateur.",
              cta: "Ouvrir ROAS CLAIRE",
            };
  const offerCompliance = () => {
    if (locale === "en") {
      return "EU/France compliance: VAT or exemption applies according to legal status and customer country. Invoicing is handled via approved quote while online checkout is disabled. No local DZD collection is promised without a configured provider.";
    }
    if (locale === "ar") {
      return "الامتثال في الاتحاد الأوروبي وفرنسا: تُطبّق ضريبة القيمة المضافة أو الإعفاء حسب الوضع القانوني وبلد العميل. تتم الفوترة عبر عرض سعر معتمد ما دام الدفع الإلكتروني غير مفعّل. لا يُفترض تحصيل محلي بالدينار الجزائري دون مزوّد دفع مهيّأ.";
    }
    if (locale === "dz") {
      return "الامتثال في الاتحاد الأوروبي وفرنسا: TVA ولا الإعفاء يتطبقو على حساب الوضع القانوني وبلاد الزبون. الفاتورة تكون بعرض سعر موافق عليه ما دام الخلاص أونلاين مسكر. ما كاين حتى وعد بتحصيل محلي بالدينار الجزائري بلا مزوّد دفع مهيّأ.";
    }
    const c = SERVICE_OFFERS[0].compliance;
    return `${c.vat} ${c.invoicing} ${c.dzd}`;
  };

  return (
    <main id="contenu" tabIndex={-1}
      className="shell marketing"
      lang={locale === "dz" ? "ar-DZ" : locale}
      dir={getLocaleDirection(locale)}
    >
      <FunnelTracker event="services_view" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(servicesJsonLd) }}
      />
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
        <nav className="currency-row" aria-label={currencyLabel}>
          <span className="muted">{currencyLabel}</span>{" "}
          {["eur", "usd", "dzd"].map((code) => (
            <Link
              key={code}
              className={code === currency ? "active" : undefined}
              href={`/services?currency=${code}&offer=${defaultOffer}${modeQuery}`}
            >
              {code.toUpperCase()}
            </Link>
          ))}
        </nav>
        <p className="notice">{offerCompliance()}</p>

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
              <a
                className="plan-cta secondary"
                href={`/services?currency=${currency}&offer=${offer.id}${modeQuery}#devis`}
              >
                {messages.services.cta}
              </a>
            </article>
          ))}
        </section>

        <section className="rp-services-banner" aria-labelledby="reviewpulse-callout">
          <p className="eyebrow">{reviewPulseCard.eyebrow}</p>
          <h2 id="reviewpulse-callout">{reviewPulseCard.title}</h2>
          <p className="muted">{reviewPulseCard.detail}</p>
          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/reviewpulse">
              {reviewPulseCard.cta}
            </Link>
            <a
              className="plan-cta secondary"
              href={`/services?currency=${currency}&offer=automation#devis`}
            >
              {messages.services.cta}
            </a>
          </div>
        </section>

        <section className="rp-services-banner" aria-labelledby="tva-claire-callout">
          <p className="eyebrow">{vatCard.eyebrow}</p>
          <h2 id="tva-claire-callout">{vatCard.title}</h2>
          <p className="muted">{vatCard.detail}</p>
          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/tva">
              {vatCard.cta}
            </Link>
          </div>
        </section>

        <section className="rp-services-banner" aria-labelledby="marge-nette-callout">
          <p className="eyebrow">{marginCard.eyebrow}</p>
          <h2 id="marge-nette-callout">{marginCard.title}</h2>
          <p className="muted">{marginCard.detail}</p>
          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/marge">
              {marginCard.cta}
            </Link>
          </div>
        </section>

        <section className="rp-services-banner" aria-labelledby="roas-claire-callout">
          <p className="eyebrow">{roasCard.eyebrow}</p>
          <h2 id="roas-claire-callout">{roasCard.title}</h2>
          <p className="muted">{roasCard.detail}</p>
          <div className="marketing-cta-row">
            <Link className="plan-cta" href="/roas">
              {roasCard.cta}
            </Link>
          </div>
        </section>

        {guardianPilot && guardianOffer ? (
          <section
            className="rp-services-banner"
            aria-labelledby="commerce-guardian-pilot"
          >
            <p className="eyebrow">{guardianPilot.eyebrow}</p>
            <h2 id="commerce-guardian-pilot">{guardianPilot.title}</h2>
            <p className="price">
              {guardianOffer.price}
              <span> {guardianOffer.cadence}</span>
            </p>
            <p className="muted">{guardianPilot.detail}</p>
            <ul>
              {guardianPilot.bullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="marketing-cta-row">
              <a
                className="plan-cta"
                href={`/services?currency=${currency}&offer=commerce-guardian#devis`}
              >
                {guardianPilot.cta}
              </a>
              <Link className="plan-cta secondary" href="/commerce-guardian">
                {locale === "en"
                  ? "Try the free catalogue check"
                  : locale === "ar" || locale === "dz"
                    ? "جرّب تشخيص الكتالوج المجاني"
                    : "Essayer le diagnostic catalogue gratuit"}
              </Link>
            </div>
          </section>
        ) : null}

        <section id="devis" aria-labelledby="services-quote">
          <h2 id="services-quote">{messages.services.lead.title}</h2>
          <p className="muted">{messages.services.note}</p>
          <ServiceLeadForm
            offers={offers}
            messages={messages.services.lead}
            contact={{
              defaultSubject: messages.services.cta,
              defaultBody: messages.services.contactBody,
              contactCta: messages.services.contactCta,
              openInGmail: messages.services.openInGmail,
              openInWhatsApp: messages.services.openInWhatsApp,
              copyOrder: messages.services.copyOrder,
              copiedOrder: messages.services.copiedOrder,
              contactHelp: messages.services.contactHelp,
              pending: messages.services.pending,
            }}
            defaultOffer={defaultOffer}
            defaultCurrency={currency}
            defaultMode={defaultMode}
            modeLabel={modeLabel}
            locale={locale}
            webhookConfigured={canRequest}
            salesEmail={billing.salesEmail}
            whatsapp={billing.whatsapp}
          />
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
        <Link className="foot-link" href="/reviewpulse">
          ReviewPulse
        </Link>
        {" · "}
        <Link className="foot-link" href="/marge">
          Marge Nette
        </Link>
        {" · "}
        <Link className="foot-link" href="/tva">
          TVA CLAIRE
        </Link>
        {" · "}
        <Link className="foot-link" href="/roas">
          ROAS CLAIRE
        </Link>
        {" · "}
        <Link className="foot-link" href="/outils">
          Tous les outils
        </Link>
        {" · "}
        <Link className="foot-link" href="/transparence-affiliation">
          {messages.footer.affiliate}
        </Link>
      </footer>
    </main>
  );
}
