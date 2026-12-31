// lastmod is optional in the sitemap protocol but Google drops it when it is
// unreliable. Stamping `new Date()` on every URL makes every request claim the
// whole site changed a second ago, which is worse than saying nothing: the
// deploy that actually shipped the content owns the date, so it is configured.
export function resolveSitemapLastModified(env = process.env) {
  const raw = String(env.SITEMAP_LAST_MODIFIED || "").trim();
  if (!raw) return null;
  const value = new Date(raw);
  return Number.isNaN(value.getTime()) ? null : value;
}
