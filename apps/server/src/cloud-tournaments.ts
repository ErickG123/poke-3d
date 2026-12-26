import { randomInt } from "node:crypto";
import { transaction } from "./cloud-db";
import { ApiError, tournamentRoom } from "./cloud-rooms";
import {
  bracket,
  type BracketMatch,
} from "../../../packages/competition/src/index";

interface Tournament {
  code: string;
  owner: string;
  players: string[];
  matches: BracketMatch[] | null;
}
export async function tournamentAction(
  method: string,
  path: string,
  profile: string,
  token: string,
) {
  return transaction(async (c) => {
    if (method === "POST" && path === "/api/tournaments") {
      for (let i = 0; i < 20; i++) {
        const code = String(randomInt(100000, 1000000));
        const t: Tournament = {
          code,
          owner: profile,
          players: [profile],
          matches: null,
        };
        const row = await c.query(
          "INSERT INTO tournaments(code,owner_id,data) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING code",
          [code, profile, JSON.stringify(t)],
        );
        if (row.rowCount) return { ...t, you: profile };
      }
      throw new ApiError(503, "Não foi possível criar torneio");
    }
    const route = path.match(
      /^\/api\/tournaments\/(\d{6})(?:\/(join|start)|\/play\/(\d+))?$/,
    );
    if (!route) throw new ApiError(404, "Rota inválida");
    const row = (
      await c.query("SELECT data FROM tournaments WHERE code=$1 FOR UPDATE", [
        route[1],
      ])
    ).rows[0];
    if (!row) throw new ApiError(404, "Torneio não encontrado");
    const t = row.data as Tournament;
    if (method === "GET" && !route[2] && route[3] === undefined) {
      if (!t.players.includes(profile))
        throw new ApiError(403, "Sem acesso ao torneio");
      return { ...t, you: profile };
    }
    if (method !== "POST") throw new ApiError(405, "Método inválido");
    if (route[2] === "join") {
      if (t.matches || t.players.length >= 8)
        throw new ApiError(409, "Inscrições encerradas");
      if (!t.players.includes(profile)) t.players.push(profile);
    } else if (route[2] === "start") {
      if (t.owner !== profile || t.matches)
        throw new ApiError(403, "Somente o organizador pode iniciar");
      try {
        t.matches = bracket(t.players);
      } catch {
        throw new ApiError(400, "São necessários 3 a 8 participantes");
      }
    } else if (route[3] !== undefined) {
      const m = t.matches?.find((x) => x.id === Number(route[3]));
      if (
        !m ||
        m.winner ||
        !m.players[0] ||
        !m.players[1] ||
        !m.players.includes(profile)
      )
        throw new ApiError(403, "Partida indisponível");
      const code = await tournamentRoom(c, t.code, m.id, [
        m.players[0],
        m.players[1],
      ]);
      return { code, token };
    } else throw new ApiError(400, "Ação inválida");
    await c.query(
      "UPDATE tournaments SET data=$2,updated_at=now() WHERE code=$1",
      [t.code, JSON.stringify(t)],
    );
    return { ...t, you: profile };
  });
}
