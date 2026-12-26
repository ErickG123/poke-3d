import { lstatSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import {
  inspectCatalog,
  installCatalog,
  withCatalogSource,
} from "../apps/server/src/catalog-store";
const [input, flag] = process.argv.slice(2);
if (!input || (flag && flag !== "--install"))
  throw Error("Uso: npm run catalog:batch -- <pasta de pacotes> [--install]");
const root = resolve(input);
const candidates = readdirSync(root, { withFileTypes: true })
  .filter(
    (e) =>
      !e.isSymbolicLink() &&
      (e.isDirectory() || (e.isFile() && e.name.endsWith(".zip"))),
  )
  .slice(0, 1000);
const results = candidates.map((candidate) => {
  const path = resolve(root, candidate.name);
  try {
    if (lstatSync(path).isSymbolicLink()) throw Error("Link simbólico");
    return withCatalogSource(path, (dir) => {
      const entry = flag
        ? installCatalog(
            dir,
            resolve(process.env.ARENA_DATA_DIR ?? "data", "catalogs"),
          )
        : inspectCatalog(dir);
      const coverage = entry.manifest.creatures.map((c) => ({
        id: c.id,
        moves: c.moves,
      }));
      return {
        candidate: candidate.name,
        status: flag ? "installed" : "validated",
        ref: entry.ref,
        creatures: coverage.length,
        moves: entry.manifest.moves.length,
        coverage,
      };
    });
  } catch (error) {
    return {
      candidate: candidate.name,
      status: "invalid",
      error: String(error),
    };
  }
});
process.stdout.write(
  JSON.stringify({ candidates: candidates.length, results }, null, 2) + "\n",
);
