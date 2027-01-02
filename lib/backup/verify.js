// Pure helpers for the backup/restore verification drill. No I/O here so the
// comparison logic is testable without a database.

import { resolvePostgresSsl } from "../leads-store.js";

export function resolveDbConfig(env = process.env) {
  if (env.DATABASE_URL) {
    return { connectionString: env.DATABASE_URL };
  }
  if (!env.PGHOST) return null;
  return {
    host: env.PGHOST,
    port: Number(env.PGPORT || 5432),
    user: env.PGUSER || "postgres",
    password: env.PGPASSWORD || "",
    database: env.PGDATABASE || "dahka_test",
  };
}

// The drill talks to the same database as the application, so it asks the same
// function for the TLS decision. Without it the node client opened a plaintext
// connection to a TLS-only server (Supabase answers "SSL required").
export function clientConfig(config, env = process.env) {
  if (!config) return null;
  if (config.connectionString) {
    const { connectionString, ssl } = resolvePostgresSsl(env, config.connectionString);
    return { connectionString, ssl };
  }
  const { ssl } = resolvePostgresSsl(env, "postgres://placeholder.invalid/db");
  return { ...config, ssl };
}

// libpq equivalent of the same decision, for pg_dump/pg_restore.
export function pgSslMode(ssl) {
  if (ssl === false) return "disable";
  if (!ssl || ssl.rejectUnauthorized === false) return "require";
  return "verify-full";
}

export function targetDatabase(config) {
  if (!config) return null;
  if (config.connectionString) {
    const path = new URL(config.connectionString).pathname.replace(/^\//, "");
    return decodeURIComponent(path);
  }
  return config.database;
}

export function adminConfig(config, maintenanceDatabase = "postgres") {
  if (config.connectionString) {
    const url = new URL(config.connectionString);
    url.pathname = `/${maintenanceDatabase}`;
    return { connectionString: url.toString() };
  }
  return { ...config, database: maintenanceDatabase };
}

export function discreteConfig(config) {
  if (!config.connectionString) {
    return {
      host: config.host,
      port: String(config.port),
      user: config.user,
      password: config.password || "",
      database: config.database,
    };
  }
  const url = new URL(config.connectionString);
  return {
    host: url.hostname,
    port: url.port || "5432",
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.replace(/^\//, "")),
  };
}

export function tempDatabaseName(database, now = Date.now()) {
  const stamp = new Date(now).toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
  return `${database}_restore_${stamp}`;
}

export function quoteIdent(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

export function compareTableCounts(source, restored) {
  const sourceMap = new Map(source.map((row) => [row.table, row.count]));
  const restoredMap = new Map(restored.map((row) => [row.table, row.count]));
  const missing = [];
  const extra = [];
  const mismatched = [];

  for (const [table, count] of sourceMap) {
    if (!restoredMap.has(table)) {
      missing.push(table);
    } else if (restoredMap.get(table) !== count) {
      mismatched.push({ table, source: count, restored: restoredMap.get(table) });
    }
  }
  for (const table of restoredMap.keys()) {
    if (!sourceMap.has(table)) extra.push(table);
  }

  return {
    ok: missing.length === 0 && extra.length === 0 && mismatched.length === 0,
    missing,
    extra,
    mismatched,
  };
}
