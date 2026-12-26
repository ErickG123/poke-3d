import { Pool, type PoolClient } from "pg";
import { attachDatabasePool } from "@vercel/functions";

let pool: Pool | undefined;
export function database(): Pool {
  if (!process.env.DATABASE_URL) throw Error("DATABASE_URL não configurada");
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 3,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 10000,
      statement_timeout: 8000,
    });
    if (process.env.VERCEL) attachDatabasePool(pool);
  }
  return pool;
}
export async function transaction<T>(
  run: (client: PoolClient) => Promise<T>,
): Promise<T> {
  const client = await database().connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
export async function rateLimit(key: string, limit: number) {
  const row = (
    await database().query(
      `INSERT INTO rate_windows(key,count,expires_at) VALUES ($1,1,now()+interval '1 minute')
    ON CONFLICT(key) DO UPDATE SET count=CASE WHEN rate_windows.expires_at<=now() THEN 1 ELSE rate_windows.count+1 END,
    expires_at=CASE WHEN rate_windows.expires_at<=now() THEN now()+interval '1 minute' ELSE rate_windows.expires_at END RETURNING count`,
      [key],
    )
  ).rows[0];
  return Number(row.count) <= limit;
}
