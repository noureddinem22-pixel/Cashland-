// Lecture serveur des revenus mesurés dans `dahka_billing.invoice_ledger`.
//
// Fail-soft par construction : une base absente ou en panne ne devient jamais
// un zéro affiché comme un résultat, elle devient `unmeasured` avec un motif
// stable. Le pool reste injectable pour que les tests exercent le vrai code.

import { getAccountsPool } from "../accounts/db.js";
import { isAccountsEnabled } from "../accounts/flags.js";
import { createAccountsRepository } from "../accounts/repository.js";
import { measureRevenue } from "./measured.js";

export const LEDGER_SOURCE = "dahka_billing.invoice_ledger";
export const REVENUE_STORE_NOT_CONFIGURED = "REVENUE_STORE_NOT_CONFIGURED";
export const REVENUE_STORE_UNAVAILABLE = "REVENUE_STORE_UNAVAILABLE";

export async function readMeasuredRevenue({ env = process.env, repository = null } = {}) {
  let repo = repository;
  if (!repo) {
    if (!isAccountsEnabled(env)) {
      return {
        ...measureRevenue({ available: false, source: LEDGER_SOURCE }),
        reason: REVENUE_STORE_NOT_CONFIGURED,
      };
    }
    repo = createAccountsRepository({ getPool: getAccountsPool });
  }

  try {
    const [invoices, refunds] = await Promise.all([
      repo.listInvoices({}),
      repo.listRefunds({}),
    ]);
    return measureRevenue({ invoices, refunds, available: true, source: LEDGER_SOURCE });
  } catch {
    return {
      ...measureRevenue({ available: false, source: LEDGER_SOURCE }),
      reason: REVENUE_STORE_UNAVAILABLE,
    };
  }
}
