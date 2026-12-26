import { readFileSync, mkdirSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
const paths = JSON.parse(readFileSync("content/cloud-catalogs.json", "utf8"));
for (const path of paths) {
  if (!/^[a-z][a-z0-9-]{0,39}$/.test(path)) throw Error("Diretório inválido");
  const root = join("content", path);
  const manifest = JSON.parse(
    readFileSync(join(root, "manifest.json"), "utf8"),
  );
  if (
    manifest.distribution !== "redistributable" ||
    !/^[a-z][a-z0-9-]{0,15}$/.test(manifest.id) ||
    !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(manifest.version)
  )
    throw Error("Catálogo não distribuível");
  const destination = join(
    "dist/web/catalog-assets",
    manifest.id,
    manifest.version,
  );
  mkdirSync(destination, { recursive: true });
  for (const file of manifest.files) {
    if (!/^[a-z][a-z0-9-]*\.png$/.test(file.path))
      throw Error("Caminho inválido");
    const source = join(root, file.path);
    if (
      createHash("sha256").update(readFileSync(source)).digest("hex") !==
      file.sha256
    )
      throw Error("Hash inválido: " + file.path);
    copyFileSync(source, join(destination, file.path));
  }
}
