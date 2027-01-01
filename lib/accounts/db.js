import pg from "pg";
import { resolveDatabaseUrl } from "../db/connection.js";
import { resolvePostgresSsl } from "../leads-store.js";

const { Pool } = pg;
let poolInstance;

export function getAccountsPool() {
  const { url } = resolveDatabaseUrl();
  if (!url) {
    throw new Error("DATABASE_URL_NOT_CONFIGURED");
  }
  if (!poolInstance) {
    const { connectionString, ssl } = resolvePostgresSsl(process.env, url);
    poolInstance = new Pool({
      connectionString,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
      ssl,
    });
    poolInstance.on("error", () => {});
  }
  return poolInstance;
}
