import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";
import {
  ApiError,
  authenticate,
  availableCatalogs,
  command,
  createProfile,
  readRoom,
  replayRoom,
  compatibleCatalog,
} from "./cloud-rooms";
import { database, rateLimit } from "./cloud-db";
import { doublesCommand, doublesReplay, readDoubles } from "./cloud-doubles";
import { tournamentAction } from "./cloud-tournaments";
import {
  CatalogRefSchema,
  catalogOf,
  sameCatalog,
} from "../../../packages/catalog/src/index";
import { createBattle } from "../../../packages/battle-engine/src/index";

export function validOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin || !req.headers.host) return false;
  try {
    const url = new URL(origin);
    return (
      url.host === req.headers.host &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" &&
          /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(url.host)))
    );
  } catch {
    return false;
  }
}
export function bearer(req: IncomingMessage) {
  return req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
}
async function body(req: IncomingMessage): Promise<unknown> {
  const parsed = (req as IncomingMessage & { body?: unknown }).body;
  if (parsed !== undefined) {
    if (Buffer.byteLength(JSON.stringify(parsed)) > 32768)
      throw new ApiError(413, "Corpo excede limite");
    return typeof parsed === "string" ? JSON.parse(parsed) : parsed;
  }
  let size = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    const data = Buffer.from(chunk);
    size += data.length;
    if (size > 32768) throw new ApiError(413, "Corpo excede limite");
    chunks.push(data);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}
const Team = z.object({
  id: z.string().uuid(),
  catalog: CatalogRefSchema,
  name: z.string().trim().min(1).max(60).default("Formação"),
  team: z.array(z.string().max(64)).min(1).max(3),
});
export async function cloudHttp(req: IncomingMessage, res: ServerResponse) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const reply = (status: number, data: unknown) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  try {
    const url = new URL(req.url ?? "/", "http://localhost");
    const path = url.pathname;
    if (req.method === "POST" || req.method === "DELETE") {
      if (!validOrigin(req)) throw new ApiError(403, "Origem inválida");
      if (
        req.headers["content-type"] &&
        !req.headers["content-type"].startsWith("application/json")
      )
        throw new ApiError(415, "Use JSON");
    }
    if (
      req.method === "GET" &&
      (path === "/api/health" || path === "/api/ready")
    ) {
      await database().query("SELECT 1 FROM schema_migrations LIMIT 1");
      return reply(200, { status: "ok", version: "0.1.0" });
    }
    if (req.method === "GET" && path === "/api/catalogs")
      return reply(200, availableCatalogs());
    if (req.method === "POST" && path === "/api/profile") {
      const forwarded = process.env.VERCEL
        ? req.headers["x-forwarded-for"]
        : undefined;
      const ip =
        typeof forwarded === "string"
          ? forwarded.split(",")[0].trim()
          : (req.socket.remoteAddress ?? "unknown");
      return reply(200, await createProfile(ip));
    }
    if (req.method === "GET" && path === "/api/ranking") {
      const rows = await database().query(
        "SELECT name,rating,played FROM profiles WHERE played>0 ORDER BY rating DESC,name LIMIT 50",
      );
      return reply(200, rows.rows);
    }
    if (path === "/api/online" && req.method === "GET") {
      const profile = await authenticate(bearer(req));
      if (!(await rateLimit("read:" + profile, 180)))
        throw new ApiError(429, "Limite de consultas excedido");
      const afterRaw = url.searchParams.get("after");
      const after =
        afterRaw === null
          ? undefined
          : z.coerce.number().int().min(0).parse(afterRaw);
      return reply(
        200,
        await readRoom(url.searchParams.get("code") ?? "", profile, after),
      );
    }
    if (path === "/api/online" && req.method === "POST") {
      const profile = await authenticate(bearer(req));
      if (!(await rateLimit("write:" + profile, 90)))
        throw new ApiError(429, "Limite de ações excedido");
      return reply(200, await command(profile, await body(req)));
    }
    if (path === "/api/replay" && req.method === "GET") {
      await authenticate(bearer(req));
      const code = z
        .string()
        .regex(/^\d{6}$/)
        .parse(url.searchParams.get("code"));
      return reply(200, await replayRoom(code));
    }
    if (path === "/api/doubles") {
      const profile = await authenticate(bearer(req));
      if (!(await rateLimit("doubles:" + profile, 180)))
        throw new ApiError(429, "Limite de consultas excedido");
      if (req.method === "GET")
        return reply(
          200,
          await readDoubles(url.searchParams.get("code") ?? "", profile),
        );
      if (req.method === "POST")
        return reply(200, await doublesCommand(profile, await body(req)));
    }
    if (path === "/api/doubles-replay" && req.method === "GET") {
      await authenticate(bearer(req));
      return reply(
        200,
        await doublesReplay(url.searchParams.get("code") ?? ""),
      );
    }
    if (path.startsWith("/api/tournaments")) {
      const token = bearer(req);
      const profile = await authenticate(token);
      if (!(await rateLimit("tournament:" + profile, 60)))
        throw new ApiError(429, "Limite de consultas excedido");
      return reply(
        200,
        await tournamentAction(req.method ?? "", path, profile, token!),
      );
    }
    if (path === "/api/teams") {
      const profile = await authenticate(bearer(req));
      if (req.method === "GET") {
        const result = await database().query(
          "SELECT id,catalog,data FROM saved_teams WHERE profile_id=$1 ORDER BY updated_at DESC",
          [profile],
        );
        return reply(200, result.rows);
      }
      if (req.method === "POST") {
        const t = Team.parse(await body(req));
        if (
          !compatibleCatalog(t.catalog) ||
          !sameCatalog(catalogOf(t.team[0]), t.catalog)
        )
          throw new ApiError(409, "Catálogo incompatível");
        createBattle([t.team, t.team], 0);
        await database().query(
          "INSERT INTO saved_teams(profile_id,id,catalog,data) VALUES ($1,$2,$3,$4) ON CONFLICT(profile_id,id) DO UPDATE SET catalog=excluded.catalog,data=excluded.data,updated_at=now()",
          [
            profile,
            t.id,
            JSON.stringify(t.catalog),
            JSON.stringify({ name: t.name, ids: t.team }),
          ],
        );
        return reply(200, { ok: true });
      }
      if (req.method === "DELETE") {
        const id = z.string().uuid().parse(url.searchParams.get("id"));
        await database().query(
          "DELETE FROM saved_teams WHERE profile_id=$1 AND id=$2",
          [profile, id],
        );
        return reply(200, { ok: true });
      }
    }
    return reply(404, { error: "Rota indisponível" });
  } catch (error) {
    if (error instanceof ApiError)
      return reply(error.status, { error: error.message });
    if (error instanceof z.ZodError || error instanceof SyntaxError)
      return reply(400, { error: "Entrada inválida" });
    // Do not return connection strings, SQL, stack traces or private payloads.
    return reply(503, {
      error: "Serviço online indisponível. Tente novamente.",
    });
  }
}
