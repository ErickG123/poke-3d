import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

const out = "artifacts/qa/visual-audit";
mkdirSync(out, { recursive: true });
const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "--host",
    "127.0.0.1",
    "--port",
    "5192",
    "--strictPort",
  ],
  { stdio: "ignore" },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch("http://127.0.0.1:5192")).ok) break;
    } catch {
      /* starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5192");
  const ids = [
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
  ];
  const results = [];
  for (const id of ids) {
    const result = await page.evaluate(async (id) => {
      const meta = await (
        await fetch("/generated/sprites/" + id + ".json")
      ).json();
      const img = new Image();
      img.src = "/generated/sprites/" + id + ".png";
      await img.decode();
      const atlas = document.createElement("canvas");
      atlas.width = img.width;
      atlas.height = img.height;
      const ctx = atlas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(img, 0, 0);
      const pixels = ctx.getImageData(0, 0, atlas.width, atlas.height).data;
      const frames = meta.frames.map((f) => {
        let count = 0,
          edge = 0,
          minX = meta.width,
          maxX = -1,
          minY = meta.height,
          maxY = -1;
        for (let y = 0; y < meta.height; y++)
          for (let x = 0; x < meta.width; x++) {
            const alpha = pixels[((f.y + y) * atlas.width + f.x + x) * 4 + 3];
            if (alpha < 16) continue;
            count++;
            minX = Math.min(minX, x);
            maxX = Math.max(maxX, x);
            minY = Math.min(minY, y);
            maxY = Math.max(maxY, y);
            if (
              x === 0 ||
              y === 0 ||
              x === meta.width - 1 ||
              y === meta.height - 1
            )
              edge++;
          }
        return {
          action: f.action,
          direction: f.direction,
          frame: f.frame,
          duration: f.duration,
          count,
          edge,
          bounds: [minX, minY, maxX, maxY],
        };
      });
      const sheet = document.createElement("canvas");
      sheet.width = 24 * 80 + 90;
      sheet.height = 7 * 84;
      const c = sheet.getContext("2d");
      c.fillStyle = "#192a32";
      c.fillRect(0, 0, sheet.width, sheet.height);
      c.imageSmoothingEnabled = false;
      c.font = "13px sans-serif";
      c.fillStyle = "#bdebd6";
      const actions = [...new Set(meta.frames.map((f) => f.action))];
      actions.forEach((a, i) => c.fillText(a, 5, i * 84 + 42));
      for (const f of meta.frames) {
        c.drawImage(
          img,
          f.x,
          f.y,
          meta.width,
          meta.height,
          90 + (f.direction * 3 + f.frame) * 80,
          actions.indexOf(f.action) * 84,
          80,
          80,
        );
      }
      return {
        id,
        width: meta.width,
        height: meta.height,
        pivot: meta.pivot,
        frames,
        sheet: sheet.toDataURL("image/png").split(",")[1],
      };
    }, id);
    writeFileSync(out + "/" + id + ".png", Buffer.from(result.sheet, "base64"));
    delete result.sheet;
    results.push(result);
  }
  writeFileSync(
    out + "/coverage.json",
    JSON.stringify({ generator: 1, results }, null, 2),
  );
  const frames = results.flatMap((r) => r.frames);
  const empty = frames.filter((f) => !f.count).length;
  console.log(
    JSON.stringify({
      creatures: results.length,
      frames: frames.length,
      empty,
      framesTouchingEdge: frames.filter((f) => f.edge > 0).length,
    }),
  );
  if (empty || frames.length !== 2016) process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill();
}
