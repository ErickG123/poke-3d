import { randomUUID, createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { Pool } from "pg";
import assert from "node:assert/strict";
const url = process.env.DATABASE_URL;
if (
  !url ||
  process.env.DATABASE_ENV !== "test" ||
  !["localhost", "127.0.0.1"].includes(new URL(url).hostname)
)
  throw Error("Use PostgreSQL descartável local e DATABASE_ENV=test.");
const admin = new Pool({ connectionString: url, max: 1 });
const schema = "rift_qa_" + randomUUID().replaceAll("-", "");
if (!/^rift_qa_[a-f0-9]{32}$/.test(schema)) throw Error("Schema inválido");
const scoped = new URL(url);
scoped.searchParams.set("options", "-c search_path=" + schema);
const db = new Pool({ connectionString: scoped.toString(), max: 1 });
const exec = promisify(execFile);
const dir = mkdtempSync(join(tmpdir(), "rift-migration-"));
const env = {
  ...process.env,
  DATABASE_ENV: "test",
  DATABASE_MIGRATION_URL: scoped.toString(),
};
let created = false;
async function run(args: string[]) {
  return exec(process.execPath, ["--import", "tsx", ...args], { env });
}
try {
  await admin.query("CREATE SCHEMA " + schema);
  created = true;
  // Simula uma instalação existente na versão 001.
  const sql = readFileSync("apps/server/migrations/001_online.sql", "utf8");
  await db.query(sql);
  await db.query(
    "CREATE TABLE schema_migrations(version text PRIMARY KEY,sha256 text NOT NULL,environment text NOT NULL,applied_at timestamptz DEFAULT now())",
  );
  await db.query(
    "INSERT INTO schema_migrations(version,sha256,environment) VALUES ($1,$2,'test')",
    ["001_online.sql", createHash("sha256").update(sql).digest("hex")],
  );
  await run(["tools/db-migrate.ts", "test"]);
  await run(["tools/db-migrate.ts", "test"]);
  assert.equal(
    Number(
      (await db.query("SELECT count(*) FROM schema_migrations")).rows[0].count,
    ),
    3,
  );
  const file = join(dir, "fixture.sqlite");
  const sqlite = new DatabaseSync(file);
  sqlite.exec(
    "CREATE TABLE profiles(id TEXT PRIMARY KEY,token_hash TEXT,rating INTEGER,played INTEGER); CREATE TABLE matches(id TEXT PRIMARY KEY,replay TEXT)",
  );
  sqlite
    .prepare("INSERT INTO profiles VALUES (?,?,?,?)")
    .run("Rift-fixture", "a".repeat(64), 1012, 1);
  sqlite.prepare("INSERT INTO matches VALUES (?,?)").run("match-fixture", "{}");
  sqlite.close();
  const dry = await run(["tools/db-import-sqlite.ts", file, "fixture"]);
  assert.ok(dry.stdout.includes("dry-run"));
  await run(["tools/db-import-sqlite.ts", file, "fixture", "--apply"]);
  await run(["tools/db-import-sqlite.ts", file, "fixture", "--apply"]);
  assert.equal(
    Number(
      (
        await db.query(
          "SELECT count(*) FROM legacy_archive WHERE source='fixture'",
        )
      ).rows[0].count,
    ),
    2,
  );
  assert.equal(
    (await db.query("SELECT rating FROM profiles WHERE name='Rift-fixture'"))
      .rows[0].rating,
    1012,
  );
  console.log(
    "PASS migration incremental, reaplicação, importação SQLite dry-run e verificação.",
  );
} finally {
  await db.end();
  if (created) await admin.query("DROP SCHEMA " + schema + " CASCADE");
  await admin.end();
  rmSync(dir, { recursive: true, force: true });
}
