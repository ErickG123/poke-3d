import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import pg from "pg";

const environment = process.argv[2];
if (
  !["development", "test", "preview", "production"].includes(environment) ||
  process.env.DATABASE_ENV !== environment ||
  !process.env.DATABASE_MIGRATION_URL
)
  throw Error(
    "Informe ambiente e DATABASE_ENV iguais, e DATABASE_MIGRATION_URL dedicado.",
  );
const client = new pg.Client({
  connectionString: process.env.DATABASE_MIGRATION_URL,
  connectionTimeoutMillis: 5000,
  statement_timeout: 30000,
});
await client.connect();
try {
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(72409131)");
  await client.query(
    "CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, sha256 text NOT NULL, environment text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  const previous = await client.query(
    "SELECT version, sha256, environment FROM schema_migrations",
  );
  if (previous.rows.some((r) => r.environment !== environment))
    throw Error("Ambiente do banco divergente");
  for (const file of readdirSync("apps/server/migrations")
    .filter((f) => /^\d+_.*\.sql$/.test(f))
    .sort()) {
    const sql = readFileSync("apps/server/migrations/" + file, "utf8");
    const hash = createHash("sha256").update(sql).digest("hex");
    const old = previous.rows.find((r) => r.version === file);
    if (old && old.sha256 !== hash) throw Error("Migration alterada: " + file);
    if (old) continue;
    await client.query(sql);
    await client.query(
      "INSERT INTO schema_migrations(version,sha256,environment) VALUES ($1,$2,$3)",
      [file, hash, environment],
    );
    console.log("Aplicada", file);
  }
  await client.query("COMMIT");
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
