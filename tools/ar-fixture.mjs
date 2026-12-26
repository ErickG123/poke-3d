import { chromium } from "@playwright/test";
import { readFileSync, mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
mkdirSync("artifacts/qa/ar", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 640, height: 480 } });
const svg = readFileSync("apps/web/public/marker.svg", "utf8").replace(
  /width="128.57mm" height="128.57mm"/,
  'width="280" height="280"',
);
for (let i = 0; i < 3; i++) {
  const marker = i === 1 ? "" : svg;
  await page.setContent(
    '<body style="margin:0;background:#ddd;display:grid;place-items:center;height:100vh"><div style="transform:rotate(' +
      (i === 2 ? 15 : 0) +
      'deg)">' +
      marker +
      "</div></body>",
  );
  await page.screenshot({ path: "artifacts/qa/ar/frame-" + i + ".png" });
}
await browser.close();
const r = spawnSync(
  "ffmpeg",
  [
    "-y",
    "-loglevel",
    "error",
    "-framerate",
    "1/3",
    "-i",
    "artifacts/qa/ar/frame-%d.png",
    "-r",
    "15",
    "-pix_fmt",
    "yuv420p",
    "-f",
    "yuv4mpegpipe",
    "artifacts/qa/ar/marker.y4m",
  ],
  { encoding: "utf8" },
);
if (r.status !== 0)
  throw Error("FFmpeg necessário para fixture de vídeo: " + r.stderr);
