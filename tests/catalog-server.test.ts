import { expect, it } from "vitest";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { randomUUID } from "node:crypto";
import WebSocket from "ws";

it("recusa catálogo incompatível ou desativado sem afetar o original", async () => {
  const dir = mkdtempSync(resolve(tmpdir(), "rift-catalog-server-"));
  const child = spawn(
    process.execPath,
    ["--import", "tsx", "apps/server/src/index.ts"],
    {
      env: { ...process.env, PORT: "0", ARENA_DATA_DIR: dir },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  const sockets: WebSocket[] = [];
  try {
    const port = await new Promise<number>((resolve, reject) => {
      let output = "";
      child.stdout!.on("data", (chunk) => {
        output += chunk.toString();
        for (const line of output.split("\n")) {
          try {
            const event = JSON.parse(line);
            if (event.event === "listening") resolve(event.port);
          } catch {
            /* Linha incompleta. */
          }
        }
      });
      child.once("error", reject);
      child.once("exit", (code) => reject(Error("Servidor encerrou " + code)));
    });
    const origin = "http://127.0.0.1:" + port;
    const entries = (await (await fetch(origin + "/api/catalogs")).json()) as {
      ref: { id: string; version: string; hash: string };
    }[];
    const ref = entries.find((e) => e.ref.id === "rift-demo")!.ref;
    async function create(team: string[], catalog?: typeof ref) {
      const ws = new WebSocket("ws://127.0.0.1:" + port + "/socket", {
        origin,
      });
      sockets.push(ws);
      return await new Promise<string>((resolve, reject) => {
        ws.once("open", () =>
          ws.send(
            JSON.stringify({
              version: 1,
              id: randomUUID(),
              type: "create",
              team,
              arena: "forest",
              catalog,
            }),
          ),
        );
        ws.on("message", (data) => {
          const m = JSON.parse(data.toString());
          if (["error", "session"].includes(m.type)) resolve(m.type);
        });
        ws.once("error", reject);
      });
    }
    const team = ["rift-demo@1.0.0:cinder"];
    expect(await create(team, { ...ref, hash: "f".repeat(64) })).toBe("error");
    const state = await fetch(
      origin + "/api/catalog-state/rift-demo/1.0.0/disable",
      { method: "POST", headers: { origin } },
    );
    expect(state.ok).toBe(true);
    expect(await create(team, ref)).toBe("error");
    expect(await create(["cinder"])).toBe("session");
    await fetch(origin + "/api/catalog-state/rift-demo/1.0.0/enable", {
      method: "POST",
      headers: { origin },
    });
    expect(await create(team, ref)).toBe("session");
  } finally {
    sockets.forEach((ws) => ws.terminate());
    if (child.exitCode === null) {
      const closed = new Promise<void>((r) => child.once("close", () => r()));
      child.kill();
      await closed;
    }
    rmSync(dir, { recursive: true, force: true });
  }
}, 30000);
