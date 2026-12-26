import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "--host",
    "127.0.0.1",
    "--port",
    "5188",
    "--strictPort",
  ],
  { stdio: "ignore" },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch("http://127.0.0.1:5188")).ok) break;
    } catch {
      /* starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5188");
  mkdirSync("apps/web/public/generated/sprites", { recursive: true });
  for (const id of [
    "cinder",
    "tidefin",
    "bramble",
    "geode",
    "zephyr",
    "emberling",
    "coil",
    "basalt",
    "moth",
    "stag",
    "jelly",
    "burrow",
  ]) {
    const result = await page.evaluate(async (id) => {
      const path = "/src/sprite-export.ts";
      const module = await import(/* @vite-ignore */ path);
      return module.exportSprite(id);
    }, id);
    writeFileSync(
      "apps/web/public/generated/sprites/" + id + ".png",
      Buffer.from(result.png.split(",")[1], "base64"),
    );
    writeFileSync(
      "apps/web/public/generated/sprites/" + id + ".json",
      JSON.stringify(result.metadata),
    );
    process.stdout.write("Gerado " + id + "\n");
  }
} finally {
  await browser?.close();
  server.kill();
}
