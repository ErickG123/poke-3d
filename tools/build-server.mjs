import { build } from "esbuild";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
await build({
  entryPoints: ["apps/server/src/index.ts"],
  outfile: "dist/server/index.cjs",
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node24",
  external: ["bufferutil", "utf-8-validate"],
  sourcemap: true,
});
await build({
  entryPoints: ["apps/server/src/catalog-worker.ts"],
  outfile: "dist/server/catalog-worker.cjs",
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node24",
});
if (existsSync("content/demo/manifest.json")) {
  const manifest = JSON.parse(
    readFileSync("content/demo/manifest.json", "utf8"),
  );
  if (
    manifest.id !== "rift-demo" ||
    manifest.distribution !== "redistributable"
  )
    throw Error("Pacote demonstrativo inválido para distribuição");
  const destination = "dist/server/content/demo";
  mkdirSync(destination, { recursive: true });
  for (const file of manifest.files) {
    if (!/^[a-z][a-z0-9-]*\.png$/.test(file.path))
      throw Error("Arquivo inválido");
    const source = join("content/demo", file.path);
    if (
      createHash("sha256").update(readFileSync(source)).digest("hex") !==
      file.sha256
    )
      throw Error("Hash inválido: " + file.path);
    copyFileSync(source, join(destination, file.path));
  }
  copyFileSync(
    "content/demo/manifest.json",
    join(destination, "manifest.json"),
  );
}
