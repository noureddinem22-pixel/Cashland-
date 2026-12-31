import pg from "pg";
import { resolveDatabaseUrl } from "../db/connection.js";

const { Pool } = pg;
let poolInstance;

export function getAccountsPool() {
  const { url } = resolveDatabaseUrl();
  if (!url) {
    throw new Error("DATABASE_URL_NOT_CONFIGURED");
  }
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: url,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
      ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: true },
    });
    poolInstance.on("error", () => {});
  }
  return poolInstance;
}
