import { readFileSync, writeFileSync, realpathSync } from "node:fs";
import { resolve, sep } from "node:path";
import { inspectCatalog } from "../apps/server/src/catalog-store";
import { catalogKey } from "../packages/catalog/src/index";
import { z } from "zod";

const paths = z
  .array(z.string().regex(/^[a-z][a-z0-9-]{0,39}$/))
  .min(1)
  .max(32)
  .parse(JSON.parse(readFileSync("content/cloud-catalogs.json", "utf8")));
const root = realpathSync("content");
const seen = new Set<string>();
const entries = paths.map((path) => {
  const directory = realpathSync(resolve(root, path));
  if (!directory.startsWith(root + sep))
    throw Error("Diretório fora de content");
  const entry = inspectCatalog(directory);
  if (entry.manifest.distribution !== "redistributable")
    throw Error("Catálogo local-only recusado");
  const key = catalogKey(entry.ref);
  if (seen.has(key)) throw Error("Catálogo duplicado");
  seen.add(key);
  return { ...entry, active: true };
});
const json = JSON.stringify(entries, null, 2) + "\n";
const target = "content/cloud-catalog-index.json";
if (process.argv.includes("--write")) writeFileSync(target, json);
else if (readFileSync(target, "utf8").replaceAll("\r\n", "\n") !== json)
  throw Error(
    "Índice cloud desatualizado. Revise os pacotes e execute catalogs:cloud:prepare.",
  );
else console.log("PASS catálogos cloud aprovados");
