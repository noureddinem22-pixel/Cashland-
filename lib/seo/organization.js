// Google's Organization structured data expects a logo and a reachable
// contact point, and reconciles the entity with legal identity and sameAs
// profiles. Every field comes from configuration: never invent an address.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_SAME_AS = 10;

const SOURCES = Object.freeze(["LEGAL_CONTACT_EMAIL", "BILLING_SALES_EMAIL"]);

export function resolveOrganizationContactEmail(env = process.env) {
  for (const key of SOURCES) {
    const value = String(env[key] || "").trim();
    if (EMAIL.test(value)) return value;
  }
  return null;
}

// Official profiles only: https URLs the owner explicitly lists. A wrong or
// invented sameAs is worse than none, so anything unparseable is dropped.
export function resolveOrganizationSameAs(env = process.env) {
  const urls = String(env.SEO_SAME_AS || "")
    .split(/[\s,]+/)
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:"
          ? parsed.toString().replace(/\/+$/, "")
          : null;
      } catch {
        return null;
      }
    })
    .filter(Boolean);
  return [...new Set(urls)].slice(0, MAX_SAME_AS);
}

export function buildOrganizationNode({
  siteUrl,
  contactEmail,
  sameAs,
  legal,
} = {}) {
  const base = String(siteUrl || "").replace(/\/+$/, "");
  const node = {
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: "DAHKA IA",
    alternateName: "DAHKA",
    url: `${base}/`,
    description:
      "Assistant IA conversationnel en français, anglais, arabe et darija algérienne, avec des applications métier pour l'e-commerce et les services.",
    knowsLanguage: ["fr", "en", "ar", "ar-DZ"],
    logo: {
      "@type": "ImageObject",
      url: `${base}/icon.png`,
      width: 512,
      height: 512,
    },
  };

  const email = String(contactEmail || "").trim();
  if (EMAIL.test(email)) {
    node.contactPoint = {
      "@type": "ContactPoint",
      contactType: "customer support",
      email,
      availableLanguage: ["fr", "en", "ar"],
    };
  }

  const profiles = Array.isArray(sameAs)
    ? sameAs.filter((value) => /^https:\/\/[^\s]+$/.test(String(value || "")))
    : [];
  if (profiles.length > 0) node.sameAs = profiles.slice(0, MAX_SAME_AS);

  // Only a complete legal identity is published: half an identity is worse
  // than none for entity reconciliation.
  if (legal?.configured) {
    if (legal.name) node.legalName = legal.name;
    if (legal.address) {
      node.address = {
        "@type": "PostalAddress",
        streetAddress: legal.address,
        addressCountry: legal.country || "FR",
      };
    }
    if (legal.vat) node.vatID = legal.vat;
    if (legal.siret) node.taxID = legal.siret;
  }

  return node;
}
