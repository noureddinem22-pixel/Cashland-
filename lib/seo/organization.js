// Google's Organization structured data expects a logo and a reachable
// contact point. Both must come from configuration: never invent an address.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const SOURCES = Object.freeze(["LEGAL_CONTACT_EMAIL", "BILLING_SALES_EMAIL"]);

export function resolveOrganizationContactEmail(env = process.env) {
  for (const key of SOURCES) {
    const value = String(env[key] || "").trim();
    if (EMAIL.test(value)) return value;
  }
  return null;
}

export function buildOrganizationNode({ siteUrl, contactEmail } = {}) {
  const base = String(siteUrl || "").replace(/\/+$/, "");
  const node = {
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: "DAHKA IA",
    url: `${base}/`,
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
  return node;
}
