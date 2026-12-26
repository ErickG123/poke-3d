import {
  mkdtempSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  cpSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawn } from "node:child_process";
import { unzipSync } from "fflate";
import { chromium } from "@playwright/test";

const directory = mkdtempSync(join(tmpdir(), "arena-rift-smoke-"));
const files = unzipSync(readFileSync("dist/release/arena-rift-xr-0.1.0.zip"));
for (const [name, data] of Object.entries(files)) {
  const path = join(directory, name);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, data);
}
const port = 3002;
const server = spawn(process.execPath, ["dist/server/index.cjs"], {
  cwd: directory,
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"],
});
let browser;
try {
  await new Promise((resolve, reject) => {
    const timeout = setTimeout(
      () => reject(Error("Servidor não iniciou")),
      15000,
    );
    server.stdout.on("data", (chunk) => {
      if (chunk.toString().includes("listening")) {
        clearTimeout(timeout);
        resolve();
      }
    });
    server.once("exit", (code) => {
      clearTimeout(timeout);
      reject(Error("Servidor encerrou: " + code));
    });
  });
  browser = await chromium.launch({
    args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"],
  });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:" + port);
  await page.getByRole("button", { name: /Configurar partida/i }).waitFor();
  await page.locator("canvas").first().waitFor();
  const glb = await page.request.get(
    "http://127.0.0.1:" + port + "/generated/stadium.glb",
  );
  if (!glb.ok()) throw Error("GLB indisponível");
  const origin = "http://127.0.0.1:" + port;
  const catalogs = await (
    await page.request.get(origin + "/api/catalogs")
  ).json();
  if (!catalogs.some((c) => c.ref.id === "rift-demo"))
    throw Error("Catálogo ausente");
  cpSync(
    join(directory, "dist/server/content/demo"),
    join(directory, "data/catalog-inbox"),
    { recursive: true },
  );
  const started = await page.request.post(
    origin + "/api/catalog-jobs/inspect",
    { headers: { origin } },
  );
  if (!started.ok()) throw Error("Job indisponível");
  let job = await started.json();
  for (let i = 0; i < 120 && ["queued", "running"].includes(job.state); i++) {
    await new Promise((r) => setTimeout(r, 250));
    job = await (
      await page.request.get(origin + "/api/catalog-jobs/" + job.id)
    ).json();
  }
  if (job.state !== "succeeded") throw Error("Job falhou: " + job.log);
  const normalized = await page.request.post(
    origin + "/api/catalog-jobs/normalize",
    { headers: { origin } },
  );
  job = await normalized.json();
  for (let i = 0; i < 240 && ["queued", "running"].includes(job.state); i++) {
    await new Promise((r) => setTimeout(r, 250));
    job = await (
      await page.request.get(origin + "/api/catalog-jobs/" + job.id)
    ).json();
  }
  if (job.state !== "succeeded") throw Error("Normalização falhou: " + job.log);
  const preview = await page.request.get(
    origin + "/api/catalog-jobs/" + job.id + "/preview/cinder.png",
  );
  if (!preview.ok()) throw Error("Prévia indisponível");
  const promotion = await page.request.post(
    origin + "/api/catalog-jobs/" + job.id + "/promote",
    { headers: { origin } },
  );
  if (!promotion.ok()) throw Error("Promoção falhou");
  console.log(
    "PASS: ZIP extraído, servidor, interface e GLB. Diretório temporário:",
    directory,
  );
} finally {
  await browser?.close();
  server.kill();
}
