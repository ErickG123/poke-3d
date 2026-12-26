import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import { Pool } from "pg";
import WebSocket from "ws";
import { chromium } from "@playwright/test";
import { createDoubles, doubleBot } from "../packages/doubles/src/index";
import { OriginalCatalog } from "../packages/catalog/src/index";
import { mkdirSync, writeFileSync } from "node:fs";

const url = process.env.DATABASE_URL;
if (
  !url ||
  process.env.DATABASE_ENV !== "test" ||
  !["localhost", "127.0.0.1"].includes(new URL(url).hostname)
)
  throw Error(
    "QA exige DATABASE_ENV=test e PostgreSQL descartável em localhost.",
  );
const db = new Pool({ connectionString: url, connectionTimeoutMillis: 5000 });
const env = (
  await db.query("SELECT DISTINCT environment FROM schema_migrations")
).rows;
if (env.length !== 1 || env[0].environment !== "test")
  throw Error("Banco não é de teste");
const port = () =>
  new Promise<number>((resolve, reject) => {
    const s = createServer();
    s.on("error", reject);
    s.listen(0, "127.0.0.1", () => {
      const address = s.address();
      if (!address || typeof address === "string") return reject(Error("port"));
      const p = address.port;
      s.close(() => resolve(p));
    });
  });
const ports = [await port(), await port()];
const bases = ports.map((p) => "http://127.0.0.1:" + p);
const children: ChildProcess[] = [];
async function start(i: number) {
  const child = spawn(
    process.execPath,
    ["--import", "tsx", "tools/cloud-dev.ts"],
    {
      env: {
        ...process.env,
        CLOUD_API_PORT: String(ports[i]),
        CLOUD_SERVE_WEB: "1",
      },
      stdio: "ignore",
    },
  );
  children[i] = child;
  for (let n = 0; n < 100; n++) {
    try {
      if ((await fetch(bases[i] + "/api/health")).ok) return;
    } catch {
      /* starting */
    }
    if (child.exitCode !== null) throw Error("Backend encerrou");
    await new Promise((r) => setTimeout(r, 100));
  }
  throw Error("Backend não iniciou");
}
async function call(i: number, path: string, token?: string, data?: object) {
  const r = await fetch(bases[i] + path, {
    method: data ? "POST" : "GET",
    headers: {
      Origin: bases[i],
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(data ? { "Content-Type": "application/json" } : {}),
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
  });
  return { status: r.status, data: await r.json() };
}
let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
try {
  await start(0);
  await start(1);
  const a = (await call(0, "/api/profile", undefined, {})).data.token as string;
  const b = (await call(1, "/api/profile", undefined, {})).data.token as string;
  const c = (await call(0, "/api/profile", undefined, {})).data.token as string;
  const savedId = randomUUID();
  assert.equal(
    (
      await call(0, "/api/teams", a, {
        id: savedId,
        catalog: OriginalCatalog,
        name: "Teste",
        team: ["cinder"],
      })
    ).status,
    200,
  );
  assert.equal((await call(1, "/api/teams", b)).data.length, 0);
  assert.equal((await call(1, "/api/teams", a)).data[0].id, savedId);
  const demo = (await call(0, "/api/catalogs")).data[0];
  const demoId =
    demo.ref.id + "@" + demo.ref.version + ":" + demo.manifest.creatures[0].id;
  assert.equal(
    (
      await call(0, "/api/online", a, {
        id: randomUUID(),
        type: "create",
        arena: "forest",
        team: [demoId],
        catalog: OriginalCatalog,
      })
    ).status,
    409,
  );
  assert.equal(
    (
      await call(0, "/api/online", a, {
        id: randomUUID(),
        type: "create",
        arena: "forest",
        team: [demoId],
        catalog: demo.ref,
      })
    ).status,
    200,
  );
  const create = {
    id: randomUUID(),
    type: "create",
    arena: "forest",
    team: ["cinder", "bramble", "tidefin"],
  };
  const created = await call(0, "/api/online", a, create);
  assert.equal(created.status, 200);
  const code = created.data.code as string;
  assert.deepEqual(
    (await call(1, "/api/online", a, create)).data,
    created.data,
  );
  assert.equal(
    (await call(1, "/api/online", a, { ...create, arena: "ice" })).status,
    409,
  );
  const joined = await call(1, "/api/online", b, {
    id: randomUUID(),
    type: "join",
    code,
    team: ["geode", "zephyr", "emberling"],
  });
  assert.equal(joined.status, 200);
  const rev = joined.data.revision as number;
  const spectator = await call(0, "/api/online?code=" + code, c);
  assert.equal(spectator.data.snapshot.side, -1);
  assert.equal(spectator.data.snapshot.battle.seed, 0);
  const choices = [
    {
      id: randomUUID(),
      type: "choice",
      code,
      revision: rev,
      turn: 1,
      choice: { kind: "attack", move: "spark" },
    },
    {
      id: randomUUID(),
      type: "choice",
      code,
      revision: rev,
      turn: 1,
      choice: { kind: "attack", move: "shard" },
    },
  ];
  const first = await call(0, "/api/online", a, choices[0]);
  assert.equal(first.status, 200);
  const privateView = await call(1, "/api/online?code=" + code, c);
  assert.equal(privateView.data.snapshot.submitted, false);
  assert.equal(JSON.stringify(privateView.data).includes('"choice"'), false);
  assert.equal((await call(1, "/api/online", c, choices[1])).status, 403);
  const second = await call(1, "/api/online", b, choices[1]);
  assert.equal(second.status, 200);
  assert.equal(second.data.battle.turn, 2);
  assert.deepEqual(
    (await call(0, "/api/online", b, choices[1])).data,
    second.data,
  );
  assert.equal(
    (await call(0, "/api/online", a, { ...choices[0], id: randomUUID() }))
      .status,
    409,
  );
  const turn = second.data.battle.turn;
  const revision = second.data.revision;
  const simultaneous = await Promise.all([
    call(0, "/api/online", a, {
      id: randomUUID(),
      type: "choice",
      code,
      turn,
      revision,
      choice: { kind: "surrender" },
    }),
    call(1, "/api/online", b, {
      id: randomUUID(),
      type: "choice",
      code,
      turn,
      revision,
      choice: { kind: "surrender" },
    }),
  ]);
  assert.equal(simultaneous.filter((x) => x.status === 200).length, 1);
  const final = await call(1, "/api/online?code=" + code, c);
  assert.equal(final.data.snapshot.battle.phase, "finished");
  assert.equal((await call(0, "/api/replay?code=" + code, a)).data.version, 1);
  assert.equal(
    (
      await db.query(
        "SELECT count(*)::int AS n FROM match_results WHERE battle_id=(SELECT id FROM online_rooms WHERE code=$1)",
        [code],
      )
    ).rows[0].n,
    1,
  );
  children[0].kill();
  await start(0);
  assert.equal(
    (await call(0, "/api/online?code=" + code, a)).data.snapshot.battle.phase,
    "finished",
  );
  const socket = new WebSocket(
    bases[1].replace("http:", "ws:") + "/api/socket",
    { origin: bases[1] },
  );
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error("Socket timeout")), 10000);
    socket.on("open", () => socket.send(JSON.stringify({ code, token: a })));
    socket.on("message", (raw) => {
      try {
        assert.equal(JSON.parse(raw.toString()).snapshot.code, code);
        clearTimeout(timer);
        resolve();
      } catch (e) {
        reject(e);
      }
    });
    socket.on("error", reject);
  });
  socket.close();
  const waiting = await call(0, "/api/online", a, {
    ...create,
    id: randomUUID(),
  });
  const code2 = waiting.data.code;
  const started = await call(1, "/api/online", b, {
    id: randomUUID(),
    type: "join",
    code: code2,
    team: ["geode"],
  });
  assert.equal(started.status, 200);
  await db.query(
    "UPDATE online_rooms SET deadline=now()-interval '1 second' WHERE code=$1",
    [code2],
  );
  assert.equal(
    (await call(0, "/api/online?code=" + code2, a)).data.snapshot.battle.phase,
    "finished",
  );
  const third = await call(0, "/api/online", a, {
    ...create,
    id: randomUUID(),
  });
  const joinedThird = await call(1, "/api/online", b, {
    id: randomUUID(),
    type: "join",
    code: third.data.code,
    team: ["geode", "zephyr", "emberling"],
  });
  const liveCode = third.data.code as string;
  const liveRevision = joinedThird.data.revision as number;
  const live = new WebSocket(bases[1].replace("http:", "ws:") + "/api/socket", {
    origin: bases[1],
  });
  const updated = new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(Error("Atualização entre instâncias ausente")),
      15000,
    );
    live.on("open", () =>
      live.send(
        JSON.stringify({ code: liveCode, token: a, after: liveRevision }),
      ),
    );
    live.on("message", (raw) => {
      const m = JSON.parse(raw.toString());
      if (m.snapshot?.battle?.turn === 2) {
        clearTimeout(timer);
        resolve();
      }
    });
    live.on("error", reject);
  });
  try {
    await new Promise<void>((resolve, reject) => {
      live.once("open", () => resolve());
      live.once("error", reject);
    });
    const both = await Promise.all([
      call(0, "/api/online", a, {
        id: randomUUID(),
        type: "choice",
        code: liveCode,
        turn: 1,
        revision: liveRevision,
        choice: { kind: "attack", move: "spark" },
      }),
      call(1, "/api/online", b, {
        id: randomUUID(),
        type: "choice",
        code: liveCode,
        turn: 1,
        revision: liveRevision,
        choice: { kind: "attack", move: "shard" },
      }),
    ]);
    assert.deepEqual(
      both.map((x) => x.status),
      [200, 200],
    );
    await updated;
    assert.equal(
      (await call(0, "/api/online?code=" + liveCode, a)).data.snapshot.battle
        .turn,
      2,
    );
  } finally {
    live.close();
  }
  const teamA = ["cinder", "bramble", "tidefin"],
    teamB = ["geode", "zephyr", "emberling"];
  const dc = await call(0, "/api/doubles", a, {
    id: randomUUID(),
    type: "d-create",
    team: teamA,
  });
  const dcode = dc.data.code;
  const dj = await call(1, "/api/doubles", b, {
    id: randomUUID(),
    type: "d-join",
    code: dcode,
    team: teamB,
  });
  assert.equal(dj.status, 200);
  const dbattle = createDoubles([teamA, teamB], 0);
  const da = {
    id: randomUUID(),
    type: "d-choice",
    code: dcode,
    turn: 1,
    choices: doubleBot(dbattle, 0),
  };
  const dd = {
    id: randomUUID(),
    type: "d-choice",
    code: dcode,
    turn: 1,
    choices: doubleBot(dbattle, 1),
  };
  assert.equal((await call(0, "/api/doubles", a, da)).status, 200);
  assert.equal(
    (await call(1, "/api/doubles?code=" + dcode, c)).data.submitted,
    false,
  );
  assert.equal((await call(1, "/api/doubles", c, dd)).status, 403);
  assert.equal((await call(1, "/api/doubles", b, dd)).data.battle.turn, 2);
  assert.equal((await call(0, "/api/doubles", a, da)).status, 200);
  await db.query(
    "UPDATE doubles_rooms SET deadline=now()-interval '1 second' WHERE code=$1",
    [dcode],
  );
  assert.notEqual(
    (await call(0, "/api/doubles?code=" + dcode, a)).data.battle.winner,
    null,
  );
  assert.equal(
    (await call(0, "/api/doubles-replay?code=" + dcode, a)).data.format,
    "doubles",
  );
  const t = await call(0, "/api/tournaments", a, {});
  const tc = t.data.code;
  const tb = await call(1, "/api/tournaments/" + tc + "/join", b, {});
  const tt = await call(0, "/api/tournaments/" + tc + "/join", c, {});
  const ids = new Map<string, string>([
    [t.data.you, a],
    [tb.data.you, b],
    [tt.data.you, c],
  ]);
  const bracket = await call(0, "/api/tournaments/" + tc + "/start", a, {});
  assert.equal(bracket.status, 200);
  const match = bracket.data.matches.find(
    (m: { players: (string | null)[]; winner: string | null }) =>
      !m.winner && m.players.every(Boolean),
  );
  const player = ids.get(match.players[0])!;
  const game = await call(
    1,
    "/api/tournaments/" + tc + "/play/" + match.id,
    player,
    {},
  );
  assert.equal(game.status, 200);
  const view = (await call(0, "/api/online?code=" + game.data.code, player))
    .data.snapshot;
  assert.equal(
    (
      await call(1, "/api/online", player, {
        id: randomUUID(),
        type: "choice",
        code: game.data.code,
        revision: view.revision,
        turn: view.battle.turn,
        choice: { kind: "surrender" },
      })
    ).status,
    200,
  );
  const advanced = await call(0, "/api/tournaments/" + tc, a);
  assert.ok(
    advanced.data.matches.find((m: { id: number }) => m.id === match.id).winner,
  );
  const noOrigin = await fetch(bases[0] + "/api/profile", { method: "POST" });
  assert.equal(noOrigin.status, 403);
  browser = await chromium.launch();
  const contexts = await Promise.all([
    browser.newContext(),
    browser.newContext(),
  ]);
  try {
    const [pa, pb] = await Promise.all(contexts.map((x) => x.newPage()));
    await Promise.all([pa.goto(bases[0]), pb.goto(bases[1])]);
    await pa.getByRole("button", { name: "Multiplayer", exact: true }).click();
    await pb.getByRole("button", { name: "Multiplayer", exact: true }).click();
    await pa.getByRole("button", { name: "Criar sala privada" }).click();
    const heading = pa.getByRole("heading", { name: /Sala \d{6}/ });
    await heading.waitFor({ timeout: 20000 });
    const roomCode = (await heading.innerText()).match(/\d{6}/)![0];
    await pb.getByLabel("Código da sala").fill(roomCode);
    await pb.getByRole("button", { name: "Entrar na sala" }).click();
    await pb
      .getByText(/Turno 1/)
      .first()
      .waitFor({ timeout: 20000 });
    await pa
      .getByText(/Turno 1/)
      .first()
      .waitFor({ timeout: 20000 });
    await pa.getByRole("button", { name: "Batalha em duplas" }).click();
    await pb.getByRole("button", { name: "Batalha em duplas" }).click();
    await pa.getByRole("button", { name: "Duplas online" }).click();
    await pb.getByRole("button", { name: "Duplas online" }).click();
    await pa.getByRole("button", { name: "Criar sala de duplas" }).click();
    const doubleHeading = pa.getByRole("heading", { name: /Sala \d{6}/ });
    await doubleHeading.waitFor({ timeout: 20000 });
    const doubleCode = (await doubleHeading.innerText()).match(/\d{6}/)![0];
    await pb.getByLabel("Código", { exact: true }).fill(doubleCode);
    await pb.getByRole("button", { name: "Entrar", exact: true }).click();
    await pb
      .getByText(/Turno 1/)
      .first()
      .waitFor({ timeout: 20000 });
    await pa
      .getByText(/Turno 1/)
      .first()
      .waitFor({ timeout: 20000 });
    await pa.getByRole("button", { name: "Confirmar turno" }).click();
    await pb.getByRole("button", { name: "Confirmar turno" }).click();
    await pb
      .getByText(/Turno 2/)
      .first()
      .waitFor({ timeout: 20000 });
    await pa
      .getByText(/Turno 2/)
      .first()
      .waitFor({ timeout: 20000 });
    await pa.getByRole("button", { name: "Pacotes de criaturas" }).click();
    await pa.getByLabel("Experiência").selectOption("rift-demo@1.0.0");
    await pa
      .getByRole("group", { name: /Equipe 1/ })
      .getByLabel(/Cindervolt/)
      .check();
    await pa
      .getByRole("group", { name: /Equipe 2/ })
      .getByLabel(/Geodraco/)
      .check();
    await pa.getByRole("button", { name: "Iniciar batalha do pacote" }).click();
    await pa
      .getByText(/Turno 1/)
      .first()
      .waitFor({ timeout: 20000 });
    mkdirSync("artifacts/qa", { recursive: true });
    await pa.screenshot({ path: "artifacts/qa/deploy-catalog-battle.png" });
    const offline = await browser.newPage();
    await offline.route("**/api/**", (r) => r.abort());
    await offline.addInitScript(`Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia: async () => { throw new DOMException("Denied", "NotAllowedError"); },
        enumerateDevices: async () => [] }
    });`);
    await offline.goto(bases[0]);
    await offline
      .getByRole("button", { name: /Faísca Solar/ })
      .first()
      .click();
    await offline.getByRole("button", { name: "Laboratório AR" }).click();
    await offline.getByRole("button", { name: "Ativar câmera" }).click();
    try {
      await offline
        .getByText("Permissão da câmera negada.")
        .waitFor({ timeout: 10000 });
    } catch (e) {
      console.log(
        "Estado AR:",
        (await offline.locator("body").innerText()).slice(-2000),
      );
      throw e;
    }
    await offline.evaluate(`Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
      configurable: true, value: async () => { throw new DOMException("Missing", "NotFoundError"); }
    });`);
    await offline.getByRole("button", { name: "Ativar câmera" }).click();
    await offline.getByText("Câmera selecionada não encontrada.").waitFor();
    mkdirSync("artifacts/qa", { recursive: true });
    await offline.screenshot({ path: "artifacts/qa/deploy-camera-error.png" });
    const metrics = await pa.evaluate(() => {
      const nav = performance.getEntriesByType(
        "navigation",
      )[0] as PerformanceNavigationTiming;
      return {
        domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
        loadMs: Math.round(nav.loadEventEnd),
        resources: performance.getEntriesByType("resource").length,
      };
    });
    writeFileSync(
      "artifacts/qa/deploy-browser-metrics.json",
      JSON.stringify(metrics, null, 2),
    );
    await offline.close();
  } finally {
    await Promise.all(contexts.map((x) => x.close()));
  }
  console.log(
    "PASS PostgreSQL local, duas instâncias, idempotência, privacidade, timeout, reinício, WebSocket e navegador.",
  );
} finally {
  await browser?.close();
  for (const child of children) child?.kill();
  await db.end();
}
