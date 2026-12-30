import { formatAmount } from "../billing/format.js";

const COLUMNS = [
  ["Devise", 8, "left"],
  ["Factures", 8, "right"],
  ["Facturé", 14, "right"],
  ["Encaissé", 14, "right"],
  ["Dû", 14, "right"],
  ["Remboursé", 14, "right"],
  ["Net", 14, "right"],
];

function cell(value, width, align) {
  const text = String(value);
  return align === "right" ? text.padStart(width) : text.padEnd(width);
}

function row(values) {
  return COLUMNS.map(([, width, align], index) => cell(values[index] ?? "", width, align))
    .join("  ")
    .trimEnd();
}

export function formatFinanceReport(summary) {
  const lines = ["DAHKA — rapport financier (registre des factures)", ""];

  if (!summary.currencies.length) {
    lines.push("Aucune facture ni aucun remboursement enregistré.");
    lines.push("Revenu prouvé : non (le registre est vide, rien n'est estimé).");
  } else {
    lines.push(row(COLUMNS.map(([label]) => label)));
    for (const entry of summary.currencies) {
      lines.push(
        row([
          entry.currency,
          entry.invoiceCount,
          formatAmount(entry.billedCents, entry.currency),
          formatAmount(entry.paidCents, entry.currency),
          formatAmount(entry.dueCents, entry.currency),
          formatAmount(entry.refundedCents, entry.currency),
          formatAmount(entry.netCents, entry.currency),
        ]),
      );
    }
    lines.push("");
    if (summary.mixedCurrencies) {
      lines.push(
        "Plusieurs devises : les montants restent séparés, aucune somme croisée.",
      );
    }
    lines.push(
      `Revenu prouvé : ${summary.proven ? "oui" : "non"} (montant encaissé non nul).`,
    );
  }

  const { counts } = summary;
  lines.push(
    `Factures : ${counts.invoices} · Remboursements : ${counts.refunds} · ` +
      `Abonnements : ${counts.activeSubscriptions} actifs, ` +
      `${counts.canceledSubscriptions} annulés, ${counts.subscriptions} au total`,
  );
  return lines.join("\n");
}
