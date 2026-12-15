import { writeFile } from "node:fs/promises";
import { getAccountsPool } from "../lib/accounts/db.js";
import { toInvoiceCsv } from "../lib/accounts/export.js";
import { createAccountsRepository } from "../lib/accounts/repository.js";

function arg(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? null : process.argv[index + 1];
}

const year = arg("--year");
const out = arg("--out");
const separator = arg("--sep") ?? ",";

if (year !== null && !/^\d{4}$/.test(year)) {
  console.error("--year expects a four-digit fiscal year");
  process.exit(2);
}
if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required to read the invoice ledger");
  process.exit(2);
}

const repository = createAccountsRepository({ getPool: getAccountsPool });
const rows = await repository.listInvoices({
  fiscalYear: year === null ? null : Number(year),
});
const csv = toInvoiceCsv(rows, { separator });

if (out) {
  await writeFile(out, csv, "utf8");
  console.error(`wrote ${rows.length} invoice(s) to ${out}`);
} else {
  process.stdout.write(csv);
}
