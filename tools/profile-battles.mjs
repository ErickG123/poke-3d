import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const server = spawn(
  process.execPath,
  [
    "node_modules/vite/bin/vite.js",
    "--host",
    "127.0.0.1",
    "--port",
    "5193",
    "--strictPort",
  ],
  { stdio: "ignore" },
);
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try {
      if ((await fetch("http://127.0.0.1:5193")).ok) break;
    } catch {
      /* starting */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  browser = await chromium.launch({
    args: ["--enable-webgl", "--use-gl=angle", "--use-angle=swiftshader"],
  });
  const page = await browser.newPage({
    viewport: { width: 960, height: 640 },
    deviceScaleFactor: 1,
  });
  await page.route("**/qa-harness", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: '<body style="margin:0;background:#182c34"><div id="stage" style="width:960px;height:640px"></div></body>',
    }),
  );
  await page.goto("http://127.0.0.1:5193/qa-harness");
  const url = (path) => "/@fs/" + resolve(path).replaceAll("\\", "/");
  const result = await page.evaluate(
    async ({ rendererUrl, engineUrl, catalogUrl }) => {
      const { ArenaScene } = await import(/* @vite-ignore */ rendererUrl);
      const { createBattle, resolve, bot } = await import(
        /* @vite-ignore */ engineUrl
      );
      const { creatures, moves } = await import(/* @vite-ignore */ catalogUrl);
      const host = document.getElementById("stage");
      const raf = () => new Promise((r) => requestAnimationFrame(r));
      const heap = () => performance.memory?.usedJSHeapSize ?? null;
      const percentile = (values, p) =>
        [...values].sort((a, b) => a - b)[
          Math.floor((values.length - 1) * p)
        ] ?? null;
      const initialHeap = heap(),
        frameTimes = [],
        resolutionTimes = [],
        matches = [],
        stats = [];
      const loadStart = performance.now();
      const probe = new ArenaScene(host, {
        arena: "forest",
        left: "cinder",
        right: "geode",
        quality: "low",
        reduced: false,
      });
      await raf();
      await raf();
      const firstFramesMs = performance.now() - loadStart;
      probe.dispose();
      for (let seed = 0; seed < 20; seed++) {
        const scene = new ArenaScene(host, {
          arena: ["forest", "crater", "coast", "ice", "stadium"][seed % 5],
          left: "cinder",
          right: "geode",
          quality: "low",
          reduced: false,
        });
        let battle = createBattle(
          [
            ["cinder", "bramble", "tidefin"],
            ["geode", "zephyr", "emberling"],
          ],
          seed,
        );
        let last = await raf(),
          turns = 0;
        while (battle.phase === "choosing" && turns++ < 200) {
          const choices = [bot(battle, 0), bot(battle, 1)];
          const start = performance.now();
          battle = resolve(battle, choices);
          resolutionTimes.push(performance.now() - start);
          if (choices[0].kind === "attack") scene.hit(choices[0].move);
          const now = await raf();
          frameTimes.push(now - last);
          last = now;
          if (turns % 10 === 0) stats.push(scene.metrics());
        }
        matches.push({ seed, turns, phase: battle.phase, heap: heap() });
        scene.dispose();
      }
      const coverage = [];
      for (const c of creatures) {
        const scene = new ArenaScene(host, {
          arena: "forest",
          left: c.id,
          right: "geode",
          quality: "high",
          reduced: false,
        });
        for (const move of c.moves) {
          scene.hit(move);
          await raf();
          await raf();
          coverage.push({ creature: c.id, move, ...scene.metrics() });
        }
        scene.dispose();
      }
      return {
        environment:
          "Chromium headless SwiftShader, 960x640 DPR 1; turnos acelerados, um frame por turno",
        firstFramesMs,
        initialHeap,
        finalHeap: heap(),
        frameMs: {
          p50: percentile(frameTimes, 0.5),
          p95: percentile(frameTimes, 0.95),
        },
        resolveMs: {
          p50: percentile(resolutionTimes, 0.5),
          p95: percentile(resolutionTimes, 0.95),
        },
        matches,
        stats,
        coverage,
        catalogMoves: moves.length,
      };
    },
    {
      rendererUrl: url("packages/renderer/src/index.ts"),
      engineUrl: url("packages/battle-engine/src/index.ts"),
      catalogUrl: url("packages/catalog/src/index.ts"),
    },
  );
  mkdirSync("artifacts/qa/performance", { recursive: true });
  writeFileSync(
    "artifacts/qa/performance/battles.json",
    JSON.stringify(result, null, 2),
  );
  console.log(
    JSON.stringify({
      matches: result.matches.length,
      completed: result.matches.filter((m) => m.phase === "finished").length,
      moves: new Set(result.coverage.map((c) => c.move)).size,
      frameMs: result.frameMs,
      resolveMs: result.resolveMs,
    }),
  );
  if (
    result.matches.some((m) => m.phase !== "finished") ||
    new Set(result.coverage.map((c) => c.move)).size !== result.catalogMoves
  )
    process.exitCode = 1;
} finally {
  await browser?.close();
  server.kill();
}
