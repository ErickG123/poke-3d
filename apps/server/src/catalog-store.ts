import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { resolve, sep, extname } from "node:path";
import { tmpdir } from "node:os";
import { unzipSync } from "fflate";
import { PNG } from "pngjs";
import {
  catalogKey,
  registerCatalog,
  validateCatalog,
} from "../../../packages/catalog/src/index";
import type { InstalledCatalog } from "../../../packages/catalog/src/index";

const sha = (data: string | Buffer) =>
  createHash("sha256").update(data).digest("hex");
export function withCatalogSource<T>(
  source: string,
  run: (directory: string) => T,
): T {
  if (extname(source).toLowerCase() !== ".zip") return run(source);
  const stat = lstatSync(source);
  if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 64 * 1024 * 1024)
    throw Error("ZIP inválido");
  const zip = readFileSync(source);
  let end = -1;
  for (let i = zip.length - 22; i >= Math.max(0, zip.length - 65557); i--)
    if (zip.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  if (end < 0 || zip.readUInt16LE(end + 4) || zip.readUInt16LE(end + 6))
    throw Error("ZIP inválido");
  const count = zip.readUInt16LE(end + 10);
  if (!count || count > 1025) throw Error("Limite de entradas ZIP");
  let offset = zip.readUInt32LE(end + 16),
    total = 0;
  const names = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || zip.readUInt32LE(offset) !== 0x02014b50)
      throw Error("ZIP inválido");
    const flags = zip.readUInt16LE(offset + 8),
      method = zip.readUInt16LE(offset + 10);
    const compressed = zip.readUInt32LE(offset + 20),
      size = zip.readUInt32LE(offset + 24);
    const length = zip.readUInt16LE(offset + 28),
      extra = zip.readUInt16LE(offset + 30),
      comment = zip.readUInt16LE(offset + 32);
    const mode = (zip.readUInt32LE(offset + 38) >>> 16) & 0xf000;
    const name = zip.toString("utf8", offset + 46, offset + 46 + length);
    total += size;
    if (
      flags & 1 ||
      ![0, 8].includes(method) ||
      (mode && mode !== 0x8000) ||
      !/^[a-z][a-z0-9-]*\.(json|png|xml)$/.test(name) ||
      names.has(name) ||
      size > 16 * 1024 * 1024 ||
      total > 64 * 1024 * 1024 ||
      size > Math.max(1, compressed) * 200
    )
      throw Error("Entrada ZIP insegura: " + name);
    names.add(name);
    offset += 46 + length + extra + comment;
  }
  const files = unzipSync(zip);
  const temp = mkdtempSync(resolve(tmpdir(), "rift-catalog-"));
  try {
    for (const [name, data] of Object.entries(files)) {
      if (!names.has(name) || data.length > 16 * 1024 * 1024)
        throw Error("Entrada ZIP inválida");
      writeFileSync(resolve(temp, name), data);
    }
    return run(temp);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
export function inspectCatalog(directory: string): InstalledCatalog {
  const root = realpathSync(directory);
  const read = (name: string) => {
    const path = resolve(root, name);
    if (
      !path.startsWith(root + sep) ||
      lstatSync(path).isSymbolicLink() ||
      !realpathSync(path).startsWith(root + sep)
    )
      throw Error("Caminho inseguro");
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.size > 16 * 1024 * 1024)
      throw Error("Arquivo inválido");
    return readFileSync(path);
  };
  const raw = read("manifest.json");
  if (raw.length > 1024 * 1024) throw Error("Manifesto excede limite");
  const manifest = validateCatalog(JSON.parse(raw.toString("utf8")));
  let total = raw.length;
  for (const file of manifest.files) {
    const data = read(file.path);
    total += data.length;
    if (total > 64 * 1024 * 1024) throw Error("Pacote excede limite");
    if (sha(data) !== file.sha256) throw Error("Hash inválido: " + file.path);
    if (
      data.length < 33 ||
      data.toString("hex", 0, 8) !== "89504e470d0a1a0a" ||
      data.toString("ascii", 12, 16) !== "IHDR" ||
      data.readUInt32BE(16) !== 2304 ||
      data.readUInt32BE(20) !== 672
    )
      throw Error("Atlas PNG deve usar grade 24 × 7 de 96 px: " + file.path);
    const png = PNG.sync.read(data);
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 24; col++) {
        let visible = false;
        for (let y = row * 96; y < (row + 1) * 96 && !visible; y++)
          for (let x = col * 96; x < (col + 1) * 96; x++)
            if (png.data[(y * png.width + x) * 4 + 3] > 0) {
              visible = true;
              break;
            }
        if (!visible)
          throw Error(
            "Quadro transparente: " + file.path + " " + row + "/" + col,
          );
      }
  }
  return {
    ref: {
      id: manifest.id,
      version: manifest.version,
      hash: sha(JSON.stringify(manifest)),
    },
    manifest,
  };
}
export function installCatalog(
  source: string,
  root: string,
  dryRun = false,
): InstalledCatalog {
  const entry = inspectCatalog(source);
  const dest = resolve(root, entry.ref.id, entry.ref.version);
  if (existsSync(dest)) {
    if (inspectCatalog(dest).ref.hash !== entry.ref.hash)
      throw Error("Versão já instalada com outro conteúdo");
    return entry;
  }
  if (dryRun) return entry;
  mkdirSync(resolve(root, entry.ref.id), { recursive: true });
  const stage = dest + ".tmp-" + randomUUID();
  mkdirSync(stage);
  try {
    for (const file of entry.manifest.files)
      writeFileSync(
        resolve(stage, file.path),
        readFileSync(resolve(source, file.path)),
      );
    writeFileSync(
      resolve(stage, "manifest.json"),
      JSON.stringify(entry.manifest, null, 2),
    );
    if (inspectCatalog(stage).ref.hash !== entry.ref.hash)
      throw Error("Pacote alterado durante instalação");
    renameSync(stage, dest);
  } catch (error) {
    rmSync(stage, { recursive: true, force: true });
    throw error;
  }
  return entry;
}
export function loadCatalogs(root: string, demo: string) {
  const entries = new Map<
    string,
    { entry: InstalledCatalog; directory: string }
  >();
  const add = (directory: string) => {
    const entry = inspectCatalog(directory);
    const key = catalogKey(entry.ref);
    if (entries.has(key)) throw Error("Catálogo duplicado: " + key);
    registerCatalog(
      entry,
      "/api/catalog-assets/" + entry.ref.id + "/" + entry.ref.version,
    );
    entries.set(key, { entry, directory });
  };
  if (existsSync(demo)) {
    try {
      add(demo);
    } catch (error) {
      process.stderr.write(
        "Catálogo de demonstração ignorado: " + String(error) + "\n",
      );
    }
  }
  if (existsSync(root))
    for (const id of readdirSync(root, { withFileTypes: true })) {
      if (!id.isDirectory() || id.isSymbolicLink()) continue;
      for (const version of readdirSync(resolve(root, id.name), {
        withFileTypes: true,
      })) {
        if (
          !version.isDirectory() ||
          version.isSymbolicLink() ||
          version.name.includes(".tmp-")
        )
          continue;
        try {
          add(resolve(root, id.name, version.name));
        } catch (error) {
          process.stderr.write("Catálogo ignorado: " + String(error) + "\n");
        }
      }
    }
  return entries;
}
