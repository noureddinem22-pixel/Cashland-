import { getAccountsPool } from "../lib/accounts/db.js";
import { createAccountsRepository } from "../lib/accounts/repository.js";
import { formatFinanceReport } from "../lib/finance/report.js";
import { summarizeFinance } from "../lib/finance/summary.js";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is required to read the billing ledger");
  process.exit(2);
}

const repository = createAccountsRepository({ getPool: getAccountsPool });
const [invoices, refunds, subscriptionCounts] = await Promise.all([
  repository.listInvoices({}),
  repository.listRefunds({}),
  repository.countSubscriptionsByStatus(),
]);
const summary = summarizeFinance({ invoices, refunds, subscriptionCounts });

if (process.argv.includes("--json")) {
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`);
} else {
  process.stdout.write(`${formatFinanceReport(summary)}\n`);
}
