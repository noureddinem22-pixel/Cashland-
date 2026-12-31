// Google Organization entity readiness — computed, never asserted.
//
// Every check reads configuration or the real SEO gate (auditOrganization),
// so the control tower can only report what Google would actually accept.
// No token value is ever returned: only booleans, codes and counts.

import { auditOrganization } from "../seo/audit.js";
import {
  buildOrganizationNode,
  resolveOrganizationContactEmail,
  resolveOrganizationSameAs,
} from "../seo/organization.js";
import { resolveSitemapLastModified } from "../seo/sitemap.js";
import { getSiteVerification } from "../seo/verification.js";
import { getLegalConfig } from "../legal/config.js";
import { getSiteUrl } from "../site.js";

const check = (code, ok, severity, owner, detail) => ({
  code,
  ok: Boolean(ok),
  severity,
  owner,
  detail,
});

// Deterministic: same env in, same verdict out. `documents` lets a caller audit
// a real rendered JSON-LD payload instead of the node rebuilt from env.
export function buildGoogleEntity({ env = process.env, siteUrl, documents } = {}) {
  const base = String(siteUrl || getSiteUrl(env)).replace(/\/+$/, "");
  const legal = getLegalConfig(env);
  const contactEmail = resolveOrganizationContactEmail(env);
  const sameAs = resolveOrganizationSameAs(env);
  const verification = getSiteVerification(env);
  const lastModified = resolveSitemapLastModified(env);

  const node = buildOrganizationNode({
    siteUrl: base,
    contactEmail,
    sameAs,
    legal,
  });
  const problems = auditOrganization(documents || [{ value: node }]);
  const problemCodes = [...new Set(problems.map((problem) => problem.code))].sort();

  const checks = [
    check(
      "ORG_NODE",
      Boolean(node["@id"]),
      "blocker",
      "agent",
      "Organization node built",
    ),
    check(
      "ORG_HTTPS",
      base.startsWith("https://"),
      "blocker",
      "owner",
      "absolute https site URL",
    ),
    check(
      "ORG_LOGO",
      /^https:\/\//.test(node.logo.url),
      "blocker",
      "agent",
      "absolute https logo",
    ),
    check(
      "ORG_CONTACT",
      Boolean(node.contactPoint),
      "warning",
      "owner",
      "LEGAL_CONTACT_EMAIL or BILLING_SALES_EMAIL",
    ),
    check(
      "ORG_SAME_AS",
      Array.isArray(node.sameAs) && node.sameAs.length > 0,
      "warning",
      "owner",
      "SEO_SAME_AS verified https profiles",
    ),
    check(
      "ORG_LEGAL_IDENTITY",
      legal.configured,
      "blocker",
      "owner",
      `${legal.missing.length} of 6 LEGAL_* values missing`,
    ),
    check(
      "GOOGLE_SITE_VERIFICATION",
      Boolean(verification.google),
      "warning",
      "owner",
      "GOOGLE_SITE_VERIFICATION meta",
    ),
    check(
      "SITEMAP_LASTMOD",
      Boolean(lastModified),
      "warning",
      "owner",
      "SITEMAP_LAST_MODIFIED ISO date",
    ),
    check(
      "STRUCTURED_DATA",
      problems.length === 0,
      "blocker",
      "agent",
      problemCodes.length ? problemCodes.join(", ") : "no audit problem",
    ),
  ];

  const ok = checks.filter((item) => item.ok).length;
  return {
    siteUrl: base,
    checks,
    ok,
    total: checks.length,
    readinessPercent: Math.round((ok / checks.length) * 100),
    blockers: checks.filter((item) => !item.ok && item.severity === "blocker"),
    warnings: checks.filter((item) => !item.ok && item.severity === "warning"),
    // Aggregate flags only: the payload stays free of configured values.
    entity: {
      hasContact: Boolean(node.contactPoint),
      sameAsCount: Array.isArray(node.sameAs) ? node.sameAs.length : 0,
      legalIdentity: legal.configured,
      verificationConfigured: Boolean(verification.google),
      lastModifiedConfigured: Boolean(lastModified),
    },
    problems: problemCodes,
  };
}
