import { describe, expect, it } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

describe("verificação de fronteiras", () => {
  it("detecta ciclos e entradas privadas em fixture isolada", () => {
    const dir = mkdtempSync(join(tmpdir(), "rift-boundaries-"));
    try {
      function write(path: string, content: string) {
        const file = join(dir, path);
        mkdirSync(resolve(file, ".."), { recursive: true });
        writeFileSync(file, content);
      }
      mkdirSync(join(dir, "apps"));
      for (const name of ["a", "b"]) {
        write(
          "packages/" + name + "/package.json",
          JSON.stringify({
            name: "@arena-rift/" + name,
            exports: { ".": "./src/index.ts" },
          }),
        );
      }
      write(
        "docs/architecture/dependencies.json",
        JSON.stringify({
          "packages/a": ["packages/b"],
          "packages/b": ["packages/a"],
        }),
      );
      write("packages/a/src/index.ts", 'export * from "@arena-rift/b";');
      write("packages/b/src/index.ts", 'export * from "@arena-rift/a";');
      const check = () =>
        spawnSync(process.execPath, [resolve("tools/check-architecture.mjs")], {
          cwd: dir,
          encoding: "utf8",
        });
      expect(check().stderr).toContain("Ciclo");
      write("packages/b/src/index.ts", "export const value = 1;");
      expect(check().status).toBe(0);
      write("packages/b/src/private.ts", "export const secret = 1;");
      write("packages/a/src/index.ts", 'export * from "../../b/src/private";');
      expect(check().stderr).toContain("Entrada interna");
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
