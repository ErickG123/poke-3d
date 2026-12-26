import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { Pool } from "pg";

const [file, source, ...flags] = process.argv.slice(2);
if (!file || !source || !/^[a-z0-9-]{1,40}$/.test(source))
  throw Error("Uso · db:import-sqlite -- arquivo.sqlite origem [--apply]");
const apply = flags.includes("--apply");
if (
  apply &&
  (!process.env.DATABASE_MIGRATION_URL ||
    !["test", "development", "preview"].includes(
      process.env.DATABASE_ENV ?? "",
    ))
)
  throw Error(
    "Importação exige banco não produtivo e credencial de migration.",
  );
const sqlite = new DatabaseSync(file, { readOnly: true });
const tables: Record<string, string> = {
  profiles: "id",
  matches: "id",
  tournaments: "code",
  room_snapshots: "code",
  doubles_snapshots: "code",
};
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
function canonical(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => JSON.stringify(k) + ":" + canonical(v))
        .join(",") +
      "}"
    );
  return JSON.stringify(value);
}
function uuid(name: string) {
  const h = hash(source + ":" + name);
  return (
    h.slice(0, 8) +
    "-" +
    h.slice(8, 12) +
    "-5" +
    h.slice(13, 16) +
    "-a" +
    h.slice(17, 20) +
    "-" +
    h.slice(20, 32)
  );
}
const records: {
  domain: string;
  identity: string;
  payload: Record<string, unknown>;
  sha: string;
}[] = [];
try {
  for (const [table, key] of Object.entries(tables)) {
    if (
      !sqlite
        .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?")
        .get(table)
    )
      continue;
    for (const row of sqlite.prepare("SELECT * FROM " + table).all()) {
      const payload = JSON.parse(JSON.stringify(row)) as Record<
        string,
        unknown
      >;
      records.push({
        domain: table,
        identity: String(payload[key]),
        payload,
        sha: hash(canonical(payload)),
      });
    }
  }
} finally {
  sqlite.close();
}
if (!apply) {
  console.log(
    JSON.stringify(
      {
        mode: "dry-run",
        source,
        counts: Object.fromEntries(
          Object.keys(tables).map((t) => [
            t,
            records.filter((r) => r.domain === t).length,
          ]),
        ),
        digest: hash(
          records
            .map((r) => r.sha)
            .sort()
            .join(""),
        ),
      },
      null,
      2,
    ),
  );
} else {
  const pool = new Pool({
    connectionString: process.env.DATABASE_MIGRATION_URL,
    max: 1,
  });
  const c = await pool.connect();
  try {
    await c.query("BEGIN");
    const env = (
      await c.query("SELECT DISTINCT environment FROM schema_migrations")
    ).rows;
    if (env.length !== 1 || env[0].environment !== process.env.DATABASE_ENV)
      throw Error("Ambiente divergente");
    await c.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
      "sqlite-import:" + source,
    ]);
    for (const r of records) {
      const old = (
        await c.query(
          "SELECT sha256 FROM legacy_archive WHERE source=$1 AND domain=$2 AND identity=$3",
          [source, r.domain, r.identity],
        )
      ).rows[0];
      if (old && old.sha256 !== r.sha)
        throw Error("Identidade com conteúdo divergente");
      if (!old)
        await c.query(
          "INSERT INTO legacy_archive(source,domain,identity,payload,sha256) VALUES ($1,$2,$3,$4,$5)",
          [source, r.domain, r.identity, JSON.stringify(r.payload), r.sha],
        );
      if (r.domain === "profiles") {
        const p = r.payload;
        const id = uuid(String(p.id));
        const existing = (
          await c.query(
            "SELECT id,name,token_hash FROM profiles WHERE id=$1 OR token_hash=$2 OR name=$3",
            [id, p.token_hash, p.id],
          )
        ).rows;
        if (
          existing.length &&
          (existing.length !== 1 ||
            existing[0].id !== id ||
            existing[0].token_hash !== p.token_hash)
        )
          throw Error("Conflito de perfil");
        if (!existing.length)
          await c.query(
            "INSERT INTO profiles(id,name,token_hash,rating,played) VALUES ($1,$2,$3,$4,$5)",
            [id, p.id, p.token_hash, p.rating, p.played],
          );
      }
    }
    const count = Number(
      (
        await c.query("SELECT count(*) FROM legacy_archive WHERE source=$1", [
          source,
        ])
      ).rows[0].count,
    );
    if (count !== records.length) throw Error("Contagem divergente");
    const stored = (
      await c.query(
        "SELECT domain,identity,payload,sha256 FROM legacy_archive WHERE source=$1",
        [source],
      )
    ).rows;
    const expected = new Map(
      records.map((r) => [r.domain + ":" + r.identity, r.sha]),
    );
    for (const row of stored) {
      if (
        expected.get(row.domain + ":" + row.identity) !== row.sha256 ||
        hash(canonical(row.payload)) !== row.sha256
      )
        throw Error("Verificação de identidade ou hash divergente");
    }
    await c.query("COMMIT");
    console.log(
      JSON.stringify({
        mode: "applied",
        source,
        count,
        digest: hash(
          records
            .map((r) => r.sha)
            .sort()
            .join(""),
        ),
      }),
    );
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
    await pool.end();
  }
}
