import { retiredRedirects } from "./lib/seo/retired-pages.js";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    // Le micro reste fermé partout (valeur par défaut) et n'est ouvert qu'à
    // l'origine elle-même pour la dictée de /boalem ; l'utilisateur doit
    // toujours autoriser son navigateur.
    value: "camera=(), microphone=(self), geolocation=(), payment=()",
  },
];

if (process.env.NODE_ENV === "production") {
  securityHeaders.push({
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  });
}

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ["pg"],
  // Retired pages answer 301 instead of 404: the internal engineering journals
  // were consolidated into the measured financial flow (lib/seo/retired-pages.js).
  async redirects() {
    return retiredRedirects();
  },
  async headers() {
    return [
      { source: "/(.*)", headers: securityHeaders },
      // robots.txt already keeps crawlers out of /api/; this also stops an
      // explicitly fetched JSON answer from being indexed as a page.
      { source: "/api/(.*)", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
