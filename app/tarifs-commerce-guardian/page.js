import Link from "next/link";
import { buildWebPageJsonLd } from "../../lib/seo/page-jsonld.js";
import { serializeJsonLd } from "../../lib/marketing/structured-data.js";
import { getSiteUrl } from "../../lib/site.js";
import { getGuardianTiers } from "../../lib/commerce-guardian/tiers.js";
import PricingFooterLink from "../pricing-footer-link.js";

// Page tarifs internationale Commerce Guardian (EUR).
// Prix limités à l'offre prouvée : diagnostic gratuit, pilote accompagné
// 149 € paiement unique sur devis écrit validé, surveillance 9/19/29 €/mois
// activée après le pilote (paliers définis dans lib/commerce-guardian/tiers.js,
// source unique partagée avec la page produit et les produits Stripe). Aucun paiement n'est prélevé depuis cette page :
// l'encaissement n'est ouvert qu'après conformité tranchée (statut, TVA,
// CGV, mentions). Aucune conversion de devise inventée.

export const dynamic = "force-static";

export function generateMetadata() {
  return {
    title: "Tarifs Commerce Guardian en euros | Pricing in EUR — DAHKA",
    description:
      "Diagnostic catalogue gratuit, pilote accompagné 149 € en paiement unique sur devis, surveillance 9/19/29 €/mois après le pilote. Prix en euros, limites honnêtes, aucun prélèvement depuis cette page. Free catalogue check, €149 guided pilot, €9/19/29 monthly monitoring after the pilot.",
    alternates: {
      canonical: "/tarifs-commerce-guardian",
      languages: {
        fr: "/tarifs-commerce-guardian",
        es: "/es/precios-commerce-guardian",
        pt: "/pt/precos-commerce-guardian",
        "x-default": "/tarifs-commerce-guardian",
      },
    },
    robots: { index: true, follow: true },
    openGraph: {
      title: "Tarifs Commerce Guardian en euros | Pricing in EUR",
      description:
        "Gratuit, pilote 149 €, surveillance 9/19/29 €/mois après le pilote. Free, €149 pilot, €9/19/29 monthly monitoring after the pilot.",
      url: "/tarifs-commerce-guardian",
      siteName: "DAHKA IA",
      locale: "fr_FR",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: "Tarifs Commerce Guardian en euros | Pricing in EUR",
      description: "Gratuit, pilote 149 €, surveillance 9/19/29 €/mois après le pilote.",
    },
  };
}

const PLANS_FR = [
  {
    name: "Diagnostic gratuit",
    price: "0 €",
    body: "14 contrôles sur un export CSV de votre catalogue, score de santé et 3 corrections prioritaires. Analyse 100 % locale dans votre navigateur : aucun accès boutique, aucune donnée envoyée.",
  },
  {
    name: "Pilote accompagné — 149 € (paiement unique)",
    price: "149 €",
    body: "Analyse complète de votre catalogue, plan de correction priorisé et point de suivi après corrections. Sur devis écrit validé, sans prélèvement automatique et sans promesse de ventes : vous jugez sur le rapport.",
  },
  ...getGuardianTiers("fr").tiers.map((tier) => ({
    name: tier.name,
    price: `${tier.priceEur} €/mois`,
    body: tier.body,
  })),
];

const PLANS_EN = [
  {
    name: "Free diagnostic",
    price: "€0",
    body: "14 checks on a CSV export of your catalogue, a health score and the 3 priority fixes. 100% local analysis in your browser: no store access, no data sent anywhere.",
  },
  {
    name: "Guided pilot — €149 (one-off)",
    price: "€149",
    body: "Full analysis of your catalogue, a prioritised fix plan and a follow-up review after fixes. On an approved written quote, with no automatic charge and no sales promise: judge from the report.",
  },
  ...getGuardianTiers("en").tiers.map((tier) => ({
    name: tier.name,
    price: `€${tier.priceEur}/month`,
    body: tier.body,
  })),
];

const PLANS_ES = [
  {
    name: "Diagnóstico gratuito",
    price: "0 €",
    body: "14 controles sobre una exportación CSV de tu catálogo, puntuación de salud y 3 correcciones prioritarias. Análisis 100 % local en tu navegador: sin acceso a la tienda, sin enviar datos.",
  },
  {
    name: "Piloto acompañado — 149 € (pago único)",
    price: "149 €",
    body: "Análisis completo de tu catálogo, plan de corrección priorizado y revisión de seguimiento tras las correcciones. Con presupuesto escrito validado, sin cargo automático y sin promesa de ventas: juzga por el informe.",
  },
  ...getGuardianTiers("es").tiers.map((tier) => ({
    name: tier.name,
    price: `${tier.priceEur} €/mes`,
    body: tier.body,
  })),
];

const PLANS_PT = [
  {
    name: "Diagnóstico gratuito",
    price: "0 €",
    body: "14 controlos sobre uma exportação CSV do seu catálogo, pontuação de saúde e 3 correções prioritárias. Análise 100 % local no seu navegador: sem acesso à loja, sem envio de dados.",
  },
  {
    name: "Piloto acompanhado — 149 € (pagamento único)",
    price: "149 €",
    body: "Análise completa do seu catálogo, plano de correção priorizado e revisão de acompanhamento após as correções. Com orçamento escrito validado, sem débito automático e sem promessa de vendas: julgue pelo relatório.",
  },
  ...getGuardianTiers("pt").tiers.map((tier) => ({
    name: tier.name,
    price: `${tier.priceEur} €/mês`,
    body: tier.body,
  })),
];

const EYEBROW = {
  fr: "Commerce Guardian — tarifs en euros (EUR)",
  en: "Commerce Guardian — pricing in euros (EUR)",
  ar: "Commerce Guardian — الأسعار باليورو (EUR)",
  es: "Commerce Guardian — precios en euros (EUR)",
  pt: "Commerce Guardian — preços em euros (EUR)",
};

// Une seule balise h1 par page rendue : la langue active porte le titre
// principal, les sections des autres langues (rendues uniquement sur la page
// française) restent en h2. Sans cela, les routes ES/PT dédiées n'avaient
// aucun h1 et démarraient à h2 (hiérarchie de titres cassée, WCAG 1.3.1).
function LocaleHeading({ active, locale, children }) {
  return locale === active ? <h1>{children}</h1> : <h2>{children}</h2>;
}

// forcedLocale : routes dédiées /es/precios-commerce-guardian et
// /pt/precos-commerce-guardian (hreflang réciproque avec cette page).
export default function TarifsCommerceGuardianPage({
  forcedLocale,
  path = "/tarifs-commerce-guardian",
} = {}) {
  const activeLocale = forcedLocale || "fr";
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            buildWebPageJsonLd({
              path,
              name: "Tarifs Commerce Guardian en euros",
              description:
                "Diagnostic gratuit, pilote accompagné 149 € une fois, surveillance 9/19/29 € par mois. Aucun paiement n'est prélevé depuis cette page.",
              locale: activeLocale,
              siteUrl: getSiteUrl(),
            }),
          ),
        }}
      />
      <main
        id="contenu"
        tabIndex={-1}
        className="shell marketing"
        lang={forcedLocale || "fr"}
      >
        <header className="top">
          <Link className="brand" href="/">
            DAHKA IA
          </Link>
          <div className="top-actions">
            <Link className="plan-cta secondary" href="/en/guides" hrefLang="en">
              English guides
            </Link>
            <Link className="plan-cta secondary" href="/commerce-guardian">
              Commerce Guardian
            </Link>
          </div>
        </header>

        <article className="marketing-body">
          <p className="eyebrow">{EYEBROW[activeLocale]}</p>
          {!forcedLocale || forcedLocale === "fr" ? (
            <>
              <LocaleHeading active={activeLocale} locale="fr">
                Tarifs Commerce Guardian
              </LocaleHeading>
              <p className="marketing-lead">
                Tous les prix sont en euros. Le diagnostic est gratuit ; le pilote
                accompagné coûte 149 € en paiement unique, sur devis écrit validé ; la
                surveillance à 9/19/29 €/mois s'active après le pilote. Aucun paiement
                n'est prélevé depuis cette page.
              </p>

              <ul className="marketing-highlights">
                {PLANS_FR.map((plan) => (
                  <li key={plan.name}>
                    <strong>{plan.name}</strong>
                    <p>{plan.body}</p>
                  </li>
                ))}
              </ul>
              <p>{getGuardianTiers("fr").note}</p>

              <section>
                <h2>Limites honnêtes</h2>
                <p>
                  Commerce Guardian détecte et conseille ; il ne modifie jamais votre
                  boutique et ne garantit aucune augmentation des ventes. Pendant la phase
                  pilote, l'analyse passe par un export CSV. L'encaissement en ligne n'est
                  pas encore ouvert : le pilote se règle après devis écrit validé, une
                  fois les conditions de facturation et de conformité finalisées. Les
                  mentions légales et conditions de vente complètes seront publiées avant
                  tout premier encaissement.
                </p>
              </section>

              <div className="marketing-cta-row">
                <Link className="plan-cta" href="/commerce-guardian">
                  Tester mon catalogue gratuitement
                </Link>
                <Link
                  className="plan-cta secondary"
                  href="/services?offer=commerce-guardian#devis"
                >
                  Demander le pilote accompagné — 149 €
                </Link>
              </div>
            </>
          ) : null}
          {!forcedLocale || forcedLocale === "en" ? (
            <section lang="en">
              <LocaleHeading active={activeLocale} locale="en">
                Pricing in euros (EUR)
              </LocaleHeading>
              <p>
                All prices are in euros. The diagnostic is free; the guided pilot costs
                €149 as a one-off payment on an approved written quote; monitoring at
                €9/19/29 per month is activated after the pilot. No payment is taken from
                this page.
              </p>
              <ul className="marketing-highlights">
                {PLANS_EN.map((plan) => (
                  <li key={plan.name}>
                    <strong>{plan.name}</strong>
                    <p>{plan.body}</p>
                  </li>
                ))}
              </ul>
              <p>{getGuardianTiers("en").note}</p>
              <p>
                Commerce Guardian detects and advises; it never modifies your store and
                never guarantees a sales increase. During the pilot phase the analysis
                runs on a CSV export. Online checkout is not open yet: the pilot is
                settled after an approved written quote, once billing and compliance terms
                are finalised. Full legal notices and terms of sale will be published
                before any first payment.
              </p>
              <div className="marketing-cta-row">
                <Link className="plan-cta" href="/commerce-guardian">
                  Check my catalogue for free
                </Link>
                <Link
                  className="plan-cta secondary"
                  href="/services?offer=commerce-guardian#devis"
                >
                  Request the guided pilot — €149
                </Link>
              </div>
            </section>
          ) : null}
          {!forcedLocale || forcedLocale === "ar" ? (
            <section lang="ar" dir="rtl">
              <LocaleHeading active={activeLocale} locale="ar">
                الأسعار باليورو (EUR)
              </LocaleHeading>
              <p>
                جميع الأسعار باليورو. التشخيص مجاني؛ العرض التجريبي المرافق 149 € دفعة
                واحدة بعرض سعر مكتوب معتمد؛ والمراقبة الشهرية 9/19/29 € تُفعّل بعد العرض
                التجريبي. لا يُقتطع أي دفع من هذه الصفحة.
              </p>
              <ul className="marketing-highlights">
                {getGuardianTiers("ar").tiers.map((tier) => (
                  <li key={tier.id}>
                    <strong>{tier.name}</strong>
                    <p>{tier.body}</p>
                  </li>
                ))}
              </ul>
              <p>{getGuardianTiers("ar").note}</p>
              <p>
                Commerce Guardian يكتشف وينصح: لا يعدّل متجرك أبدًا، ولا يضمن أي زيادة في
                المبيعات، ويعمل بملفات CSV خلال المرحلة التجريبية. الدفع عبر الإنترنت غير
                مفتوح بعد؛ ستُنشر الإشعارات القانونية وشروط البيع الكاملة قبل أول دفع.
              </p>
              <div className="marketing-cta-row">
                <Link className="plan-cta" href="/commerce-guardian">
                  اختبر كتالوجك مجانًا
                </Link>
                <Link
                  className="plan-cta secondary"
                  href="/services?offer=commerce-guardian#devis"
                >
                  اطلب العرض التجريبي المرافق — 149 €
                </Link>
              </div>
            </section>
          ) : null}
          {!forcedLocale || forcedLocale === "es" ? (
            <section lang="es">
              <LocaleHeading active={activeLocale} locale="es">
                Precios en euros (EUR)
              </LocaleHeading>
              <p>
                Todos los precios están en euros. El diagnóstico es gratuito; el piloto
                acompañado cuesta 149 € en pago único, con presupuesto escrito validado;
                la supervisión de 9/19/29 €/mes se activa tras el piloto. No se cobra
                ningún pago desde esta página.
              </p>
              <ul className="marketing-highlights">
                {PLANS_ES.map((plan) => (
                  <li key={plan.name}>
                    <strong>{plan.name}</strong>
                    <p>{plan.body}</p>
                  </li>
                ))}
              </ul>
              <p>{getGuardianTiers("es").note}</p>
              <p>
                Commerce Guardian detecta y aconseja; nunca modifica tu tienda y no
                garantiza ningún aumento de ventas. Durante la fase piloto, el análisis se
                hace con una exportación CSV. El cobro en línea aún no está abierto: el
                piloto se paga tras el presupuesto escrito validado, una vez finalizadas
                las condiciones de facturación y conformidad. Los avisos legales y las
                condiciones de venta completas se publicarán antes de cualquier primer
                cobro.
              </p>
              <div className="marketing-cta-row">
                <Link className="plan-cta" href="/es/commerce-guardian">
                  Probar mi catálogo gratis
                </Link>
                <Link
                  className="plan-cta secondary"
                  href="/services?offer=commerce-guardian#devis"
                >
                  Solicitar el piloto acompañado — 149 €
                </Link>
              </div>
            </section>
          ) : null}
          {!forcedLocale || forcedLocale === "pt" ? (
            <section lang="pt">
              <LocaleHeading active={activeLocale} locale="pt">
                Preços em euros (EUR)
              </LocaleHeading>
              <p>
                Todos os preços estão em euros. O diagnóstico é gratuito; o piloto
                acompanhado custa 149 € em pagamento único, com orçamento escrito
                validado; a supervisão de 9/19/29 €/mês ativa-se após o piloto. Nenhum
                pagamento é cobrado a partir desta página.
              </p>
              <ul className="marketing-highlights">
                {PLANS_PT.map((plan) => (
                  <li key={plan.name}>
                    <strong>{plan.name}</strong>
                    <p>{plan.body}</p>
                  </li>
                ))}
              </ul>
              <p>{getGuardianTiers("pt").note}</p>
              <p>
                O Commerce Guardian deteta e aconselha; nunca modifica a sua loja e não
                garante nenhum aumento de vendas. Durante a fase piloto, a análise faz-se
                com uma exportação CSV. A cobrança online ainda não está aberta: o piloto
                paga-se após o orçamento escrito validado, depois de finalizadas as
                condições de faturação e conformidade. Os avisos legais e as condições de
                venda completas serão publicados antes de qualquer primeira cobrança.
              </p>
              <div className="marketing-cta-row">
                <Link className="plan-cta" href="/pt/commerce-guardian">
                  Testar o meu catálogo grátis
                </Link>
                <Link
                  className="plan-cta secondary"
                  href="/services?offer=commerce-guardian#devis"
                >
                  Pedir o piloto acompanhado — 149 €
                </Link>
              </div>
            </section>
          ) : null}
        </article>

        <footer className="foot">
          <Link className="foot-link" href="/">
            Accueil
          </Link>
          {" · "}
          <Link className="foot-link" href="/guides">
            Guides
          </Link>
          {" · "}
          <Link className="foot-link" href="/en/guides" hrefLang="en">
            English guides
          </Link>
          {" · "}
          <Link className="foot-link" href="/commerce-guardian">
            Commerce Guardian
          </Link>
          {" · "}
          <PricingFooterLink />
        </footer>
      </main>
    </>
  );
}
