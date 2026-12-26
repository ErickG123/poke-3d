import { spawnSync } from "node:child_process";

const suites = {
  web: [
    "playwright",
    "tests/e2e/game.spec.ts",
    "tests/e2e/local-complete.spec.ts",
  ],
  studio: ["playwright", "tests/e2e/release.spec.ts"],
  server: ["vitest", "tests/server.test.ts"],
  "ar-tracking": [
    "vitest",
    "tests/tracking.test.ts",
    "tests/diagnostics.test.ts",
  ],
  "battle-engine": [
    "vitest",
    "tests/battle.test.ts",
    "tests/move-coverage.test.ts",
  ],
  "battle-protocol": ["vitest", "tests/server.test.ts"],
  catalog: ["vitest", "tests/catalog.test.ts", "tests/move-coverage.test.ts"],
  competition: ["vitest", "tests/extended.test.ts", "tests/server.test.ts"],
  doubles: ["vitest", "tests/extended.test.ts", "tests/server.test.ts"],
  effects: ["vitest", "tests/extended.test.ts"],
  renderer: ["playwright", "tests/e2e/game.spec.ts"],
  replay: ["vitest", "tests/extended.test.ts", "tests/server.test.ts"],
  "scene-content": ["vitest", "tests/extended.test.ts"],
};
const name = process.argv[2];
if (!Object.hasOwn(suites, name)) {
  console.error("Informe um workspace: " + Object.keys(suites).join(", "));
  process.exitCode = 1;
} else {
  const [runner, ...files] = suites[name];
  const cli =
    runner === "vitest"
      ? "node_modules/vitest/vitest.mjs"
      : "node_modules/@playwright/test/cli.js";
  const result = spawnSync(
    process.execPath,
    [cli, "run", ...files].map((v, i) =>
      runner === "playwright" && i === 1 ? "test" : v,
    ),
    { stdio: "inherit" },
  );
  process.exitCode = result.status ?? 1;
}
