import { inspectCatalog, withCatalogSource } from "./catalog-store";
import { normalizeCatalog } from "./catalog-normalize";
import { previewCatalog } from "./catalog-preview";

const [operation, source, output] = process.argv.slice(2);
try {
  if (!source || !output) throw Error("Argumentos ausentes");
  let result: unknown;
  if (operation === "inspect") {
    const entry = withCatalogSource(source, inspectCatalog);
    result = {
      ref: entry.ref,
      creatures: entry.manifest.creatures.length,
      moves: entry.manifest.moves.length,
    };
  } else if (operation === "normalize") {
    normalizeCatalog(source, output);
    result = { ...previewCatalog(output, output + "-preview") };
  } else if (operation === "preview") result = previewCatalog(source, output);
  else throw Error("Operação inválida");
  process.stdout.write(JSON.stringify(result));
} catch (error) {
  process.stderr.write(String(error).slice(0, 2000));
  process.exitCode = 1;
}
