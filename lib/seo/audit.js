// Offline audit of the signals Google reads to crawl, index and rank the site.
// Everything here is pure: callers pass the data (sitemap entries, robots config,
// page file list, JSON-LD documents) and get a list of problems back.

export const CHANGE_FREQUENCIES = Object.freeze([
  "always",
  "hourly",
  "daily",
  "weekly",
  "monthly",
  "yearly",
  "never",
]);

const PAGE_FILE = "page.js";

function normalizePath(value) {
  const raw = String(value || "/").trim() || "/";
  const withSlash = raw.startsWith("/") ? raw : `/${raw}`;
  const trimmed = withSlash.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// "app/es/guides/[slug]/page.js" -> "/es/guides/*". Route groups are invisible
// to the URL, so they are dropped the same way Next.js drops them.
export function routePatternFromFile(relativeFile) {
  const segments = String(relativeFile)
    .replace(/\\/g, "/")
    .split("/")
    .filter(Boolean);
  if (segments[segments.length - 1] !== PAGE_FILE) return null;
  const route = segments
    .slice(0, -1)
    .filter((segment) => !(segment.startsWith("(") && segment.endsWith(")")))
    .map((segment) => (segment.startsWith("[") ? "*" : segment));
  return route.length ? `/${route.join("/")}` : "/";
}

export function matchRoutePattern(pattern, path) {
  if (pattern === path) return true;
  if (!pattern.includes("*")) return false;
  const regex = new RegExp(`^${pattern.split("*").map(escapeRegExp).join("[^/]+")}$`);
  return regex.test(path);
}

export function listRoutePatterns(files) {
  return files.map(routePatternFromFile).filter((pattern) => pattern !== null);
}

export function hasPageForPath(patterns, path) {
  return patterns.some((pattern) => matchRoutePattern(pattern, path));
}

// A sitemap must only advertise URLs a crawler can fetch as a 200 page.
export function auditSitemap(entries, { patterns = [], siteUrl } = {}) {
  const problems = [];
  const seen = new Set();

  for (const entry of entries || []) {
    const raw = String(entry?.url || "");
    let parsed = null;
    try {
      parsed = new URL(raw);
    } catch {
      problems.push({ code: "SITEMAP_INVALID_URL", detail: raw });
      continue;
    }
    if (parsed.protocol !== "https:") {
      problems.push({ code: "SITEMAP_NOT_HTTPS", detail: raw });
    }
    if (siteUrl && parsed.origin !== new URL(siteUrl).origin) {
      problems.push({
        code: "SITEMAP_FOREIGN_ORIGIN",
        detail: `${raw} != ${new URL(siteUrl).origin}`,
      });
    }

    const path = normalizePath(parsed.pathname);
    if (path === "/api" || path.startsWith("/api/")) {
      problems.push({ code: "SITEMAP_API_INCLUDED", detail: path });
    }
    if (seen.has(raw)) {
      problems.push({ code: "SITEMAP_DUPLICATE_URL", detail: raw });
    }
    seen.add(raw);

    if (
      entry.priority !== undefined &&
      (typeof entry.priority !== "number" || entry.priority < 0 || entry.priority > 1)
    ) {
      problems.push({ code: "SITEMAP_INVALID_PRIORITY", detail: `${path}: ${entry.priority}` });
    }
    if (
      entry.changeFrequency !== undefined &&
      !CHANGE_FREQUENCIES.includes(entry.changeFrequency)
    ) {
      problems.push({
        code: "SITEMAP_INVALID_CHANGE_FREQUENCY",
        detail: `${path}: ${entry.changeFrequency}`,
      });
    }
    if (patterns.length && !hasPageForPath(patterns, path)) {
      problems.push({ code: "SITEMAP_MISSING_PAGE", detail: path });
    }

    const languages = entry.alternates?.languages;
    if (languages) {
      const codes = Object.keys(languages);
      if (codes.length > 1 && !languages["x-default"]) {
        problems.push({ code: "SITEMAP_MISSING_X_DEFAULT", detail: path });
      }
      for (const code of codes) {
        if (!/^https:\/\/\S+$/.test(String(languages[code] || ""))) {
          problems.push({ code: "SITEMAP_RELATIVE_HREFLANG", detail: `${path} ${code}` });
        }
      }
    }
  }

  return problems;
}

function stamp(entries) {
  return (entries || []).map((entry) =>
    entry.lastModified ? new Date(entry.lastModified).toISOString() : null,
  );
}

// Google ignores an unreliable lastmod, so stamping "now" on every URL on every
// request advertises no recrawl information at all. Two builds must agree.
export function auditLastModified(entries, { secondEntries } = {}) {
  const problems = [];
  const first = stamp(entries);

  if (secondEntries) {
    const second = stamp(secondEntries);
    if (
      first.length === second.length &&
      first.some((value, index) => value !== second[index])
    ) {
      problems.push({
        code: "SITEMAP_UNSTABLE_LAST_MODIFIED",
        detail: "lastModified changed between two identical builds",
      });
    }
  }

  const values = new Set(first.filter(Boolean));
  if (values.size > 1) {
    problems.push({
      code: "SITEMAP_INCONSISTENT_LAST_MODIFIED",
      detail: `${values.size} distinct timestamps`,
    });
  }
  for (const value of values) {
    if (new Date(value).getTime() > Date.now() + 60_000) {
      problems.push({ code: "SITEMAP_FUTURE_LAST_MODIFIED", detail: value });
    }
  }
  return problems;
}

export function auditRobots(config, { siteUrl } = {}) {
  const problems = [];
  const rules = Array.isArray(config?.rules)
    ? config.rules
    : [config?.rules].filter(Boolean);
  if (!rules.length) {
    problems.push({ code: "ROBOTS_NO_RULES", detail: "robots() returned no rule" });
  }

  const disallow = rules.flatMap((rule) =>
    (Array.isArray(rule?.disallow) ? rule.disallow : [rule?.disallow]).filter(Boolean),
  );
  if (!disallow.some((entry) => normalizePath(entry) === "/api")) {
    problems.push({ code: "ROBOTS_API_ALLOWED", detail: "/api/ is crawlable" });
  }

  const sitemapUrl = String(config?.sitemap || "");
  if (!/^https:\/\/\S+\.xml$/.test(sitemapUrl)) {
    problems.push({ code: "ROBOTS_BAD_SITEMAP", detail: sitemapUrl || "(missing)" });
  } else if (siteUrl && new URL(sitemapUrl).origin !== new URL(siteUrl).origin) {
    problems.push({ code: "ROBOTS_FOREIGN_SITEMAP", detail: sitemapUrl });
  }

  return problems;
}

export function auditJsonLd(documents) {
  const problems = [];
  for (const document of documents || []) {
    const label = document?.label || "jsonld";
    let parsed = document?.value;
    if (typeof parsed === "string") {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        problems.push({ code: "JSONLD_INVALID_JSON", detail: label });
        continue;
      }
    }
    if (!parsed || typeof parsed !== "object") {
      problems.push({ code: "JSONLD_NOT_AN_OBJECT", detail: label });
      continue;
    }
    if (parsed["@context"] !== "https://schema.org") {
      problems.push({ code: "JSONLD_MISSING_CONTEXT", detail: label });
    }
    if (/aggregateRating|ratingValue|reviewCount|"review"/i.test(JSON.stringify(parsed))) {
      problems.push({ code: "JSONLD_FAKE_RATING", detail: label });
    }

    const nodes = Array.isArray(parsed["@graph"]) ? parsed["@graph"] : [parsed];
    for (const node of nodes) {
      for (const [key, value] of Object.entries(node || {})) {
        const urlField = key === "url" || key === "@id" || key === "logo" || key === "image";
        if (urlField && typeof value === "string" && value.startsWith("/")) {
          problems.push({ code: "JSONLD_RELATIVE_URL", detail: `${label} ${key}=${value}` });
        }
      }
    }
  }
  return problems;
}

// A page whose metadata sets `robots: { index: false }` must never be advertised.
export function auditIndexability(entries, pageSources) {
  const problems = [];
  const listed = new Set(
    (entries || []).map((entry) => normalizePath(new URL(entry.url).pathname)),
  );
  for (const page of pageSources || []) {
    if (!/index:\s*false/.test(String(page.source || ""))) continue;
    const pattern = routePatternFromFile(page.file);
    if (!pattern) continue;
    for (const path of listed) {
      if (matchRoutePattern(pattern, path)) {
        problems.push({ code: "SITEMAP_NOINDEX_CONFLICT", detail: path });
      }
    }
  }
  return problems;
}

export function summarize(problems) {
  const counts = new Map();
  for (const problem of problems || []) {
    counts.set(problem.code, (counts.get(problem.code) || 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([code, count]) => ({ code, count }));
}

const ORGANIZATION_FIELDS = ["name", "url", "logo"];

// Google reconciles the Organization entity from these fields; a missing logo
// or a relative URL silently loses the rich result, and an unverified sameAs
// poisons the entity.
export function auditOrganization(documents) {
  const problems = [];
  const nodes = [];
  const collect = (value) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(collect);
      return;
    }
    if (value["@type"] === "Organization") nodes.push(value);
    if (Array.isArray(value["@graph"])) value["@graph"].forEach(collect);
  };
  for (const document of documents || []) {
    let parsed = document?.value;
    if (typeof parsed === "string") {
      try {
        parsed = JSON.parse(parsed);
      } catch {
        continue;
      }
    }
    collect(parsed);
  }

  if (nodes.length === 0) {
    problems.push({ code: "ORG_NODE_MISSING", detail: "aucun nœud Organization" });
    return problems;
  }

  for (const node of nodes) {
    for (const field of ORGANIZATION_FIELDS) {
      if (!node[field]) {
        problems.push({ code: "ORG_FIELD_MISSING", detail: field });
      }
    }
    const logoUrl = typeof node.logo === "string" ? node.logo : node.logo?.url;
    if (logoUrl && !/^https:\/\//.test(logoUrl)) {
      problems.push({ code: "ORG_LOGO_RELATIVE", detail: String(logoUrl) });
    }
    if (node.url && !/^https:\/\//.test(String(node.url))) {
      problems.push({ code: "ORG_URL_RELATIVE", detail: String(node.url) });
    }
    for (const profile of Array.isArray(node.sameAs) ? node.sameAs : []) {
      if (!/^https:\/\/[^\s]+$/.test(String(profile))) {
        problems.push({ code: "ORG_SAME_AS_INVALID", detail: String(profile) });
      }
    }
    if (node.address && !node.address.streetAddress) {
      problems.push({ code: "ORG_ADDRESS_INCOMPLETE", detail: node.address["@type"] });
    }
  }
  return problems;
}
