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
    "5191",
    "--strictPort",
  ],
  { stdio: "ignore" },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch("http://127.0.0.1:5191")).ok) break;
    } catch {
      /* starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("http://127.0.0.1:5191");
  const results = await page.evaluate(async () => {
    const path = "/src/tracking.ts";
    const { MarkerTracker } = await import(/* @vite-ignore */ path);
    const img = new Image();
    img.src = "/marker.svg";
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext("2d");
    const stream = canvas.captureStream(30);
    const video = document.createElement("video");
    video.muted = true;
    video.srcObject = stream;
    const draw = (name) => {
      ctx.filter = "none";
      ctx.fillStyle = name === "dark" ? "#303030" : "#ddd";
      ctx.fillRect(0, 0, 640, 480);
      if (name === "blank") return;
      ctx.save();
      ctx.translate(320, 240);
      if (name === "rotated") ctx.rotate(0.3);
      if (name === "inclined") ctx.transform(1, 0.12, 0.22, 0.75, 0, 0);
      if (name === "blur") ctx.filter = "blur(2px)";
      if (name === "dark") ctx.filter = "brightness(0.4)";
      ctx.drawImage(img, -140, -140, 280, 280);
      if (name === "occluded") {
        ctx.fillStyle = "#ddd";
        ctx.fillRect(15, -140, 125, 150);
      }
      ctx.restore();
    };
    draw("normal");
    await video.play();
    const tracker = new MarkerTracker();
    const output = [];
    for (const name of [
      "normal",
      "rotated",
      "inclined",
      "blur",
      "dark",
      "occluded",
      "blank",
      "normal",
    ]) {
      draw(name);
      await new Promise((r) => setTimeout(r, name === "blank" ? 450 : 140));
      const sample = tracker.read(video);
      output.push({
        name,
        status: sample.status,
        errorPx: sample.pose?.error ?? null,
      });
    }
    stream.getTracks().forEach((t) => t.stop());
    return output;
  });
  mkdirSync("artifacts/qa/ar", { recursive: true });
  writeFileSync(
    "artifacts/qa/ar/pose-metrics.json",
    JSON.stringify(results, null, 2),
  );
  console.log(results);
  if (
    results[0].status !== "tracking" ||
    results[1].status !== "tracking" ||
    results[6].status === "tracking" ||
    results[7].status !== "tracking"
  )
    process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill();
}
