import { build } from "esbuild";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
const result = await build({
  entryPoints: ["api/[...path].ts", "api/socket.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  outdir: "artifacts/qa/cloud-functions",
  write: false,
  metafile: true,
});
for (const output of Object.values(result.metafile.outputs)) {
  if (
    output.imports.some((x) =>
      ["node:sqlite", "node:fs", "node:child_process"].includes(x.path),
    )
  )
    throw Error("Função cloud depende de processo ou filesystem local");
}
let bytes = 0,
  count = 0;
function walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name),
      s = statSync(path);
    if (s.isDirectory()) {
      walk(path);
      continue;
    }
    count++;
    bytes += s.size;
    if (/\.(blend|sqlite|env|log)$/i.test(name))
      throw Error("Arquivo privado no build");
    if (name.endsWith(".js")) {
      const js = readFileSync(path, "utf8");
      if (/DATABASE_URL|postgres(?:ql)?:\/\//.test(js))
        throw Error("Referência de banco no frontend");
    }
  }
}
walk("dist/web");
console.log(
  JSON.stringify({
    status: "PASS",
    staticFiles: count,
    staticBytes: bytes,
    functionBundleBytes: result.outputFiles.reduce(
      (sum, f) => sum + f.contents.length,
      0,
    ),
  }),
);
