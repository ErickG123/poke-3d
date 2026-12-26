import { afterEach, describe, expect, it } from "vitest";
import { spawn, type ChildProcess } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import WebSocket from "ws";

let child: ChildProcess | undefined;
let directory: string;
const sockets: WebSocket[] = [];
async function stop() {
  sockets.forEach((s) => s.terminate());
  sockets.length = 0;
  if (child && child.exitCode === null) {
    const exited = new Promise<void>((r) => child!.once("exit", () => r()));
    child.kill("SIGKILL");
    await exited;
  }
  child = undefined;
}
async function start() {
  child = spawn(
    process.execPath,
    ["--import", "tsx", "apps/server/src/index.ts"],
    {
      env: { ...process.env, PORT: "0", ARENA_DATA_DIR: directory },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  return new Promise<number>((resolve, reject) => {
    let output = "";
    child!.stdout!.on("data", (chunk) => {
      output += chunk.toString();
      for (const line of output.split("\n")) {
        try {
          const event = JSON.parse(line);
          if (event.event === "listening") resolve(event.port);
        } catch {
          /* incomplete line */
        }
      }
    });
    child!.once("error", reject);
    child!.once("exit", (code) => reject(Error("Servidor encerrou " + code)));
  });
}
async function connect(port: number) {
  const ws = new WebSocket("ws://127.0.0.1:" + port + "/socket", {
    origin: "http://127.0.0.1:5173",
  });
  sockets.push(ws);
  const messages: Record<string, unknown>[] = [];
  ws.on("message", (data) => messages.push(JSON.parse(data.toString())));
  await new Promise<void>((resolve, reject) => {
    ws.once("open", resolve);
    ws.once("error", reject);
  });
  return {
    send: (message: object) =>
      ws.send(JSON.stringify({ version: 1, id: randomUUID(), ...message })),
    take: async (type: string) => {
      for (let i = 0; i < 200; i++) {
        const at = messages.findIndex((m) => m.type === type);
        if (at >= 0) return messages.splice(at, 1)[0];
        await new Promise((r) => setTimeout(r, 25));
      }
      throw Error("Mensagem ausente " + type);
    },
  };
}
afterEach(async () => {
  await stop();
  if (directory) rmSync(directory, { recursive: true, force: true });
});
describe("recuperação após encerramento abrupto", () => {
  it("restaura duplas com escolhas privadas após reinício", async () => {
    directory = mkdtempSync(join(tmpdir(), "rift-doubles-recovery-"));
    let port = await start();
    let a = await connect(port),
      b = await connect(port);
    a.send({ type: "d-create", team: ["cinder", "bramble"] });
    const first = await a.take("d-session");
    b.send({ type: "d-join", code: first.code, team: ["geode", "tidefin"] });
    const second = await b.take("d-session");
    await b.take("d-snapshot");
    a.send({
      type: "d-choice",
      turn: 1,
      choices: [
        { move: "spark", target: 0 },
        { move: "leaf", target: 1 },
      ],
    });
    for (;;) {
      const snapshot = await a.take("d-snapshot");
      if (snapshot.submitted) break;
    }
    await stop();
    port = await start();
    a = await connect(port);
    b = await connect(port);
    a.send({ type: "d-resume", code: first.code, token: first.token });
    await a.take("d-session");
    expect((await a.take("d-snapshot")).submitted).toBe(true);
    b.send({ type: "d-resume", code: first.code, token: second.token });
    await b.take("d-session");
    await b.take("d-snapshot");
    b.send({
      type: "d-choice",
      turn: 1,
      choices: [
        { move: "stone", target: 0 },
        { move: "jet", target: 1 },
      ],
    });
    let snapshot = await b.take("d-snapshot");
    while ((snapshot.battle as { turn: number }).turn === 1)
      snapshot = await b.take("d-snapshot");
    expect((snapshot.battle as { turn: number }).turn).toBe(2);
  }, 30000);
  it("preserva escolha privada, sequência e resultado sem duplicação", async () => {
    directory = mkdtempSync(join(tmpdir(), "rift-recovery-"));
    let port = await start();
    let a = await connect(port),
      b = await connect(port);
    a.send({ type: "create", team: ["cinder"], arena: "forest" });
    const first = await a.take("session");
    b.send({ type: "join", code: first.code, team: ["geode"] });
    const second = await b.take("session");
    await b.take("snapshot");
    a.send({
      type: "choice",
      turn: 1,
      choice: { kind: "attack", move: "spark" },
    });
    await a.take("ack");
    await stop();
    const db = new DatabaseSync(join(directory, "arena.sqlite"));
    const data = String(
      db.prepare("SELECT data FROM room_snapshots").get()!.data,
    );
    expect(data).not.toContain(String(first.token));
    expect(data).not.toContain(String(second.token));
    db.close();
    port = await start();
    a = await connect(port);
    b = await connect(port);
    a.send({ type: "resume", code: first.code, token: first.token });
    await a.take("session");
    const snapshot = await a.take("snapshot");
    expect(snapshot.submitted).toBe(true);
    expect(snapshot).not.toHaveProperty("choices");
    b.send({ type: "resume", code: second.code, token: second.token });
    await b.take("session");
    await b.take("snapshot");
    b.send({
      type: "choice",
      turn: 1,
      choice: { kind: "attack", move: "stone" },
    });
    await b.take("ack");
    let next = await b.take("snapshot");
    expect((next.battle as { turn: number }).turn).toBe(2);
    await stop();
    port = await start();
    a = await connect(port);
    a.send({ type: "resume", code: first.code, token: first.token });
    await a.take("session");
    next = await a.take("snapshot");
    expect((next.battle as { turn: number }).turn).toBe(2);
    a.send({ type: "choice", turn: 2, choice: { kind: "surrender" } });
    await a.take("ack");
    await stop();
    const finalDb = new DatabaseSync(join(directory, "arena.sqlite"));
    expect(finalDb.prepare("SELECT count(*) AS n FROM matches").get()!.n).toBe(
      1,
    );
    finalDb.close();
  }, 30000);
});
