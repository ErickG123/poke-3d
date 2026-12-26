import { resolve } from "node:path";
import {
  inspectCatalog,
  installCatalog,
  withCatalogSource,
} from "../apps/server/src/catalog-store";
const [command, source] = process.argv.slice(2);
if (!source || !["inspect", "install", "dry-run"].includes(command))
  throw Error("Uso: npm run catalog -- inspect|dry-run|install <pasta>");
const entry = withCatalogSource(resolve(source), (directory) =>
  command === "inspect"
    ? inspectCatalog(directory)
    : installCatalog(
        directory,
        resolve(process.env.ARENA_DATA_DIR ?? "data", "catalogs"),
        command === "dry-run",
      ),
);
process.stdout.write(
  JSON.stringify(
    {
      ref: entry.ref,
      name: entry.manifest.name,
      creatures: entry.manifest.creatures.length,
      moves: entry.manifest.moves.length,
    },
    null,
    2,
  ) + "\n",
);
