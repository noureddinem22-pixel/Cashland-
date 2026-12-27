import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { fetchCatalog } from "../../lib/catalog/feed.js";
import {
  catalogOutboundUrl,
  catalogPriceLabel,
} from "../../lib/catalog/view.js";
import { LOCALE_COOKIE, normalizeLocale, getLocaleDirection } from "../../lib/i18n/locales.js";
import { getMessages } from "../../lib/i18n/messages.js";
import LocaleSwitcher from "../locale-switcher.js";
import CatalogTracker from "./catalog-tracker.js";
import ProductLink from "./product-link.js";

export const dynamic = "force-dynamic";
export const maxDuration = 15;

async function currentLocale() {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function generateMetadata() {
  const messages = getMessages(await currentLocale());
  const configured = Boolean(process.env.CLIC_DINO_FEED_URL?.trim());
  return {
    title: messages.catalog.metaTitle,
    description: messages.catalog.metaDescription,
    alternates: { canonical: "/produits" },
    robots: { index: configured, follow: configured },
    openGraph: {
      title: messages.catalog.metaTitle,
      description: messages.catalog.metaDescription,
      url: "/produits",
      type: "website",
    },
  };
}

export default async function ProductsPage() {
  const locale = await currentLocale();
  const messages = getMessages(locale);

  let catalog;
  try {
    catalog = await fetchCatalog();
  } catch {
    catalog = { configured: true, products: [], failed: true };
  }
  if (!catalog.configured) notFound();

  const products = catalog.products;

  return (
    <main id="contenu" tabIndex={-1} className="shell catalog" lang={locale === "dz" ? "ar-DZ" : locale} dir={getLocaleDirection(locale)}>
      <CatalogTracker locale={locale} count={products.length} />
      <header className="top">
        <Link className="brand" href="/">
          {messages.brand}
        </Link>
        <div className="top-actions">
          <LocaleSwitcher />
          <span className="pill">{messages.catalog.eyebrow}</span>
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">{messages.catalog.eyebrow}</p>
        <h1>{messages.catalog.title}</h1>
        <p className="muted">{messages.catalog.subtitle}</p>
        <p className="notice">{messages.catalog.disclosure}</p>
      </section>

      {catalog.failed ? (
        <p className="banner banner-warning" role="status">
          {messages.catalog.unavailable}
        </p>
      ) : null}

      {!catalog.failed && products.length === 0 ? (
        <p className="notice">{messages.catalog.empty}</p>
      ) : null}

      {products.length > 0 ? (
        <section className="products">
          {products.map((product) => {
            const outbound = catalogOutboundUrl(product);
            return (
              <article className="product" key={product.id}>
                {product.brand ? (
                  <p className="product-brand">{product.brand}</p>
                ) : null}
                <h2>{product.title}</h2>
                <p className="product-price">
                  {catalogPriceLabel(product.price, product.currency, locale)}
                </p>
                {product.description ? (
                  <p className="muted">{product.description}</p>
                ) : null}
                {product.inStock ? (
                  outbound ? (
                    <ProductLink href={outbound} product={product.id}>
                      {messages.catalog.viewOffer}
                    </ProductLink>
                  ) : (
                    <p className="notice">{messages.catalog.linkPending}</p>
                  )
                ) : (
                  <p className="notice">{messages.catalog.outOfStock}</p>
                )}
              </article>
            );
          })}
        </section>
      ) : null}

      <footer className="foot">
        <Link className="foot-link" href="/">
          {messages.catalog.back}
        </Link>{" "}
        <Link className="foot-link" href="/pricing">
          {messages.footer.pricing}
        </Link>{" "}
        <Link className="foot-link" href="/transparence-affiliation">
          {messages.footer.affiliate}
        </Link>
      </footer>
    </main>
  );
}
