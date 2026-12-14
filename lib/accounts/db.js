import pg from "pg";

const { Pool } = pg;
let poolInstance;

export function getAccountsPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL_NOT_CONFIGURED");
  }
  if (!poolInstance) {
    poolInstance = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
      ssl: process.env.DATABASE_SSL === "disable" ? false : { rejectUnauthorized: true },
    });
    poolInstance.on("error", () => {});
  }
  return poolInstance;
}
