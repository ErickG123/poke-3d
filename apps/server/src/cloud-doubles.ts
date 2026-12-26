import { createHash, randomInt, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";
import { transaction } from "./cloud-db";
import { ApiError } from "./cloud-rooms";
import {
  createDoubles,
  resolveDoubles,
  doubleBot,
  DOUBLES_RULES_VERSION,
  type Doubles,
} from "../../../packages/doubles/src/index";
import {
  makeDoublesReplay,
  type DoublesTurn,
} from "../../../packages/replay/src/index";

const base = { id: z.string().uuid() };
const code = z.string().regex(/^\d{6}$/);
const team = z.array(z.string().max(40)).min(2).max(6);
const choice = z
  .union([
    z.object({
      move: z.string().max(40),
      target: z.union([z.literal(0), z.literal(1), z.literal("ally")]),
    }),
    z.object({ switchTo: z.number().int().min(0).max(5) }),
    z.object({ item: z.literal(true) }),
  ])
  .nullable();
const schema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("d-create"), team }),
  z.object({ ...base, type: z.literal("d-join"), code, team }),
  z.object({
    ...base,
    type: z.literal("d-choice"),
    code,
    turn: z.number().int().positive(),
    choices: z.tuple([choice, choice]),
  }),
]);
interface State {
  battle: Doubles | null;
  seed: number;
  history: DoublesTurn[];
  timeoutWinner?: -1 | 0 | 1;
}
interface Row {
  code: string;
  id: string;
  rules: string;
  revision: number;
  state: State;
  deadline: Date | null;
}
interface Member {
  side: number;
  profile_id: string;
  team: string[];
}
async function lock(c: PoolClient, key: string): Promise<Row> {
  const r = (
    await c.query("SELECT * FROM doubles_rooms WHERE code=$1 FOR UPDATE", [key])
  ).rows[0];
  if (!r) throw new ApiError(404, "Sala de duplas não encontrada");
  if (r.rules !== DOUBLES_RULES_VERSION)
    throw new ApiError(409, "Regras incompatíveis");
  return r;
}
async function members(c: PoolClient, key: string): Promise<Member[]> {
  return (
    await c.query(
      "SELECT side,profile_id,team FROM doubles_members WHERE room_code=$1 ORDER BY side",
      [key],
    )
  ).rows;
}
async function snapshot(c: PoolClient, r: Row, p: Member[], profile: string) {
  const side = p.find((x) => x.profile_id === profile)?.side ?? -1;
  const submitted =
    side >= 0 &&
    !!r.state.battle &&
    (
      await c.query(
        "SELECT 1 FROM doubles_choices WHERE room_code=$1 AND side=$2 AND turn=$3",
        [r.code, side, r.state.battle.turn],
      )
    ).rowCount !== 0;
  return {
    type: "d-snapshot",
    code: r.code,
    revision: r.revision,
    side,
    submitted,
    battle: r.state.battle ? { ...r.state.battle, seed: 0 } : null,
  };
}
async function publish(c: PoolClient, r: Row, p: Member[], profile: string) {
  r.revision++;
  await c.query(
    "UPDATE doubles_rooms SET state=$2,revision=$3,deadline=$4,updated_at=now() WHERE code=$1",
    [r.code, JSON.stringify(r.state), r.revision, r.deadline],
  );
  const publicView = await snapshot(c, r, p, "");
  await c.query(
    "INSERT INTO doubles_events(room_code,revision,snapshot) VALUES ($1,$2,$3)",
    [r.code, r.revision, JSON.stringify(publicView)],
  );
  return snapshot(c, r, p, profile);
}
async function expire(c: PoolClient, r: Row, p: Member[]) {
  if (!r.deadline || !r.state.battle || r.state.battle.winner !== null)
    return false;
  const now: Date = (await c.query("SELECT clock_timestamp() AS now")).rows[0]
    .now;
  if (now < r.deadline) return false;
  const rows = (
    await c.query("SELECT side FROM doubles_choices WHERE room_code=$1", [
      r.code,
    ])
  ).rows;
  const winner: -1 | 0 | 1 = rows.length === 1 ? (rows[0].side as 0 | 1) : -1;
  r.state.timeoutWinner = winner;
  r.state.battle = {
    ...r.state.battle,
    winner,
    log: [...r.state.battle.log, "Tempo esgotado"],
  };
  r.deadline = null;
  await c.query("DELETE FROM doubles_choices WHERE room_code=$1", [r.code]);
  await publish(c, r, p, "");
  return true;
}
export async function readDoubles(key: string, profile: string) {
  code.parse(key);
  return transaction(async (c) => {
    const r = await lock(c, key),
      p = await members(c, key);
    await expire(c, r, p);
    return snapshot(c, r, p, profile);
  });
}
export async function doublesCommand(profile: string, input: unknown) {
  const msg = schema.parse(input);
  const fingerprint = createHash("sha256")
    .update(JSON.stringify(msg))
    .digest("hex");
  const result = await transaction(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))", [
      profile,
      msg.id,
    ]);
    const receipt = (
      await c.query(
        "SELECT request_hash,response FROM command_receipts WHERE profile_id=$1 AND command_id=$2",
        [profile, msg.id],
      )
    ).rows[0];
    if (receipt) {
      if (receipt.request_hash !== fingerprint)
        throw new ApiError(409, "ID reutilizado");
      return receipt.response;
    }
    let result;
    if (msg.type === "d-create") {
      try {
        createDoubles([msg.team, msg.team], 0);
      } catch {
        throw new ApiError(400, "Equipe inválida");
      }
      let key = "";
      const state: State = { battle: null, seed: 0, history: [] };
      for (let i = 0; i < 20; i++) {
        key = String(randomInt(100000, 1000000));
        const insert = await c.query(
          "INSERT INTO doubles_rooms(code,id,rules,state) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING code",
          [key, randomUUID(), DOUBLES_RULES_VERSION, JSON.stringify(state)],
        );
        if (insert.rowCount) break;
        key = "";
      }
      if (!key) throw new ApiError(503, "Não foi possível criar sala");
      await c.query("INSERT INTO doubles_members VALUES ($1,0,$2,$3)", [
        key,
        profile,
        JSON.stringify(msg.team),
      ]);
      const r = await lock(c, key),
        p = await members(c, key);
      result = await publish(c, r, p, profile);
    } else {
      const r = await lock(c, msg.code),
        p = await members(c, msg.code);
      if (await expire(c, r, p))
        return new ApiError(409, "Prazo do turno encerrado");
      if (msg.type === "d-join") {
        if (p.length !== 1 || p[0].profile_id === profile)
          throw new ApiError(409, "Sala cheia");
        r.state.seed = randomInt(0, 2147483647);
        r.state.battle = createDoubles([p[0].team, msg.team], r.state.seed);
        await c.query("INSERT INTO doubles_members VALUES ($1,1,$2,$3)", [
          r.code,
          profile,
          JSON.stringify(msg.team),
        ]);
        p.push({ side: 1, profile_id: profile, team: msg.team });
        r.deadline = (
          await c.query(
            "SELECT clock_timestamp()+interval '90 seconds' AS deadline",
          )
        ).rows[0].deadline;
        result = await publish(c, r, p, profile);
      } else {
        const side = p.find((x) => x.profile_id === profile)?.side;
        const b = r.state.battle;
        if (side === undefined) throw new ApiError(403, "Jogador sem acesso");
        if (!b || b.winner !== null || b.turn !== msg.turn)
          throw new ApiError(409, "Turno desatualizado");
        try {
          const other = doubleBot(b, (1 - side) as 0 | 1);
          resolveDoubles(
            b,
            side === 0 ? [msg.choices, other] : [other, msg.choices],
          );
        } catch {
          throw new ApiError(400, "Ações inválidas");
        }
        const inserted = await c.query(
          "INSERT INTO doubles_choices VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING side",
          [r.code, side, b.turn, JSON.stringify(msg.choices)],
        );
        if (!inserted.rowCount) throw new ApiError(409, "Ação já enviada");
        const rows = (
          await c.query(
            "SELECT side,choice FROM doubles_choices WHERE room_code=$1 AND turn=$2",
            [r.code, b.turn],
          )
        ).rows;
        if (rows.length === 2) {
          const turn: DoublesTurn = [
            rows.find((x) => x.side === 0).choice,
            rows.find((x) => x.side === 1).choice,
          ];
          if (r.state.history.length >= 499) {
            r.state.timeoutWinner = -1;
            r.state.battle = {
              ...b,
              winner: -1,
              log: [...b.log, "Tempo esgotado"],
            };
          } else {
            r.state.battle = resolveDoubles(b, turn);
            r.state.history.push(turn);
          }
          r.deadline =
            r.state.battle.winner === null
              ? (
                  await c.query(
                    "SELECT clock_timestamp()+interval '90 seconds' AS deadline",
                  )
                ).rows[0].deadline
              : null;
          await c.query("DELETE FROM doubles_choices WHERE room_code=$1", [
            r.code,
          ]);
          result = await publish(c, r, p, profile);
        } else result = await snapshot(c, r, p, profile);
      }
    }
    await c.query(
      "INSERT INTO command_receipts(profile_id,command_id,request_hash,response) VALUES ($1,$2,$3,$4)",
      [profile, msg.id, fingerprint, JSON.stringify(result)],
    );
    return result;
  });
  if (result instanceof ApiError) throw result;
  return result;
}
export async function doublesReplay(key: string) {
  code.parse(key);
  return transaction(async (c) => {
    const r = await lock(c, key),
      p = await members(c, key);
    if (!r.state.battle || r.state.battle.winner === null)
      throw new ApiError(409, "Replay indisponível");
    return makeDoublesReplay(
      r.state.seed,
      "forest",
      [p[0].team, p[1].team],
      r.state.history,
      r.state.battle,
      r.state.timeoutWinner,
    );
  });
}
