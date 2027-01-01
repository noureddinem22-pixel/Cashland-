// A published lastmod is only worth something while it moves with the content.
// The date is configured, never generated per request (see lib/seo/sitemap.js),
// so a deploy can ship new pages while the sitemap keeps claiming an older date.
// Google eventually drops a lastmod it proves unreliable, which quietly costs
// recrawl priority on the money pages. This module compares the configured date
// with the last content commit so `npm run seo:lastmod` can say it out loud.

const DAY_MS = 24 * 60 * 60 * 1000;

function dayStart(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  );
}

/**
 * @param {string|Date|null} configured value published in the sitemap
 * @param {string|Date|null} contentCommit date of the last commit touching content
 * @returns {{status: "missing"|"invalid"|"unknown"|"fresh"|"stale", configured: Date|null, contentCommit: Date|null, daysBehind: number|null}}
 */
export function compareLastModified(configured, contentCommit) {
  const configuredDay = configured ? dayStart(configured) : null;
  const commitDay = contentCommit ? dayStart(contentCommit) : null;
  const configuredDate = configured ? new Date(configured) : null;
  const commitDate = contentCommit ? new Date(contentCommit) : null;

  if (!String(configured || "").trim()) {
    return {
      status: "missing",
      configured: null,
      contentCommit: commitDate,
      daysBehind: null,
    };
  }
  if (configuredDay === null) {
    return {
      status: "invalid",
      configured: configuredDate,
      contentCommit: commitDate,
      daysBehind: null,
    };
  }
  if (commitDay === null) {
    return {
      status: "unknown",
      configured: configuredDate,
      contentCommit: null,
      daysBehind: null,
    };
  }
  const daysBehind = Math.round((commitDay - configuredDay) / DAY_MS);
  return {
    status: daysBehind > 0 ? "stale" : "fresh",
    configured: configuredDate,
    contentCommit: commitDate,
    daysBehind,
  };
}
