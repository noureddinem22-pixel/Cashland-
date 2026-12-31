// Search Console ownership proof. The token is published in the page source by
// design, so it is configuration, not a secret; an invalid value is ignored
// rather than emitted as a broken meta tag.
const TOKEN = /^[A-Za-z0-9_-]{16,128}$/;

export function getSiteVerification(env = process.env) {
  const google = String(env.GOOGLE_SITE_VERIFICATION || "").trim();
  return TOKEN.test(google) ? { google } : {};
}
