export const OPEN_LEAD_STATUSES = Object.freeze(["new", "contacted", "qualified"]);
export const CLOSED_LEAD_STATUSES = Object.freeze(["won", "archived"]);

// The queue is what makes a stored lead actionable: its age, what was asked for,
// and the exact command that moves it. Pure, so the CLI and the tests share it.
export function buildLeadQueue(leads = [], { now = new Date() } = {}) {
  const rows = (Array.isArray(leads) ? leads : []).map((lead) => {
    const created = Date.parse(lead.created_at || "");
    const ageDays = Number.isFinite(created)
      ? Math.max(0, Math.floor((now.getTime() - created) / 86_400_000))
      : null;
    const status = lead.status || "new";
    return {
      reference: lead.reference || "",
      status,
      open: OPEN_LEAD_STATUSES.includes(status),
      ageDays,
      plan: lead.plan || "",
      offer: lead.offer || "",
      interval: lead.interval || "",
      currency: lead.currency || "",
      country: lead.country || "",
      name: lead.name || "",
      company: lead.company || "",
      email: lead.email || "",
      next: nextStatus(status),
    };
  });

  const counts = {};
  for (const status of [...OPEN_LEAD_STATUSES, ...CLOSED_LEAD_STATUSES]) {
    counts[status] = rows.filter((row) => row.status === status).length;
  }
  const total = rows.length;

  return {
    rows,
    open: rows.filter((row) => row.open),
    counts,
    total,
    conversion: total > 0 ? Math.round((counts.won / total) * 1000) / 10 : null,
  };
}

function nextStatus(status) {
  if (status === "new") return "contacted";
  if (status === "contacted") return "qualified";
  if (status === "qualified") return "won";
  return "";
}

export function formatLeadQueue(queue) {
  const lines = [
    `Leads : ${queue.total} · à traiter ${queue.open.length} · gagnés ${queue.counts.won}`,
    `  new ${queue.counts.new} · contacted ${queue.counts.contacted} · qualified ${queue.counts.qualified} · won ${queue.counts.won} · archived ${queue.counts.archived}` +
      (queue.conversion === null ? "" : ` · conversion ${queue.conversion} %`),
  ];

  if (queue.open.length === 0) {
    lines.push("", "Aucun lead à traiter.");
    return lines.join("\n");
  }

  lines.push("");
  for (const row of queue.open) {
    const age = row.ageDays === null ? "âge ?" : `${row.ageDays} j`;
    const who = row.company ? `${row.name} (${row.company})` : row.name;
    const ask = [row.plan, row.offer, row.interval].filter(Boolean).join(" ");
    const money = row.currency ? row.currency.toUpperCase() : "";
    lines.push(`${row.reference}  ${age}  ${row.status}  ${ask} ${money}`.trimEnd());
    lines.push(`  ${who} · ${row.email}`);
    lines.push(
      `  npm run leads:status -- --reference ${row.reference} --status ${row.next}`,
    );
  }
  lines.push(
    "",
    "Après encaissement : npm run license:issue -- --invoice --amount <unité mineure> --currency <devise> --email <acheteur> --lead <référence>",
  );
  return lines.join("\n");
}
