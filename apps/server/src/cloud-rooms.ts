import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";
import { transaction, database } from "./cloud-db";
import { cloudCatalogs, OriginalCatalog } from "./cloud-catalogs";
import {
  CatalogRefSchema,
  catalogOf,
  sameCatalog,
  catalogKey,
} from "../../../packages/catalog/src/index";
import { ChoiceSchema } from "../../../packages/battle-protocol/src/index";
import {
  createBattle,
  resolve,
  legal,
  bot,
  RULES_VERSION,
  type Battle,
  type Choice,
} from "../../../packages/battle-engine/src/index";
import { makeReplay } from "../../../packages/replay/src/index";
import {
  advance,
  elo,
  type BracketMatch,
} from "../../../packages/competition/src/index";
import type { ArenaId } from "../../../packages/catalog/src/index";

const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const base = { id: z.string().uuid() };
const team = z.array(z.string().max(64)).min(1).max(3);
const arena = z.enum(["forest", "crater", "coast", "ice", "stadium"]);
export const CommandSchema = z.discriminatedUnion("type", [
  z.object({
    ...base,
    type: z.literal("create"),
    team,
    arena,
    catalog: CatalogRefSchema.optional(),
  }),
  z.object({
    ...base,
    type: z.literal("join"),
    code: z.string().regex(/^\d{6}$/),
    team,
    catalog: CatalogRefSchema.optional(),
  }),
  z.object({
    ...base,
    type: z.literal("choice"),
    code: z.string().regex(/^\d{6}$/),
    turn: z.number().int().positive(),
    revision: z.number().int().positive(),
    choice: ChoiceSchema,
  }),
]);
type Command = z.infer<typeof CommandSchema>;
interface RoomState {
  arena: ArenaId;
  battle: Battle | null;
  history: [Choice, Choice][];
}
interface RoomRow {
  code: string;
  id: string;
  revision: number;
  rules: string;
  catalog: ReturnType<typeof catalogOf>;
  state: RoomState;
  deadline: Date | null;
  tournament_code?: string | null;
  tournament_match?: number | null;
}
interface Member {
  side: number;
  profile_id: string;
  team: string[];
}
export interface CloudSnapshot {
  type: "snapshot";
  code: string;
  arena: ArenaId;
  side: number;
  battle: Battle | null;
  ready: boolean;
  submitted: boolean;
  revision: number;
  catalog: ReturnType<typeof catalogOf>;
}
async function members(c: PoolClient, code: string): Promise<Member[]> {
  return (
    await c.query(
      "SELECT side,profile_id,team FROM room_members WHERE room_code=$1 ORDER BY side",
      [code],
    )
  ).rows;
}
async function room(c: PoolClient, code: string): Promise<RoomRow> {
  const row = (
    await c.query("SELECT * FROM online_rooms WHERE code=$1 FOR UPDATE", [code])
  ).rows[0];
  if (!row) throw new ApiError(404, "Sala não encontrada");
  if (row.rules !== RULES_VERSION)
    throw new ApiError(409, "Regras incompatíveis");
  if (!compatibleCatalog(row.catalog))
    throw new ApiError(409, "Catálogo da partida indisponível");
  return row;
}
function projection(
  r: RoomRow,
  players: Member[],
  profile?: string,
  submitted = false,
): CloudSnapshot {
  const side = players.find((p) => p.profile_id === profile)?.side ?? -1;
  const battle = r.state.battle ? { ...r.state.battle, seed: 0, rng: 0 } : null;
  return {
    type: "snapshot",
    code: r.code,
    arena: r.state.arena,
    side,
    battle,
    ready: players.length === 2,
    submitted: side >= 0 && submitted,
    revision: r.revision,
    catalog: catalogOf(players[0].team[0]),
  };
}
async function current(
  c: PoolClient,
  r: RoomRow,
  p: Member[],
  profile?: string,
) {
  const side = p.find((x) => x.profile_id === profile)?.side;
  const submitted =
    side !== undefined &&
    !!r.state.battle &&
    (
      await c.query(
        "SELECT 1 FROM room_choices WHERE room_code=$1 AND side=$2 AND turn=$3",
        [r.code, side, r.state.battle.turn],
      )
    ).rowCount !== 0;
  return projection(r, p, profile, submitted);
}
async function publish(c: PoolClient, r: RoomRow, p: Member[]) {
  r.revision++;
  await c.query(
    "UPDATE online_rooms SET state=$2,revision=$3,deadline=$4,updated_at=now() WHERE code=$1",
    [r.code, JSON.stringify(r.state), r.revision, r.deadline],
  );
  await c.query(
    "INSERT INTO room_events(room_code,revision,snapshot) VALUES ($1,$2,$3)",
    [r.code, r.revision, JSON.stringify(projection(r, p))],
  );
}
async function finish(c: PoolClient, r: RoomRow, p: Member[]) {
  const b = r.state.battle;
  if (!b || b.phase !== "finished") return;
  const replay = makeReplay(
    b.seed,
    r.state.arena,
    [p[0].team, p[1].team],
    r.state.history,
    b,
  );
  const rated = !b.catalog && p[0].team.length === 3 && p[1].team.length === 3;
  const inserted = await c.query(
    "INSERT INTO match_results(battle_id,winner,replay,rated) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING battle_id",
    [r.id, b.winner, JSON.stringify(replay), rated],
  );
  if (!inserted.rowCount || !rated) return;
  const rows = (
    await c.query(
      "SELECT id,rating FROM profiles WHERE id=ANY($1::uuid[]) ORDER BY id FOR UPDATE",
      [p.map((x) => x.profile_id)],
    )
  ).rows;
  const ratings = p.map((x) =>
    Number(rows.find((y) => y.id === x.profile_id)!.rating),
  );
  const next = elo(
    ratings[0],
    ratings[1],
    b.winner === -1 ? 0.5 : b.winner === 0 ? 1 : 0,
  );
  for (let i = 0; i < 2; i++) {
    await c.query("UPDATE profiles SET rating=$2,played=played+1 WHERE id=$1", [
      p[i].profile_id,
      next[i],
    ]);
    await c.query(
      "INSERT INTO rating_history(battle_id,profile_id,before_rating,after_rating) VALUES ($1,$2,$3,$4)",
      [r.id, p[i].profile_id, ratings[i], next[i]],
    );
  }
  if (
    r.tournament_code &&
    r.tournament_match !== null &&
    r.tournament_match !== undefined &&
    b.winner !== null &&
    b.winner >= 0
  ) {
    const t = (
      await c.query("SELECT data FROM tournaments WHERE code=$1 FOR UPDATE", [
        r.tournament_code,
      ])
    ).rows[0]?.data as { matches: BracketMatch[] };
    if (t?.matches) {
      t.matches = advance(
        t.matches,
        r.tournament_match,
        p[b.winner].profile_id,
      );
      await c.query(
        "UPDATE tournaments SET data=$2,updated_at=now() WHERE code=$1",
        [r.tournament_code, JSON.stringify(t)],
      );
    }
  }
}
async function resolveTurn(
  c: PoolClient,
  r: RoomRow,
  p: Member[],
  pair: [Choice, Choice],
  now: Date,
) {
  if (r.state.history.length >= 499)
    pair = [{ kind: "surrender" }, { kind: "surrender" }];
  r.state.battle = resolve(r.state.battle!, pair);
  r.state.history.push(pair);
  r.deadline =
    r.state.battle.phase === "finished"
      ? null
      : new Date(now.getTime() + 90000);
  await c.query("DELETE FROM room_choices WHERE room_code=$1", [r.code]);
  await finish(c, r, p);
  await publish(c, r, p);
}
async function expire(c: PoolClient, r: RoomRow, p: Member[]) {
  if (!r.deadline || !r.state.battle || r.state.battle.phase !== "choosing")
    return false;
  const now: Date = (await c.query("SELECT clock_timestamp() AS now")).rows[0]
    .now;
  if (now < r.deadline) return false;
  const choices = (
    await c.query(
      "SELECT side,choice FROM room_choices WHERE room_code=$1 AND turn=$2",
      [r.code, r.state.battle.turn],
    )
  ).rows;
  const pair = [0, 1].map(
    (side) =>
      choices.find((x) => x.side === side)?.choice ?? { kind: "surrender" },
  ) as [Choice, Choice];
  await resolveTurn(c, r, p, pair, now);
  return true;
}
function validateTeam(
  ids: string[],
  requested?: z.infer<typeof CatalogRefSchema>,
) {
  let actual: ReturnType<typeof catalogOf>;
  try {
    actual = catalogOf(ids[0]);
  } catch {
    throw new ApiError(400, "Criatura desconhecida");
  }
  if (
    !sameCatalog(actual, requested ?? OriginalCatalog) ||
    (!sameCatalog(actual, OriginalCatalog) &&
      !cloudCatalogs.some((x) => sameCatalog(x.ref, actual)))
  )
    throw new ApiError(409, "Catálogo indisponível ou incompatível");
  try {
    createBattle([ids, ids], 0);
  } catch {
    throw new ApiError(400, "Equipe inválida");
  }
  return actual;
}
export async function authenticate(token?: string): Promise<string> {
  if (!token || !/^[a-f0-9]{64}$/.test(token))
    throw new ApiError(401, "Sessão inválida");
  const row = (
    await database().query("SELECT id FROM profiles WHERE token_hash=$1", [
      hash(token),
    ])
  ).rows[0];
  if (!row) throw new ApiError(401, "Sessão expirada");
  return row.id;
}
export async function createProfile(rateKey: string) {
  return transaction(async (c) => {
    const rate = await c.query(
      `INSERT INTO rate_windows(key,count,expires_at) VALUES ($1,1,now()+interval '1 minute')
      ON CONFLICT(key) DO UPDATE SET count=CASE WHEN rate_windows.expires_at<=now() THEN 1 ELSE rate_windows.count+1 END,
      expires_at=CASE WHEN rate_windows.expires_at<=now() THEN now()+interval '1 minute' ELSE rate_windows.expires_at END RETURNING count`,
      ["profile:" + hash(rateKey)],
    );
    if (rate.rows[0].count > 30)
      throw new ApiError(429, "Limite de perfis excedido");
    const token = randomBytes(32).toString("hex"),
      name = "Rift-" + randomBytes(8).toString("hex");
    await c.query(
      "INSERT INTO profiles(id,name,token_hash) VALUES ($1,$2,$3)",
      [randomUUID(), name, hash(token)],
    );
    return { token, name };
  });
}
export async function command(
  profile: string,
  input: unknown,
): Promise<CloudSnapshot> {
  const msg: Command = CommandSchema.parse(input);
  const fingerprint = hash(JSON.stringify(msg));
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
        throw new ApiError(409, "ID reutilizado com conteúdo diferente");
      return receipt.response;
    }
    let response: CloudSnapshot;
    if (msg.type === "create") {
      const catalog = validateTeam(msg.team, msg.catalog);
      let code = "";
      const id = randomUUID(),
        state: RoomState = { arena: msg.arena, battle: null, history: [] };
      for (let i = 0; i < 20; i++) {
        code = String(randomInt(100000, 1000000));
        const insert = await c.query(
          "INSERT INTO online_rooms(code,id,rules,catalog,state) VALUES ($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING code",
          [
            code,
            id,
            RULES_VERSION,
            JSON.stringify(catalog),
            JSON.stringify(state),
          ],
        );
        if (insert.rowCount) break;
        code = "";
      }
      if (!code) throw new ApiError(503, "Não foi possível criar sala");
      await c.query(
        "INSERT INTO room_members(room_code,side,profile_id,team) VALUES ($1,0,$2,$3)",
        [code, profile, JSON.stringify(msg.team)],
      );
      const r = await room(c, code),
        p = await members(c, code);
      await publish(c, r, p);
      response = await current(c, r, p, profile);
    } else {
      const r = await room(c, msg.code),
        p = await members(c, msg.code);
      if (await expire(c, r, p))
        return new ApiError(409, "Prazo do turno encerrado");
      if (msg.type === "join") {
        const ref = validateTeam(msg.team, msg.catalog);
        if (
          p.length !== 1 ||
          p[0].profile_id === profile ||
          !sameCatalog(ref, catalogOf(p[0].team[0]))
        )
          throw new ApiError(409, "Sala cheia ou catálogo incompatível");
        await c.query(
          "INSERT INTO room_members(room_code,side,profile_id,team) VALUES ($1,1,$2,$3)",
          [r.code, profile, JSON.stringify(msg.team)],
        );
        p.push({ side: 1, profile_id: profile, team: msg.team });
        r.state.battle = createBattle(
          [p[0].team, p[1].team],
          randomInt(0, 2147483647),
        );
        r.deadline = (
          await c.query(
            "SELECT clock_timestamp()+interval '90 seconds' AS deadline",
          )
        ).rows[0].deadline;
        await publish(c, r, p);
      } else {
        const side = p.find((x) => x.profile_id === profile)?.side;
        const b = r.state.battle;
        if (side === undefined) throw new ApiError(403, "Jogador sem acesso");
        if (
          !b ||
          msg.turn !== b.turn ||
          msg.revision !== r.revision ||
          !legal(b, side, msg.choice)
        )
          throw new ApiError(409, "Turno ou ação desatualizados");
        const inserted = await c.query(
          "INSERT INTO room_choices(room_code,side,turn,choice) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING side",
          [r.code, side, b.turn, JSON.stringify(msg.choice)],
        );
        if (!inserted.rowCount) throw new ApiError(409, "Ação já enviada");
        const choices = (
          await c.query(
            "SELECT side,choice FROM room_choices WHERE room_code=$1 AND turn=$2",
            [r.code, b.turn],
          )
        ).rows;
        if (msg.choice.kind === "surrender" && choices.length === 1)
          choices.push({ side: 1 - side, choice: bot(b, 1 - side) });
        if (choices.length === 2) {
          const pair = [0, 1].map(
            (s) => choices.find((x) => x.side === s).choice,
          ) as [Choice, Choice];
          const now: Date = (await c.query("SELECT clock_timestamp() AS now"))
            .rows[0].now;
          await resolveTurn(c, r, p, pair, now);
        }
      }
      response = await current(c, r, p, profile);
    }
    await c.query(
      "INSERT INTO command_receipts(profile_id,command_id,request_hash,response) VALUES ($1,$2,$3,$4)",
      [profile, msg.id, fingerprint, JSON.stringify(response)],
    );
    return response;
  });
  if (result instanceof ApiError) throw result;
  return result;
}
export async function readRoom(code: string, profile?: string, after?: number) {
  if (!/^\d{6}$/.test(code)) throw new ApiError(400, "Código inválido");
  return transaction(async (c) => {
    const r = await room(c, code),
      p = await members(c, code);
    await expire(c, r, p);
    const snapshot = await current(c, r, p, profile);
    const events =
      after === undefined
        ? []
        : (
            await c.query(
              "SELECT revision,snapshot FROM room_events WHERE room_code=$1 AND revision>$2 ORDER BY revision LIMIT 100",
              [code, after],
            )
          ).rows;
    return { snapshot, events };
  });
}
export async function roomChanged(code: string, revision: number) {
  const row = (
    await database().query(
      "SELECT revision,deadline IS NOT NULL AND deadline<=clock_timestamp() AS expired FROM online_rooms WHERE code=$1",
      [code],
    )
  ).rows[0];
  if (!row) throw new ApiError(404, "Sala não encontrada");
  return row.revision !== revision || row.expired;
}
export async function replayRoom(code: string) {
  return transaction(async (c) => {
    const r = await room(c, code);
    if (!r.state.battle || r.state.battle.phase !== "finished")
      throw new ApiError(409, "Replay indisponível");
    const result = (
      await c.query("SELECT replay FROM match_results WHERE battle_id=$1", [
        r.id,
      ])
    ).rows[0];
    if (!result) throw new ApiError(404, "Replay não encontrado");
    return result.replay;
  });
}
export function availableCatalogs() {
  return cloudCatalogs;
}
export function compatibleCatalog(ref: ReturnType<typeof catalogOf>) {
  return (
    sameCatalog(ref, OriginalCatalog) ||
    cloudCatalogs.some(
      (x) => catalogKey(x.ref) === catalogKey(ref) && sameCatalog(x.ref, ref),
    )
  );
}
// Called while the tournament row is locked by the caller.
export async function tournamentRoom(
  c: PoolClient,
  tournament: string,
  match: number,
  profiles: [string, string],
) {
  const old = (
    await c.query(
      "SELECT code FROM online_rooms WHERE tournament_code=$1 AND tournament_match=$2",
      [tournament, match],
    )
  ).rows[0];
  if (old) return old.code as string;
  const teams = [
    ["cinder", "bramble", "tidefin"],
    ["geode", "zephyr", "emberling"],
  ];
  const battle = createBattle([teams[0], teams[1]], randomInt(0, 2147483647));
  const state: RoomState = { arena: "forest", battle, history: [] };
  let code = "";
  for (let i = 0; i < 20; i++) {
    code = String(randomInt(100000, 1000000));
    const inserted = await c.query(
      "INSERT INTO online_rooms(code,id,rules,catalog,state,deadline,tournament_code,tournament_match) VALUES ($1,$2,$3,$4,$5,now()+interval '90 seconds',$6,$7) ON CONFLICT DO NOTHING RETURNING code",
      [
        code,
        randomUUID(),
        RULES_VERSION,
        JSON.stringify(OriginalCatalog),
        JSON.stringify(state),
        tournament,
        match,
      ],
    );
    if (inserted.rowCount) break;
    code = "";
  }
  if (!code) throw new ApiError(503, "Não foi possível criar sala");
  for (let side = 0; side < 2; side++)
    await c.query(
      "INSERT INTO room_members(room_code,side,profile_id,team) VALUES ($1,$2,$3,$4)",
      [code, side, profiles[side], JSON.stringify(teams[side])],
    );
  const r = await room(c, code),
    p = await members(c, code);
  await publish(c, r, p);
  return code;
}
