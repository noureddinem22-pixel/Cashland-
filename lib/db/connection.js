// One place that decides which connection string the server uses.
//
// Vercel's Postgres/Supabase integration publishes POSTGRES_URL (pooled) and
// POSTGRES_URL_NON_POOLING, while most of this repository documents DATABASE_URL.
// Reading only DATABASE_URL made a fully provisioned deployment look
// unconfigured: production reported leads storage as configured (it reads both)
// while the identity and API layers reported themselves closed.
//
// Order matters: an explicit DATABASE_URL always wins, so an operator can point
// the app at another database without touching the integration's variables.

const VARIABLE_ORDER = Object.freeze(["DATABASE_URL", "POSTGRES_URL"]);

export function resolveDatabaseUrl(env = process.env) {
  for (const name of VARIABLE_ORDER) {
    const url = String(env[name] || "").trim();
    if (url) return { url, source: name };
  }
  return { url: "", source: null };
}

export function isDatabaseConfigured(env = process.env) {
  return Boolean(resolveDatabaseUrl(env).url);
}
