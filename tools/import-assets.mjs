import {
  readFileSync,
  statSync,
  realpathSync,
  lstatSync,
  mkdirSync,
  writeFileSync,
  copyFileSync,
  renameSync,
  existsSync,
  rmSync,
} from "node:fs";
import { resolve, extname, dirname, sep } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
const schema = z.object({
  version: z.literal(1),
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  author: z.string().min(1).max(200),
  license: z.string().min(1).max(200),
  authorization: z.literal(true),
  files: z
    .array(
      z.object({
        path: z.string().min(1).max(200),
        sha256: z.string().regex(/^[a-f0-9]{64}$/),
      }),
    )
    .min(1)
    .max(100),
});
const input = process.argv[2];
if (!input)
  throw Error("Uso: node tools/import-assets.mjs <pasta> [--dry-run]");
const root = realpathSync(resolve(input)),
  manifest = schema.parse(
    JSON.parse(readFileSync(resolve(root, "manifest.json"), "utf8")),
  );
const files = [];
let total = 0;
for (const f of manifest.files) {
  if (
    f.path.includes("\\") ||
    f.path.split("/").some((p) => !p || p === ".." || p === ".") ||
    /^[a-zA-Z]:|^\//.test(f.path)
  )
    throw Error("Caminho inseguro: " + f.path);
  if (![".png", ".glb", ".json"].includes(extname(f.path).toLowerCase()))
    throw Error("Formato não permitido");
  const path = resolve(root, f.path);
  if (
    !path.startsWith(root + sep) ||
    lstatSync(path).isSymbolicLink() ||
    !realpathSync(path).startsWith(root + sep)
  )
    throw Error("Caminho inseguro");
  total += statSync(path).size;
  if (total > 50 * 1024 * 1024) throw Error("Pacote excede 50 MB");
  const data = readFileSync(path),
    ext = extname(path).toLowerCase();
  if (ext === ".png" && data.toString("hex", 0, 8) !== "89504e470d0a1a0a")
    throw Error("PNG inválido");
  if (
    ext === ".glb" &&
    (data.length < 20 ||
      data.toString("ascii", 0, 4) !== "glTF" ||
      data.readUInt32LE(4) !== 2 ||
      data.readUInt32LE(8) !== data.length)
  )
    throw Error("GLB inválido");
  if (ext === ".json") JSON.parse(data.toString("utf8"));
  if (createHash("sha256").update(data).digest("hex") !== f.sha256)
    throw Error("Hash inválido: " + f.path);
  if (files.some((x) => x.path === f.path)) throw Error("Arquivo duplicado");
  files.push({ ...f, source: path });
}
const digest = createHash("sha256")
  .update(JSON.stringify(manifest))
  .digest("hex");
const base = resolve("data/imports"),
  dest = resolve(base, manifest.id, digest);
if (process.argv.includes("--dry-run")) {
  process.stdout.write(
    JSON.stringify({ valid: true, id: manifest.id, total, digest }) + "\n",
  );
  process.exit(0);
}
if (existsSync(dest)) {
  process.stdout.write("Cache: " + dest + "\n");
  process.exit(0);
}
mkdirSync(dirname(dest), { recursive: true });
const temp = dest + ".tmp-" + randomUUID();
mkdirSync(temp);
try {
  for (const f of files) {
    const target = resolve(temp, f.path);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(f.source, target);
  }
  writeFileSync(
    resolve(temp, "manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  renameSync(temp, dest);
} catch (e) {
  rmSync(temp, { recursive: true, force: true });
  throw e;
}
process.stdout.write("Importado: " + dest + "\n");
