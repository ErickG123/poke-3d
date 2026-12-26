import {
  createServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { DoublesRooms } from "./doubles-rooms";
import { migrateDatabase } from "./database";
import { CatalogJobs, type JobOperation } from "./catalog-jobs";
import {
  inspectCatalog,
  installCatalog,
  loadCatalogs,
  withCatalogSource,
} from "./catalog-store";
import {
  catalogKey,
  registerCatalog,
  catalogOf,
  sameCatalog,
  OriginalCatalog,
} from "../../../packages/catalog/src/index";
import type { CatalogRef } from "../../../packages/catalog/src/index";
import { randomBytes, randomInt, randomUUID, createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { WebSocket, WebSocketServer } from "ws";
import { makeReplay } from "../../../packages/replay/src/index";
import { bot, RULES_VERSION } from "../../../packages/battle-engine/src/index";
import { advance, bracket, elo } from "../../../packages/competition/src/index";
import type { BracketMatch } from "../../../packages/competition/src/index";
import { ClientMessage } from "../../../packages/battle-protocol/src/index";
import {
  createBattle,
  resolve,
  legal,
} from "../../../packages/battle-engine/src/index";
import type { Battle, Choice } from "../../../packages/battle-engine/src/index";
import {
  mkdirSync,
  readFileSync,
  existsSync,
  statSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import { resolve as resolvePath, extname, sep } from "node:path";
const dataDir = process.env.ARENA_DATA_DIR ?? "data";
mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(resolvePath(dataDir, "arena.sqlite"));
migrateDatabase(db);
const catalogRoot = resolvePath(dataDir, "catalogs");
const demoPath = existsSync(resolvePath("content/demo"))
  ? resolvePath("content/demo")
  : resolvePath("dist/server/content/demo");
const catalogs = loadCatalogs(catalogRoot, demoPath);
const catalogJobs = new CatalogJobs(dataDir);
function promoteCatalog(directory: string) {
  const candidate = inspectCatalog(directory);
  const key = catalogKey(candidate.ref);
  const old = catalogs.get(key);
  if (old) {
    if (old.entry.ref.hash !== candidate.ref.hash)
      throw Error("Versão conflitante");
    return old.entry;
  }
  const entry = installCatalog(directory, catalogRoot);
  registerCatalog(
    entry,
    "/api/catalog-assets/" + entry.ref.id + "/" + entry.ref.version,
  );
  catalogs.set(key, {
    entry,
    directory: resolvePath(catalogRoot, entry.ref.id, entry.ref.version),
  });
  return entry;
}
const statePath = resolvePath(dataDir, "catalog-state.json");
const disabledCatalogs = new Set<string>();
if (existsSync(statePath)) {
  try {
    const state: unknown = JSON.parse(readFileSync(statePath, "utf8"));
    if (Array.isArray(state))
      for (const key of state)
        if (typeof key === "string" && catalogs.has(key))
          disabledCatalogs.add(key);
  } catch {
    process.stderr.write("Estado de catálogos inválido\n");
  }
}
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
const profileId = (token?: string) =>
  token
    ? (db.prepare("SELECT id FROM profiles WHERE token_hash=?").get(hash(token))
        ?.id as string | undefined)
    : undefined;
interface Tournament {
  code: string;
  owner: string;
  players: string[];
  matches: BracketMatch[] | null;
}
function tournamentRoute(req: IncomingMessage, res: ServerResponse): boolean {
  const path = req.url ?? "";
  if (!path.startsWith("/api/tournaments")) return false;
  const reply = (status: number, data: unknown) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  const bearer = req.headers.authorization?.match(
    /^Bearer ([a-f0-9]{64})$/,
  )?.[1];
  const user = profileId(bearer);
  if (
    !user ||
    (req.method === "POST" &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
        req.headers.origin ?? "",
      ))
  ) {
    reply(403, { error: "Perfil ou origem inválidos" });
    return true;
  }
  try {
    if (req.method === "POST" && path === "/api/tournaments") {
      let code = "";
      do {
        code = String(randomInt(100000, 1000000));
      } while (
        db.prepare("SELECT code FROM tournaments WHERE code=?").get(code)
      );
      const t: Tournament = {
        code,
        owner: user,
        players: [user],
        matches: null,
      };
      db.prepare("INSERT INTO tournaments VALUES (?,?)").run(
        code,
        JSON.stringify(t),
      );
      reply(200, { ...t, you: user });
      return true;
    }
    const parts = path.match(
      /^\/api\/tournaments\/(\d{6})(?:\/(join|start|play)\/(\d+))?$/,
    );
    const simple = path.match(/^\/api\/tournaments\/(\d{6})\/(join|start)$/);
    const code = parts?.[1] ?? simple?.[1];
    if (!code) {
      reply(404, { error: "Rota inválida" });
      return true;
    }
    const row = db
      .prepare("SELECT data FROM tournaments WHERE code=?")
      .get(code);
    if (!row) {
      reply(404, { error: "Torneio não encontrado" });
      return true;
    }
    const t = JSON.parse(row.data as string) as Tournament;
    if (req.method === "GET" && path === "/api/tournaments/" + code) {
      reply(200, { ...t, you: user });
      return true;
    }
    if (req.method !== "POST") {
      reply(405, { error: "Método inválido" });
      return true;
    }
    if (simple?.[2] === "join") {
      if (t.matches || t.players.length >= 8)
        throw Error("Inscrições encerradas");
      if (!t.players.includes(user)) t.players.push(user);
    } else if (simple?.[2] === "start") {
      if (t.owner !== user || t.matches)
        throw Error("Somente o organizador pode iniciar");
      t.matches = bracket(t.players);
    } else if (parts?.[2] === "play") {
      const match = t.matches?.find((m) => m.id === Number(parts[3]));
      if (
        !match ||
        match.winner ||
        !match.players[0] ||
        !match.players[1] ||
        !match.players.includes(user)
      )
        throw Error("Partida indisponível");
      let room = [...rooms.values()].find(
        (r) =>
          r.tournament?.code === code &&
          r.tournament.matchId === match.id &&
          r.battle?.winner !== -1,
      );
      if (!room) {
        if (rooms.size >= 100) throw Error("Limite de salas");
        let roomCode = "";
        do {
          roomCode = String(randomInt(100000, 1000000));
        } while (rooms.has(roomCode));
        const teams = [
          ["cinder", "bramble", "tidefin"],
          ["geode", "zephyr", "emberling"],
        ];
        const players = match.players.map((profile, side) => ({
          profile: profile!,
          token: randomBytes(32).toString("hex"),
          team: teams[side],
          socket: null,
          seen: new Set<string>(),
        }));
        room = {
          code: roomCode,
          arena: "forest",
          players,
          watchers: new Set(),
          battle: createBattle([teams[0], teams[1]], randomInt(0, 2147483647)),
          choices: [null, null],
          history: [],
          updated: Date.now(),
          turnStarted: Date.now(),
          id: randomUUID(),
          tournament: { code, matchId: match.id },
        };
        rooms.set(roomCode, room);
        persistRoom(room);
      }
      const player = room.players.find((p) => p.profile === user)!;
      if (player.token.startsWith("sha256:")) {
        player.token = randomBytes(32).toString("hex");
        persistRoom(room);
      }
      reply(200, { code: room.code, token: player.token });
      return true;
    } else throw Error("Ação inválida");
    db.prepare("UPDATE tournaments SET data=? WHERE code=?").run(
      JSON.stringify(t),
      code,
    );
    reply(200, { ...t, you: user });
  } catch (e) {
    reply(400, {
      error: e instanceof Error ? e.message : "Solicitação inválida",
    });
  }
  return true;
}
const save = db.prepare("INSERT OR IGNORE INTO matches VALUES (?,?,?,?)");
interface Player {
  profile?: string;
  token: string;
  team: string[];
  socket: WebSocket | null;
  seen: Set<string>;
}
interface Room {
  code: string;
  arena: "forest" | "crater" | "coast" | "ice" | "stadium";
  players: Player[];
  watchers: Set<WebSocket>;
  battle: Battle | null;
  choices: [Choice | null, Choice | null];
  history: [Choice, Choice][];
  updated: number;
  turnStarted: number;
  id: string;
  catalog?: CatalogRef;
  tournament?: { code: string; matchId: number };
}
const rooms = new Map<string, Room>();
const doublesRooms = new DoublesRooms(db);
const roomWrite = db.prepare(
  "INSERT OR REPLACE INTO room_snapshots(code,format,rules,data) VALUES (?,1,?,?)",
);
const roomDelete = db.prepare("DELETE FROM room_snapshots WHERE code=?");
function tokenHash(token: string) {
  return token.startsWith("sha256:") ? token : "sha256:" + hash(token);
}
function persistRoom(room: Room) {
  const { watchers: _watchers, players, ...state } = room;
  void _watchers;
  roomWrite.run(
    room.code,
    RULES_VERSION,
    JSON.stringify({
      ...state,
      players: players.map(({ socket: _socket, seen, token, ...player }) => {
        void _socket;
        return { ...player, token: tokenHash(token), seen: [...seen] };
      }),
    }),
  );
}
function restoreRooms() {
  let restored = 0,
    incompatible = 0;
  for (const row of db
    .prepare("SELECT code,format,rules,data FROM room_snapshots")
    .all()) {
    if (row.format !== 1 || row.rules !== RULES_VERSION) {
      incompatible++;
      continue;
    }
    try {
      const stored = JSON.parse(row.data as string) as Omit<
        Room,
        "players" | "watchers"
      > & {
        players: (Omit<Player, "socket" | "seen"> & { seen: string[] })[];
      };
      if (
        stored.code !== row.code ||
        !Array.isArray(stored.players) ||
        !Array.isArray(stored.history)
      )
        throw Error("snapshot");
      for (const player of stored.players)
        validateTeam(player.team, catalogOf(player.team[0]), false);
      if (
        stored.catalog &&
        !sameCatalog(stored.catalog, catalogOf(stored.players[0].team[0]))
      )
        throw Error("Catálogo da sala incompatível");
      if (
        stored.battle?.catalog &&
        !sameCatalog(
          catalogOf(stored.battle.sides[0].team[0].id),
          stored.battle.catalog,
        )
      )
        throw Error("Catálogo do snapshot incompatível");
      const room: Room = {
        ...stored,
        players: stored.players.map((p) => ({
          ...p,
          socket: null,
          seen: new Set(p.seen),
        })),
        watchers: new Set(),
      };
      rooms.set(room.code, room);
      restored++;
    } catch {
      incompatible++;
    }
  }
  process.stderr.write(
    JSON.stringify({ event: "rooms_restored", restored, incompatible }) + "\n",
  );
}
type Identity = { room: Room; side: number };
const identities = new Map<WebSocket, Identity>();
const send = (ws: WebSocket | null, m: unknown) => {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m));
};
function broadcast(r: Room) {
  const snapshot = r.battle ? { ...r.battle, seed: 0, rng: 0 } : null;
  r.players.forEach((p, side) =>
    send(p.socket, {
      type: "snapshot",
      version: 1,
      code: r.code,
      arena: r.arena,
      catalog: r.catalog ?? OriginalCatalog,
      rules: RULES_VERSION,
      format: "singles",
      side,
      battle: snapshot,
      ready: r.players.length === 2,
      submitted: !!r.choices[side],
    }),
  );
  r.watchers.forEach((ws) =>
    send(ws, {
      type: "snapshot",
      version: 1,
      code: r.code,
      arena: r.arena,
      catalog: r.catalog ?? OriginalCatalog,
      rules: RULES_VERSION,
      format: "singles",
      side: -1,
      battle: snapshot,
      ready: r.players.length === 2,
      submitted: false,
    }),
  );
}
function detach(ws: WebSocket) {
  const i = identities.get(ws);
  if (!i) return;
  if (i.side < 0) i.room.watchers.delete(ws);
  else if (i.room.players[i.side]?.socket === ws)
    i.room.players[i.side].socket = null;
  identities.delete(ws);
}
function finish(r: Room) {
  if (r.battle?.phase !== "finished") return;
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = save.run(
      r.id,
      new Date().toISOString(),
      r.battle.winner,
      JSON.stringify({
        version: 1,
        rules: RULES_VERSION,
        seed: r.battle.seed,
        teams: r.players.map((p) => p.team),
        choices: r.history,
        final: r.battle,
      }),
    );
    const [a, b] = r.players.map((p) => p.profile);
    if (
      result.changes &&
      !r.battle.catalog &&
      a &&
      b &&
      a !== b &&
      r.players[0].team.length === r.players[1].team.length
    ) {
      const get = db.prepare("SELECT rating FROM profiles WHERE id=?");
      const ra = get.get(a)?.rating as number,
        rb = get.get(b)?.rating as number;
      const [na, nb] = elo(
        ra,
        rb,
        r.battle.winner === -1 ? 0.5 : r.battle.winner === 0 ? 1 : 0,
      );
      const update = db.prepare(
        "UPDATE profiles SET rating=?, played=played+1 WHERE id=?",
      );
      update.run(na, a);
      update.run(nb, b);
    }
    if (
      result.changes &&
      r.tournament &&
      r.battle.winner !== null &&
      r.battle.winner >= 0
    ) {
      const row = db
        .prepare("SELECT data FROM tournaments WHERE code=?")
        .get(r.tournament.code);
      if (row) {
        const tournament = JSON.parse(row.data as string) as Tournament;
        const winner = r.players[r.battle.winner].profile;
        if (tournament.matches && winner) {
          tournament.matches = advance(
            tournament.matches,
            r.tournament.matchId,
            winner,
          );
          db.prepare("UPDATE tournaments SET data=? WHERE code=?").run(
            JSON.stringify(tournament),
            tournament.code,
          );
        }
      }
    }
    persistRoom(r);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
function validateTeam(
  team: string[],
  requested?: import("../../../packages/catalog/src/index").CatalogRef,
  requireActive = true,
) {
  createBattle([team, team], 0);
  const actual = catalogOf(team[0]);
  if (!sameCatalog(actual, requested ?? OriginalCatalog))
    throw Error("Catálogo ausente ou incompatível");
  if (requireActive && disabledCatalogs.has(catalogKey(actual)))
    throw Error("Catálogo desativado");
}
const profileRequests = new Map<string, { time: number; count: number }>();
const server = createServer((req, res) => {
  const id = randomUUID();
  res.setHeader("X-Request-Id", id);
  res.setHeader("Content-Type", "application/json");
  if (req.method === "GET" && req.url === "/api/catalogs") {
    res.end(
      JSON.stringify(
        [...catalogs.entries()].map(([key, x]) => ({
          ...x.entry,
          active: !disabledCatalogs.has(key),
        })),
      ),
    );
    return;
  }
  const jobRoute =
    req.url &&
    /^\/api\/catalog-jobs\/(inspect|normalize|preview|[a-f0-9-]{36})(?:\/(cancel|promote|preview\/([a-z][a-z0-9-]*\.png)))?$/.exec(
      req.url,
    );
  if (jobRoute) {
    const [, key, action, image] = jobRoute;
    if (
      req.method === "POST" &&
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
        req.headers.origin ?? "",
      )
    ) {
      res.statusCode = 403;
      res.end('{"error":"origin"}');
      return;
    }
    try {
      if (
        req.method === "POST" &&
        ["inspect", "normalize", "preview"].includes(key) &&
        !action
      ) {
        res.end(JSON.stringify(catalogJobs.start(key as JobOperation)));
        return;
      }
      const job = catalogJobs.get(key);
      if (!job) throw Error("Job não encontrado");
      if (req.method === "GET" && !action) {
        res.end(JSON.stringify(job));
        return;
      }
      if (req.method === "POST" && action === "cancel") {
        catalogJobs.cancel(key);
        res.end(JSON.stringify(job));
        return;
      }
      if (
        req.method === "POST" &&
        action === "promote" &&
        job.state === "succeeded" &&
        job.operation === "normalize"
      ) {
        const entry = promoteCatalog(
          resolvePath(catalogJobs.directory(key), "output"),
        );
        res.end(JSON.stringify({ ok: true, ref: entry.ref }));
        return;
      }
      if (
        req.method === "GET" &&
        image &&
        job.state === "succeeded" &&
        job.operation !== "inspect"
      ) {
        const folder =
          job.operation === "normalize" ? "output-preview" : "output";
        res.setHeader("Content-Type", "image/png");
        res.end(
          readFileSync(resolvePath(catalogJobs.directory(key), folder, image)),
        );
        return;
      }
      throw Error("Operação indisponível");
    } catch (error) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: String(error) }));
      return;
    }
  }
  const state =
    req.url &&
    /^\/api\/catalog-state\/([a-z][a-z0-9-]*)\/(\d+\.\d+\.\d+)\/(enable|disable)$/.exec(
      req.url,
    );
  if (req.method === "POST" && state) {
    if (
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
        req.headers.origin ?? "",
      )
    ) {
      res.statusCode = 403;
      res.end('{"error":"origin"}');
      return;
    }
    const key = state[1] + "@" + state[2];
    if (!catalogs.has(key)) {
      res.statusCode = 404;
      res.end('{"error":"not_found"}');
      return;
    }
    const next = new Set(disabledCatalogs);
    if (state[3] === "disable") next.add(key);
    else next.delete(key);
    try {
      writeFileSync(statePath + ".tmp", JSON.stringify([...next]));
      renameSync(statePath + ".tmp", statePath);
      disabledCatalogs.clear();
      next.forEach((k) => disabledCatalogs.add(k));
      res.end('{"ok":true}');
    } catch {
      res.statusCode = 500;
      res.end('{"error":"state"}');
    }
    return;
  }
  if (req.method === "GET" && req.url?.startsWith("/api/catalog-assets/")) {
    const match =
      /^\/api\/catalog-assets\/([a-z0-9-]+)\/(\d+\.\d+\.\d+)\/([a-z][a-z0-9-]*\.png)$/.exec(
        req.url,
      );
    const item = match && catalogs.get(match[1] + "@" + match[2]);
    if (
      !match ||
      !item ||
      !item.entry.manifest.files.some((f) => f.path === match[3])
    ) {
      res.statusCode = 404;
      res.end('{"error":"not_found"}');
      return;
    }
    try {
      const bytes = readFileSync(resolvePath(item.directory, match[3]));
      const expected = item.entry.manifest.files.find(
        (f) => f.path === match[3],
      )!.sha256;
      if (createHash("sha256").update(bytes).digest("hex") !== expected)
        throw Error("Asset alterado");
      res.setHeader("Content-Type", "image/png");
      res.end(bytes);
    } catch {
      res.statusCode = 404;
      res.end();
    }
    return;
  }
  if (req.method === "POST" && req.url === "/api/catalog-install") {
    if (
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
        req.headers.origin ?? "",
      )
    ) {
      res.statusCode = 403;
      res.end('{"error":"origin"}');
      return;
    }
    try {
      const zip = resolvePath(dataDir, "catalog-inbox.zip");
      const entry = withCatalogSource(
        existsSync(zip) ? zip : resolvePath(dataDir, "catalog-inbox"),
        promoteCatalog,
      );
      res.end(JSON.stringify({ ok: true, ref: entry.ref }));
    } catch (error) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: String(error) }));
    }
    return;
  }
  if (tournamentRoute(req, res)) return;
  if (req.method === "POST" && req.url === "/api/profile") {
    if (
      !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(
        req.headers.origin ?? "",
      )
    ) {
      res.statusCode = 403;
      res.end('{"error":"origin"}');
      return;
    }
    const key = req.socket.remoteAddress ?? "local",
      now = Date.now(),
      entry = profileRequests.get(key);
    const rate =
      entry && now - entry.time < 60000 ? entry : { time: now, count: 0 };
    rate.count++;
    profileRequests.set(key, rate);
    if (rate.count > 30) {
      res.statusCode = 429;
      res.end('{"error":"rate"}');
      return;
    }
    const token = randomBytes(32).toString("hex"),
      name = "Rift-" + randomBytes(5).toString("hex");
    db.prepare("INSERT INTO profiles(id,token_hash) VALUES (?,?)").run(
      name,
      hash(token),
    );
    res.end(JSON.stringify({ token, name }));
    return;
  }
  if (req.method === "GET" && req.url === "/api/ranking") {
    res.end(
      JSON.stringify(
        db
          .prepare(
            "SELECT id AS name,rating,played FROM profiles WHERE played>0 ORDER BY rating DESC, id LIMIT 50",
          )
          .all(),
      ),
    );
    return;
  }
  if (
    req.method === "GET" &&
    (req.url === "/api/health" || req.url === "/api/ready")
  ) {
    try {
      db.prepare("SELECT 1").get();
      res.end(JSON.stringify({ status: "ok", version: "0.1.0" }));
    } catch {
      res.statusCode = 503;
      res.end('{"status":"unavailable"}');
    }
    return;
  }
  if (req.method === "GET" && req.url && !req.url.startsWith("/api/")) {
    try {
      const base = resolvePath("dist/web"),
        pathname = decodeURIComponent(
          new URL(req.url, "http://localhost").pathname,
        );
      const file = resolvePath(
        base,
        "." + (pathname === "/" ? "/index.html" : pathname),
      );
      if (
        file.startsWith(base + sep) &&
        existsSync(file) &&
        statSync(file).isFile()
      ) {
        const types: Record<string, string> = {
          ".html": "text/html; charset=utf-8",
          ".js": "text/javascript",
          ".css": "text/css",
          ".json": "application/json",
          ".glb": "model/gltf-binary",
          ".png": "image/png",
          ".svg": "image/svg+xml",
          ".woff2": "font/woff2",
        };
        res.setHeader(
          "Content-Type",
          types[extname(file)] ?? "application/octet-stream",
        );
        res.end(readFileSync(file));
        return;
      }
    } catch {
      /* Invalid path. */
    }
  }
  res.statusCode = 404;
  res.end('{"error":"not_found"}');
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 8192 });
server.on("upgrade", (req, socket, head) => {
  const origin = req.headers.origin;
  if (
    wss.clients.size >= 250 ||
    req.url !== "/socket" ||
    !origin ||
    !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  ) {
    socket.destroy();
    return;
  }
  wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
});
wss.on("connection", (ws) => {
  let count = 0,
    start = Date.now();
  ws.on("close", () => {
    detach(ws);
    doublesRooms.detach(ws);
  });
  ws.on("message", (raw) => {
    const fail = (message: string) => send(ws, { type: "error", message });
    if (Date.now() - start > 1000) {
      start = Date.now();
      count = 0;
    }
    if (++count > 20) {
      fail("Limite de mensagens excedido");
      return;
    }
    try {
      const input = JSON.parse(raw.toString());
      if (typeof input.type === "string" && input.type.startsWith("d-")) {
        if (identities.has(ws)) throw Error("Conexão já vinculada");
        doublesRooms.handle(ws, input);
        return;
      }
      if (doublesRooms.has(ws)) throw Error("Conexão já vinculada");
      const msg = ClientMessage.parse(input);
      if (msg.type === "create") {
        if (identities.has(ws) || rooms.size >= 100)
          throw Error("Sala indisponível");
        validateTeam(msg.team, msg.catalog);
        let code = "";
        do {
          code = String(randomInt(100000, 1000000));
        } while (rooms.has(code));
        const token = randomBytes(32).toString("hex");
        const r: Room = {
          code,
          arena: msg.arena,
          ...(!sameCatalog(catalogOf(msg.team[0]), OriginalCatalog)
            ? { catalog: catalogOf(msg.team[0]) }
            : {}),
          players: [
            {
              profile: profileId(msg.profile),
              token,
              team: msg.team,
              socket: ws,
              seen: new Set(),
            },
          ],
          watchers: new Set(),
          battle: null,
          choices: [null, null],
          history: [],
          updated: Date.now(),
          turnStarted: Date.now(),
          id: randomUUID(),
        };
        rooms.set(code, r);
        identities.set(ws, { room: r, side: 0 });
        persistRoom(r);
        send(ws, { type: "session", code, token });
        broadcast(r);
        return;
      }
      if (
        msg.type === "join" ||
        msg.type === "watch" ||
        msg.type === "resume"
      ) {
        const r = rooms.get(msg.code);
        if (!r || identities.has(ws))
          throw Error("Sala não encontrada ou conexão já vinculada");
        if (msg.type === "watch") {
          if (r.watchers.size >= 20) throw Error("Limite de espectadores");
          r.watchers.add(ws);
          identities.set(ws, { room: r, side: -1 });
          broadcast(r);
          return;
        }
        if (msg.type === "resume") {
          const side = r.players.findIndex(
            (p) => tokenHash(p.token) === tokenHash(msg.token),
          );
          if (side < 0) throw Error("Sessão inválida");
          const old = r.players[side].socket;
          if (old && old !== ws) {
            detach(old);
            old.close(1000, "Sessão retomada");
          }
          r.players[side].socket = ws;
          identities.set(ws, { room: r, side });
          send(ws, { type: "session", code: r.code, token: msg.token });
          broadcast(r);
          return;
        }
        if (r.players.length !== 1) throw Error("Sala cheia");
        validateTeam(msg.team, msg.catalog);
        if (!sameCatalog(r.catalog ?? OriginalCatalog, catalogOf(msg.team[0])))
          throw Error("Catálogo da sala incompatível");
        const battle = createBattle(
          [r.players[0].team, msg.team],
          randomInt(0, 2147483647),
        );
        const token = randomBytes(32).toString("hex");
        r.players.push({
          profile: profileId(msg.profile),
          token,
          team: msg.team,
          socket: ws,
          seen: new Set(),
        });
        r.battle = battle;
        persistRoom(r);
        identities.set(ws, { room: r, side: 1 });
        send(ws, { type: "session", code: r.code, token });
        broadcast(r);
        return;
      }
      const i = identities.get(ws);
      if (!i) throw Error("Entre em uma sala");
      const r = i.room;
      if (msg.type === "leave") {
        detach(ws);
        send(ws, { type: "left" });
        return;
      }
      if (msg.type === "replay") {
        if (!r.battle || r.battle.phase !== "finished")
          throw Error("Replay disponível após o fim");
        send(ws, {
          type: "replay",
          record: makeReplay(
            r.battle.seed,
            r.arena,
            [r.players[0].team, r.players[1].team],
            r.history,
            r.battle,
          ),
        });
        return;
      }
      if (msg.type !== "choice" || i.side < 0 || !r.battle)
        throw Error("Comando não permitido");
      const p = r.players[i.side];
      if (p.seen.has(msg.id)) {
        send(ws, { type: "ack", id: msg.id });
        return;
      }
      if (
        msg.turn !== r.battle.turn ||
        r.choices[i.side] ||
        !legal(r.battle, i.side, msg.choice)
      )
        throw Error("Turno ou ação inválida");
      p.seen.add(msg.id);
      if (p.seen.size > 5000) p.seen.delete(p.seen.values().next().value!);
      r.choices[i.side] = msg.choice;
      if (msg.choice.kind === "surrender" && !r.choices[1 - i.side])
        r.choices[1 - i.side] = bot(r.battle, 1 - i.side);
      if (r.choices[0] && r.choices[1]) {
        const pair: [Choice, Choice] = [r.choices[0], r.choices[1]];
        r.battle = resolve(r.battle, pair);
        r.history.push(pair);
        r.choices = [null, null];
        r.turnStarted = Date.now();
        finish(r);
      }
      r.updated = Date.now();
      persistRoom(r);
      send(ws, { type: "ack", id: msg.id });
      broadcast(r);
    } catch (e) {
      fail(
        e instanceof Error && e.message.length < 100
          ? e.message
          : "Mensagem inválida",
      );
    }
  });
});
const turnTimeout = Math.max(
  1000,
  Math.min(300000, Number(process.env.TURN_TIMEOUT_MS) || 90000),
);
restoreRooms();
const timer = setInterval(() => {
  doublesRooms.sweep(turnTimeout);
  for (const [code, r] of rooms) {
    const now = Date.now();
    if (r.battle?.phase === "choosing" && now - r.turnStarted > turnTimeout) {
      const pair: [Choice, Choice] = [
        r.choices[0] ?? { kind: "surrender" },
        r.choices[1] ?? { kind: "surrender" },
      ];
      r.battle = resolve(r.battle, pair);
      r.history.push(pair);
      r.choices = [null, null];
      r.updated = now;
      finish(r);
      persistRoom(r);
      broadcast(r);
    }
    if (now - r.updated > 30 * 60 * 1000) {
      r.players.forEach((p) => p.socket?.close());
      r.watchers.forEach((s) => s.close());
      rooms.delete(code);
      roomDelete.run(code);
    }
  }
}, 500);
timer.unref();
const port = Number(process.env.PORT ?? 3001);
server.listen(port, "127.0.0.1", () =>
  process.stdout.write(
    JSON.stringify({
      event: "listening",
      port:
        server.address() && typeof server.address() === "object"
          ? (server.address() as { port: number }).port
          : port,
    }) + "\n",
  ),
);
process.on("SIGTERM", () => {
  clearInterval(timer);
  wss.close();
  server.close(() => {
    db.close();
  });
});
