import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { resolve } from "node:path";

export type JobOperation = "inspect" | "normalize" | "preview";
export interface CatalogJob {
  id: string;
  operation: JobOperation;
  state: "queued" | "running" | "succeeded" | "failed" | "canceled";
  log: string;
  result?: unknown;
}
export class CatalogJobs {
  private jobs = new Map<string, CatalogJob>();
  private queue: string[] = [];
  private running: { id: string; child: ChildProcess } | null = null;
  constructor(private data: string) {}
  directory(id: string) {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw Error("Job inválido");
    return resolve(this.data, "catalog-jobs", id);
  }
  get(id: string) {
    return this.jobs.get(id);
  }
  start(operation: JobOperation) {
    if (!["inspect", "normalize", "preview"].includes(operation))
      throw Error("Operação inválida");
    if (this.queue.length >= 10) throw Error("Fila cheia");
    if (this.jobs.size >= 30) {
      const old = [...this.jobs.values()].find(
        (j) => !["queued", "running"].includes(j.state),
      );
      if (!old) throw Error("Fila cheia");
      rmSync(this.directory(old.id), { recursive: true, force: true });
      this.jobs.delete(old.id);
    }
    const id = randomUUID(),
      job: CatalogJob = { id, operation, state: "queued", log: "" };
    this.jobs.set(id, job);
    this.queue.push(id);
    this.pump();
    return job;
  }
  cancel(id: string) {
    const job = this.jobs.get(id);
    if (!job || !["queued", "running"].includes(job.state)) return;
    job.state = "canceled";
    this.queue = this.queue.filter((x) => x !== id);
    if (this.running?.id === id) this.running.child.kill();
    else rmSync(this.directory(id), { recursive: true, force: true });
  }
  private pump() {
    if (this.running) return;
    const id = this.queue.shift(),
      job = id && this.jobs.get(id);
    if (!id || !job) return;
    const dir = this.directory(id);
    mkdirSync(dir, { recursive: true });
    const zip = resolve(this.data, "catalog-inbox.zip");
    const source = existsSync(zip) ? zip : resolve(this.data, "catalog-inbox");
    const production = process.argv[1]?.endsWith("index.cjs");
    const args = production
      ? [resolve("dist/server/catalog-worker.cjs")]
      : ["--import", "tsx", resolve("apps/server/src/catalog-worker.ts")];
    const child = spawn(
      process.execPath,
      [...args, job.operation, source, resolve(dir, "output")],
      {
        shell: false,
        windowsHide: true,
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, TMPDIR: dir, TEMP: dir, TMP: dir },
      },
    );
    this.running = { id, child };
    job.state = "running";
    let stdout = "";
    child.stdout?.on("data", (data: Buffer) => {
      stdout = (stdout + data.toString()).slice(0, 1048576);
    });
    child.stderr?.on("data", (data: Buffer) => {
      job.log = (job.log + data.toString()).slice(-4000);
    });
    const timeout = setTimeout(() => {
      job.state = "failed";
      job.log += "\nTempo limite excedido.";
      child.kill();
    }, 120000);
    timeout.unref();
    child.on("error", (error) => {
      job.log += String(error);
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      if (job.state === "running") {
        try {
          if (code !== 0) throw Error("Worker terminou com código " + code);
          job.result = JSON.parse(stdout);
          job.state = "succeeded";
        } catch (error) {
          job.state = "failed";
          job.log += "\n" + String(error);
        }
      }
      if (job.state !== "succeeded")
        rmSync(dir, { recursive: true, force: true });
      this.running = null;
      this.pump();
    });
  }
}
