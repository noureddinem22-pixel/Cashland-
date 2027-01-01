// Database readiness report: which of the committed migrations have already
// produced their relations on the database the server actually uses.
//
// The product learned this the hard way: production had POSTGRES_URL, so
// identity looked configured while `dahka_identity.accounts` did not exist and
// every registration answered ACCOUNT_STORE_ERROR. A report that reads the
// migrations themselves cannot drift from them.

// An unqualified `create table` lands in the connection's default schema, which
// is `public` for every role this repository uses. Ignoring that form made
// `0011_funnel_daily_counters.sql` invisible: the table existed, the doctor kept
// reporting the migration as missing and re-ran it on every `--apply`.
const CREATE_TABLE =
  /create\s+table\s+(?:if\s+not\s+exists\s+)?(?:([a-z_][a-z0-9_]*)\.)?([a-z_][a-z0-9_]*)/gi;

export function relationsOf(sql) {
  const relations = new Set();
  for (const match of String(sql).matchAll(CREATE_TABLE)) {
    const schema = (match[1] || "public").toLowerCase();
    relations.add(`${schema}.${match[2].toLowerCase()}`);
  }
  return [...relations].sort();
}

export function parseMigrations(files) {
  return files
    .map(({ name, sql }) => ({ name, relations: relationsOf(sql) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function missingMigrations(migrations, presentRelations) {
  const present = new Set(
    [...presentRelations].map((relation) => relation.toLowerCase()),
  );
  return migrations
    .filter((migration) => migration.relations.some((relation) => !present.has(relation)))
    .map((migration) => ({
      name: migration.name,
      missing: migration.relations.filter((relation) => !present.has(relation)),
    }));
}

export function renderReport({
  source,
  serverVersion,
  migrations,
  presentRelations,
  pending,
}) {
  const lines = [
    `base: ${source ? `lue depuis ${source}` : "aucune variable de connexion"}`,
    serverVersion ? `postgres: ${serverVersion}` : "postgres: inconnu",
    `migrations lues: ${migrations.length}`,
    `relations attendues: ${migrations.reduce((sum, m) => sum + m.relations.length, 0)}`,
    `relations présentes: ${presentRelations.length}`,
  ];
  if (!pending.length) {
    lines.push("état: à jour, toutes les migrations sont appliquées.");
  } else {
    lines.push(`état: ${pending.length} migration(s) non appliquée(s).`);
    for (const item of pending) {
      lines.push(`  - ${item.name} : manque ${item.missing.join(", ")}`);
    }
    lines.push("prochaine étape: npm run db:doctor -- --apply");
  }
  return lines.join("\n");
}
