import approved from "../../../content/cloud-catalog-index.json";
import {
  OriginalCatalog,
  registerCatalog,
  validateCatalog,
  type InstalledCatalog,
} from "../../../packages/catalog/src/index";

export const cloudCatalogs: InstalledCatalog[] = approved.map((raw) => {
  const manifest = validateCatalog(raw.manifest);
  if (manifest.distribution !== "redistributable")
    throw Error("Catálogo cloud não distribuível");
  const entry: InstalledCatalog = { ...raw, manifest };
  registerCatalog(
    entry,
    "/catalog-assets/" + entry.ref.id + "/" + entry.ref.version,
  );
  return entry;
});
export { OriginalCatalog };
