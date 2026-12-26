import { readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { zipSync, strToU8 } from "fflate";
const files = {};
function collect(dir) {
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, name.name);
    if (path.replaceAll("\\", "/") === "dist/server/content") continue;
    if (name.isDirectory()) collect(path);
    else
      files[relative(".", path).replaceAll("\\", "/")] = new Uint8Array(
        readFileSync(path),
      );
  }
}
collect("dist/web");
collect("dist/server");
const demoPath = "dist/server/content/demo";
const demoManifest = JSON.parse(
  readFileSync(join(demoPath, "manifest.json"), "utf8"),
);
for (const name of [
  "manifest.json",
  ...demoManifest.files.map((file) => file.path),
]) {
  if (!/^(manifest\.json|[a-z][a-z0-9-]*\.png)$/.test(name))
    throw Error("Arquivo de demonstração inválido");
  const path = join(demoPath, name);
  files[path.replaceAll("\\", "/")] = new Uint8Array(readFileSync(path));
}
files["START.txt"] = strToU8(
  "Arena Rift XR 0.1.0\nRequer Node.js 24. Extraia e execute node dist/server/index.cjs na raiz extraída.\nAbra http://127.0.0.1:3001\nDados locais são gravados em data/.\n",
);
mkdirSync("dist/release", { recursive: true });
writeFileSync(
  "dist/release/arena-rift-xr-0.1.0.zip",
  zipSync(files, { level: 6 }),
);
process.stdout.write("Pacote: dist/release/arena-rift-xr-0.1.0.zip\n");
