// English SEO guides for DAHKA Commerce Guardian.
// Honest content: no invented statistics, examples are typical situations,
// prices limited to the proven offer (free diagnostic, €149 pilot).
// The tool detects and advises; it never modifies the store and the CSV
// analysis runs in the merchant's browser. Each article pairs with its
// French original through `frSlug` for reciprocal hreflang.

export const GUIDES_INDEX_EN = Object.freeze({
  title: "E-commerce catalogue quality guides",
  metaTitle: "E-commerce catalogue quality guides | DAHKA Commerce Guardian",
  metaDescription:
    "Catalogue errors, duplicate SKUs, incomplete product listings: practical guides to check the quality of your Shopify or SME catalogue, with a free check that needs no store access.",
  lead: "Practical guides on the silent errors hiding in e-commerce catalogues — and how to check them for free, without giving access to your store.",
});

export const GUIDE_ARTICLES_EN = Object.freeze([
  Object.freeze({
    slug: "ecommerce-catalogue-errors",
    frSlug: "erreurs-catalogue-e-commerce",
    eyebrow: "Commerce Guardian guide",
    title: "E-commerce catalogue errors: the 7 nobody notices (and how to check them)",
    metaTitle: "E-commerce catalogue errors: the 7 nobody notices",
    metaDescription:
      "Duplicate SKUs, out-of-stock products still visible, listings without photos… The most common catalogue errors on Shopify and SME stores, and a free check to verify yours in a few minutes, with no store access.",
    keywords: [
      "ecommerce catalogue errors",
      "Shopify catalogue quality",
      "catalogue audit",
      "incomplete product listings",
    ],
    lead: "An e-commerce catalogue does not break all at once. It accumulates small errors, import after import, season after season: a product duplicated during an update, a listing created in a hurry without a photo, stock that hit zero but is still shown for sale. None of these errors triggers an alert in Shopify or PrestaShop. They show up in cancelled orders, support questions and abandoned carts — without ever naming themselves.",
    ctaLabel: "Check my catalogue for free",
    sections: [
      {
        heading: "The 7 errors nobody notices",
        list: [
          {
            title: "The duplicate SKU.",
            body: "Two products share the same reference: order picking hesitates, stock drifts, inventory becomes wrong.",
          },
          {
            title: "The missing SKU.",
            body: "Without a reference, the product cannot be tracked in exports, marketplace feeds or accounting.",
          },
          {
            title: "Out of stock but still visible.",
            body: "Zero stock, product still buyable: the customer orders, you cancel, and they do not always come back.",
          },
          {
            title: "The listing without a photo.",
            body: "A product with no image in a results grid is an invisible product.",
          },
          {
            title: "The empty or copied description.",
            body: "Nothing to read, nothing to index, no reason to choose your listing over another.",
          },
          {
            title: "The inconsistent price.",
            body: "Compare-at price below the selling price, a price at zero, an abnormal gap between variants: the customer doubts, or takes advantage of the error.",
          },
          {
            title: "The duplicate or too-short title.",
            body: "Two listings with the same title compete inside your own store and in search engines.",
          },
        ],
      },
      {
        heading: "Why nobody sees them",
        paragraphs: [
          "Because a catalogue of a few hundred references cannot be proofread by hand, and the platforms' native reports talk about sales, not data quality. Catalogue quality control is a job of its own — exactly the one we automated.",
        ],
      },
      {
        heading: "Check your catalogue for free",
        paragraphs: [
          "DAHKA Commerce Guardian runs 14 checks on a CSV export of your catalogue: SKUs, prices, stock, images, descriptions, titles. The analysis runs in your browser: no access to your store, no file sent to a server. You get a health score and the 3 priority fixes, in plain language.",
        ],
      },
      {
        heading: "Conclusion",
        paragraphs: [
          "You do not need to rebuild your catalogue. You need to know which errors to fix first. The diagnostic is free; the guided pilot at €149 adds the full analysis, a prioritised fix plan and a follow-up review. No sales promise: proven errors, fixed in the right order.",
        ],
      },
    ],
  }),
  Object.freeze({
    slug: "missing-or-duplicate-sku-shopify",
    frSlug: "sku-manquant-ou-en-double-shopify",
    eyebrow: "Commerce Guardian guide",
    title: "Missing or duplicate SKU on Shopify: why it breaks your orders (and how to detect it)",
    metaTitle: "Missing or duplicate SKU on Shopify: how to detect it",
    metaDescription:
      "A duplicate or missing SKU is enough to distort stock, order picking and marketplace feeds. How to detect the problem references in your catalogue, for free and with no store access.",
    keywords: [
      "duplicate SKU Shopify",
      "missing product reference",
      "ecommerce SKU management",
      "catalogue duplicates",
    ],
    lead: "The SKU — the unique reference of every product and variant — is the silent backbone of a store. As long as it stays clean, everything works without anyone thinking about it. As soon as it degrades, problems appear everywhere except where you look for them.",
    ctaLabel: "Check my SKUs for free",
    sections: [
      {
        heading: "What a duplicate SKU actually causes",
        list: [
          {
            title: "Ambiguous order picking:",
            body: "two products, one reference. The picker chooses — sometimes the wrong one.",
          },
          {
            title: "Wrong stock:",
            body: "sales of one product decrement the other's stock; inventory no longer matches the shelf.",
          },
          {
            title: "Rejected or merged marketplace feeds:",
            body: "marketplaces identify your products by reference; a duplicate can merge two listings or get one refused.",
          },
          {
            title: "Incoherent exports and accounting:",
            body: "reports by reference become unusable.",
          },
        ],
      },
      {
        heading: "And the missing SKU?",
        paragraphs: [
          "Without a reference, the product exists in the store but nowhere else: no reliable tracking, no matching with the supplier, no clean history. It is often the sign of a listing created in an emergency and never finished — rarely the only error on that listing.",
        ],
      },
      {
        heading: "How to check without spending the day on it",
        paragraphs: [
          "Exporting the catalogue as CSV, sorting by SKU and hunting duplicates by eye works for 50 products. For 500, you need a tool. Commerce Guardian detects missing and duplicate SKUs among its 14 checks, with the product concerned and the corrective action in plain language for each issue. The analysis is local: your file stays in your browser.",
        ],
      },
      {
        heading: "Good habits so it does not happen again",
        paragraphs: [
          "A simple written naming convention (category + model + variant), never reusing a deleted SKU, and a check after every bulk import — that is where most duplicates are born.",
        ],
      },
      {
        heading: "Conclusion",
        paragraphs: [
          "A clean catalogue starts with clean references. Check yours for free; if the report reveals more than SKUs, the €149 pilot prioritises every fix with you.",
        ],
      },
    ],
  }),
  Object.freeze({
    slug: "incomplete-product-listings",
    frSlug: "fiches-produits-incompletes",
    eyebrow: "Commerce Guardian guide",
    title: "Incomplete product listings: photo, description, title — the quality check before you sell",
    metaTitle: "Incomplete product listings: the quality check before you sell",
    metaDescription:
      "Listings without photos, empty descriptions, duplicate titles: the flaws that make a product unsellable before price even matters. Checklist and free check of your Shopify or SME catalogue.",
    keywords: [
      "incomplete product listing",
      "optimise Shopify product page",
      "empty product description",
      "product listing quality",
    ],
    lead: "Before the price, before delivery, before the brand: the customer judges the listing. A missing photo, an empty description or a generic title is enough to move on to the next product — yours or a competitor's. These flaws are rarely deliberate; they are born from supplier imports and listings created in a hurry.",
    ctaLabel: "Check my listings for free",
    sections: [
      {
        heading: "The 5 most common listing flaws",
        list: [
          {
            title: "No photo",
            body: "(or a single blurry or generic one): the product visually disappears from the grid.",
          },
          {
            title: "Empty description:",
            body: "nothing to convince, nothing for search engines.",
          },
          {
            title: "Supplier description copied as-is:",
            body: "identical to every other store selling the same product.",
          },
          {
            title: "Duplicate title:",
            body: "two listings indistinguishable for the customer and for Google alike.",
          },
          {
            title: "Too-short or coded title:",
            body: "\"Item 1234\" says nothing to anyone and is never searched for.",
          },
        ],
      },
      {
        heading: "The 30-second listing quality checklist",
        paragraphs: [
          "Sharp photo specific to the product? A description that answers \"who is it for, what is it for, why this one\"? A unique, readable title with the word the customer types? Consistent price and variants? Stock up to date? If any answer is no, the listing is working against you.",
        ],
      },
      {
        heading: "Checking 500 listings at once",
        paragraphs: [
          "The manual checklist does not scale. Commerce Guardian applies this control to your whole catalogue from a CSV export: listings without images, empty or too-short descriptions and duplicate titles are part of the 14 checks, with an overall health score and priority fixes. Free, no store access, analysis in your browser.",
        ],
      },
      {
        heading: "Conclusion",
        paragraphs: [
          "Improving your listings does not start with rewriting 500 descriptions. It starts with knowing which ones are broken. The diagnostic is free; the €149 pilot turns the list into a prioritised fix plan, with a second pass to measure progress.",
        ],
      },
    ],
  }),
]);

export const GUIDE_SLUGS_EN = Object.freeze(
  GUIDE_ARTICLES_EN.map((article) => article.slug),
);

export function getGuideArticleEn(slug) {
  return GUIDE_ARTICLES_EN.find((article) => article.slug === slug) || null;
}

export function getGuideEnSlugForFr(frSlug) {
  const article = GUIDE_ARTICLES_EN.find((entry) => entry.frSlug === frSlug);
  return article ? article.slug : null;
}
