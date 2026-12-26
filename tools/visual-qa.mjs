import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
const out = "artifacts/qa/visual";
mkdirSync(out, { recursive: true });
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "--host",
    "127.0.0.1",
    "--port",
    "5190",
    "--strictPort",
  ],
  { stdio: "ignore" },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch("http://127.0.0.1:5190")).ok) break;
    } catch {
      /* starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
  });
  await page.goto("http://127.0.0.1:5190");
  await page.locator(".stage canvas").waitFor();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: out + "/desktop.png", fullPage: true });
  const ids = ["forest", "crater", "coast", "ice", "stadium"];
  for (const id of ids) {
    await page.getByRole("button", { name: "Configurar partida" }).click();
    await page.getByLabel("Arena", { exact: true }).selectOption(id);
    await page.getByRole("button", { name: "Nova partida" }).click();
    await page.waitForTimeout(650);
    await page.locator(".stage").screenshot({ path: out + "/" + id + ".png" });
  }
  for (const name of [
    "Equipes",
    "Asset Studio",
    "Exploração",
    "Batalha em duplas",
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await page.waitForTimeout(500);
    await page.screenshot({
      path: out + "/" + name.replaceAll(" ", "-") + ".png",
      fullPage: true,
    });
  }
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
  });
  await mobile.goto("http://127.0.0.1:5190");
  await mobile.waitForTimeout(800);
  await mobile.screenshot({ path: out + "/mobile.png", fullPage: true });
  const sheet = await browser.newPage({
    viewport: { width: 1200, height: 900 },
  });
  const imgs = ids
    .map(
      (id) =>
        '<img src="data:image/png;base64,' +
        readFileSync(out + "/" + id + ".png").toString("base64") +
        '"/>',
    )
    .join("");
  await sheet.setContent(
    '<body style="margin:0;background:#10191f;display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      imgs +
      "</body><style>img{width:100%;border-radius:10px}</style>",
  );
  await sheet.screenshot({ path: out + "/arenas-contact.png", fullPage: true });
} finally {
  await browser?.close();
  server.kill();
}
