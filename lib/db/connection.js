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

// Un code SQLSTATE (5 caractères) est un diagnostic publiable : 42501 privilège
// refusé, 42P01 table absente, 28P01/08006 connexion impossible, XX000 erreur du
// pooler. Le message du pilote, lui, peut contenir une chaîne de connexion : il
// reste dans les journaux serveur et n'est jamais renvoyé au client.
export function sqlStateCode(error) {
  const code = typeof error?.code === "string" ? error.code : "";
  return /^[0-9A-Z]{5}$/.test(code) ? code : "UNKNOWN";
}
