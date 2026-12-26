import { resolve } from "node:path";
import { normalizeCatalog } from "../apps/server/src/catalog-normalize";
const [source, output] = process.argv.slice(2);
if (!source || !output)
  throw Error("Uso: npm run catalog:normalize -- <origem> <saída nova>");
normalizeCatalog(resolve(source), resolve(output));
