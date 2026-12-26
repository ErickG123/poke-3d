import { afterEach, describe, expect, it } from "vitest";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import { replayFrames } from "../packages/replay/src/index";

let child: ChildProcess | undefined;
let dir: string | undefined;
const sockets: WebSocket[] = [];
afterEach(async () => {
  sockets.forEach((socket) => socket.close());
  sockets.length = 0;
  if (child) {
    const exited = new Promise<void>((resolve) =>
      child!.once("exit", () => resolve()),
    );
    child.kill();
    await exited;
    child = undefined;
  }
  if (dir) rmSync(dir, { recursive: true, force: true });
  dir = undefined;
});

function client(port: number) {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/socket`, {
    origin: "http://127.0.0.1:5173",
  });
  sockets.push(socket);
  const messages: Record<string, unknown>[] = [];
  socket.on("message", (raw) => messages.push(JSON.parse(raw.toString())));
  const open = new Promise<void>((resolve, reject) => {
    socket.once("open", resolve);
    socket.once("error", reject);
  });
  async function take(type: string) {
    for (let i = 0; i < 200; i++) {
      const index = messages.findIndex((m) => m.type === type);
      if (index >= 0) return messages.splice(index, 1)[0];
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    throw Error("Mensagem ausente: " + type);
  }
  function send(message: object) {
    socket.send(JSON.stringify({ version: 1, id: randomUUID(), ...message }));
  }
  return { socket, open, take, send };
}

describe("servidor autoritativo", () => {
  it("realiza torneio online com autorização e avanço persistido", async () => {
    dir = mkdtempSync(join(tmpdir(), "rift-tournament-test-"));
    child = spawn(
      process.execPath,
      ["--import", "tsx", "apps/server/src/index.ts"],
      {
        env: { ...process.env, PORT: "0", ARENA_DATA_DIR: dir },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    const port = await new Promise<number>((resolve, reject) => {
      child!.stdout!.on("data", (chunk) => {
        try {
          const event = JSON.parse(chunk.toString());
          if (event.event === "listening") resolve(event.port);
        } catch {
          /* partial line */
        }
      });
      child!.once("error", reject);
    });
    const base = "http://127.0.0.1:" + port;
    const profiles: { name: string; token: string }[] = [];
    for (let i = 0; i < 3; i++) {
      const response = await fetch(base + "/api/profile", {
        method: "POST",
        headers: { Origin: base },
      });
      profiles.push(await response.json());
    }
    async function request(index: number, path: string, method = "POST") {
      return fetch(base + "/api/tournaments" + path, {
        method,
        headers: {
          Origin: base,
          Authorization: "Bearer " + profiles[index].token,
        },
      });
    }
    const created = (await (await request(0, "")).json()) as { code: string };
    const path = "/" + created.code;
    await request(1, path + "/join");
    await request(2, path + "/join");
    expect((await request(1, path + "/start")).status).toBe(400);
    const started = (await (await request(0, path + "/start")).json()) as {
      matches: {
        id: number;
        players: (string | null)[];
        winner: string | null;
      }[];
    };
    const match = started.matches.find(
      (m) => !m.winner && m.players.every(Boolean),
    )!;
    const indices = match.players.map((name) =>
      profiles.findIndex((p) => p.name === name),
    );
    const first = (await (
      await request(indices[0], path + "/play/" + match.id)
    ).json()) as { code: string; token: string };
    const second = (await (
      await request(indices[1], path + "/play/" + match.id)
    ).json()) as { code: string; token: string };
    expect(second.code).toBe(first.code);
    const a = client(port),
      b = client(port);
    await Promise.all([a.open, b.open]);
    a.send({ type: "resume", ...first });
    b.send({ type: "resume", ...second });
    await Promise.all([a.take("session"), b.take("session")]);
    a.send({ type: "choice", turn: 1, choice: { kind: "surrender" } });
    await a.take("ack");
    const updated = (await (
      await request(0, path, "GET")
    ).json()) as typeof started;
    expect(updated.matches.find((m) => m.id === match.id)?.winner).toBe(
      match.players[1],
    );
  }, 30000);

  it("sincroniza escolhas privadas em duplas", async () => {
    dir = mkdtempSync(join(tmpdir(), "rift-double-test-"));
    child = spawn(
      process.execPath,
      ["--import", "tsx", "apps/server/src/index.ts"],
      {
        env: { ...process.env, PORT: "0", ARENA_DATA_DIR: dir },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    const port = await new Promise<number>((resolve, reject) => {
      child!.stdout!.on("data", (chunk) => {
        try {
          const event = JSON.parse(chunk.toString());
          if (event.event === "listening") resolve(event.port);
        } catch {
          /* partial line */
        }
      });
      child!.once("error", reject);
    });
    const a = client(port),
      b = client(port);
    await Promise.all([a.open, b.open]);
    a.send({ type: "d-create", team: ["cinder", "bramble", "tidefin"] });
    const session = await a.take("d-session");
    b.send({
      type: "d-join",
      code: session.code,
      team: ["geode", "zephyr", "emberling"],
    });
    await b.take("d-session");
    a.send({
      type: "d-choice",
      turn: 1,
      choices: [
        { move: "spark", target: 0 },
        { move: "leaf", target: 1 },
      ],
    });
    b.send({
      type: "d-choice",
      turn: 1,
      choices: [
        { move: "stone", target: 0 },
        { move: "leaf", target: 1 },
      ],
    });
    let snapshot = await a.take("d-snapshot");
    for (
      let i = 0;
      i < 5 && (snapshot.battle as { turn?: number } | null)?.turn !== 2;
      i++
    )
      snapshot = await a.take("d-snapshot");
    expect((snapshot.battle as { turn: number }).turn).toBe(2);
    expect(snapshot).not.toHaveProperty("choices");
  }, 30000);

  it("protege escolhas, retoma sessão, exporta replay e atualiza Elo uma vez", async () => {
    dir = mkdtempSync(join(tmpdir(), "rift-test-"));
    child = spawn(
      process.execPath,
      ["--import", "tsx", "apps/server/src/index.ts"],
      {
        env: { ...process.env, PORT: "0", ARENA_DATA_DIR: dir },
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    const port = await new Promise<number>((resolve, reject) => {
      let data = "";
      child!.stdout!.on("data", (chunk) => {
        data += chunk.toString();
        for (const line of data.split("\n")) {
          try {
            const event = JSON.parse(line);
            if (event.event === "listening") resolve(event.port);
          } catch {
            /* partial line */
          }
        }
      });
      child!.once("error", reject);
      child!.once("exit", (code) =>
        reject(Error("Servidor encerrou: " + code)),
      );
    });
    const base = `http://127.0.0.1:${port}`;
    const profile = async () => {
      const r = await fetch(base + "/api/profile", {
        method: "POST",
        headers: { Origin: base },
      });
      return ((await r.json()) as { token: string }).token;
    };
    const [p1, p2] = await Promise.all([profile(), profile()]);
    const a = client(port),
      b = client(port);
    await Promise.all([a.open, b.open]);
    a.send({ type: "create", team: ["cinder"], arena: "forest", profile: p1 });
    const session = await a.take("session");
    b.send({ type: "join", code: session.code, team: ["geode"], profile: p2 });
    await b.take("session");
    a.send({
      type: "choice",
      turn: 1,
      choice: { kind: "attack", move: "spark" },
    });
    await a.take("ack");
    const snapshot = await b.take("snapshot");
    expect(snapshot).not.toHaveProperty("choices");
    a.socket.close();
    const resumed = client(port);
    await resumed.open;
    resumed.send({ type: "resume", code: session.code, token: session.token });
    await resumed.take("session");
    b.send({ type: "choice", turn: 1, choice: { kind: "surrender" } });
    await b.take("ack");
    resumed.send({ type: "replay" });
    const replay = await resumed.take("replay");
    expect(replayFrames(replay.record).at(-1)?.phase).toBe("finished");
    const ranking = (await (await fetch(base + "/api/ranking")).json()) as {
      played: number;
    }[];
    expect(ranking).toHaveLength(2);
    expect(ranking.every((p) => p.played === 1)).toBe(true);
  }, 30000);
});
