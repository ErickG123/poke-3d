import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "--host",
    "127.0.0.1",
    "--port",
    "5189",
    "--strictPort",
  ],
  { stdio: "ignore" },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch("http://127.0.0.1:5189")).ok) break;
    } catch {
      /* starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  browser = await chromium.launch({
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--use-file-for-fake-video-capture=" +
        resolve("artifacts/qa/ar/marker.y4m"),
    ],
  });
  const page = await browser.newPage({
    permissions: ["camera"],
    viewport: { width: 1280, height: 1100 },
  });
  await page.goto("http://127.0.0.1:5189");
  await page.getByRole("button", { name: "Laboratório AR" }).click();
  await page.getByRole("button", { name: "Ativar câmera" }).click();
  await page.getByText("Marcador rastreado").waitFor({ timeout: 20000 });
  await page.screenshot({
    path: "artifacts/qa/ar/tracking.png",
    fullPage: true,
  });
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar diagnóstico JSON" }).click();
  const download = await downloadPromise;
  const report = JSON.parse(readFileSync(await download.path(), "utf8"));
  if (
    !report.tracking ||
    JSON.stringify(report).includes("deviceId") ||
    JSON.stringify(report).includes("groupId")
  )
    throw Error("Diagnóstico ausente ou identificadores privados incluídos");
  await page.getByText("Procurando marcador 0").waitFor({ timeout: 20000 });
  await page.getByText("Marcador rastreado").waitFor({ timeout: 20000 });
  await page.getByRole("button", { name: "Parar câmera" }).click();
  await page.getByText("Câmera desligada").waitFor();
  await page.getByRole("button", { name: "Arena de batalha" }).click();
  await page.getByRole("button", { name: "AR marcador" }).click();
  await page.getByRole("button", { name: "Ativar câmera" }).click();
  await page.getByText("Marcador rastreado").waitFor({ timeout: 20000 });
  await page.getByRole("button", { name: /Faísca Solar/ }).click();
  await page.getByText("Turno 2").waitFor();
  await page.getByRole("button", { name: "Arena 3D" }).click();
  await page.getByText("Turno 2").waitFor();
  await page.getByRole("button", { name: "AR marcador" }).click();
  await page.getByRole("button", { name: "Ativar câmera" }).waitFor();
  process.stdout.write(
    "PASS: detecção, perda, recuperação e parada com vídeo sintético.\n",
  );
} finally {
  await browser?.close();
  server.kill();
}
