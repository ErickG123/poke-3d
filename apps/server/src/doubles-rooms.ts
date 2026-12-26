import { randomBytes, randomInt, createHash } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { makeDoublesReplay } from "../../../packages/replay/src/index";
import type { DoublesTurn } from "../../../packages/replay/src/index";
import { z } from "zod";
import { WebSocket } from "ws";
import {
  createDoubles,
  resolveDoubles,
  doubleBot,
  DOUBLES_RULES_VERSION,
} from "../../../packages/doubles/src/index";
import type {
  Doubles,
  DoubleChoice,
} from "../../../packages/doubles/src/index";
const base = { version: z.literal(1), id: z.string().min(1).max(80) };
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
  z.object({
    ...base,
    type: z.literal("d-create"),
    team: z.array(z.string().max(40)).min(2).max(6),
  }),
  z.object({
    ...base,
    type: z.literal("d-join"),
    code: z.string().regex(/^\d{6}$/),
    team: z.array(z.string().max(40)).min(2).max(6),
  }),
  z.object({
    ...base,
    type: z.literal("d-watch"),
    code: z.string().regex(/^\d{6}$/),
  }),
  z.object({
    ...base,
    type: z.literal("d-resume"),
    code: z.string().regex(/^\d{6}$/),
    token: z.string().regex(/^[a-f0-9]{64}$/),
  }),
  z.object({
    ...base,
    type: z.literal("d-choice"),
    turn: z.number().int().positive(),
    choices: z.tuple([choice, choice]),
  }),
  z.object({ ...base, type: z.literal("d-leave") }),
  z.object({ ...base, type: z.literal("d-replay") }),
]);
interface Player {
  team: string[];
  token: string;
  ws: WebSocket | null;
  seen: Set<string>;
}
interface Room {
  code: string;
  players: Player[];
  watchers: Set<WebSocket>;
  battle: Doubles | null;
  choices: ([DoubleChoice | null, DoubleChoice | null] | null)[];
  started: number;
  updated: number;
  initialSeed?: number;
  history?: DoublesTurn[];
  timeoutWinner?: -1 | 0 | 1;
}
export class DoublesRooms {
  private rooms = new Map<string, Room>();
  private ids = new Map<WebSocket, { room: Room; side: number }>();
  private write;
  private remove;
  constructor(db: DatabaseSync) {
    this.write = db.prepare(
      "INSERT OR REPLACE INTO doubles_snapshots VALUES (?,1,?)",
    );
    this.remove = db.prepare("DELETE FROM doubles_snapshots WHERE code=?");
    for (const row of db
      .prepare("SELECT code,format,data FROM doubles_snapshots")
      .all()) {
      if (row.format !== 1) continue;
      try {
        const stored = JSON.parse(String(row.data)) as Omit<
          Room,
          "players" | "watchers"
        > & {
          rules: string;
          players: (Omit<Player, "ws" | "seen"> & { seen: string[] })[];
        };
        if (
          stored.rules !== DOUBLES_RULES_VERSION ||
          stored.code !== row.code ||
          !Array.isArray(stored.players)
        )
          continue;
        this.rooms.set(stored.code, {
          ...stored,
          players: stored.players.map((p) => ({
            ...p,
            ws: null,
            seen: new Set(p.seen),
          })),
          watchers: new Set(),
        });
      } catch {
        /* Leave incompatible data available for inspection. */
      }
    }
  }
  private tokenHash(token: string) {
    return token.startsWith("sha256:")
      ? token
      : "sha256:" + createHash("sha256").update(token).digest("hex");
  }
  private checkpoint(room: Room) {
    const { watchers: _watchers, players, ...state } = room;
    void _watchers;
    this.write.run(
      room.code,
      JSON.stringify({
        ...state,
        rules: DOUBLES_RULES_VERSION,
        players: players.map(({ ws: _ws, seen, token, ...p }) => {
          void _ws;
          return { ...p, token: this.tokenHash(token), seen: [...seen] };
        }),
      }),
    );
  }
  has(ws: WebSocket) {
    return this.ids.has(ws);
  }
  private send(ws: WebSocket | null, m: unknown) {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
  }
  private broadcast(r: Room) {
    const battle = r.battle ? { ...r.battle, seed: 0 } : null;
    r.players.forEach((p, side) =>
      this.send(p.ws, {
        type: "d-snapshot",
        code: r.code,
        side,
        battle,
        submitted: !!r.choices[side],
      }),
    );
    r.watchers.forEach((ws) =>
      this.send(ws, {
        type: "d-snapshot",
        code: r.code,
        side: -1,
        battle,
        submitted: false,
      }),
    );
  }
  detach(ws: WebSocket) {
    const i = this.ids.get(ws);
    if (!i) return;
    if (i.side < 0) i.room.watchers.delete(ws);
    else if (i.room.players[i.side]?.ws === ws)
      i.room.players[i.side].ws = null;
    this.ids.delete(ws);
  }
  handle(ws: WebSocket, input: unknown) {
    const m = schema.parse(input);
    if (m.type === "d-create") {
      if (this.has(ws) || this.rooms.size >= 100)
        throw Error("Sala indisponível");
      createDoubles([m.team, m.team], 0);
      let code = "";
      do {
        code = String(randomInt(100000, 1000000));
      } while (this.rooms.has(code));
      const token = randomBytes(32).toString("hex"),
        r: Room = {
          code,
          players: [{ team: m.team, token, ws, seen: new Set() }],
          watchers: new Set(),
          battle: null,
          choices: [null, null],
          started: Date.now(),
          updated: Date.now(),
        };
      this.rooms.set(code, r);
      this.ids.set(ws, { room: r, side: 0 });
      this.checkpoint(r);
      this.send(ws, { type: "d-session", code, token });
      this.broadcast(r);
      return;
    }
    if (m.type === "d-join" || m.type === "d-watch" || m.type === "d-resume") {
      const r = this.rooms.get(m.code);
      if (!r || this.has(ws)) throw Error("Sala indisponível");
      if (m.type === "d-watch") {
        if (r.watchers.size >= 20) throw Error("Limite de espectadores");
        r.watchers.add(ws);
        this.ids.set(ws, { room: r, side: -1 });
        this.broadcast(r);
        return;
      }
      if (m.type === "d-resume") {
        const side = r.players.findIndex(
          (p) => this.tokenHash(p.token) === this.tokenHash(m.token),
        );
        if (side < 0) throw Error("Sessão inválida");
        const old = r.players[side].ws;
        if (old && old !== ws) {
          this.detach(old);
          old.close();
        }
        r.players[side].ws = ws;
        this.ids.set(ws, { room: r, side });
        this.send(ws, { type: "d-session", code: r.code, token: m.token });
        this.broadcast(r);
        return;
      }
      if (r.players.length !== 1) throw Error("Sala cheia");
      const token = randomBytes(32).toString("hex");
      r.initialSeed = randomInt(0, 2147483647);
      r.history = [];
      r.battle = createDoubles([r.players[0].team, m.team], r.initialSeed);
      r.players.push({ team: m.team, token, ws, seen: new Set() });
      r.started = Date.now();
      this.ids.set(ws, { room: r, side: 1 });
      this.checkpoint(r);
      this.send(ws, { type: "d-session", code: r.code, token });
      this.broadcast(r);
      return;
    }
    const i = this.ids.get(ws);
    if (!i) throw Error("Entre em uma sala");
    const r = i.room;
    if (m.type === "d-replay") {
      if (
        !r.battle ||
        r.battle.winner === null ||
        r.initialSeed === undefined ||
        !r.history
      )
        throw Error("Replay indisponível");
      this.send(ws, {
        type: "d-replay",
        record: makeDoublesReplay(
          r.initialSeed,
          "forest",
          [r.players[0].team, r.players[1].team],
          r.history,
          r.battle,
          r.timeoutWinner,
        ),
      });
      return;
    }
    if (m.type === "d-leave") {
      this.detach(ws);
      this.send(ws, { type: "d-left" });
      return;
    }
    if (
      m.type !== "d-choice" ||
      i.side < 0 ||
      !r.battle ||
      r.battle.winner !== null
    )
      throw Error("Comando inválido");
    const p = r.players[i.side];
    if (p.seen.has(m.id)) return;
    if (m.turn !== r.battle.turn || r.choices[i.side])
      throw Error("Turno inválido");
    const pair: [DoubleChoice | null, DoubleChoice | null] = m.choices;
    const other = doubleBot(r.battle, (1 - i.side) as 0 | 1);
    resolveDoubles(r.battle, i.side === 0 ? [pair, other] : [other, pair]);
    p.seen.add(m.id);
    if (p.seen.size > 5000) p.seen.delete(p.seen.values().next().value!);
    r.choices[i.side] = pair;
    if (r.choices[0] && r.choices[1]) {
      const turn: DoublesTurn = [r.choices[0], r.choices[1]];
      r.battle = resolveDoubles(r.battle, turn);
      r.history?.push(turn);
      r.choices = [null, null];
      r.started = Date.now();
    }
    r.updated = Date.now();
    this.checkpoint(r);
    this.broadcast(r);
  }
  sweep(timeout: number) {
    const now = Date.now();
    for (const [code, r] of this.rooms) {
      if (r.battle && r.battle.winner === null && now - r.started > timeout) {
        const winner =
          r.choices[0] && !r.choices[1]
            ? 0
            : r.choices[1] && !r.choices[0]
              ? 1
              : -1;
        r.timeoutWinner = winner;
        r.battle = {
          ...r.battle,
          winner,
          log: [...r.battle.log, "Tempo esgotado"],
        };
        r.choices = [null, null];
        r.updated = now;
        this.checkpoint(r);
        this.broadcast(r);
      }
      if (now - r.updated > 1800000) {
        r.players.forEach((p) => p.ws?.close());
        r.watchers.forEach((s) => s.close());
        this.rooms.delete(code);
        this.remove.run(code);
      }
    }
  }
}
