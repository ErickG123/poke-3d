import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
const data = mkdtempSync(resolve(tmpdir(), "rift-ar-catalog-"));
const children = [
  spawn(process.execPath, ["--import", "tsx", "apps/server/src/index.ts"], {
    env: { ...process.env, PORT: "3001", ARENA_DATA_DIR: data },
    stdio: "ignore",
    windowsHide: true,
  }),
  spawn(
    process.execPath,
    [
      "node_modules/vite/bin/vite.js",
      "--host",
      "127.0.0.1",
      "--port",
      "5189",
      "--strictPort",
    ],
    {
      stdio: "ignore",
      windowsHide: true,
    },
  ),
];
let browser;
try {
  for (const url of [
    "http://127.0.0.1:3001/api/health",
    "http://127.0.0.1:5189",
  ]) {
    let ready = false;
    for (let i = 0; i < 120 && !ready; i++) {
      try {
        ready = (await fetch(url)).ok;
      } catch {
        /* Inicializando. */
      }
      if (!ready) await new Promise((r) => setTimeout(r, 250));
    }
    if (!ready) throw Error("Servidor indisponível: " + url);
  }
  browser = await chromium.launch({
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--use-file-for-fake-video-capture=" +
        resolve("artifacts/qa/ar/marker.y4m"),
    ],
  });
  const page = await browser.newPage({ permissions: ["camera"] });
  await page.goto("http://127.0.0.1:5189");
  await page.getByRole("button", { name: "Pacotes de criaturas" }).click();
  await page.getByLabel("Experiência").selectOption("rift-demo@1.0.0");
  await page
    .getByRole("group", { name: /Equipe 1/ })
    .getByLabel(/Cindervolt/)
    .check();
  await page
    .getByRole("group", { name: /Equipe 2/ })
    .getByLabel(/Geodraco/)
    .check();
  await page.getByRole("button", { name: "Iniciar batalha do pacote" }).click();
  await page.getByRole("button", { name: "AR marcador" }).click();
  await page.getByRole("button", { name: "Ativar câmera" }).click();
  await page.getByText("Marcador rastreado").waitFor({ timeout: 20000 });
  mkdirSync("artifacts/qa/multicatalog", { recursive: true });
  await page.screenshot({
    path: "artifacts/qa/multicatalog/ar-demo.png",
    fullPage: true,
  });
  const finished = page.getByRole("heading", { name: /Partida encerrada/ });
  for (let i = 0; i < 150 && !(await finished.isVisible()); i++)
    await page.getByRole("button", { name: /Faísca Solar/ }).click();
  await finished.waitFor();
  await page.getByRole("button", { name: "Arena 3D" }).click();
  await finished.waitFor();
  console.log(
    "PASS catálogo demonstrativo, batalha AR com vídeo sintético e retorno 3D.",
  );
} finally {
  await browser?.close();
  await Promise.all(
    children.map(
      (child) =>
        new Promise((resolve) => {
          if (child.exitCode !== null) {
            resolve();
            return;
          }
          child.once("close", resolve);
          child.kill();
        }),
    ),
  );
  rmSync(data, { recursive: true, force: true });
}
